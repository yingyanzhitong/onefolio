import {ApiError, now, requireValue, text, type Env, type Tenant} from "./types";
import type {PostgresDatabase} from "./postgres";

interface Settings {
  webAppUrl: string;
  version: number;
  updatedAt: number | null;
}
async function readSettings(db: PostgresDatabase, env: Env): Promise<Settings> {
  return (await db.query<Settings>('SELECT web_app_url "webAppUrl",version,updated_at "updatedAt" FROM platform_settings WHERE id=1')).results[0]
    || {webAppUrl: env.WEB_APP_URL || "https://folio-pc.one-folio.cloud/", version: 0, updatedAt: null};
}
export async function webClientUrl(env: Env) {
  return (await readSettings(env.DB, env)).webAppUrl;
}
export async function platformSettings(env: Env, actor: Tenant, input?: Record<string, unknown>) {
  if (actor.role !== "admin") throw new ApiError(403, "ADMIN_REQUIRED", "仅管理员可设置平台地址");
  let webAppUrl: string | undefined;
  if (input) {
    requireValue(Object.keys(input).length === 2 && Object.keys(input).every(key => ["webAppUrl", "expectedVersion"].includes(key)), "平台设置字段无效");
    const raw = text(input.webAppUrl, "Web后台地址", 2048);
    let url: URL;
    try {url = new URL(raw);} catch {throw new ApiError(400, "INVALID_URL", "请输入完整的HTTPS网站地址");}
    requireValue(url.protocol === "https:" && !!url.hostname && !url.username && !url.password, "请输入不含账号密码的HTTPS网站地址");
    webAppUrl = url.href;
    requireValue(Number.isSafeInteger(input.expectedVersion) && Number(input.expectedVersion) >= 0, "设置版本无效，请刷新重试");
  }
  return env.DB.transaction(async db => {
    const current = (await db.query<Pick<Tenant, "role" | "status" | "auth_version">>(
      "SELECT role,status,auth_version FROM tenants WHERE id=$1 FOR SHARE", [actor.id])).results[0];
    if (!current || current.status !== "active" || current.auth_version !== actor.auth_version)
      throw new ApiError(401, "UNAUTHORIZED", "登录状态已变化，请重新登录");
    if (current.role !== "admin") throw new ApiError(403, "ADMIN_REQUIRED", "仅管理员可设置平台地址");
    if (input) {
      const result = Number(input.expectedVersion) === 0
        ? await db.query("INSERT INTO platform_settings(id,web_app_url,version,updated_by,updated_at) VALUES(1,$1,1,$2,$3) ON CONFLICT(id) DO NOTHING RETURNING id", [webAppUrl, actor.id, now()])
        : await db.query("UPDATE platform_settings SET web_app_url=$1,version=version+1,updated_by=$2,updated_at=$3 WHERE id=1 AND version=$4 RETURNING id", [webAppUrl, actor.id, now(), input.expectedVersion]);
      if (!result.results.length) throw new ApiError(409, "SETTINGS_CHANGED", "平台设置已被修改，请刷新后重新保存");
    }
    return readSettings(db, env);
  });
}
