import test from "node:test";
import assert from "node:assert/strict";
import { nativeContext } from "./native-context.mjs";

const GB = 1024 ** 3;
const payload = (version, extra = {}) => ({
  expectedVersion: version,
  requestKey: `admin_test_${crypto.randomUUID()}`,
  ...extra,
});
async function administrator(t) {
  const s = await nativeContext();
  t.after(() => s.dispose());
  await s.db.query("UPDATE tenants SET role='admin' WHERE id='a'");
  return s;
}
async function list(s) {
  const response = await s.request("/v1/admin/accounts");
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
}
const patch = (s, data) =>
  s.request("/v1/admin/accounts/b", { method: "PATCH", data });

test("管理员接口执行真实身份检查，普通账号无法越权，撤权立即生效", async (t) => {
  const s = await administrator(t);
  assert.equal(
    (await s.request("/v1/admin/accounts", { token: "" })).status,
    401,
  );
  assert.equal(
    (await s.request("/v1/admin/accounts", { tenant: "b" })).status,
    403,
  );
  assert.equal(
    (
      await s.request("/v1/admin/accounts/a", {
        tenant: "b",
        method: "PATCH",
        data: payload(1, { quotaBytes: GB }),
      })
    ).status,
    403,
  );
  assert.equal((await (await s.request("/v1/me")).json()).role, "admin");
  assert.equal(
    (await (await s.request("/v1/me", { tenant: "b" })).json()).role,
    "user",
  );
  const b = (await list(s)).items.find((row) => row.id === "b");
  assert.equal(
    (await patch(s, payload(b.version, { role: "admin", quotaBytes: GB })))
      .status,
    400,
  );
  await s.db.query("UPDATE tenants SET role='user' WHERE id='a'");
  assert.equal((await s.request("/v1/admin/accounts")).status, 403);
  assert.equal(
    (await patch(s, payload(b.version, { quotaBytes: GB }))).status,
    403,
  );
});

test("按注册时间倒序分页，同时间按ID稳定排序，不泄露认证和主页数据", async (t) => {
  const s = await administrator(t);
  await s.db.query("UPDATE tenants SET created_at=1");
  await s.db.query("UPDATE home_settings SET profile=profile||jsonb_build_object('logo',$1::text) WHERE tenant_id='b'", ["https://avatars.example/b.jpg"]);
  await s.db.query(
    "INSERT INTO tenants(id,plan,quota_bytes,created_at) SELECT 'new_'||lpad(n::text,2,'0'),'basic',1024,CASE WHEN n<=2 THEN 50 ELSE n END FROM generate_series(1,22) n",
  );
  const first = await list(s);
  assert.equal(first.total, 24);
  assert.equal(first.items.length, 20);
  assert.deepEqual(
    first.items.slice(0, 2).map((row) => row.id),
    ["new_01", "new_02"],
  );
  assert.equal(first.items[2].id, "new_22");
  assert.equal(first.items[2].avatarUrl, "");
  const second = await (await s.request("/v1/admin/accounts?page=2")).json();
  assert.equal(second.items.length, 4);
  assert.equal(second.items.find(row => row.id === "b").avatarUrl, "https://avatars.example/b.jpg");
  assert.equal(
    new Set([...first.items, ...second.items].map((row) => row.id)).size,
    24,
  );
  for (const row of first.items)
    for (const key of [
      "password_hash",
      "wechat_open_id",
      "phone",
      "home_json",
      "notification_settings",
    ])
      assert(!(key in row));
  assert.equal((await s.request("/v1/admin/accounts?page=-1")).status, 400);
});

test("管理员按名称ID手机号搜索，特殊字符按原文匹配，分页总数使用同一条件", async (t) => {
  const s = await administrator(t);
  await s.db.query("UPDATE home_settings SET profile=profile||jsonb_build_object('name',CASE tenant_id WHEN 'a' THEN 'Alpha Studio' ELSE '摄影_%Studio' END)");
  await s.db.query("UPDATE tenants SET phone=CASE id WHEN 'a' THEN '13800138000' ELSE '13900139000' END");
  const search = async (keyword, page = 1) => {
    const response = await s.request(`/v1/admin/accounts?page=${page}&keyword=${encodeURIComponent(keyword)}`);
    assert.equal(response.status, 200);
    return response.json();
  };
  for (const keyword of ["摄影", "B", "001390", "%", "_"]) {
    const result = await search(keyword);
    assert.equal(result.total, 1);
    assert.deepEqual(result.items.map(row => row.id), ["b"]);
    assert(!("phone" in result.items[0]));
  }
  assert.equal((await search("  studio  ")).total, 2);
  assert.equal((await search("' OR 1=1 --")).total, 0);
  assert.equal((await search("  ")).total, 2);
  await s.db.query("INSERT INTO tenants(id,plan,quota_bytes) VALUES('c','basic',1024)");
  assert.deepEqual((await search("未命名账号")).items.map(row => row.id), ["c"]);
  await s.db.query("INSERT INTO tenants(id,plan,quota_bytes) SELECT 'search_'||lpad(n::text,2,'0'),'basic',1024 FROM generate_series(1,25) n");
  await s.db.query("INSERT INTO home_settings(tenant_id,profile) SELECT id,jsonb_build_object('name','检索项目') FROM tenants WHERE id LIKE 'search_%'");
  const first = await search("检索项目"), second = await search("检索项目", 2);
  assert.equal(first.total, 25); assert.equal(second.total, 25);
  assert.equal(first.items.length, 20); assert.equal(second.items.length, 5);
  assert.equal(new Set([...first.items, ...second.items].map(row => row.id)).size, 25);
  assert.equal((await s.request(`/v1/admin/accounts?keyword=${"a".repeat(101)}`)).status, 400);
  assert.equal((await s.request("/v1/admin/accounts?keyword=139", {tenant:"b"})).status, 403);
});

test("分配四档VIP、会员有效期与独立配额，幂等重试和版本冲突防重复覆盖", async (t) => {
  const s = await administrator(t);
  const expiry = Math.floor(Date.now() / 1000) + 86400;
  for (const [index, plan] of [
    "basic",
    "advanced",
    "professional",
    "team",
  ].entries()) {
    const before = (await list(s)).items.find((row) => row.id === "b");
    const input = payload(before.version, {
      plan,
      expiresAt: expiry,
      quotaBytes: (index + 1) * GB,
    });
    const response = await patch(s, input);
    assert.equal(response.status, 200, await response.clone().text());
    const saved = await response.json();
    assert.equal(saved.account.plan, plan);
    assert.equal(saved.account.memberStatus, index + 1);
    assert.equal(saved.account.membershipActive, true);
    assert.equal(saved.account.expiresAt, expiry);
    assert.equal(saved.account.quotaBytes, (index + 1) * GB);
    const replay = await (await patch(s, input)).json();
    assert.equal(replay.replayed, true);
    assert.deepEqual(replay.account, saved.account);
    assert.equal(
      (await patch(s, { ...input, quotaBytes: 9 * GB })).status,
      409,
    );
    assert.equal(
      (await patch(s, payload(before.version, { quotaBytes: 9 * GB }))).status,
      409,
    );
    const owner = await (await s.request("/v1/me", { tenant: "b" })).json();
    assert.equal(owner.plan, plan);
    assert.equal(owner.quota.totalBytes, (index + 1) * GB);
    assert.equal(owner.home.memberStatus, index + 1);
  }
  assert.equal(
    (await s.db.query("SELECT count(*) count FROM admin_account_changes"))
      .results[0].count,
    4,
  );
});

test("只改配额保留未开通或已过期会员状态，下调配额需覆盖已用和预占", async (t) => {
  const s = await administrator(t);
  for (const status of [0, 5]) {
    await s.db.query(
      "UPDATE tenants SET member_status=$1,membership_expires_at=1,used_bytes=100,reserved_bytes=200 WHERE id='b'",
      [status],
    );
    const b = (await list(s)).items.find((row) => row.id === "b");
    assert.equal(
      (await patch(s, payload(b.version, { quotaBytes: 299 }))).status,
      409,
    );
    const saved = await (
      await patch(s, payload(b.version, { quotaBytes: 300 }))
    ).json();
    assert.equal(saved.account.memberStatus, status);
    assert.equal(saved.account.expiresAt, 1);
    assert.equal(saved.account.membershipActive, false);
  }
  assert.equal(
    (await s.db.query("SELECT count(*) count FROM admin_account_changes"))
      .results[0].count,
    2,
  );
});

test("管理员修改严格校验输入，并发同版本仅一次成功，审计失败整体回滚", async (t) => {
  const s = await administrator(t);
  const before = (await list(s)).items.find((row) => row.id === "b");
  for (const extra of [
    { plan: "invalid" },
    { quotaBytes: -1 },
    { quotaBytes: 1.5 },
    { quotaBytes: Number.MAX_SAFE_INTEGER + 1 },
    { expiresAt: 1 },
    { expiresAt: "tomorrow" },
    { expiresAt: null, role: "admin" },
  ]) {
    assert.equal((await patch(s, payload(before.version, extra))).status, 400);
  }
  const results = await Promise.all([
    patch(s, payload(before.version, { quotaBytes: GB })),
    patch(s, payload(before.version, { quotaBytes: 2 * GB })),
  ]);
  assert.deepEqual(results.map((row) => row.status).sort(), [200, 409]);
  const current = (await list(s)).items.find((row) => row.id === "b");
  await s.owner.query(
    "CREATE FUNCTION fail_admin_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'audit failed'; END $$; CREATE TRIGGER fail_admin_audit BEFORE INSERT ON admin_account_changes FOR EACH ROW EXECUTE FUNCTION fail_admin_audit()",
  );
  assert.equal(
    (
      await patch(
        s,
        payload(current.version, { quotaBytes: 3 * GB, plan: "professional" }),
      )
    ).status,
    500,
  );
  assert.deepEqual(
    (await list(s)).items.find((row) => row.id === "b"),
    current,
  );
  assert.equal(
    (await s.db.query("SELECT count(*) count FROM admin_account_changes"))
      .results[0].count,
    1,
  );
});
