import { randomToken, sha } from "./crypto";
import { desktopCode } from "./home-code";
import { ApiError, now, requireValue, type Env, type Tenant } from "./types";

interface LoginTicket {
  id: string;
  poll_hash: string;
  nonce: string;
  status:
    "pending" | "scanned" | "approved" | "claimed" | "denied" | "cancelled";
  tenant_id: string | null;
  session_hash: string | null;
  session_expires_at: number | null;
  expires_at: number;
}
const validId = (id: string) => /^[a-f0-9]{32}$/.test(id);
const inactive = (ticket: LoginTicket) =>
  ["denied", "cancelled"].includes(ticket.status);

async function ticketFor(env: Env, id: string): Promise<LoginTicket> {
  requireValue(validId(id), "登录码无效");
  const ticket = await env.DB.prepare(
    "SELECT * FROM desktop_wechat_logins WHERE id=?",
  )
    .bind(id)
    .first<LoginTicket>();
  if (!ticket)
    throw new ApiError(404, "LOGIN_NOT_FOUND", "登录码不存在，请在电脑端刷新");
  if (ticket.expires_at <= now())
    throw new ApiError(410, "LOGIN_EXPIRED", "登录码已过期，请在电脑端刷新");
  return ticket;
}
async function prove(env: Env, id: string, input: Record<string, unknown>) {
  requireValue(
    Object.keys(input).length === 1 &&
      /^[a-f0-9]{64}$/.test(String(input.secret)),
    "登录凭证无效",
  );
  const secret = String(input.secret),
    ticket = await ticketFor(env, id);
  if (ticket.poll_hash !== (await sha(secret)))
    throw new ApiError(403, "LOGIN_PROOF_INVALID", "登录凭证无效");
  return { ticket, secret };
}
function publicTicket(ticket: LoginTicket) {
  return {
    id: ticket.id,
    status: ticket.status,
    expiresAt: ticket.expires_at,
    clientName: "片刻留光电脑端",
  };
}
export async function createDesktopLogin(
  request: Request,
  env: Env,
  input: Record<string, unknown>,
  codeService = desktopCode,
) {
  requireValue(
    Object.keys(input).every((key) => key === "agreementAccepted") &&
      input.agreementAccepted === true,
    "请同意用户协议和隐私政策",
  );
  if (!env.WECHAT_APP_ID || !env.WECHAT_APP_SECRET)
    throw new ApiError(503, "WECHAT_NOT_CONFIGURED", "微信登录服务尚未配置");
  const timestamp = now(),
    key =
      "desktop-wechat:" +
      (await sha(request.headers.get("cf-connecting-ip") || "local"));
  const counter = await env.DB.prepare(
    `INSERT INTO auth_attempts(key,window_start,attempts) VALUES(?,?,1)
    ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start>excluded.window_start-60 THEN attempts+1 ELSE 1 END,
    window_start=CASE WHEN window_start>excluded.window_start-60 THEN window_start ELSE excluded.window_start END RETURNING attempts`,
  )
    .bind(key, timestamp)
    .first<{ attempts: number }>();
  if (Number(counter?.attempts) > 10)
    throw new ApiError(429, "LOGIN_RATE_LIMITED", "刷新次数较多，请稍后重试");
  const id = randomToken().slice(0, 32),
    secret = randomToken(),
    nonce = randomToken();
  const expiresAt = timestamp + 300;
  const image = await codeService(env, { id });
  await env.DB.batch([
    env.DB.prepare("DELETE FROM desktop_wechat_logins WHERE expires_at<?").bind(
      timestamp - 3600,
    ),
    env.DB.prepare(
      "INSERT INTO desktop_wechat_logins(id,poll_hash,nonce,verification_code,status,created_at,expires_at) VALUES(?,?,?,'','pending',?,?)",
    ).bind(
      id,
      await sha(secret),
      nonce,
      timestamp,
      expiresAt,
    ),
  ]);
  return {
    id,
    secret,
    expiresAt,
    status: "pending",
    pollInterval: 2000,
    imageUrl: `data:${image.contentType};base64,${image.imageBase64}`,
    envVersion: image.envVersion,
  };
}
export async function scanDesktopLogin(env: Env, id: string) {
  const ticket = await ticketFor(env, id);
  if (inactive(ticket))
    throw new ApiError(410, "LOGIN_CANCELLED", "此次登录已取消");
  await env.DB.prepare(
    "UPDATE desktop_wechat_logins SET status='scanned' WHERE id=? AND status='pending' AND expires_at>?",
  )
    .bind(id, now())
    .run();
  return publicTicket({
    ...ticket,
    status: ticket.status === "pending" ? "scanned" : ticket.status,
  });
}
export async function decideDesktopLogin(
  env: Env,
  tenant: Tenant,
  id: string,
  input: Record<string, unknown>,
) {
  requireValue(
    Object.keys(input).every((key) =>
      // Accept the legacy field during client rollout; it no longer gates login.
      ["approve", "agreementAccepted", "verificationCode"].includes(key),
    ) && typeof input.approve === "boolean",
    "确认参数无效",
  );
  const ticket = await ticketFor(env, id);
  if (inactive(ticket))
    throw new ApiError(410, "LOGIN_CANCELLED", "此次登录已取消");
  if (["approved", "claimed"].includes(ticket.status)) {
    if (ticket.tenant_id !== tenant.id)
      throw new ApiError(
        409,
        "LOGIN_ALREADY_APPROVED",
        "登录码已被其他账号确认，请刷新",
      );
    return publicTicket(ticket);
  }
  if (input.approve)
    requireValue(input.agreementAccepted === true, "请同意用户协议和隐私政策");
  const status = input.approve ? "approved" : "denied";
  const changed = await env.DB.prepare(
    "UPDATE desktop_wechat_logins SET status=?,tenant_id=? WHERE id=? AND status IN ('pending','scanned') AND expires_at>? RETURNING id",
  )
    .bind(status, tenant.id, id, now())
    .first();
  if (!changed)
    throw new ApiError(
      409,
      "LOGIN_STATE_CHANGED",
      "登录状态已变化，请在电脑端刷新",
    );
  return { ...publicTicket(ticket), status };
}
export async function pollDesktopLogin(
  env: Env,
  id: string,
  input: Record<string, unknown>,
) {
  const { ticket, secret } = await prove(env, id, input);
  if (inactive(ticket) || ["pending", "scanned"].includes(ticket.status))
    return publicTicket(ticket);
  const token = await sha(`desktop-wechat:${id}:${secret}:${ticket.nonce}`),
    tokenHash = await sha(token);
  const expiresAt = ticket.session_expires_at || now() + 7 * 86400;
  const rows = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO sessions(token_hash,tenant_id,expires_at)
      SELECT ?,tenant_id,? FROM desktop_wechat_logins WHERE id=? AND poll_hash=? AND status='approved' AND expires_at>?
      ON CONFLICT(token_hash) DO NOTHING`,
    ).bind(tokenHash, expiresAt, id, ticket.poll_hash, now()),
    env.DB.prepare(
      "UPDATE desktop_wechat_logins SET status='claimed',session_hash=?,session_expires_at=?,claimed_at=COALESCE(claimed_at,?) WHERE id=? AND status='approved' AND expires_at>?",
    ).bind(tokenHash, expiresAt, now(), id, now()),
    env.DB.prepare(
      `SELECT d.status,d.tenant_id,s.expires_at FROM desktop_wechat_logins d JOIN sessions s ON s.token_hash=d.session_hash
      WHERE d.id=? AND d.poll_hash=? AND d.status='claimed' AND d.expires_at>? AND s.expires_at>?`,
    ).bind(id, ticket.poll_hash, now(), now()),
  ]);
  const session = rows[2].results[0] as
    { tenant_id: string; expires_at: number } | undefined;
  if (!session)
    throw new ApiError(
      410,
      "LOGIN_CANCELLED",
      "此次登录已取消或退出，请刷新二维码",
    );
  return {
    ...publicTicket(ticket),
    status: "claimed",
    token,
    expiresAt: session.expires_at,
    homeId: session.tenant_id,
  };
}
export async function cancelDesktopLogin(
  env: Env,
  id: string,
  input: Record<string, unknown>,
) {
  const { ticket } = await prove(env, id, input);
  await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM sessions WHERE token_hash IN (SELECT session_hash FROM desktop_wechat_logins WHERE id=? AND poll_hash=?)",
    ).bind(id, ticket.poll_hash),
    env.DB.prepare(
      "UPDATE desktop_wechat_logins SET status='cancelled' WHERE id=? AND poll_hash=?",
    ).bind(id, ticket.poll_hash),
  ]);
  return { status: "cancelled" };
}

export async function denyDesktopLogin(env: Env, id: string) {
  const ticket = await ticketFor(env, id);
  if (["approved", "claimed"].includes(ticket.status))
    throw new ApiError(
      409,
      "LOGIN_ALREADY_APPROVED",
      "登录已确认，请在电脑端退出",
    );
  await env.DB.prepare(
    "UPDATE desktop_wechat_logins SET status='denied' WHERE id=? AND status IN ('pending','scanned') AND expires_at>?",
  )
    .bind(id, now())
    .run();
  return { ...publicTicket(ticket), status: "denied" };
}
