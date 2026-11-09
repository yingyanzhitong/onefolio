import {randomToken, sha} from "./crypto";
import {observe} from "./observation";
import {ApiError, now, requireValue, text, type Env, type HomePage} from "./types";
import {completeAccountLogin} from "./account-security";
import {registrationReferral, registrationRewards} from "./referrals";

function emptyHome(id: string): HomePage {
  return {id, name: "我的主页", synopsis: "", logo: "", covers: [], coverVideo: "", videoUrl: "",
    phone: "", wechat: "", qrCode: "", address: "", latitude: null, longitude: null,
    templateId: 2, categories: [], works: [], services: [], showWorkNames: true,
    workTitle: "作品展示", serviceTitle: "服务套餐", memberStatus: 0};
}

export async function wechatLogin(request: Request, env: Env, input: Record<string, unknown>, transport: typeof fetch = fetch) {
  if (!env.WECHAT_APP_ID || !env.WECHAT_APP_SECRET)
    throw new ApiError(503, "WECHAT_NOT_CONFIGURED", !env.WECHAT_APP_ID
      ? "微信登录服务尚未配置AppID" : "微信登录服务尚未配置AppSecret");
  requireValue(Object.keys(input).every(key => ["code", "agreementAccepted", "phoneCode", "inviteCode"].includes(key)), "登录字段无效");
  requireValue(input.inviteCode === undefined || typeof input.inviteCode === "string" && /^[a-f0-9]{24}$/.test(input.inviteCode), "邀请码无效");
  requireValue(input.agreementAccepted === true, "请勾选用户协议");
  const code = text(input.code, "微信登录凭证", 256);
  if (input.phoneCode !== undefined)
    throw new ApiError(503, "WECHAT_PHONE_NOT_CONFIGURED", "微信手机号授权尚未接通，请使用微信登录");
  const start = now(), key = "wechat-ip:" + await sha(request.headers.get("cf-connecting-ip") || "local");
  const count = await env.DB.prepare(
    "INSERT INTO auth_attempts(key,window_start,attempts) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start>excluded.window_start-300 THEN attempts+1 ELSE 1 END,window_start=CASE WHEN window_start>excluded.window_start-300 THEN window_start ELSE excluded.window_start END RETURNING attempts",
  ).bind(key, start).first<{attempts: number}>();
  if (Number(count?.attempts) > 60) throw new ApiError(429, "LOGIN_RATE_LIMITED", "操作频繁，请稍后重试");
  const url = new URL("https://api.weixin.qq.com/sns/jscode2session");
  url.search = new URLSearchParams({appid: env.WECHAT_APP_ID, secret: env.WECHAT_APP_SECRET, js_code: code, grant_type: "authorization_code"}).toString();
  const started = performance.now();
  let response: Response, result: {openid?: string; errcode?: number};
  try {
    response = await transport(url, {redirect: "manual", signal: AbortSignal.timeout(8000)});
    result = await response.json();
  } catch (err) {
    observe(env, "error", "dependency.wechat.failed", {operation: "code2session", durationMs: Math.round(performance.now()-started), errorCode: "WECHAT_UNAVAILABLE", err});
    throw new ApiError(503, "WECHAT_UNAVAILABLE", "微信登录服务暂不可用，请稍后重试");
  }
  if (!response.ok || result.errcode || typeof result.openid !== "string" || !result.openid || result.openid.length > 128) {
    observe(env, "warn", "dependency.wechat.failed", {operation: "code2session", durationMs: Math.round(performance.now()-started), statusCode: response.status, wechatCode: result.errcode});
    if (result.errcode === 40029 || result.errcode === 40163)
      throw new ApiError(401, "WECHAT_CODE_EXPIRED", "微信登录凭证已失效，请重新登录");
    throw new ApiError(503, "WECHAT_LOGIN_FAILED", "微信登录暂不可用，请检查服务端配置后重试");
  }
  observe(env, "info", "dependency.wechat.completed", {operation: "code2session", durationMs: Math.round(performance.now()-started), statusCode: response.status});
  const appId = env.WECHAT_APP_ID, openId = result.openid;
  const id = "wx_" + await sha(appId + ":" + openId), token = randomToken(), expiresAt = now() + 7 * 86400;
  // Registration, identity mapping and session issuance share one D1 transaction.
  // Conditional inserts preserve existing bindings and avoid orphan tenants on concurrent first login.
  const rows = await env.DB.batch([
    env.DB.prepare("INSERT INTO tenants(id,plan,home_json,published,quota_bytes) SELECT ?,'basic',?,0,? WHERE NOT EXISTS (SELECT 1 FROM wechat_accounts WHERE app_id=? AND open_id=?) ON CONFLICT(id) DO NOTHING")
      .bind(id, JSON.stringify(emptyHome(id)), 20 * 1024 ** 3, appId, openId),
    ...(input.inviteCode ? [registrationReferral(env, id, input.inviteCode as string)] : []),
    env.DB.prepare("INSERT INTO wechat_accounts(app_id,open_id,tenant_id) VALUES(?,?,?) ON CONFLICT(app_id,open_id) DO NOTHING").bind(appId, openId, id),
    env.DB.prepare("INSERT INTO sessions(token_hash,tenant_id,expires_at) SELECT ?,tenant_id,? FROM wechat_accounts WHERE app_id=? AND open_id=?").bind(await sha(token), expiresAt, appId, openId),
    env.DB.prepare("SELECT tenant_id FROM wechat_accounts WHERE app_id=? AND open_id=?").bind(appId, openId),
    ...(input.inviteCode ? registrationRewards(env, id) : []),
  ]);
  const offset = input.inviteCode ? 1 : 0;
  const user = rows[3 + offset].results[0] as {tenant_id: string} | undefined;
  if (rows[2 + offset].meta.changes !== 1 || !user) throw new ApiError(503, "WECHAT_SESSION_FAILED", "登录失败，请稍后重试");
  await completeAccountLogin(env, user.tenant_id, await sha(token));
  return {token, expiresAt, homeId: user.tenant_id};
}
