import { hashPassword, verifyPassword } from "./password";
import { hasActiveMembership } from "./membership";
import { loadPortfolio } from "./portfolio-store";
import { ApiError, now, requireValue, type Env, type Tenant } from "./types";

interface SecurityRecord {
  password_changed_at: number;
  closure_requested_at: number;
  closure_due_at: number;
  closed_at: number;
}
function securityRecord(env: Env, tenantId: string) {
  return env.DB.prepare(
    "SELECT password_changed_at,closure_requested_at,closure_due_at,closed_at FROM tenants WHERE id=?",
  )
    .bind(tenantId)
    .first<SecurityRecord>();
}
function passwordAccount(env: Env, tenantId: string) {
  return env.DB.prepare(
    "SELECT phone,password_hash FROM tenants WHERE id=? AND phone IS NOT NULL AND password_disabled=0",
  )
    .bind(tenantId)
    .first<{ phone: string; password_hash: string | null }>();
}
export async function accountSecurity(env: Env, tenant: Tenant, _phone = "") {
  const [account, security] = await Promise.all([
    passwordAccount(env, tenant.id),
    securityRecord(env, tenant.id),
  ]);
  const notEditPassword =
    !security?.password_changed_at ||
    now() - security.password_changed_at >= 30 * 86400;
  const isNotMember = !hasActiveMembership(tenant);
  return {
    mobile: account?.phone || "",
    hasPassword: !!account?.password_hash,
    smsConfigured: false,
    closure: {
      eligible: isNotMember && notEditPassword,
      isNotMember,
      notEditPassword,
    },
  };
}
export async function changeAccountPassword(
  env: Env,
  tenant: Tenant,
  input: Record<string, unknown>,
) {
  requireValue(
    Object.keys(input).every((key) =>
      ["phone", "password", "oldPassword"].includes(key),
    ),
    "密码字段无效",
  );
  requireValue(
    typeof input.password === "string" &&
      input.password.length >= 6 &&
      input.password.length <= 100,
    "密码长度应为6至100位",
  );
  requireValue(typeof input.phone === "string", "请先绑定登录手机号");
  const account = await passwordAccount(env, tenant.id);
  if (!account || account.phone !== input.phone)
    throw new ApiError(
      409,
      "PHONE_NOT_BOUND",
      "请先绑定登录手机号，再设置登录密码",
    );
  if (
    (await env.STATE.rateLimit(["change-password:" + tenant.id], 300))[0] > 10
  )
    throw new ApiError(429, "PASSWORD_RATE_LIMITED", "操作频繁，请稍后重试");
  if (
    account.password_hash &&
    (typeof input.oldPassword !== "string" ||
      !verifyPassword(input.oldPassword, account.password_hash))
  )
    throw new ApiError(400, "INVALID_OLD_PASSWORD", "旧密码不正确");
  const encoded = hashPassword(input.password),
    stamp = now();
  await env.DB.transaction(async (db) => {
    const result = await db.query(
      `UPDATE tenants SET password_hash=$1,password_changed_at=$2,auth_version=auth_version+1
      WHERE id=$3 AND phone=$4 AND password_hash IS NOT DISTINCT FROM $5 AND password_disabled=0 AND status='active'`,
      [encoded, stamp, tenant.id, account.phone, account.password_hash],
    );
    if (result.meta.changes !== 1)
      throw new ApiError(409, "PASSWORD_CHANGED", "密码已更新，请重新登录");
    await db.query(
      "UPDATE sessions SET revoked_at=$2 WHERE tenant_id=$1 AND revoked_at=0",
      [tenant.id, stamp],
    );
  });
  return { ok: true };
}
function afterThreeWeekdays(stamp: number) {
  const date = new Date((stamp + 8 * 3600) * 1000);
  let remaining = 3;
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (![0, 6].includes(date.getUTCDay())) remaining--;
  }
  return Math.floor(date.getTime() / 1000) - 8 * 3600;
}
export async function requestAccountClosure(
  env: Env,
  tenant: Tenant,
  input: Record<string, unknown>,
) {
  requireValue(
    Object.keys(input).length === 1 && input.confirm === true,
    "请确认注销账号",
  );
  const stamp = now(),
    dueAt = afterThreeWeekdays(stamp);
  await env.DB.transaction(async (db) => {
    await db.query("SELECT id FROM tenants WHERE id=$1 FOR UPDATE", [
      tenant.id,
    ]);
    const current = await loadPortfolio(db, tenant.id);
    if (
      !current ||
      current.version !== tenant.version ||
      current.status !== "active"
    )
      throw new ApiError(
        409,
        "ACCOUNT_CHANGED",
        "账号状态已更新，请刷新后重试",
      );
    const security = await accountSecurity({ ...env, DB: db }, current);
    if (!security.closure.eligible)
      throw new ApiError(
        409,
        "CLOSURE_NOT_ELIGIBLE",
        "不满足注销条件，请确认30天内未修改密码且不在VIP有效期内",
      );
    await db.query(
      `UPDATE tenants SET status='closing',closure_requested_at=$2,closure_due_at=$3,published_before_closure=$4,
      version=version+1,auth_version=auth_version+1 WHERE id=$1`,
      [tenant.id, stamp, dueAt, current.published],
    );
    await db.query(
      "UPDATE home_settings SET published=0,content_version=content_version+1,permission_version=permission_version+1 WHERE tenant_id=$1",
      [tenant.id],
    );
    await db.query(
      "UPDATE sessions SET revoked_at=$2 WHERE tenant_id=$1 AND revoked_at=0",
      [tenant.id, stamp],
    );
  });
  return { ok: true, dueAt };
}
export async function cleanupClosedAccounts(env: Env) {
  const rows = await env.DB.query<{ id: string }>(
    "SELECT id FROM tenants WHERE status='closing' AND closure_due_at<=$1 ORDER BY id LIMIT 20",
    [now()],
  );
  for (const row of rows.results)
    await env.DB.transaction(async (db) => {
      const claimed = await db.query(
        `SELECT id FROM tenants WHERE id=$1 AND status='closing' AND closure_due_at<=$2 FOR UPDATE SKIP LOCKED`,
        [row.id, now()],
      );
      if (!claimed.results.length) return;
      const tenantId = row.id,
        stamp = now();
      await db.query(
        `UPDATE tenants SET status='closed',closed_at=$2,closure_requested_at=0,closure_due_at=0,
      auth_version=auth_version+1,version=version+1,phone=NULL,password_hash=NULL,business_settings='{}',notification_settings='{}' WHERE id=$1`,
        [tenantId, stamp],
      );
      await db.query(
        "UPDATE sessions SET revoked_at=$2 WHERE tenant_id=$1 AND revoked_at=0",
        [tenantId, stamp],
      );
      for (const table of [
        "customer_ledger",
        "schedules",
        "customers",
        "bookings",
        "selection_projects",
        "wechat_subscriptions",
        "notifications",
        "feedbacks",
        "storage_expansion_requests",
        "visitor_events",
        "visitor_settings",
        "visitors",
        "works",
        "service_packages",
      ])
        await db.query(`DELETE FROM ${table} WHERE tenant_id=$1`, [tenantId]);
      for (const table of ["visitor_blocks", "visitor_accounts"])
        await db.query(
          `DELETE FROM ${table} WHERE tenant_id=$1 OR actor_id=$1`,
          [tenantId],
        );
      for (const table of ["resource_likes", "likes_shares"])
        await db.query(`DELETE FROM ${table} WHERE actor_id=$1 OR home_id=$1`, [
          tenantId,
        ]);
      await db.query("DELETE FROM example_entries WHERE home_id=$1", [
        tenantId,
      ]);
      await db.query(
        "DELETE FROM work_access WHERE actor_id=$1 OR home_id=$1",
        [tenantId],
      );
      await db.query(
        "UPDATE uploads SET status='expired' WHERE tenant_id=$1 AND status='reserved'",
        [tenantId],
      );
      await db.query(
        "UPDATE uploads SET released_at=$2 WHERE tenant_id=$1 AND status='complete' AND released_at IS NULL",
        [tenantId, stamp],
      );
      await db.query(
        `INSERT INTO media_deletions(upload_id,tenant_id,object_key,queued_at)
      SELECT id,tenant_id,object_key,$2 FROM uploads WHERE tenant_id=$1 AND status='complete' AND released_at IS NOT NULL ON CONFLICT(upload_id) DO NOTHING`,
        [tenantId, stamp],
      );
      await db.query(
        `UPDATE home_settings SET profile=$2,appearance=$3,categories='[]',collections='[]',navigation='[]',hero_media='{}',published=0,
      content_version=content_version+1,permission_version=permission_version+1 WHERE tenant_id=$1`,
        [
          tenantId,
          JSON.stringify({ id: tenantId, name: "已注销账号" }),
          JSON.stringify({
            _sourceFields: [
              "id",
              "name",
              "memberStatus",
              "works",
              "services",
              "categories",
            ],
          }),
        ],
      );
      await db.query(
        "UPDATE tenants SET member_status=0,membership_expires_at=NULL WHERE id=$1",
        [tenantId],
      );
    });
}
