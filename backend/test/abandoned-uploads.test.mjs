import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {nativeContext} from "./native-context.mjs";
import {cleanup} from "../.tmp/node/index.mjs";
import {loadPortfolio, writePortfolio} from "../.tmp/node/portfolio-store.mjs";

async function setup(t) {
  const deleted = [];
  let failDelete = false;
  const s = await nativeContext({configured: true, poolMax: 4, transport: async (url, options) => {
    const key = new URL(url).pathname;
    if (options.method === "HEAD") return new Response(null, {headers: {
      "content-length": "100", "content-type": "image/jpeg", etag: '"test-etag"',
      "x-cos-meta-upload-id": key.split("/").at(-1).replace(".jpg", ""),
    }});
    if (options.method === "PUT") return new Response("<CopyObjectResult/>");
    if (options.method === "DELETE") {
      deleted.push(key);
      return new Response(null, {status: failDelete ? 503 : 204});
    }
    throw new Error("Unexpected COS operation");
  }});
  t.after(() => s.dispose());
  async function upload(tenant = "a", old = true) {
    const reserved = await s.request("/v1/me/uploads", {tenant, method: "POST", data: {
      name: "picture.jpg", mime: "image/jpeg", size: 100, requestKey: randomUUID(),
    }});
    assert.equal(reserved.status, 201, await reserved.clone().text());
    const {id} = await reserved.json();
    const response = await s.request(`/v1/me/uploads/${id}/complete`, {tenant, method: "POST"});
    assert.equal(response.status, 200, await response.clone().text());
    const {url} = await response.json();
    if (old) await s.db.query("UPDATE uploads SET created_at=$1,expires_at=$2 WHERE id=$3", [
      Math.floor(Date.now() / 1000) - 90000, Math.floor(Date.now() / 1000) + 86400, id,
    ]);
    return {id, url, path: new URL(url).pathname};
  }
  return {...s, deleted, upload, failDeletion: value => {failDelete = value;}};
}

async function saveWork(s, image) {
  const tenant = await loadPortfolio(s.db, "a");
  const home = JSON.parse(tenant.home_json);
  home.works.push({id: "saved-work", name: "已保存作品", description: "", cover: image.url,
    images: [image.url], categoryId: "", categoryIds: [], published: true});
  await s.db.transaction(db => writePortfolio(db, tenant, home));
}

// Uses isolated PostgreSQL schemas, Redis namespaces, and a simulated COS transport.
test("上传后未保存的文件超过24小时回收，刷新不影响回收且重复执行不重复扣减", async t => {
  const s = await setup(t);
  const abandoned = await s.upload(), recent = await s.upload("a", false), other = await s.upload("b", false);
  await cleanup(s.env);
  assert.deepEqual(s.deleted, [abandoned.path]);
  assert.equal((await s.db.prepare("SELECT used_bytes FROM tenants WHERE id='a'").first()).used_bytes, 100);
  const queue = await s.db.prepare("SELECT reason,deleted_at,attempts FROM media_deletions WHERE upload_id=?").bind(abandoned.id).first();
  assert.equal(queue.reason, "abandoned-upload");
  assert(queue.deleted_at > 0);
  assert.equal(queue.attempts, 1);
  await cleanup(s.env);
  assert.deepEqual(s.deleted, [abandoned.path]);
  for (const item of [recent, other]) {
    assert.equal((await s.db.prepare("SELECT released_at FROM uploads WHERE id=?").bind(item.id).first()).released_at, null);
  }
});

test("保存到作品、主页和业务配置的历史图片保留，旧未引用文件仍能被找到", async t => {
  const s = await setup(t);
  const saved = await s.upload(), cover = await s.upload(), business = await s.upload();
  await saveWork(s, saved);
  const tenant = await loadPortfolio(s.db, "a"), home = JSON.parse(tenant.home_json);
  home.covers = [cover.url];
  await s.db.transaction(db => writePortfolio(db, tenant, home));
  await s.db.query("UPDATE tenants SET business_settings=$1 WHERE id='a'", [JSON.stringify({brandCover: business.url})]);
  const abandoned = await s.upload();
  await cleanup(s.env);
  assert.deepEqual(s.deleted, [abandoned.path]);
  assert.equal((await s.db.prepare("SELECT used_bytes FROM tenants WHERE id='a'").first()).used_bytes, 300);
});

test("COS删除失败进入队列重试，空间只释放一次", async t => {
  const s = await setup(t), image = await s.upload();
  s.failDeletion(true);
  await cleanup(s.env);
  let queue = await s.db.prepare("SELECT deleted_at,attempts FROM media_deletions WHERE upload_id=?").bind(image.id).first();
  assert.equal(queue.deleted_at, null);
  assert.equal(queue.attempts, 1);
  s.failDeletion(false);
  await cleanup(s.env);
  queue = await s.db.prepare("SELECT deleted_at,attempts FROM media_deletions WHERE upload_id=?").bind(image.id).first();
  assert(queue.deleted_at > 0);
  assert.equal(queue.attempts, 2);
  assert.equal((await s.db.prepare("SELECT used_bytes FROM tenants WHERE id='a'").first()).used_bytes, 0);
});

test("扫描候选后用户保存成功，回收事务重新核对引用并保留图片", async t => {
  const s = await setup(t), image = await s.upload();
  const selected = Promise.withResolvers(), resume = Promise.withResolvers();
  const query = s.db.query.bind(s.db);
  s.db.query = async (sql, ...args) => {
    const result = await query(sql, ...args);
    if (sql.startsWith("SELECT u.id,u.tenant_id FROM uploads")) {
      selected.resolve();
      await resume.promise;
    }
    return result;
  };
  const cleaning = cleanup(s.env);
  try {
    await selected.promise;
    await saveWork(s, image);
  } finally {
    resume.resolve();
    await cleaning;
  }
  assert.deepEqual(s.deleted, []);
  assert.equal((await s.db.prepare("SELECT used_bytes FROM tenants WHERE id='a'").first()).used_bytes, 100);
});

test("回收完成后过期编辑页再次保存，拒绝失效图片且事务回滚", async t => {
  const s = await setup(t), image = await s.upload();
  await cleanup(s.env);
  await assert.rejects(saveWork(s, image), error => error.code === "MEDIA_RELEASED" && error.status === 410);
  assert.equal(await s.db.prepare("SELECT COUNT(*) total FROM works WHERE tenant_id='a'").first("total"), 0);
});
