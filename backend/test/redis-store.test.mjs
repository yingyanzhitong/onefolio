import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {randomBytes} from "node:crypto";
import {RedisStore} from "../.tmp/node/redis-store.mjs";

const file = process.env.PG_TEST_CONFIG;
test("Redis真实双实例的原子临时状态与缓存隔离", {skip: !file}, async t => {
  const secret = JSON.parse(await readFile(file,"utf8"));
  const state = new RedisStore({socket:{host:secret.redis_state_host || "127.0.0.1",port:secret.redis_state_port || 16379},password:secret.redis_state},"state");
  const second = new RedisStore({socket:{host:secret.redis_state_host || "127.0.0.1",port:secret.redis_state_port || 16379},password:secret.redis_state},"state");
  const cache = new RedisStore({socket:{host:secret.redis_cache_host || "127.0.0.1",port:secret.redis_cache_port || 16380},password:secret.redis_cache},"cache");
  await Promise.all([state.connect(),second.connect(),cache.connect()]);
  t.after(async()=>Promise.all([state.close(),second.close(),cache.close()]));
  const prefix=`qa-${randomBytes(12).toString("hex")}`;
  await t.test("状态实例AOF与noeviction，缓存实例LRU",async()=>{
    assert.equal((await state.health()).policy,"noeviction");
    assert.equal((await cache.health()).policy,"allkeys-lru");
  });
  await t.test("跨客户端限流原子累加且窗口自动清除",async()=>{
    const results=await Promise.all(Array.from({length:30},(_,i)=>(i%2?state:second).rateLimit([prefix+"rate"],1)));
    assert.deepEqual(results.map(row=>row[0]).sort((a,b)=>a-b),Array.from({length:30},(_,i)=>i+1));
    await new Promise(resolve=>setTimeout(resolve,1100));
    assert.deepEqual(await state.rateLimit([prefix+"rate"],1),[1]);
  });
  await t.test("反馈上传保持滚动窗口，并发拒绝不额外占用次数",async()=>{
    const identity=prefix+"feedback",stamp=Date.now();
    const results=await Promise.all(Array.from({length:20},(_,i)=>(i%2?state:second).slidingLimit(identity,60,5,stamp)));
    assert.equal(results.filter(Boolean).length,5);
    assert.equal(await state.slidingLimit(identity,60,5,stamp+59999),false);
    assert.equal(await state.slidingLimit(identity,60,5,stamp+60001),true);
  });
  await t.test("一次性口令并发只有一个消费者",async()=>{
    assert.equal(await state.putIfAbsent("access-code",prefix,{tenantId:"qa"},10),true);
    assert.equal(await second.putIfAbsent("access-code",prefix,{tenantId:"other"},10),false);
    const values=await Promise.all(Array.from({length:20},(_,i)=>(i%2?state:second).consume("access-code",prefix)));
    assert.equal(values.filter(Boolean).length,1);
    assert.deepEqual(values.find(Boolean),{tenantId:"qa"});
  });
  await t.test("扫码状态CAS保留原TTL，过期后不能恢复",async()=>{
    const original={status:"pending",nonce:"qa"};
    await state.put("desktop-login",prefix,original,1);
    const values=await Promise.all([state.compareAndSet("desktop-login",prefix,original,{status:"approved"}),
      second.compareAndSet("desktop-login",prefix,original,{status:"denied"})]);
    assert.equal(values.filter(Boolean).length,1);
    await new Promise(resolve=>setTimeout(resolve,1100));
    assert.equal(await state.get("desktop-login",prefix),null);
    assert.equal(await state.compareAndSet("desktop-login",prefix,{status:"approved"},{status:"pending"}),false);
  });
  await t.test("缓存与认证存储隔离，删除需要相同内容",async()=>{
    await cache.put("page",prefix,{version:1},10);
    assert.equal(await state.get("page",prefix),null);
    await state.put("feedback-upload",prefix,{id:1},10);
    assert.equal(await state.compareAndDelete("feedback-upload",prefix,{id:2}),false);
    assert.equal(await state.compareAndDelete("feedback-upload",prefix,{id:1}),true);
    await assert.rejects(cache.consume("page",prefix),/REDIS_STATE_REQUIRED/);
  });
});
