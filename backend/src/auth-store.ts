import { randomToken, sha } from "./crypto";
import { PostgresDatabase } from "./postgres";
import { RedisStore } from "./redis-store";
import { ApiError, now, requireValue } from "./types";

interface Account {
  selected_workspace_id?: string | null;
  id: string;
  status: string;
  auth_version: number;
  published_before_closure: number;
}
interface Session {
  token_hash: string;
  tenant_id: string | null;
  auth_version: number;
  expires_at: number;
  revoked_at: number;
}
export interface AccessTicket {
  tenant_id: string;
  auth_version: number;
  expires_at: number;
}
export interface DesktopTicket {
  id: string;
  poll_hash: string;
  nonce: string;
  status:
    | "pending"
    | "scanned"
    | "approved"
    | "claimed"
    | "denied"
    | "cancelled";
  tenant_id: string | null;
  auth_version: number | null;
  expires_at: number;
  session_expires_at?: number;
}

export async function authenticateSession(
  db: PostgresDatabase,
  tokenHash: string,
) {
  return (
    (
      await db.query<Account>(
        `SELECT t.*,s.workspace_id selected_workspace_id FROM sessions s JOIN tenants t ON t.id=s.tenant_id
    WHERE s.token_hash=$1 AND s.expires_at>$2 AND s.revoked_at=0 AND t.status='active'
    AND ((s.workspace_id IS NULL AND s.auth_version=t.auth_version)
      OR (s.workspace_id IS NOT NULL AND s.workspace_auth_version=t.auth_version))`,
        [tokenHash, now()],
      )
    ).results[0] || null
  );
}

export async function createSession(
  tx: PostgresDatabase,
  tenantId: string,
  tokenHash: string,
  expiresAt: number,
  options: {
    ticketHash?: string;
    ticketExpiresAt?: number;
    authVersion?: number;
    retry?: boolean;
    recoverClosing?: boolean;
    workspaceId?: string;
  } = {},
) {
  if (!tx.inTransaction) throw new Error("SESSION_TRANSACTION_REQUIRED");
  const account = (
    await tx.query<Account>(
      "SELECT id,status,auth_version,published_before_closure FROM tenants WHERE id=$1 FOR UPDATE",
      [tenantId],
    )
  ).results[0];
  if (!account || account.status === "closed")
    throw new ApiError(410, "ACCOUNT_CLOSED", "该账号已注销");
  if (
    options.authVersion !== undefined &&
    account.auth_version !== options.authVersion
  )
    throw new ApiError(
      410,
      "LOGIN_CANCELLED",
      "账号登录状态已变化，请重新登录",
    );
  if (account.status === "closing" && options.recoverClosing) {
    await tx.query(
      "UPDATE tenants SET status='active',closure_requested_at=0,closure_due_at=0,version=version+1 WHERE id=$1",
      [tenantId],
    );
    await tx.query(
      "UPDATE home_settings SET published=$2,content_version=content_version+1,permission_version=permission_version+1 WHERE tenant_id=$1",
      [tenantId, account.published_before_closure],
    );
  } else if (account.status !== "active")
    throw new ApiError(
      410,
      "LOGIN_CANCELLED",
      "账号登录状态已变化，请重新登录",
    );
  const inserted = (
    await tx.query<Session>(
      `INSERT INTO sessions(token_hash,tenant_id,auth_version,expires_at,login_ticket_hash,ticket_expires_at)
    VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(login_ticket_hash) DO NOTHING RETURNING *`,
      [
        tokenHash,
        tenantId,
        account.auth_version,
        expiresAt,
        options.ticketHash || null,
        options.ticketExpiresAt || null,
      ],
    )
  ).results[0];
  if (inserted) {
    if (options.workspaceId)
      // 旧版服务不认识工作台范围，使用隔离的认证版本，避免回滚或滚动部署时降级成个人会话。
      await tx.query("UPDATE sessions SET workspace_id=$2,workspace_auth_version=auth_version,auth_version=-1 WHERE token_hash=$1", [tokenHash, options.workspaceId]);
    return inserted;
  }
  const existing = (
    await tx.query<Session>(
      "SELECT * FROM sessions WHERE login_ticket_hash=$1",
      [options.ticketHash],
    )
  ).results[0];
  if (
    options.retry &&
    existing?.token_hash === tokenHash &&
    existing.tenant_id === tenantId &&
    existing.revoked_at === 0 &&
    existing.auth_version === account.auth_version &&
    existing.expires_at > now()
  )
    return existing;
  throw new ApiError(
    410,
    "LOGIN_CANCELLED",
    "此次登录已使用或退出，请刷新登录码",
  );
}

export async function redeemAccessTicket(
  db: PostgresDatabase,
  state: RedisStore,
  code: string,
) {
  requireValue(/^[a-f0-9]{64}$/.test(code), "登录口令格式不正确");
  const codeHash = await sha(code),
    ticket = await state.consume<AccessTicket>("access-code", codeHash);
  if (!ticket || ticket.expires_at <= now())
    throw new ApiError(401, "INVALID_ACCESS_CODE", "口令无效、已使用或已过期");
  const token = randomToken(),
    expiresAt = now() + 7 * 86400,
    tokenHash = await sha(token);
  try {
    await db.transaction((tx) =>
      createSession(tx, ticket.tenant_id, tokenHash, expiresAt, {
        ticketHash: codeHash,
        ticketExpiresAt: ticket.expires_at,
        authVersion: ticket.auth_version,
      }),
    );
  } catch (error) {
    if (error instanceof ApiError && error.code === "LOGIN_CANCELLED")
      throw new ApiError(
        401,
        "INVALID_ACCESS_CODE",
        "口令无效、已使用或已过期",
      );
    throw error;
  }
  return { token, expiresAt, homeId: ticket.tenant_id };
}

export async function revokeSession(db: PostgresDatabase, tokenHash: string) {
  await db.query(
    "UPDATE sessions SET revoked_at=CASE WHEN revoked_at=0 THEN $2 ELSE revoked_at END WHERE token_hash=$1",
    [tokenHash, now()],
  );
}
export async function cleanupSessions(db: PostgresDatabase) {
  await db.query(
    "DELETE FROM sessions WHERE expires_at<$1 AND COALESCE(ticket_expires_at,0)<$2",
    [now(), now() - 3600],
  );
}

function publicTicket(ticket: DesktopTicket) {
  return {
    id: ticket.id,
    status: ticket.status,
    expiresAt: ticket.expires_at,
    clientName: "片刻留光电脑端",
  };
}
async function withTicket<T>(
  db: PostgresDatabase,
  state: RedisStore,
  id: string,
  operation: (tx: PostgresDatabase, ticket: DesktopTicket) => Promise<T>,
  secret?: string,
) {
  requireValue(/^[a-f0-9]{32}$/.test(id), "登录码无效");
  return db.transaction(async (tx) => {
    // All claim, approve and cancel operations across both APIs use this lock.
    await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
      "desktop-login:" + id,
    ]);
    const ticket = await state.get<DesktopTicket>("desktop-login", id);
    if (!ticket)
      throw new ApiError(
        404,
        "LOGIN_NOT_FOUND",
        "登录码不存在，请在电脑端刷新",
      );
    if (ticket.expires_at <= now())
      throw new ApiError(410, "LOGIN_EXPIRED", "登录码已过期，请在电脑端刷新");
    if (secret !== undefined && ticket.poll_hash !== (await sha(secret)))
      throw new ApiError(403, "LOGIN_PROOF_INVALID", "登录凭证无效");
    return operation(tx, ticket);
  });
}
async function changeTicket(
  state: RedisStore,
  ticket: DesktopTicket,
  next: DesktopTicket,
) {
  if (!(await state.compareAndSet("desktop-login", ticket.id, ticket, next)))
    throw new ApiError(
      409,
      "LOGIN_STATE_CHANGED",
      "登录状态已变化，请在电脑端刷新",
    );
}
export async function createDesktopTicket(state: RedisStore, ip: string) {
  if (
    (await state.rateLimit(["desktop-wechat:" + (await sha(ip))], 60))[0] > 10
  )
    throw new ApiError(429, "LOGIN_RATE_LIMITED", "刷新次数较多，请稍后重试");
  const id = randomToken().slice(0, 32),
    secret = randomToken(),
    expiresAt = now() + 300;
  const ticket: DesktopTicket = {
    id,
    poll_hash: await sha(secret),
    nonce: randomToken(),
    status: "pending",
    tenant_id: null,
    auth_version: null,
    expires_at: expiresAt,
  };
  if (!(await state.putIfAbsent("desktop-login", id, ticket, 300)))
    throw new Error("LOGIN_ID_COLLISION");
  return { id, secret, expiresAt, status: "pending", pollInterval: 2000 };
}
export async function scanDesktopTicket(
  db: PostgresDatabase,
  state: RedisStore,
  id: string,
) {
  return withTicket(db, state, id, async (_tx, ticket) => {
    if (["denied", "cancelled"].includes(ticket.status))
      throw new ApiError(410, "LOGIN_CANCELLED", "此次登录已取消");
    const next = {
      ...ticket,
      status:
        ticket.status === "pending" ? ("scanned" as const) : ticket.status,
    };
    if (next.status !== ticket.status) await changeTicket(state, ticket, next);
    return publicTicket(next);
  });
}
export async function approveDesktopTicket(
  db: PostgresDatabase,
  state: RedisStore,
  id: string,
  tenantId: string,
  approve: boolean,
) {
  return withTicket(db, state, id, async (tx, ticket) => {
    const ticketHash = await sha("desktop:" + id);
    const guard = (
      await tx.query<Session>(
        "SELECT * FROM sessions WHERE login_ticket_hash=$1",
        [ticketHash],
      )
    ).results[0];
    if (guard?.revoked_at)
      throw new ApiError(
        410,
        "LOGIN_CANCELLED",
        "此次登录已取消，请刷新二维码",
      );
    if (["denied", "cancelled"].includes(ticket.status))
      throw new ApiError(410, "LOGIN_CANCELLED", "此次登录已取消");
    if (["approved", "claimed"].includes(ticket.status)) {
      if (ticket.tenant_id !== tenantId)
        throw new ApiError(
          409,
          "LOGIN_ALREADY_APPROVED",
          "登录码已被其他账号确认，请刷新",
        );
      return publicTicket(ticket);
    }
    const account = (
      await tx.query<Account>(
        "SELECT id,auth_version,status FROM tenants WHERE id=$1 FOR UPDATE",
        [tenantId],
      )
    ).results[0];
    if (!account || account.status !== "active")
      throw new ApiError(401, "UNAUTHORIZED", "请重新登录");
    const next: DesktopTicket = {
      ...ticket,
      status: approve ? "approved" : "denied",
      tenant_id: tenantId,
      auth_version: account.auth_version,
    };
    if (!approve)
      await tx.query(
        `INSERT INTO sessions(token_hash,tenant_id,auth_version,expires_at,revoked_at,login_ticket_hash,ticket_expires_at)
      VALUES($1,$2,$3,$4,$5,$6,$4) ON CONFLICT(login_ticket_hash) DO UPDATE SET revoked_at=excluded.revoked_at`,
        [
          await sha("denied:" + id + ":" + ticket.nonce),
          tenantId,
          account.auth_version,
          ticket.expires_at,
          now(),
          ticketHash,
        ],
      );
    await changeTicket(state, ticket, next);
    return publicTicket(next);
  });
}
export async function pollDesktopTicket(
  db: PostgresDatabase,
  state: RedisStore,
  id: string,
  secret: string,
) {
  requireValue(/^[a-f0-9]{64}$/.test(secret), "登录凭证无效");
  return withTicket(
    db,
    state,
    id,
    async (tx, ticket) => {
      if (!["approved", "claimed"].includes(ticket.status))
        return publicTicket(ticket);
      if (!ticket.tenant_id || ticket.auth_version === null)
        throw new ApiError(
          410,
          "LOGIN_CANCELLED",
          "此次登录已取消，请刷新二维码",
        );
      const token = await sha(`desktop-wechat:${id}:${secret}:${ticket.nonce}`);
      const session = await createSession(
        tx,
        ticket.tenant_id,
        await sha(token),
        ticket.session_expires_at || now() + 7 * 86400,
        {
          ticketHash: await sha("desktop:" + id),
          ticketExpiresAt: ticket.expires_at,
          authVersion: ticket.auth_version,
          retry: true,
        },
      );
      const next: DesktopTicket = {
        ...ticket,
        status: "claimed",
        session_expires_at: session.expires_at,
      };
      await changeTicket(state, ticket, next);
      return {
        ...publicTicket(next),
        token,
        expiresAt: session.expires_at,
        homeId: session.tenant_id!,
      };
    },
    secret,
  );
}
export async function cancelDesktopTicket(
  db: PostgresDatabase,
  state: RedisStore,
  id: string,
  secret: string,
) {
  requireValue(/^[a-f0-9]{64}$/.test(secret), "登录凭证无效");
  return withTicket(
    db,
    state,
    id,
    async (tx, ticket) => {
      const token = await sha(`desktop-wechat:${id}:${secret}:${ticket.nonce}`),
        stamp = now();
      // Pending tickets have no account yet. A revoked tombstone still occupies
      // their unique ticket key, preventing an AOF rollback from reopening them.
      await tx.query(
        `INSERT INTO sessions(token_hash,tenant_id,auth_version,expires_at,revoked_at,login_ticket_hash,ticket_expires_at)
      VALUES($1,$2,$3,$4,$5,$6,$4) ON CONFLICT(login_ticket_hash) DO UPDATE SET revoked_at=excluded.revoked_at`,
        [
          await sha(token),
          ticket.tenant_id,
          ticket.auth_version || 0,
          ticket.expires_at,
          stamp,
          await sha("desktop:" + id),
        ],
      );
      await changeTicket(state, ticket, { ...ticket, status: "cancelled" });
      return { status: "cancelled" };
    },
    secret,
  );
}
export async function denyDesktopTicket(
  db: PostgresDatabase,
  state: RedisStore,
  id: string,
) {
  return withTicket(db, state, id, async (tx, ticket) => {
    if (["approved", "claimed"].includes(ticket.status))
      throw new ApiError(
        409,
        "LOGIN_ALREADY_APPROVED",
        "登录已确认，请在电脑端退出",
      );
    if (["denied", "cancelled"].includes(ticket.status))
      return publicTicket(ticket);
    await tx.query(
      `INSERT INTO sessions(token_hash,tenant_id,auth_version,expires_at,revoked_at,login_ticket_hash,ticket_expires_at)
      VALUES($1,NULL,0,$2,$3,$4,$2) ON CONFLICT(login_ticket_hash) DO UPDATE SET revoked_at=excluded.revoked_at`,
      [
        await sha("denied:" + id + ":" + ticket.nonce),
        ticket.expires_at,
        now(),
        await sha("desktop:" + id),
      ],
    );
    const next: DesktopTicket = { ...ticket, status: "denied" };
    await changeTicket(state, ticket, next);
    return publicTicket(next);
  });
}
