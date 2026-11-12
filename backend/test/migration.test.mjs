import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { nativeContext, nativeHome } from "./native-context.mjs";
import {
  importLegacy,
  convertLegacy,
} from "../scripts/import-legacy-postgres.mjs";
import { importTransient } from "../scripts/import-transient.mjs";
import {
  redeemAccessTicket,
  pollDesktopTicket,
} from "../.tmp/node/auth-store.mjs";
const hash = (value) => createHash("sha256").update(value).digest("hex");
test("数据和临时票据保留剩余期限，旧消费记录和二维码退出无法因Redis回退复活", async (t) => {
  const s = await nativeContext({ seed: false });
  t.after(() => s.dispose());
  const stamp = Math.floor(Date.now() / 1000),
    code = "c".repeat(64),
    used = "d".repeat(64);
  const snapshot = {
    audit: { sourceSha256: "a".repeat(64) },
    tables: {
      tenants: [
        {
          id: "a",
          plan: "advanced",
          version: 1,
          published: 1,
          quota_bytes: 1000,
          used_bytes: 0,
          reserved_bytes: 0,
          home_json: JSON.stringify(nativeHome("a")),
        },
      ],
      access_codes: [
        {
          code_hash: hash(code),
          tenant_id: "a",
          expires_at: stamp + 90,
          used_at: null,
        },
        {
          code_hash: hash(used),
          tenant_id: "a",
          expires_at: stamp + 90,
          used_at: stamp - 1,
        },
      ],
      sessions: [],
      desktop_wechat_logins: [
        {
          id: "f".repeat(32),
          poll_hash: hash("b".repeat(64)),
          nonce: "nonce",
          status: "claimed",
          tenant_id: "a",
          session_hash: hash("missing-session"),
          session_expires_at: stamp + 60,
          expires_at: stamp + 90,
        },
      ],
      auth_attempts: [
        { key: "phone:test", window_start: stamp - 200, attempts: 9 },
      ],
    },
  };
  const result = await importLegacy(s.owner, snapshot);
  assert.equal(result.status, "verified");
  assert.equal(result.rows.sessions, 2);
  await importTransient(snapshot, s.redisState, {
    namespace: s.namespace,
    stamp,
  });
  const ticket = await s.state.get("access-code", hash(code));
  assert.equal(ticket.expires_at, stamp + 90);
  const login = await redeemAccessTicket(s.db, s.state, code);
  assert.equal(login.homeId, "a");
  await s.state.put(
    "access-code",
    hash(used),
    { tenant_id: "a", auth_version: 1, expires_at: stamp + 90 },
    90,
  );
  await assert.rejects(
    redeemAccessTicket(s.db, s.state, used),
    (error) => error.status === 401,
  );
  await assert.rejects(
    pollDesktopTicket(s.db, s.state, "f".repeat(32), "b".repeat(64)),
    (error) => error.status === 410,
  );
  assert.equal(await s.state.get("rate", "phone:test"), 9);
  const mixed = structuredClone(snapshot);
  mixed.tables.wechat_accounts = [
    { tenant_id: "a", app_id: "app", open_id: "one" },
    { tenant_id: "a", app_id: "app", open_id: "two" },
  ];
  assert.throws(() => convertLegacy(mixed), /IDENTITY_CONFLICT/);
});
