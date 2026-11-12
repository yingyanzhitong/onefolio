import test from "node:test";
import assert from "node:assert/strict";
import {hashPassword} from "../src/password.ts";
import {nativeContext,hash} from "./native-context.mjs";
import {wechatLogin} from "../.tmp/node/wechat-auth.mjs";
import {loadPortfolio} from "../.tmp/node/portfolio-store.mjs";
const configured=!!process.env.PG_TEST_CONFIG;
test("原生后端入口的鉴权、主页、通知和跨端读取",{skip:!configured},async t=>{
 const s=await nativeContext();t.after(()=>s.dispose());
 await t.test("健康检查与原会话读取主页",async()=>{
  const r=await s.request('/health');assert.equal(r.status,200);assert.equal((await r.json()).database,'postgresql');
  const me=await s.request('/v1/me');assert.equal(me.status,200,await me.text().then(text=>{try{return JSON.parse(text).error?.message}catch{return text}}));
  assert.equal((await s.request('/v1/me',{token:''})).status,401);
 });
 await t.test("Web端入口返回默认地址及服务器配置，匿名读取需要登录",async()=>{
  const path='/v1/me/web-client';
  assert.equal((await s.request(path,{token:''})).status,401);
  assert.deepEqual(await (await s.request(path)).json(),{url:'https://live-raven-d3g1uj3v29f48b29d-1319909213.ap-shanghai.app.tcloudbase.com/'});
  s.env.WEB_APP_URL='https://configured-web.example.com/console/';
  assert.deepEqual(await (await s.request(path)).json(),{url:s.env.WEB_APP_URL});
  delete s.env.WEB_APP_URL;
 });
 await t.test("消息未读和访客事件使用统一表且跨端读取正常",async()=>{
  let r=await s.request('/v1/me/notifications/summary');assert.equal(r.status,200);const first=await r.json();assert.equal(first.unreadCount,1);
  r=await s.request('/v1/public/homes/a/visits',{method:'POST',token:'',data:{visitorId:'f'.repeat(64),requestKey:'visit-native-fixture-1'}});assert.equal(r.status,201);
  const list=await(await s.request('/v1/me/notifications')).json();assert.equal(list.items.length,2);
  r=await s.request('/v1/me/notifications/read',{method:'POST',data:{throughId:list.throughId}});assert.equal((await r.json()).unreadCount,0);
  r=await s.request('/v1/me/visitors');assert.equal(r.status,200);assert.equal((await r.json()).totalVisits,1);
  r=await s.request('/v1/desktop/user/getCurrentLogin');assert.equal(r.status,200);assert.equal((await r.json()).data.homeName,'测试工作室');
 });
 await t.test("密码登录和退出保留数据库撤销标记",async()=>{
  await s.db.prepare("UPDATE tenants SET phone=?,password_hash=? WHERE id='a'").bind('18800001104',hashPassword(' valid-password ')).run();
  const r=await s.request('/v1/auth/password',{method:'POST',token:'',data:{phone:'18800001104',password:' valid-password ',agreementAccepted:true}});assert.equal(r.status,200);
  const login=await r.json();assert.equal((await s.request('/v1/me',{token:login.token})).status,200);
  assert.equal((await s.request('/v1/auth/logout',{method:'POST',token:login.token})).status,200);
  assert.equal((await s.request('/v1/me',{token:login.token})).status,401);
  const session=await s.db.prepare('SELECT revoked_at FROM sessions WHERE token_hash=?').bind(hash(login.token)).first();assert(session.revoked_at>0);
 });
 await t.test("微信注册和邀请奖励在一个事务提交，重复登录不重复奖励",async()=>{
  const expiry=Math.floor(Date.now()/1000)+86400;
  await s.db.prepare("UPDATE tenants SET membership_expires_at=? WHERE id='a'").bind(expiry).run();
  await s.db.prepare("INSERT INTO referral_codes(tenant_id,code) VALUES('a',?)").bind('b'.repeat(24)).run();
  s.env.WECHAT_APP_ID="test-app";s.env.WECHAT_APP_SECRET="test-secret";
  const transport=async()=>Response.json({openid:'native-new-openid'});
  const input={code:'native-wechat-code',agreementAccepted:true,inviteCode:'b'.repeat(24)};
  const login=await wechatLogin(new Request('https://api.test',{headers:{'x-client-ip':'native-unique-wechat'}}),s.env,input,transport);
  const fresh=await loadPortfolio(s.db,login.homeId);assert.equal(JSON.parse(fresh.home_json).memberStatus,1);
  assert.equal(await s.db.prepare('SELECT COUNT(*) total FROM referral_rewards').first('total'),2);
  await wechatLogin(new Request('https://api.test'),s.env,input,transport);
  assert.equal(await s.db.prepare('SELECT COUNT(*) total FROM referral_rewards').first('total'),2);
  const inviter=await s.db.prepare("SELECT membership_expires_at FROM tenants WHERE id='a'").first();assert.equal(inviter.membership_expires_at,expiry+3*86400);
 });
});

test('PC读取在同一快照更新过期的服务器资料，认证版本变化仍拒绝',async t=>{
 const s=await nativeContext();t.after(()=>s.dispose());
 const {loadDesktop}=await import('../.tmp/node/desktop-store.mjs');
 const tenant=await loadPortfolio(s.db,'a');
 await s.db.query("UPDATE tenants SET version=version+1 WHERE id='a'");
 const state=await loadDesktop(s.env,tenant,'userCustomer',{});assert.equal(tenant.version,2);assert.equal(state.home.id,'a');
 await s.db.query("UPDATE tenants SET auth_version=auth_version+1 WHERE id='a'");
 await assert.rejects(loadDesktop(s.env,tenant,'userCustomer',{}),error=>error.status===401);
});
