import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {wechatLogin} from '../.tmp/node/wechat-auth.mjs';
import {claimReferralRewards,recordReferralPurchase,referralInfo} from '../.tmp/node/referrals.mjs';
const stamp=()=>Math.floor(Date.now()/1000), day=86400;
const iso=seconds=>new Date(seconds*1000).toISOString();
const hash=value=>createHash('sha256').update(value).digest('hex');
async function setup(t,{status=2,expiry=stamp()+10*day}={}) {
 const mf=new Miniflare(convertV4MiniflareOptions({modules:true,scriptPath:'.tmp/index.js',compatibilityDate:'2026-11-07',d1Databases:['DB'],bindings:{APP_ENV:'test',COS_BUCKET:'',COS_REGION:'',CDN_BASE_URL:''}}));t.after(()=>mf.dispose());
 const db=await mf.getD1Database('DB');
 for(const file of(await readdir('migrations')).filter(x=>x.endsWith('.sql')).sort())for(const sql of(await readFile('migrations/'+file,'utf8')).split(/;\n(?=CREATE|PRAGMA)/))if(sql.trim())await db.prepare(sql).run();
 const env={DB:db,WECHAT_APP_ID:'wx-test-app',WECHAT_APP_SECRET:'synthetic-secret'};
 const home={id:'inviter',name:'邀请测试',memberStatus:status,...(expiry?{membershipExpiresAt:iso(expiry)}:{}),templateId:2,covers:[],categories:[],works:[],services:[]};
 await db.prepare("INSERT INTO tenants(id,plan,home_json,quota_bytes,published) VALUES('inviter','advanced',?,1024,1)").bind(JSON.stringify(home)).run();
 await db.prepare("INSERT INTO referral_codes VALUES('inviter',?)").bind('a'.repeat(24)).run();
 const tenant=id=>db.prepare('SELECT * FROM tenants WHERE id=?').bind(id).first();
 const login=(openId,inviteCode='a'.repeat(24))=>wechatLogin(new Request('https://api.test/v1/auth/wechat'),env,{code:'synthetic',agreementAccepted:true,...(inviteCode?{inviteCode}:{})},async()=>Response.json({openid:openId}));
 const request=(path,token,method='GET',data)=>mf.dispatchFetch('https://api.test'+path,{method,headers:{authorization:'Bearer '+token,'content-type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});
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
 const s=await setup(t);await s.db.prepare("INSERT INTO tenants(id,plan,home_json,quota_bytes) VALUES('other','basic',?,1024)").bind(JSON.stringify({...s.home,id:'other',memberStatus:1})).run();
 await s.db.prepare("INSERT INTO referral_codes VALUES('other',?)").bind('b'.repeat(24)).run();
 await Promise.all([s.login('competing','a'.repeat(24)),s.login('competing','b'.repeat(24))]);
 assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM referrals').first()).n,1);assert.equal((await s.db.prepare("SELECT COUNT(*) n FROM referral_rewards WHERE kind='registration'").first()).n,1);
});
test('未开通或到期的邀请人先保留奖励，开通后并发领取仅延期一次',async t=>{
 for(const status of [0,5]){
  const s=await setup(t,{status,expiry:stamp()-day});await s.login('pending-'+status);
  let info=await referralInfo(s.env,await s.tenant('inviter'),1);assert.equal(info.pendingDays,3);assert.equal(info.appliedDays,0);
  const expiry=stamp()+30*day;await s.db.prepare("UPDATE tenants SET home_json=json_set(home_json,'$.memberStatus',2,'$.membershipExpiresAt',?) WHERE id='inviter'").bind(iso(expiry)).run();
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
  const s=await setup(t);await s.db.prepare(`INSERT INTO account_security(tenant_id,${field}) VALUES('inviter',1)`).run();await s.login('closed-'+field);
  assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM referrals').first()).n,0);
 }
 const s=await setup(t);const first=await s.login('closed-invitee');await s.db.prepare('INSERT INTO account_security(tenant_id,closed_at) VALUES(?,1)').bind(first.homeId).run();
 await assert.rejects(s.login('closed-invitee'),e=>e.status===410);assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM referral_rewards').first()).n,2);
});
test('登录或发奖语句失败时账号、会话、关系及会员延期整体回滚',async t=>{
 for(const trigger of ["CREATE TRIGGER reject_session BEFORE INSERT ON sessions BEGIN SELECT RAISE(ABORT,'test failure'); END", "CREATE TRIGGER reject_reward BEFORE INSERT ON referral_rewards BEGIN SELECT RAISE(ABORT,'test failure'); END"]){
  const s=await setup(t);await s.db.prepare(trigger).run();await assert.rejects(s.login('rollback'));
  for(const table of ['sessions','wechat_accounts','referrals','referral_rewards'])assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM '+table).first()).n,0);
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
 await s.db.prepare("UPDATE tenants SET published=1,home_json=json_set(home_json,'$.membershipExpiresAt',?) WHERE id=?").bind(iso(stamp()-1),user.homeId).run();
 const account=await(await s.request('/v1/me',user.token)).json();assert.equal(account.home.memberStatus,5);assert.equal(account.capabilities.workImageMaxCount,20);
 const publicHome=await(await s.request('/v1/public/homes/'+user.homeId,'')).json();assert.equal(publicHome.memberStatus,5);assert.equal(publicHome.workListMemberActive,false);
 const templates=await(await s.request('/v1/public/templates','')).json();const paid=templates.find(x=>x.memberLevelLimit===1);
 assert(paid);assert.equal((await s.request('/v1/me/home',user.token,'PATCH',{templateId:paid.id})).status,403);
});
