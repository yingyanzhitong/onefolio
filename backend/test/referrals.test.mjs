import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {nativeContext} from './native-context.mjs';
import {seedHome,inspectTenant,seedSecurity,failureTrigger} from './native-model.mjs';
import {wechatLogin} from '../.tmp/node/wechat-auth.mjs';
import {claimReferralRewards,recordReferralPurchase,referralInfo} from '../.tmp/node/referrals.mjs';
const stamp=()=>Math.floor(Date.now()/1000), day=86400;
const iso=seconds=>new Date(seconds*1000).toISOString();
const hash=value=>createHash('sha256').update(value).digest('hex');
async function setup(t,{status=2,expiry=stamp()+10*day}={}) {
 const context=await nativeContext({seed:false});t.after(()=>context.dispose());const {db}=context,env={...context.env,WECHAT_APP_ID:'wx-test-app',WECHAT_APP_SECRET:'synthetic-secret'};
 const home={id:'inviter',name:'邀请测试',memberStatus:status,...(expiry?{membershipExpiresAt:iso(expiry)}:{}),templateId:2,covers:[],categories:[],works:[],services:[]};
 await seedHome(db,'inviter',home,{plan:'advanced',quota_bytes:1024,published:1});
 await db.prepare("INSERT INTO referral_codes VALUES('inviter',?)").bind('a'.repeat(24)).run();
 const tenant=id=>inspectTenant(db,id);
 const login=(openId,inviteCode='a'.repeat(24))=>wechatLogin(new Request('https://api.test/v1/auth/wechat'),env,{code:'synthetic',agreementAccepted:true,...(inviteCode?{inviteCode}:{})},async()=>Response.json({openid:openId}));
 const request=(path,token,method='GET',data)=>context.dispatchFetch('https://api.test'+path,{method,headers:{authorization:'Bearer '+token,'content-type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});
 return {db,env,home,expiry,tenant,login,request};
}
test('邀请注册在同一事务创建双方3天奖励，邀请人按原等级延期，新用户为基础版',async t=>{
 const s=await setup(t), result=await s.login('new-1'), invitee=await s.tenant(result.homeId), inviter=await s.tenant('inviter');
 assert.equal(invitee.plan,'basic');assert.equal(JSON.parse(invitee.home_json).memberStatus,1);
 assert(Math.abs(Date.parse(JSON.parse(invitee.home_json).membershipExpiresAt)/1000-stamp()-3*day)<3);
 assert.equal(Date.parse(JSON.parse(inviter.home_json).membershipExpiresAt)/1000,s.expiry+3*day);assert.equal(inviter.plan,'advanced');
 const info=await referralInfo(s.env,inviter,1);assert.equal(info.registered,1);assert.equal(info.appliedDays,3);assert.equal(info.pendingDays,0);assert.equal(info.purchased,0);
 assert(!JSON.stringify(info).includes(result.homeId));assert(!JSON.stringify(info).includes('new-1'));
});
test('重复登录及8个并发首次登录只建立一组奖励，伪造奖励字段被拒绝',async t=>{
 const s=await setup(t);const values=await Promise.all(Array.from({length:8},()=>s.login('same-new')));
 assert.equal(new Set(values.map(x=>x.homeId)).size,1);
 await s.login('same-new');assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM referrals').first()).n,1);
 assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM referral_rewards').first()).n,2);
 assert.equal(Date.parse(JSON.parse((await s.tenant('inviter')).home_json).membershipExpiresAt)/1000,s.expiry+3*day);
 await assert.rejects(wechatLogin(new Request('https://api.test'),s.env,{code:'x',agreementAccepted:true,inviteCode:'a'.repeat(24),days:999},async()=>Response.json({openid:'bad'})),e=>e.status===400);
});
test('已有账号不能补绑邀请，无效邀请码不影响登录，自邀不发奖',async t=>{
 const s=await setup(t);const old=await s.login('old','');await s.login('old');
 await s.login('unknown','b'.repeat(24));assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM referrals').first()).n,0);
 await s.db.prepare('INSERT INTO referral_codes VALUES(?,?)').bind(old.homeId,'c'.repeat(24)).run();await s.login('old','c'.repeat(24));
 assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM referral_rewards').first()).n,0);
});
test('竞争的两个邀请归属只保留首次注册一方',async t=>{
 const s=await setup(t);await seedHome(s.db,'other',{...s.home,id:'other',memberStatus:1},{plan:'basic',quota_bytes:1024});
 await s.db.prepare("INSERT INTO referral_codes VALUES('other',?)").bind('b'.repeat(24)).run();
 await Promise.all([s.login('competing','a'.repeat(24)),s.login('competing','b'.repeat(24))]);
 assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM referrals').first()).n,1);assert.equal((await s.db.prepare("SELECT COUNT(*) n FROM referral_rewards WHERE kind='registration'").first()).n,1);
});
test('未开通或到期的邀请人先保留奖励，开通后并发领取仅延期一次',async t=>{
 for(const status of [0,5]){
  const s=await setup(t,{status,expiry:stamp()-day});await s.login('pending-'+status);
  let info=await referralInfo(s.env,await s.tenant('inviter'),1);assert.equal(info.pendingDays,3);assert.equal(info.appliedDays,0);
  const expiry=stamp()+30*day;await seedHome(s.db,'inviter',{...s.home,memberStatus:2,membershipExpiresAt:iso(expiry)});
  await Promise.all(Array.from({length:8},()=>claimReferralRewards(s.env,'inviter')));
  info=await referralInfo(s.env,await s.tenant('inviter'),1);assert.equal(info.appliedDays,3);assert.equal(info.pendingDays,0);assert.equal(Date.parse(info.membership.expiresAt)/1000,expiry+3*day);
 }
});
test('历史无到期日会员保留既有权限和奖励，不擅自改成3天到期',async t=>{
 const s=await setup(t,{expiry:null});await s.login('legacy');const info=await referralInfo(s.env,await s.tenant('inviter'),1);
 assert.equal(info.pendingDays,3);assert.equal(info.membership.active,true);assert.equal(info.membership.expiresAt,'');
});
test('已申请注销或已注销邀请人的链接失效，旧账号再次注册也不重复发奖',async t=>{
 for(const field of ['closure_requested_at','closed_at']){
  const s=await setup(t);await seedSecurity(s.db,'inviter',{[field]:1});await s.login('closed-'+field);
  assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM referrals').first()).n,0);
 }
 const s=await setup(t);const first=await s.login('closed-invitee');await seedSecurity(s.db,first.homeId,{closed_at:1});
 await assert.rejects(s.login('closed-invitee'),e=>e.status===410);assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM referral_rewards').first()).n,2);
});
test('登录或发奖语句失败时账号、会话、关系及会员延期整体回滚',async t=>{
 for(const table of ['sessions','referral_rewards']){
  const s=await setup(t);await failureTrigger(s.db,'reject_test',table);await assert.rejects(s.login('rollback'));
  for(const table of ['sessions','referrals','referral_rewards'])assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM '+table).first()).n,0);
  assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM tenants').first()).n,1);assert.equal(Date.parse(JSON.parse((await s.tenant('inviter')).home_json).membershipExpiresAt)/1000,s.expiry);
 }
});
test('服务端付费结算7/15/30天且订单幂等，HTTP不能伪造支付或领取天数',async t=>{
 const s=await setup(t),user=await s.login('paid');let days=3;
 for(const [months,reward] of [[3,7],[6,15],[12,30]]){
  const order={orderId:'verified-'+months,inviteeId:user.homeId,months};await Promise.all(Array.from({length:4},()=>recordReferralPurchase(s.env,order)));days+=reward;
 }
 const info=await referralInfo(s.env,await s.tenant('inviter'),1);assert.equal(info.appliedDays,days);assert.equal(info.purchased,1);assert.equal(Date.parse(info.membership.expiresAt)/1000,s.expiry+days*day);
 assert.equal((await s.request('/v1/me/referrals',user.token,'POST',{days:999})).status,404);assert.equal((await s.request('/v1/me/referrals/purchase',user.token,'POST',{months:12})).status,404);
 assert.equal((await s.request('/v1/me/referrals','')).status,401);
});
test('奖励统计与明细分页正确，邀请码稳定，账号隔离且分页拒绝非法参数',async t=>{
 const s=await setup(t);for(let i=0;i<21;i++)await s.login('page-'+i);
 const first=await referralInfo(s.env,await s.tenant('inviter'),1),second=await referralInfo(s.env,await s.tenant('inviter'),2);
 assert.equal(first.registered,21);assert.equal(first.total,21);assert.equal(first.records.length,20);assert.equal(second.records.length,1);assert.equal(first.code,second.code);assert(!first.records.some(a=>second.records.some(b=>a.id===b.id)));
 for(const page of [0,-1,1.1,NaN,10001])await assert.rejects(referralInfo(s.env,await s.tenant('inviter'),page),e=>e.status===400);
 const own=await s.login('own-records');const info=await(await s.request('/v1/me/referrals',own.token)).json();assert.equal(info.registered,0);assert.equal(info.records.length,1);assert.equal(info.records[0].kind,'welcome');
});
test('3天会员到期后账号和公开主页显示已过期，付费模板权限失效',async t=>{
 const s=await setup(t),user=await s.login('expires');
 await seedHome(s.db,user.homeId,{...JSON.parse((await s.tenant(user.homeId)).home_json),membershipExpiresAt:iso(stamp()-1)},{published:1});
 const account=await(await s.request('/v1/me',user.token)).json();assert.equal(account.home.memberStatus,5);assert.equal(account.capabilities.workImageMaxCount,20);
 const publicHome=await(await s.request('/v1/public/homes/'+user.homeId,'')).json();assert.equal(publicHome.memberStatus,5);assert.equal(publicHome.workListMemberActive,false);
 const templates=await(await s.request('/v1/public/templates','')).json();const paid=templates.find(x=>x.memberLevelLimit===1);
 assert(paid);assert.equal((await s.request('/v1/me/home',user.token,'PATCH',{templateId:paid.id})).status,403);
});
