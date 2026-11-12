import { isAccountPhone } from "../../src/domain/auth";
import { randomToken, sha } from "./crypto";
import { verifyPassword } from "./password";
import { ApiError, now, requireValue, type Env } from "./types";
import { createSession } from "./auth-store";

export async function passwordLogin(
  request: Request,
  env: Env,
  input: Record<string, unknown>,
) {
  requireValue(
    Object.keys(input).every((key) =>
      ["phone", "password", "agreementAccepted"].includes(key),
    ),
    "登录字段无效",
  );
  requireValue(
    typeof input.phone === "string" && isAccountPhone(input.phone),
    "无效手机号",
  );
  requireValue(
    typeof input.password === "string" &&
      input.password.length > 0 &&
      input.password.length <= 100,
    "密码格式不正确",
  );
  requireValue(input.agreementAccepted === true, "请勾选用户协议");
  const phone = input.phone as string,
    password = input.password as string;
  const keys = [
    "phone:" + (await sha(phone)),
    "ip:" + (await sha(request.headers.get("x-client-ip") || "local")),
  ];
  const counters = await env.STATE.rateLimit(keys, 300);
  if (counters[0] > 10 || counters[1] > 60)
    throw new ApiError(429, "LOGIN_RATE_LIMITED", "操作频繁，请稍后重试");
  const account = await env.DB.prepare(
    "SELECT id,password_hash,password_disabled FROM tenants WHERE phone=?",
  )
    .bind(phone)
    .first<{ id: string; password_hash: string; password_disabled: number }>();
  if (
    !verifyPassword(password, account?.password_hash || "") ||
    !account ||
    account.password_disabled
  )
    throw new ApiError(401, "INVALID_CREDENTIALS", "手机号或密码错误");
  const token = randomToken(),
    expiresAt = now() + 7 * 86400;
  await env.DB.transaction(async (db) => {
    const current = await db
      .prepare(
        "SELECT password_hash,password_disabled FROM tenants WHERE id=? FOR UPDATE",
      )
      .bind(account.id)
      .first<{ password_hash: string; password_disabled: number }>();
    if (
      !current ||
      current.password_disabled ||
      current.password_hash !== account.password_hash
    )
      throw new ApiError(401, "INVALID_CREDENTIALS", "手机号或密码错误");
    await createSession(db, account.id, await sha(token), expiresAt, {
      recoverClosing: true,
    });
  });
  return { token, expiresAt, homeId: account.id, mobile: phone };
}
