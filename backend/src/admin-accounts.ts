import type { PostgresDatabase } from "./postgres";
import {
  ApiError,
  now,
  requireValue,
  text,
  type Env,
  type Tenant,
} from "./types";

const levels = { basic: 1, advanced: 2, professional: 3, team: 4 } as const;
interface AccountRow {
  id: string;
  name?: string;
  avatar_url?: string;
  role: "user" | "admin";
  status: string;
  auth_version: number;
  plan: keyof typeof levels;
  member_status: number | null;
  membership_expires_at: number | null;
  quota_bytes: number;
  used_bytes: number;
  reserved_bytes: number;
  version: number;
  created_at: number;
}
function publicAccount(row: AccountRow) {
  const status = row.member_status ?? levels[row.plan];
  return {
    id: row.id,
    name: row.name || "未命名账号",
    avatarUrl: row.avatar_url || "",
    role: row.role,
    status: row.status,
    plan: row.plan,
    memberStatus: status,
    membershipActive:
      ![0, 5].includes(status) &&
      (!row.membership_expires_at || row.membership_expires_at > now()),
    expiresAt: row.membership_expires_at,
    quotaBytes: row.quota_bytes,
    usedBytes: row.used_bytes,
    reservedBytes: row.reserved_bytes,
    version: row.version,
    createdAt: row.created_at,
  };
}
function requireAdmin(tenant: Pick<Tenant, "role">) {
  if (tenant.role !== "admin")
    throw new ApiError(403, "ADMIN_REQUIRED", "仅管理员可管理账号");
}
async function readAccount(db: PostgresDatabase, id: string) {
  return (
    await db.query<AccountRow>(
      "SELECT t.*,h.profile->>'name' name,h.profile->>'logo' avatar_url FROM tenants t LEFT JOIN home_settings h ON h.tenant_id=t.id WHERE t.id=$1",
      [id],
    )
  ).results[0];
}
export async function adminAccounts(env: Env, actor: Tenant, url: URL) {
  requireAdmin(actor);
  const page = Number(url.searchParams.get("page") || 1),
    pageSize = 20;
  requireValue(
    Number.isSafeInteger(page) && page >= 1 && page <= 100000,
    "页码无效",
  );
  const keyword = text(url.searchParams.get("keyword") || "", "搜索内容", 100, false);
  const source = `FROM tenants t LEFT JOIN home_settings h ON h.tenant_id=t.id
    WHERE t.status<>'closed' AND ($1='' OR
      strpos(lower(COALESCE(NULLIF(h.profile->>'name',''),'未命名账号')),lower($1))>0 OR
      strpos(lower(t.id),lower($1))>0 OR strpos(COALESCE(t.phone,''),$1)>0)`;
  return env.DB.transaction(
    async (db) => {
      const current = await readAccount(db, actor.id);
      if (
        !current ||
        current.status !== "active" ||
        current.auth_version !== actor.auth_version
      )
        throw new ApiError(401, "UNAUTHORIZED", "登录状态已变化，请重新登录");
      requireAdmin(current);
      const { total } = (
        await db.query<{ total: number }>(
          `SELECT COUNT(*) total ${source}`,
          [keyword],
        )
      ).results[0];
      const rows = (
        await db.query<AccountRow>(
          `SELECT t.*,h.profile->>'name' name,h.profile->>'logo' avatar_url ${source}
       ORDER BY t.created_at DESC,t.id LIMIT $2 OFFSET $3`,
          [keyword, pageSize, (page - 1) * pageSize],
        )
      ).results;
      return { items: rows.map(publicAccount), total, page, pageSize };
    },
    { readOnly: true, repeatableRead: true },
  );
}
export async function updateAdminAccount(
  env: Env,
  actor: Tenant,
  id: string,
  input: Record<string, unknown>,
) {
  requireAdmin(actor);
  requireValue(
    Object.keys(input).every((key) =>
      [
        "plan",
        "expiresAt",
        "quotaBytes",
        "expectedVersion",
        "requestKey",
      ].includes(key),
    ),
    "账号设置字段无效",
  );
  const requestKey = text(input.requestKey, "提交编号", 80);
  requireValue(/^[a-zA-Z0-9_-]{16,80}$/.test(requestKey), "提交编号无效");
  requireValue(
    Number.isSafeInteger(input.expectedVersion) &&
      Number(input.expectedVersion) > 0,
    "账号版本无效",
  );
  const changes: {
    plan?: keyof typeof levels;
    expiresAt?: number | null;
    quotaBytes?: number;
  } = {};
  if (input.plan !== undefined) {
    requireValue(
      typeof input.plan === "string" && Object.hasOwn(levels, input.plan),
      "请选择有效的VIP套餐",
    );
    changes.plan = input.plan as keyof typeof levels;
  }
  if (Object.hasOwn(input, "expiresAt")) {
    requireValue(
      input.expiresAt === null ||
        (Number.isSafeInteger(input.expiresAt) &&
          Number(input.expiresAt) > 0 &&
          Number(input.expiresAt) <= 253402300799),
      "会员到期时间无效",
    );
    changes.expiresAt = input.expiresAt as number | null;
  }
  if (input.quotaBytes !== undefined) {
    requireValue(
      Number.isSafeInteger(input.quotaBytes) && Number(input.quotaBytes) > 0,
      "存储配额无效",
    );
    changes.quotaBytes = Number(input.quotaBytes);
  }
  requireValue(
    Object.keys(changes).length > 0,
    "请修改套餐、有效期或配额后保存",
  );
  return env.DB.transaction(async (db) => {
    // Lock both accounts in a stable order when administrators edit each other.
    const locked = (
      await db.query<AccountRow>(
        "SELECT * FROM tenants WHERE id=ANY($1::text[]) ORDER BY id FOR UPDATE",
        [[actor.id, id]],
      )
    ).results;
    const currentActor = locked.find((row) => row.id === actor.id),
      target = locked.find((row) => row.id === id);
    if (
      !currentActor ||
      currentActor.status !== "active" ||
      currentActor.auth_version !== actor.auth_version
    )
      throw new ApiError(401, "UNAUTHORIZED", "登录状态已变化，请重新登录");
    requireAdmin(currentActor);
    if (!target || target.status === "closed")
      throw new ApiError(404, "ACCOUNT_NOT_FOUND", "账号不存在或已注销");
    const previous = (
      await db.query<{
        tenant_id: string;
        input: Record<string, unknown>;
        after_state: unknown;
      }>(
        "SELECT tenant_id,input,after_state FROM admin_account_changes WHERE actor_id=$1 AND request_key=$2",
        [actor.id, requestKey],
      )
    ).results[0];
    const submitted = { ...changes, expectedVersion: input.expectedVersion };
    if (previous) {
      if (
        previous.tenant_id !== id ||
        Object.keys(submitted).length !== Object.keys(previous.input).length ||
        Object.entries(submitted).some(
          ([key, value]) => previous.input[key] !== value,
        )
      )
        throw new ApiError(
          409,
          "ADMIN_REQUEST_REUSED",
          "提交编号已用于其他修改，请刷新账号后重试",
        );
      return { account: previous.after_state, replayed: true };
    }
    if (target.status !== "active")
      throw new ApiError(
        409,
        "ACCOUNT_UNAVAILABLE",
        "该账号正在注销，暂不能调整权益",
      );
    if (target.version !== input.expectedVersion)
      throw new ApiError(
        409,
        "ACCOUNT_CHANGED",
        "账号资料已更新，请刷新后重新分配",
      );
    const plan = changes.plan ?? target.plan;
    const membershipChanged =
      changes.plan !== undefined || Object.hasOwn(changes, "expiresAt");
    const expiresAt = Object.hasOwn(changes, "expiresAt")
      ? changes.expiresAt!
      : target.membership_expires_at;
    if (membershipChanged && expiresAt !== null && expiresAt <= now())
      throw new ApiError(
        400,
        "INVALID_INPUT",
        "请选择未来的会员到期时间，或设置长期有效",
      );
    const quotaBytes = changes.quotaBytes ?? target.quota_bytes;
    if (quotaBytes < target.used_bytes + target.reserved_bytes)
      throw new ApiError(
        409,
        "QUOTA_BELOW_USAGE",
        "总配额不能小于已用空间与上传预占之和",
      );
    const before = publicAccount((await readAccount(db, id))!);
    await db.query(
      `UPDATE tenants SET plan=$2,member_status=$3,membership_expires_at=$4,quota_bytes=$5,
       version=version+1,updated_at=$6 WHERE id=$1`,
      [
        id,
        plan,
        membershipChanged ? levels[plan] : target.member_status,
        expiresAt,
        quotaBytes,
        now(),
      ],
    );
    await db.query(
      "UPDATE home_settings SET content_version=content_version+1,permission_version=permission_version+1 WHERE tenant_id=$1",
      [id],
    );
    const after = publicAccount((await readAccount(db, id))!);
    await db.query(
      "INSERT INTO admin_account_changes(actor_id,tenant_id,request_key,input,before_state,after_state) VALUES($1,$2,$3,$4::jsonb,$5::jsonb,$6::jsonb)",
      [
        actor.id,
        id,
        requestKey,
        JSON.stringify(submitted),
        JSON.stringify(before),
        JSON.stringify(after),
      ],
    );
    return { account: after, replayed: false };
  });
}
