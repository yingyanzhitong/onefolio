import {hashPassword, verifyPassword} from "./password";
import {hasActiveMembership} from "./membership";
import {ApiError, now, requireValue, type Env, type Tenant} from "./types";

interface SecurityRecord {
  password_changed_at: number;
  closure_requested_at: number;
  closure_due_at: number;
  closed_at: number;
}

function securityRecord(env: Env, tenantId: string) {
  return env.DB.prepare("SELECT * FROM account_security WHERE tenant_id=?").bind(tenantId).first<SecurityRecord>();
}

function passwordAccount(env: Env, tenantId: string, phone = "") {
  return env.DB.prepare("SELECT phone,password_hash FROM password_accounts WHERE tenant_id=? AND disabled=0 ORDER BY CASE WHEN phone=? THEN 0 ELSE 1 END,phone LIMIT 1")
    .bind(tenantId, phone).first<{phone: string; password_hash: string}>();
}

export async function accountSecurity(env: Env, tenant: Tenant, phone = "") {
  const [account, security] = await Promise.all([passwordAccount(env, tenant.id, phone), securityRecord(env, tenant.id)]);
  const notEditPassword = !security?.password_changed_at || now() - security.password_changed_at >= 30 * 86400;
  const isNotMember = !hasActiveMembership(tenant);
  return {
    mobile: account?.phone || "",
    hasPassword: Boolean(account?.password_hash),
    smsConfigured: false,
    closure: {eligible: isNotMember && notEditPassword, isNotMember, notEditPassword},
  };
}

export async function changeAccountPassword(env: Env, tenant: Tenant, input: Record<string, unknown>) {
  requireValue(Object.keys(input).every(key => ["phone", "password", "oldPassword"].includes(key)), "密码字段无效");
  requireValue(typeof input.password === "string" && input.password.length >= 6 && input.password.length <= 100, "密码长度应为6至100位");
  requireValue(typeof input.phone === "string", "请先绑定登录手机号");
  const account = await passwordAccount(env, tenant.id, input.phone);
  if (!account || account.phone !== input.phone) throw new ApiError(409, "PHONE_NOT_BOUND", "请先绑定登录手机号，再设置登录密码");
  const counter = await env.DB.prepare("INSERT INTO auth_attempts(key,window_start,attempts) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start>excluded.window_start-300 THEN attempts+1 ELSE 1 END,window_start=CASE WHEN window_start>excluded.window_start-300 THEN window_start ELSE excluded.window_start END RETURNING attempts")
    .bind("change-password:" + tenant.id, now()).first<{attempts: number}>();
  if (Number(counter?.attempts) > 10) throw new ApiError(429, "PASSWORD_RATE_LIMITED", "操作频繁，请稍后重试");
  if (account.password_hash && (typeof input.oldPassword !== "string" || !verifyPassword(input.oldPassword, account.password_hash)))
    throw new ApiError(400, "INVALID_OLD_PASSWORD", "旧密码不正确");
  const encoded = hashPassword(input.password), stamp = now();
  const matches = "EXISTS (SELECT 1 FROM password_accounts WHERE phone=? AND tenant_id=? AND password_hash=? AND disabled=0)";
  const result = await env.DB.batch([
    env.DB.prepare("UPDATE password_accounts SET password_hash=? WHERE phone=? AND tenant_id=? AND password_hash=? AND disabled=0")
      .bind(encoded, account.phone, tenant.id, account.password_hash),
    env.DB.prepare(`INSERT INTO account_security(tenant_id,password_changed_at) SELECT ?,? WHERE ${matches} ON CONFLICT(tenant_id) DO UPDATE SET password_changed_at=excluded.password_changed_at`)
      .bind(tenant.id, stamp, account.phone, tenant.id, encoded),
    env.DB.prepare(`DELETE FROM sessions WHERE tenant_id=? AND ${matches}`).bind(tenant.id, account.phone, tenant.id, encoded),
  ]);
  if (result[0].meta.changes !== 1) throw new ApiError(409, "PASSWORD_CHANGED", "密码已更新，请重新登录");
  return {ok: true};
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

export async function requestAccountClosure(env: Env, tenant: Tenant, input: Record<string, unknown>) {
  requireValue(Object.keys(input).length === 1 && input.confirm === true, "请确认注销账号");
  const security = await accountSecurity(env, tenant);
  if (!security.closure.eligible) throw new ApiError(409, "CLOSURE_NOT_ELIGIBLE", "不满足注销条件，请确认30天内未修改密码且不在VIP有效期内");
  const stamp = now(), dueAt = afterThreeWeekdays(stamp);
  const active = "EXISTS (SELECT 1 FROM account_security WHERE tenant_id=? AND closure_requested_at=? AND closed_at=0)";
  const result = await env.DB.batch([
    env.DB.prepare(`INSERT INTO account_security(tenant_id,closure_requested_at,closure_due_at,published_before_closure)
      SELECT id,?,?,published FROM tenants WHERE id=? AND version=?
      AND NOT EXISTS (SELECT 1 FROM account_security WHERE tenant_id=? AND (password_changed_at>? OR closed_at<>0))
      ON CONFLICT(tenant_id) DO UPDATE SET closure_requested_at=excluded.closure_requested_at,closure_due_at=excluded.closure_due_at,published_before_closure=excluded.published_before_closure
      WHERE account_security.closure_requested_at=0`)
      .bind(stamp, dueAt, tenant.id, tenant.version, tenant.id, stamp - 30 * 86400),
    env.DB.prepare(`UPDATE tenants SET published=0,version=version+1 WHERE id=? AND ${active}`).bind(tenant.id, tenant.id, stamp),
    env.DB.prepare(`DELETE FROM sessions WHERE tenant_id=? AND ${active}`).bind(tenant.id, tenant.id, stamp),
    env.DB.prepare(`DELETE FROM access_codes WHERE tenant_id=? AND ${active}`).bind(tenant.id, tenant.id, stamp),
  ]);
  if (result[0].meta.changes !== 1) throw new ApiError(409, "ACCOUNT_CHANGED", "账号状态已更新，请刷新后重试");
  return {ok: true, dueAt};
}

export async function completeAccountLogin(env: Env, tenantId: string, tokenHash: string) {
  const security = await securityRecord(env, tenantId);
  if (security?.closure_requested_at && !security.closed_at) {
    await env.DB.batch([
      env.DB.prepare("UPDATE tenants SET published=(SELECT published_before_closure FROM account_security WHERE tenant_id=?),version=version+1 WHERE id=? AND EXISTS (SELECT 1 FROM account_security WHERE tenant_id=? AND closure_requested_at>0 AND closed_at=0)")
        .bind(tenantId, tenantId, tenantId),
      env.DB.prepare("UPDATE account_security SET closure_requested_at=0,closure_due_at=0 WHERE tenant_id=? AND closed_at=0").bind(tenantId),
      env.DB.prepare("INSERT OR IGNORE INTO sessions(token_hash,tenant_id,expires_at) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM account_security WHERE tenant_id=? AND closed_at>0)")
        .bind(tokenHash, tenantId, now() + 7 * 86400, tenantId),
    ]);
  }
  if (security?.closed_at || (await securityRecord(env, tenantId))?.closed_at) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(tokenHash).run();
    throw new ApiError(410, "ACCOUNT_CLOSED", "该账号已注销");
  }
}

export async function cleanupClosedAccounts(env: Env) {
  const rows = await env.DB.prepare("SELECT tenant_id,closure_requested_at FROM account_security WHERE closure_requested_at>0 AND closure_due_at<=? LIMIT 20")
    .bind(now()).all<{tenant_id: string; closure_requested_at: number}>();
  for (const row of rows.results) {
    const claimed = await env.DB.prepare("UPDATE account_security SET closed_at=? WHERE tenant_id=? AND closure_requested_at=? AND closure_requested_at>0")
      .bind(now(), row.tenant_id, row.closure_requested_at).run();
    if (!claimed.meta.changes) continue;
    const stamp = now(), tenantId = row.tenant_id;
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("DELETE FROM access_codes WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("DELETE FROM password_accounts WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("DELETE FROM desktop_records WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("UPDATE feedback_uploads SET expires_at=MIN(expires_at,?) WHERE tenant_id=? AND deleted_at IS NULL").bind(stamp, tenantId),
      env.DB.prepare("DELETE FROM account_notifications WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("DELETE FROM feedbacks WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("DELETE FROM storage_expansion_requests WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("DELETE FROM visitor_events WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("DELETE FROM visitor_settings WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("DELETE FROM visitor_blocks WHERE tenant_id=? OR actor_id=?").bind(tenantId, tenantId),
      env.DB.prepare("DELETE FROM visitor_accounts WHERE tenant_id=? OR actor_id=?").bind(tenantId, tenantId),
      env.DB.prepare("DELETE FROM visitors WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("DELETE FROM resource_likes WHERE actor_id=? OR home_id=?").bind(tenantId, tenantId),
      env.DB.prepare("DELETE FROM likes_shares WHERE actor_id=? OR home_id=?").bind(tenantId, tenantId),
      env.DB.prepare("DELETE FROM example_entries WHERE home_id=?").bind(tenantId),
      env.DB.prepare("DELETE FROM work_access WHERE actor_id=? OR home_id=?").bind(tenantId, tenantId),
      env.DB.prepare("UPDATE desktop_wechat_logins SET status='cancelled',session_hash=NULL WHERE tenant_id=?").bind(tenantId),
      env.DB.prepare("UPDATE uploads SET status='expired' WHERE tenant_id=? AND status='reserved'").bind(tenantId),
      env.DB.prepare("UPDATE uploads SET released_at=? WHERE tenant_id=? AND status='complete' AND released_at IS NULL").bind(stamp, tenantId),
      env.DB.prepare("INSERT OR IGNORE INTO media_deletions(upload_id,tenant_id,object_key,queued_at) SELECT id,tenant_id,object_key,? FROM uploads WHERE tenant_id=? AND status='complete' AND released_at IS NOT NULL").bind(stamp, tenantId),
      env.DB.prepare("UPDATE tenants SET home_json=?,published=0,version=version+1 WHERE id=?")
        .bind(JSON.stringify({id: tenantId, name: "已注销账号", memberStatus: 0, works: [], services: [], categories: []}), tenantId),
      env.DB.prepare("UPDATE account_security SET closure_requested_at=0,closure_due_at=0 WHERE tenant_id=?").bind(tenantId),
    ]);
  }
}
