import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import {
  createDesktopLogin,
  scanDesktopLogin,
  decideDesktopLogin,
  pollDesktopLogin,
  cancelDesktopLogin,
  denyDesktopLogin,
} from "../.tmp/node/desktop-wechat.mjs";
import { createDesktopCodeService } from "../.tmp/node/home-code.mjs";
const hash = (value) => createHash("sha256").update(value).digest("hex");
const request = new Request("https://api.test/v1/auth/desktop-wechat", {
  headers: { "cf-connecting-ip": "127.0.0.10" },
});
const qr = async () => ({
  imageBase64: "iVBORw0KGgo=",
  contentType: "image/png",
  envVersion: "develop",
  path: "pages/desktop-login/index",
});
async function setup(t) {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: 'export default {fetch(){return new Response("ok")}}',
      compatibilityDate: "2026-11-06",
      d1Databases: ["DB"],
    }),
  );
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  for (const file of (await readdir("migrations"))
    .filter((file) => file.endsWith(".sql"))
    .sort())
    for (const sql of (await readFile("migrations/" + file, "utf8")).split(
      /;\n(?=CREATE|PRAGMA)/,
    ))
      if (sql.trim()) await db.prepare(sql).run();
  for (const id of ["a", "b"])
    await db
      .prepare(
        "INSERT INTO tenants(id,plan,home_json,quota_bytes) VALUES(?,?,?,?)",
      )
      .bind(id, "basic", JSON.stringify({ id, name: id, works: [] }), 100000)
      .run();
  return {
    DB: db,
    APP_ENV: "test",
    WECHAT_APP_ID: "wx-test",
    WECHAT_APP_SECRET: "test-private-secret",
  };
}
const create = (env) =>
  createDesktopLogin(request, env, { agreementAccepted: true }, qr);
const approve = (env, ticket, tenant = "a") =>
  decideDesktopLogin(env, { id: tenant }, ticket.id, {
    approve: true,
    agreementAccepted: true,
  });

test("扫码、手机确认、PC领取会话，重复轮询返回同一会话且不复制账号", async (t) => {
  const env = await setup(t),
    ticket = await create(env);
  assert.match(ticket.id, /^[a-f0-9]{32}$/);
  assert.match(ticket.secret, /^[a-f0-9]{64}$/);
  assert.equal(ticket.verificationCode, undefined);
  const scanned = await scanDesktopLogin(env, ticket.id);
  assert.equal(scanned.status, "scanned");
  assert.equal(scanned.verificationCode, undefined);
  const pending = await pollDesktopLogin(env, ticket.id, {
    secret: ticket.secret,
  });
  assert.equal(pending.status, "scanned");
  assert.equal(pending.token, undefined);
  await approve(env, ticket);
  const first = await pollDesktopLogin(env, ticket.id, {
      secret: ticket.secret,
    }),
    again = await pollDesktopLogin(env, ticket.id, { secret: ticket.secret });
  assert.equal(first.homeId, "a");
  assert.equal(first.status, "claimed");
  assert.match(first.token, /^[a-f0-9]{64}$/);
  assert.equal(first.token, again.token);
  assert.equal(
    (await env.DB.prepare("SELECT COUNT(*) n FROM tenants").first()).n,
    2,
  );
  assert.equal(
    (await env.DB.prepare("SELECT COUNT(*) n FROM sessions").first()).n,
    1,
  );
  assert.equal(
    (
      await env.DB.prepare("SELECT tenant_id FROM sessions WHERE token_hash=?")
        .bind(hash(first.token))
        .first()
    ).tenant_id,
    "a",
  );
  const stored = JSON.stringify(
    (await env.DB.prepare("SELECT * FROM desktop_wechat_logins").all()).results,
  );
  assert(!stored.includes(ticket.secret));
  assert(!stored.includes(first.token));
  assert(
    !JSON.stringify(await scanDesktopLogin(env, ticket.id)).includes(
      first.token,
    ),
  );
  await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?")
    .bind(hash(first.token))
    .run();
  await assert.rejects(
    pollDesktopLogin(env, ticket.id, { secret: ticket.secret }),
    (error) => error.status === 410,
  );
});

test("公开扫码信息不能领取会话，协议、账号和过期状态均校验", async (t) => {
  const env = await setup(t),
    ticket = await create(env);
  await assert.rejects(
    pollDesktopLogin(env, ticket.id, { secret: "a".repeat(64) }),
    (error) => error.status === 403,
  );
  for (const input of [
    {
      approve: true,
      agreementAccepted: false,
    },
    { approve: "yes", agreementAccepted: true },
    { approve: true, agreementAccepted: true, tenantId: "b" },
  ])
    await assert.rejects(
      decideDesktopLogin(env, { id: "a" }, ticket.id, input),
      (error) => error.status === 400,
    );
  await approve(env, ticket);
  await approve(env, ticket);
  await assert.rejects(
    approve(env, ticket, "b"),
    (error) => error.status === 409,
  );
  await env.DB.prepare(
    "UPDATE desktop_wechat_logins SET expires_at=0 WHERE id=?",
  )
    .bind(ticket.id)
    .run();
  for (const action of [
    () => pollDesktopLogin(env, ticket.id, { secret: ticket.secret }),
    () => scanDesktopLogin(env, ticket.id),
    () => approve(env, ticket),
  ])
    await assert.rejects(action(), (error) => error.status === 410);
  assert.equal(
    (await env.DB.prepare("SELECT COUNT(*) n FROM sessions").first()).n,
    0,
  );
});

test("手机拒绝、电脑取消和并发取消不遗留可用会话", async (t) => {
  const env = await setup(t),
    denied = await create(env);
  await denyDesktopLogin(env, denied.id);
  assert.equal(
    (await pollDesktopLogin(env, denied.id, { secret: denied.secret })).status,
    "denied",
  );
  await assert.rejects(approve(env, denied), (error) => error.status === 410);
  const ticket = await create(env);
  await approve(env, ticket);
  const results = await Promise.allSettled([
    pollDesktopLogin(env, ticket.id, { secret: ticket.secret }),
    cancelDesktopLogin(env, ticket.id, { secret: ticket.secret }),
  ]);
  assert(results.some((result) => result.status === "fulfilled"));
  assert.equal(
    (await env.DB.prepare("SELECT COUNT(*) n FROM sessions").first()).n,
    0,
  );
  assert.equal(
    (await pollDesktopLogin(env, ticket.id, { secret: ticket.secret })).status,
    "cancelled",
  );
});

test("领取会话事务失败全部回滚，可用同一二维码重试", async (t) => {
  const env = await setup(t),
    ticket = await create(env);
  await approve(env, ticket);
  await env.DB.prepare(
    "CREATE TRIGGER reject_desktop_claim BEFORE UPDATE ON desktop_wechat_logins WHEN NEW.status='claimed' BEGIN SELECT RAISE(ABORT,'TEST_ROLLBACK'); END",
  ).run();
  await assert.rejects(
    pollDesktopLogin(env, ticket.id, { secret: ticket.secret }),
  );
  assert.equal(
    (await env.DB.prepare("SELECT COUNT(*) n FROM sessions").first()).n,
    0,
  );
  assert.equal(
    (
      await env.DB.prepare(
        "SELECT status FROM desktop_wechat_logins WHERE id=?",
      )
        .bind(ticket.id)
        .first()
    ).status,
    "approved",
  );
  await env.DB.prepare("DROP TRIGGER reject_desktop_claim").run();
  assert.equal(
    (await pollDesktopLogin(env, ticket.id, { secret: ticket.secret })).status,
    "claimed",
  );
});

test("二维码创建限流、缺配置与微信取码失败不会签发会话或保存无效请求", async (t) => {
  const env = await setup(t);
  await assert.rejects(
    createDesktopLogin(
      request,
      { ...env, WECHAT_APP_SECRET: "" },
      { agreementAccepted: true },
      qr,
    ),
    (error) => error.status === 503,
  );
  await assert.rejects(
    createDesktopLogin(request, env, { agreementAccepted: false }, qr),
    (error) => error.status === 400,
  );
  await assert.rejects(
    createDesktopLogin(request, env, { agreementAccepted: true }, async () => {
      throw new Error("provider failed");
    }),
  );
  assert.equal(
    (
      await env.DB.prepare(
        "SELECT COUNT(*) n FROM desktop_wechat_logins",
      ).first()
    ).n,
    0,
  );
  for (let index = 0; index < 9; index++) await create(env);
  await assert.rejects(create(env), (error) => error.status === 429);
  assert.equal(
    (await env.DB.prepare("SELECT COUNT(*) n FROM sessions").first()).n,
    0,
  );
});

test("动态登录小程序码使用现有AppID、不限量场景码和正确环境，图片不含PC领取密钥", async () => {
  const requests = [];
  const id = "b".repeat(32);
  const service = createDesktopCodeService(async (url, init) => {
    requests.push({ url: new URL(url), body: JSON.parse(init.body) });
    if (new URL(url).pathname.endsWith("stable_token"))
      return Response.json({
        access_token: "private-provider-token",
        expires_in: 7200,
      });
    return new Response(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1]));
  });
  const result = await service(
    {
      WECHAT_APP_ID: "wx-existing",
      WECHAT_APP_SECRET: "private-secret",
      WECHAT_CODE_ENV: "develop",
    },
    { id },
  );
  assert.equal(requests[1].url.pathname, "/wxa/getwxacodeunlimit");
  assert.deepEqual(requests[1].body, {
    page: "pages/desktop-login/index",
    scene: id,
    width: 430,
    env_version: "develop",
    check_path: false,
  });
  assert(!JSON.stringify(result).includes("private-provider-token"));
  assert(!JSON.stringify(result).includes("private-secret"));
  assert.equal(result.envVersion, "develop");
});

test("已登录微信账号无需确认码即可授权，兼容旧客户端携带的确认码字段", async (t) => {
  const env = await setup(t);
  for (const extra of [{}, { verificationCode: "1234" }]) {
    const ticket = await create(env);
    assert.equal(ticket.verificationCode, undefined);
    const confirmed = await decideDesktopLogin(env, { id: "a" }, ticket.id, {
      approve: true,
      agreementAccepted: true,
      ...extra,
    });
    assert.equal(confirmed.status, "approved");
    const session = await pollDesktopLogin(env, ticket.id, { secret: ticket.secret });
    assert.equal(session.homeId, "a");
    assert.equal(session.status, "claimed");
  }
});
