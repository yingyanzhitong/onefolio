import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {randomBytes} from "node:crypto";
import {Pool} from "pg";
import {PostgresDatabase} from "../.tmp/node/postgres.mjs";
import {migratePostgres} from "../scripts/migrate-postgres.mjs";

const file = process.env.PG_TEST_CONFIG;
test("PostgreSQL真实主从、事务、角色和整数转换", {skip: !file}, async t => {
  const secret = JSON.parse(await readFile(file, "utf8"));
  const schema = `qa_${randomBytes(8).toString("hex")}`;
  const primary = {host:secret.pg_host || "127.0.0.1", port:secret.pg_port || 15432, database: "folio_shadow", user: "folio_admin", password: secret.pg_admin};
  const pool = new Pool({...primary, max: 1});
  await pool.query(`CREATE SCHEMA ${schema}`);
  t.after(async () => {await pool.query(`DROP SCHEMA ${schema} CASCADE`); await pool.end();});
  const config = {...primary, options: `-c search_path=${schema}`};
  const admin = new Pool({...config, max: 1});
  t.after(() => admin.end());
  await migratePostgres(admin);
  await migratePostgres(admin);
  await admin.query(`GRANT USAGE ON SCHEMA ${schema} TO folio_app,folio_read`);
  await admin.query("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA " + schema + " TO folio_app");
  await admin.query("GRANT SELECT ON ALL TABLES IN SCHEMA " + schema + " TO folio_read");
  const db = new PostgresDatabase({primary: {...config, user: "folio_app", password: secret.pg_app},
    replica: {...config, host:secret.pg_replica_host || "127.0.0.1",port:secret.pg_replica_port || 15433, user: "folio_read", password: secret.pg_read}});
  t.after(() => db.close());
  await t.test("业务表、支付订单表和迁移校验和可重复执行", async () => {
    const result = await db.query("SELECT COUNT(*) total FROM information_schema.tables WHERE table_schema=$1", [schema]);
    assert.equal(result.results[0].total, 47);
    assert.equal((await db.query("SELECT COUNT(*) total FROM schema_migrations")).results[0].total, 13);
    const previews = await db.query("SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name='uploads' AND column_name LIKE 'preview_%' ORDER BY column_name", [schema]);
    assert.deepEqual(previews.results.map(row => row.column_name), ["preview_attempted_at", "preview_ready_at"]);
  });
  await t.test("批次按顺序执行且任意失败整体回滚", async () => {
    await assert.rejects(db.batch([
      db.prepare("INSERT INTO tenants(id,plan,quota_bytes) VALUES($1,'basic',1000)").bind("rollback"),
      db.prepare("INSERT INTO tenants(id,plan,quota_bytes) VALUES($1,'basic',-1)").bind("bad"),
    ]));
    assert.equal(await db.prepare("SELECT id FROM tenants WHERE id=$1").bind("rollback").first(), null);
    const [insert, read] = await db.batch([
      db.prepare("INSERT INTO tenants(id,plan,quota_bytes) VALUES('valid','basic',1000)"),
      db.prepare("SELECT id,quota_bytes FROM tenants WHERE id='valid'"),
    ]);
    assert.equal(insert.meta.changes, 1);
    assert.equal(read.meta.changes, 0);
    assert.deepEqual(read.results, [{id: "valid", quota_bytes: 1000}]);
  });
  await t.test("并发配额竞争只允许一个成功并释放连接", async () => {
    const results = await Promise.all(Array.from({length: 8}, () => db.query(
      "UPDATE tenants SET reserved_bytes=reserved_bytes+600 WHERE id='valid' AND used_bytes+reserved_bytes+600<=quota_bytes")));
    assert.equal(results.reduce((total, result) => total + result.meta.changes, 0), 1);
    await assert.rejects(db.transaction(async tx => {await tx.query("UPDATE tenants SET reserved_bytes=0 WHERE id='valid'"); throw new Error("cancel");}), /cancel/);
    assert.equal(await db.prepare("SELECT reserved_bytes FROM tenants WHERE id='valid'").first("reserved_bytes"), 600);
  });
  await t.test("上传预占、冲突重试、确认与回收只记账一次", async () => {
    const insert = `INSERT INTO uploads(id,tenant_id,request_key,original_name,mime,expected_size,staging_key,object_key,expires_at,created_at)
      VALUES($1,'valid','request-1','qa.jpg','image/jpeg',100,$2,$3,2000000000,1) ON CONFLICT(tenant_id,request_key) DO NOTHING`;
    await db.query(insert,["upload-1","staging-1","object-1"]);
    await db.query(insert,["upload-2","staging-2","object-2"]);
    assert.equal(await db.prepare("SELECT reserved_bytes FROM tenants WHERE id='valid'").first("reserved_bytes"),700);
    await db.query("UPDATE uploads SET status='complete' WHERE id='upload-1'");
    await db.query("UPDATE uploads SET status='complete' WHERE id='upload-1'");
    assert.deepEqual((await db.query("SELECT reserved_bytes,used_bytes FROM tenants WHERE id='valid'")).results[0],{reserved_bytes:600,used_bytes:100});
    await assert.rejects(db.query("UPDATE uploads SET status='reserved' WHERE id='upload-1'"),/UPLOAD_ALREADY_CLOSED/);
    await db.query("UPDATE uploads SET released_at=2 WHERE id='upload-1'");
    await db.query("UPDATE uploads SET released_at=2 WHERE id='upload-1'");
    assert.equal(await db.prepare("SELECT used_bytes FROM tenants WHERE id='valid'").first("used_bytes"),0);
    await assert.rejects(db.query("UPDATE uploads SET released_at=NULL WHERE id='upload-1'"),/MEDIA_RELEASE_ALREADY_CLOSED/);
  });
  await t.test("只读账号拒绝写入", async () => {
    const read = new PostgresDatabase({primary: {...config, user: "folio_read", password: secret.pg_read}});
    try {await assert.rejects(read.query("UPDATE tenants SET version=2"), error => error.code === "25006");}
    finally {await read.close();}
  });
  await t.test("敏感主库读取与副本位置栅栏均可用", async () => {
    const value = await db.readReplica(async read => (await read.query("SELECT id FROM tenants WHERE id='valid'")).results[0]);
    assert.equal(value.id, "valid");
    const replay = new Pool({...config, host:secret.pg_replica_host || "127.0.0.1",port:secret.pg_replica_port || 15433});
    try {
      let recovery;
      for (let i=0;i<40;i++) {
        const rows=await replay.query("SELECT pg_is_in_recovery() recovery,(SELECT COUNT(*) FROM tenants) total");
        recovery=rows.rows[0];
        if (Number(recovery.total)===1) break;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      assert.equal(recovery.recovery, true);
      assert.equal(Number(recovery.total), 1);
    } finally {await replay.end();}
  });
  await t.test("BIGINT安全范围检查和JSONB结果", async () => {
    assert.equal(await db.prepare("SELECT 9007199254740991::bigint value").first("value"), Number.MAX_SAFE_INTEGER);
    await assert.rejects(db.query("SELECT 9007199254740992::bigint value"), /PG_INTEGER_OUT_OF_RANGE/);
    assert.deepEqual(await db.prepare("SELECT '{\"ok\":true}'::jsonb value").first("value"), {ok: true});
  });
});
