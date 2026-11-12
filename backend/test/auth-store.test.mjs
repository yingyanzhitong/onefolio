import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {randomBytes,createHash} from "node:crypto";
import {Pool} from "pg";
import {PostgresDatabase} from "../.tmp/node/postgres.mjs";
import {RedisStore} from "../.tmp/node/redis-store.mjs";
import {authenticateSession,redeemAccessTicket,createDesktopTicket,approveDesktopTicket,pollDesktopTicket,cancelDesktopTicket,revokeSession} from "../.tmp/node/auth-store.mjs";
import {migratePostgres} from "../scripts/migrate-postgres.mjs";
const sha=value=>createHash("sha256").update(value).digest("hex");
const file=process.env.PG_TEST_CONFIG;
test("持久会话与Redis恢复后的防重放",{skip:!file},async t=>{
 const secret=JSON.parse(await readFile(file,"utf8")),schema=`auth_${randomBytes(8).toString("hex")}`;
 const config={host:secret.pg_host || "127.0.0.1",port:secret.pg_port || 15432,database:"folio_shadow",user:"folio_admin",password:secret.pg_admin,max:2};
 const admin=new Pool(config);await admin.query(`CREATE SCHEMA ${schema}`);
 const pool=new Pool({...config,options:`-c search_path=${schema}`});await migratePostgres(pool);
 const db=new PostgresDatabase({primary:{...config,options:`-c search_path=${schema}`}});
 const second=new PostgresDatabase({primary:{...config,options:`-c search_path=${schema}`}});
 const state=new RedisStore({socket:{host:secret.redis_state_host || "127.0.0.1",port:secret.redis_state_port || 16379},password:secret.redis_state},"state");await state.connect();
 t.after(async()=>{await state.close();await db.close();await second.close();await pool.end();await admin.query(`DROP SCHEMA ${schema} CASCADE`);await admin.end();});
 await db.query("INSERT INTO tenants(id,plan,quota_bytes) VALUES('auth','basic',1000)");
 const expiresAt=Math.floor(Date.now()/1000)+300;
 await t.test("口令并发消费和恢复旧Redis记录均不能重复登录",async()=>{
  const code=randomBytes(32).toString("hex"),ticket={tenant_id:"auth",auth_version:1,expires_at:expiresAt};
  await state.put("access-code",sha(code),ticket,300);
  const results=await Promise.allSettled([redeemAccessTicket(db,state,code),redeemAccessTicket(second,state,code)]);
  assert.equal(results.filter(row=>row.status==="fulfilled").length,1);
  const success=results.find(row=>row.status==="fulfilled").value;
  assert.equal((await authenticateSession(db,sha(success.token))).id,"auth");
  await state.put("access-code",sha(code),ticket,300);
  await assert.rejects(redeemAccessTicket(db,state,code),error=>error.code==="INVALID_ACCESS_CODE");
 });
 await t.test("扫码并发领取和网络重试返回同一会话",async()=>{
  const ticket=await createDesktopTicket(state,randomBytes(16).toString("hex"));
  await approveDesktopTicket(db,state,ticket.id,"auth",true);
  const before=await state.get("desktop-login",ticket.id);
  const results=await Promise.all([pollDesktopTicket(db,state,ticket.id,ticket.secret),pollDesktopTicket(second,state,ticket.id,ticket.secret)]);
  assert.equal(results[0].token,results[1].token);
  assert.equal(results[0].expiresAt,results[1].expiresAt);
  await assert.rejects(pollDesktopTicket(db,state,ticket.id,randomBytes(32).toString("hex")),error=>error.code==="LOGIN_PROOF_INVALID");
  await state.put("desktop-login",ticket.id,{...before,nonce:randomBytes(32).toString("hex")},300);
  await assert.rejects(pollDesktopTicket(db,state,ticket.id,ticket.secret),error=>error.code==="LOGIN_CANCELLED");
  await state.put("desktop-login",ticket.id,before,300);
  await revokeSession(db,sha(results[0].token));
  assert.equal(await authenticateSession(db,sha(results[0].token)),null);
  await assert.rejects(pollDesktopTicket(db,state,ticket.id,ticket.secret),error=>error.code==="LOGIN_CANCELLED");
 });
 await t.test("确认前取消的票据在Redis恢复后仍失效",async()=>{
  const ticket=await createDesktopTicket(state,randomBytes(16).toString("hex")),before=await state.get("desktop-login",ticket.id);
  await cancelDesktopTicket(db,state,ticket.id,ticket.secret);
  const row=await db.prepare("SELECT tenant_id,revoked_at FROM sessions WHERE login_ticket_hash=$1").bind(sha("desktop:"+ticket.id)).first();
  assert.equal(row.tenant_id,null);assert(row.revoked_at>0);
  await state.put("desktop-login",ticket.id,before,300);
  await assert.rejects(approveDesktopTicket(db,state,ticket.id,"auth",true),error=>error.code==="LOGIN_CANCELLED");
 });
 await t.test("拒绝登录后恢复旧Redis快照仍不能领取",async()=>{
  const ticket=await createDesktopTicket(state,randomBytes(16).toString("hex")),before=await state.get("desktop-login",ticket.id);
  await approveDesktopTicket(db,state,ticket.id,"auth",false);
  await state.put("desktop-login",ticket.id,before,300);
  await assert.rejects(approveDesktopTicket(db,state,ticket.id,"auth",true),error=>error.code==="LOGIN_CANCELLED");
 });
 await t.test("改密认证版本阻断已确认的旧票据",async()=>{
  const ticket=await createDesktopTicket(state,randomBytes(16).toString("hex"));await approveDesktopTicket(db,state,ticket.id,"auth",true);
  await db.query("UPDATE tenants SET auth_version=auth_version+1 WHERE id='auth'");
  await assert.rejects(pollDesktopTicket(db,state,ticket.id,ticket.secret),error=>error.code==="LOGIN_CANCELLED");
 });
});
