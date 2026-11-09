import {isAccountPhone} from "../../src/domain/auth";
import {randomToken, sha} from "./crypto";
import {verifyPassword} from "./password";
import {ApiError, now, requireValue, type Env} from "./types";
import {completeAccountLogin} from "./account-security";

export async function passwordLogin(request: Request, env: Env, input: Record<string, unknown>) {
  requireValue(Object.keys(input).every(key => ["phone", "password", "agreementAccepted"].includes(key)), "登录字段无效");
  requireValue(typeof input.phone === "string" && isAccountPhone(input.phone), "无效手机号");
  requireValue(typeof input.password === "string" && input.password.length > 0 && input.password.length <= 100, "密码格式不正确");
  requireValue(input.agreementAccepted === true, "请勾选用户协议");
  const phone = input.phone as string, password = input.password as string;
  const windowStart = now();
  const keys = ["phone:" + await sha(phone), "ip:" + await sha(request.headers.get("cf-connecting-ip") || "local")];
  const counters = await env.DB.batch<{attempts: number}>(keys.map(key => env.DB.prepare(
    "INSERT INTO auth_attempts(key,window_start,attempts) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start>excluded.window_start-300 THEN attempts+1 ELSE 1 END,window_start=CASE WHEN window_start>excluded.window_start-300 THEN window_start ELSE excluded.window_start END RETURNING attempts",
  ).bind(key, windowStart)));
  if (Number(counters[0].results[0].attempts) > 10 || Number(counters[1].results[0].attempts) > 60)
    throw new ApiError(429, "LOGIN_RATE_LIMITED", "操作频繁，请稍后重试");
  const account = await env.DB.prepare("SELECT tenant_id,password_hash,disabled FROM password_accounts WHERE phone=?")
    .bind(phone).first<{tenant_id: string; password_hash: string; disabled: number}>();
  const matches = verifyPassword(password, account?.password_hash || "");
  if (!account || account.disabled || !matches) throw new ApiError(401, "INVALID_CREDENTIALS", "手机号或密码错误");
  const token = randomToken(), expiresAt = now() + 7 * 86400;
  const created = await env.DB.prepare(
    "INSERT INTO sessions(token_hash,tenant_id,expires_at) SELECT ?,tenant_id,? FROM password_accounts WHERE phone=? AND tenant_id=? AND password_hash=? AND disabled=0",
  ).bind(await sha(token), expiresAt, phone, account.tenant_id, account.password_hash).run();
  if (created.meta.changes !== 1) throw new ApiError(401, "INVALID_CREDENTIALS", "手机号或密码错误");
  await completeAccountLogin(env, account.tenant_id, await sha(token));
  return {token, expiresAt, homeId: account.tenant_id, mobile: phone};
}
