import {ApiError, now, requireValue, type Env, type Tenant} from "./types";

export async function visitorSettings(env: Env, tenantId: string) {
  const row = await env.DB.prepare("SELECT login_required FROM visitor_settings WHERE tenant_id=?").bind(tenantId).first<{login_required: number}>();
  return {loginRequired: Boolean(row?.login_required), phoneRequired: false};
}

export async function updateVisitorSettings(env: Env, tenant: Tenant, input: Record<string, unknown>) {
  requireValue(Object.keys(input).length === 1 && typeof input.loginRequired === "boolean", "请提供访客授权登录设置");
  await env.DB.prepare(`INSERT INTO visitor_settings(tenant_id,login_required) VALUES(?,?)
    ON CONFLICT(tenant_id) DO UPDATE SET login_required=excluded.login_required`).bind(tenant.id, Number(input.loginRequired)).run();
  return visitorSettings(env, tenant.id);
}

export async function requireVisitorAccess(env: Env, homeId: string, actorId?: string) {
  if (actorId === homeId) return;
  const settings = await visitorSettings(env, homeId);
  if (settings.loginRequired && !actorId) throw new ApiError(403, "VISITOR_LOGIN_REQUIRED", "此主页需要访客授权登录后访问");
  if (actorId && await env.DB.prepare("SELECT 1 FROM visitor_blocks WHERE tenant_id=? AND actor_id=?").bind(homeId, actorId).first())
    throw new ApiError(403, "VISITOR_BLOCKED", "你暂时无法访问此主页");
}

export async function visitorBlocks(env: Env, tenant: Tenant) {
  const rows = await env.DB.prepare(`SELECT b.actor_id id,b.created_at "createdAt",h.profile::text home_json FROM visitor_blocks b
    JOIN home_settings h ON h.tenant_id=b.actor_id WHERE b.tenant_id=? ORDER BY b.created_at DESC,b.actor_id`).bind(tenant.id).all<{id: string; createdAt: number; home_json: string}>();
  return {items: rows.results.map(row => {
    const home = JSON.parse(row.home_json);
    return {id: row.id, createdAt: row.createdAt, name: home.name || "访客", avatarUrl: home.logo || ""};
  })};
}

export async function blockVisitor(env: Env, tenant: Tenant, input: Record<string, unknown>) {
  requireValue(Object.keys(input).length === 1 && typeof input.visitorId === "string" && /^[a-f0-9]{64}$/.test(input.visitorId), "访客标识无效");
  const visitor = await env.DB.prepare("SELECT actor_id FROM visitor_accounts WHERE tenant_id=? AND visitor_hash=?")
    .bind(tenant.id, input.visitorId).first<{actor_id: string}>();
  requireValue(visitor && visitor.actor_id !== tenant.id, "匿名访客无法加入黑名单，请先开启访客授权登录");
  await env.DB.prepare("INSERT INTO visitor_blocks(tenant_id,actor_id,created_at) VALUES(?,?,?) ON CONFLICT DO NOTHING").bind(tenant.id, visitor!.actor_id, now()).run();
  return {blocked: true};
}

export async function unblockVisitor(env: Env, tenant: Tenant, actorId: string) {
  await env.DB.prepare("DELETE FROM visitor_blocks WHERE tenant_id=? AND actor_id=?").bind(tenant.id, actorId).run();
  return {blocked: false};
}
