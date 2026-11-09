import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {wechatLogin} from '../.tmp/node/wechat-auth.mjs';
const appId='wx50a91719f65ddb53', appSecret='fake-wechat-test-secret';
const input={code:'fake-login-code',agreementAccepted:true};
const request=new Request('https://api.test/v1/auth/wechat',{headers:{'cf-connecting-ip':'127.0.0.9'}});
const hash=value=>createHash('sha256').update(value).digest('hex');
async function setup(t){
 const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("ok")}}',compatibilityDate:'2026-11-05',d1Databases:['DB']}));t.after(()=>mf.dispose());
 const db=await mf.getD1Database('DB');for(const file of (await readdir('migrations')).filter(x=>x.endsWith('.sql')).sort())for(const sql of (await readFile('migrations/'+file,'utf8')).split(/;\n(?=CREATE|PRAGMA)/))if(sql.trim())await db.prepare(sql).run();
 const events=[];const env={DB:db,WECHAT_APP_ID:appId,WECHAT_APP_SECRET:appSecret,OBS:{emit:(level,event,fields)=>events.push({level,event,...fields})}};
 return {db,env,events};
}
const success=async()=>Response.json({openid:'fake-openid-1',session_key:'never-return-session-key'});
test('微信首次登录原子创建20GiB基础账号、私有主页与哈希会话，不向前端返回openid或session_key',async t=>{
 const {db,env,events}=await setup(t);
 const result=await wechatLogin(request,env,input,async(url,init)=>{assert.equal(new URL(url).origin,'https://api.weixin.qq.com');assert.equal(new URL(url).searchParams.get('appid'),appId);assert.equal(new URL(url).searchParams.get('secret'),appSecret);assert.equal(init.redirect,'manual');return success()});
 assert.match(result.token,/^[a-f0-9]{64}$/);assert.match(result.homeId,/^wx_[a-f0-9]{64}$/);
 const account=await db.prepare('SELECT * FROM tenants').first();assert.equal(account.id,result.homeId);assert.equal(account.plan,'basic');assert.equal(account.published,0);assert.equal(account.quota_bytes,20*1024**3);assert.equal(JSON.parse(account.home_json).memberStatus,0);
 assert.equal((await db.prepare('SELECT * FROM sessions').first()).token_hash,hash(result.token));
 assert.deepEqual(Object.keys(result).sort(),['expiresAt','homeId','token']);assert(!JSON.stringify(result).includes('fake-openid'));assert(!JSON.stringify(events).includes(appSecret));assert(!JSON.stringify(events).includes('never-return-session-key'));
});
test('同一微信并发首次登录只创建一个账号，后续会话均属于同一工作室',async t=>{
 const {db,env}=await setup(t);const results=await Promise.all(Array.from({length:8},(_,i)=>wechatLogin(request,env,{...input,code:'fake-code-'+i},success)));
 assert.equal(new Set(results.map(r=>r.homeId)).size,1);assert.equal(new Set(results.map(r=>r.token)).size,8);
 for(const table of ['tenants','wechat_accounts'])assert.equal((await db.prepare('SELECT COUNT(*) AS total FROM '+table).first()).total,1);
 assert.equal((await db.prepare('SELECT COUNT(*) AS total FROM sessions').first()).total,8);
});
test('已绑定账号沿用原工作室及数据，不创建多余租户或把其他AppID的openid混用',async t=>{
 const {db,env}=await setup(t);
 await db.prepare('INSERT INTO tenants(id,plan,home_json,quota_bytes) VALUES(?,?,?,?)').bind('existing','advanced','{"name":"保留内容"}',40000).run();
 await db.prepare('INSERT INTO wechat_accounts VALUES(?,?,?)').bind(appId,'fake-openid-1','existing').run();
 const existing=await wechatLogin(request,env,input,success);assert.equal(existing.homeId,'existing');assert.equal((await db.prepare('SELECT COUNT(*) AS total FROM tenants').first()).total,1);assert.equal((await db.prepare('SELECT home_json FROM tenants WHERE id=?').bind('existing').first()).home_json,'{"name":"保留内容"}');
 const other=await wechatLogin(request,{...env,WECHAT_APP_ID:'wx1111111111111111'},input,success);assert.notEqual(other.homeId,'existing');
});
test('缺AppID与缺AppSecret分别给出准确提示，无协议和非法字段不访问微信、不创建账号',async t=>{
 const {db,env}=await setup(t);let called=0;const transport=async()=>{called++;return success()};
 for(const [binding,message] of [['WECHAT_APP_ID','AppID'],['WECHAT_APP_SECRET','AppSecret']])await assert.rejects(wechatLogin(request,{...env,[binding]:''},input,transport),e=>e.status===503&&e.message.includes(message));
 for(const patch of [{agreementAccepted:false},{code:''},{code:1},{extra:'invalid'}])await assert.rejects(wechatLogin(request,env,{...input,...patch},transport),e=>e.status===400);
 assert.equal(called,0);assert.equal((await db.prepare('SELECT COUNT(*) AS total FROM tenants').first()).total,0);
});
test('微信凭证过期、配置错误、非JSON及网络异常不签发会话，不把上游敏感字段返回客户端',async t=>{
 const {db,env}=await setup(t);
 for(const code of [40029,40163])await assert.rejects(wechatLogin(request,env,input,async()=>Response.json({errcode:code,errmsg:appSecret})),e=>e.status===401&&e.code==='WECHAT_CODE_EXPIRED'&&!e.message.includes(appSecret));
 for(const code of [40013,40125])await assert.rejects(wechatLogin(request,env,input,async()=>Response.json({errcode:code})),e=>e.status===503);
 await assert.rejects(wechatLogin(request,env,input,async()=>new Response('not-json')),e=>e.code==='WECHAT_UNAVAILABLE');
 await assert.rejects(wechatLogin(request,env,input,async()=>{throw Error('network')}),e=>e.code==='WECHAT_UNAVAILABLE');
 assert.equal((await db.prepare('SELECT COUNT(*) AS total FROM sessions').first()).total,0);
});
test('数据库后续语句失败时整个注册批次回滚',async t=>{
 const {db,env}=await setup(t);await db.prepare("CREATE TRIGGER reject_test_session BEFORE INSERT ON sessions BEGIN SELECT RAISE(ABORT,'test failure'); END").run();
 await assert.rejects(wechatLogin(request,env,input,success));for(const table of ['tenants','wechat_accounts','sessions'])assert.equal((await db.prepare('SELECT COUNT(*) AS total FROM '+table).first()).total,0);
});
test('微信登录IP限流在调用微信前生效，避免无限兑换和注册',async t=>{
 const {db,env}=await setup(t);await db.prepare('INSERT INTO auth_attempts VALUES(?,?,60)').bind('wechat-ip:'+hash('127.0.0.9'),Math.floor(Date.now()/1000)).run();
 let called=false;await assert.rejects(wechatLogin(request,env,input,async()=>{called=true;return success()}),e=>e.status===429);assert.equal(called,false);
});
