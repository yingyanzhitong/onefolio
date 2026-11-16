import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {nativeContext,nativeHome} from './native-context.mjs';
import {seedHome} from './native-model.mjs';
const hash=value=>createHash('sha256').update(value).digest('hex');
async function setup(t){
 const s=await nativeContext({home:id=>({...nativeHome(id),name:'工作台-'+id,membershipExpiresAt:new Date(Date.now()+365*86400000).toISOString(),phone:'private-'+id,works:[{id:'w',name:'原作品',cover:'https://legacy.example/a.jpg',images:['https://legacy.example/a.jpg'],categoryId:'c',description:''}],categories:[{id:'c',name:'分类',cover:''}],services:[{id:'p',name:'原套餐',cover:'https://legacy.example/p.jpg',amount:99,description:''}]})});
 t.after(()=>s.dispose());
 async function invite(permission='limited'){
  const r=await s.request('/v1/me/collaboration/invitations',{method:'POST',data:{permission}});assert.equal(r.status,201,await r.clone().text());return r.json();
 }
 async function accept(invitation,token=s.tokens.b){return s.request(`/v1/me/collaboration/invitations/${invitation.token}/accept`,{method:'POST',token,data:{}});}
 return {...s,invite,accept};
}
test('邀请只保存令牌散列、7天有效，重复接受幂等且不能自邀或转给第二个账号',async t=>{
 const s=await setup(t),invite=await s.invite('full');
 const stored=await s.db.prepare('SELECT * FROM collaboration_invitations WHERE id=?').bind(invite.id).first();
 assert.equal(stored.token_hash,hash(invite.token));assert(!JSON.stringify(stored).includes(invite.token));
 assert.equal((await s.accept(invite,s.tokens.a)).status,400);
 const first=await s.accept(invite);assert.equal(first.status,200);const session=await first.json();assert.equal(session.homeId,'a');assert.equal(session.actorHomeId,'b');
 assert.equal((await s.accept(invite)).status,200);
 await seedHome(s.db,'c',nativeHome('c'),{plan:'basic',quota_bytes:20*1024**3});
 await s.db.query('INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES($1,$2,$3)',[hash('c'.repeat(64)),'c',Math.floor(Date.now()/1000)+3600]);
 assert.equal((await s.accept(invite,'c'.repeat(64))).status,409);
 assert.equal((await s.db.prepare('SELECT count(*) n FROM collaboration_members').first()).n,1);
 const legacy=await s.db.query('SELECT t.id FROM sessions s JOIN tenants t ON t.id=s.tenant_id WHERE s.token_hash=$1 AND s.auth_version=t.auth_version',[hash(session.token)]);
 assert.equal(legacy.results.length,0,'旧版服务必须拒绝协作会话');
});
test('受限成员可编辑主工作台作品套餐与读取档期，不能改主页、看访客或越权身份',async t=>{
 const s=await setup(t);await s.db.query("UPDATE tenants SET role='admin' WHERE id='a'");
 const invite=await s.invite(),accepted=await(await s.accept(invite)).json(),token=accepted.token;
 const account=await(await s.request('/v1/me',{token})).json();assert.equal(account.home.id,'a');assert.equal(account.workspace.actorId,'b');assert.equal(account.role,'user');assert.equal(account.home.phone,'');
 for(const path of ['/v1/me/services','/v1/me/schedules','/v1/me/work-display'])assert.equal((await s.request(path,{token})).status,200,path);
 assert.equal((await s.request('/v1/me/works/w',{token,method:'PATCH',data:{name:'成员更新的作品'}})).status,200);
 assert.equal((await s.request('/v1/me/services/p',{token,method:'PATCH',data:{name:'成员更新的套餐'}})).status,200);
 assert.equal((await(await s.request('/v1/me')).json()).home.works[0].name,'成员更新的作品');
 assert.equal((await(await s.request('/v1/me',{tenant:'b'})).json()).home.works[0].name,'原作品');
 const reservation=await s.request('/v1/me/schedules',{token,method:'POST',data:{status:'reserved',isPending:1,isSettle:0,startTime:''}});
 assert.equal(reservation.status,200,await reservation.clone().text());const schedule=await reservation.json();
 assert.equal((await s.request('/v1/me/schedules/'+schedule.id,{token,method:'PATCH',data:{remark:'协作档期'}})).status,200);
 assert.equal((await s.request('/v1/me/schedules/'+schedule.id,{token,method:'DELETE'})).status,200);
 for(const path of ['/v1/me/visitors','/v1/me/notifications','/v1/me/storage','/v1/me/collaboration','/v1/me/account/security','/v1/me/payment-orders','/v1/admin/accounts','/v1/desktop/user/getCurrentLogin'])assert.equal((await s.request(path,{token})).status,403,path);
 assert.equal((await s.request('/v1/me/home',{token,method:'PATCH',data:{name:'越权'}})).status,403);
 assert.equal((await s.request('/v1/me/collaboration/invitations',{token,method:'POST',data:{permission:'full'}})).status,403);
});
test('完整业务成员不获得成员管理或主账号身份权限，降权与移除对已有协作会话立即生效',async t=>{
 const s=await setup(t),invite=await s.invite('full'),{token}=await(await s.accept(invite)).json();
 assert.equal((await s.request('/v1/me/home',{token,method:'PATCH',data:{name:'业务资料更新'}})).status,200);
 assert.equal((await s.request('/v1/me/account/security',{token})).status,403);
 assert.equal((await s.request('/v1/me/collaboration/members/a',{token,method:'DELETE'})).status,403);
 assert.equal((await s.request('/v1/me/collaboration/invitations',{token,method:'POST',data:{permission:'limited'}})).status,403);
 assert.equal((await s.request('/v1/me/collaboration/members/b',{method:'PATCH',data:{permission:'limited'}})).status,200);
 assert.equal((await s.request('/v1/me/home',{token,method:'PATCH',data:{name:'不能再改'}})).status,403);
 assert.equal((await s.request('/v1/me/services',{token})).status,200);
 assert.equal((await s.request('/v1/me/collaboration/members/b',{method:'DELETE'})).status,200);
 const revoked=await s.request('/v1/me',{token});assert.equal(revoked.status,403);assert.equal((await revoked.json()).error.code,'WORKSPACE_ACCESS_REVOKED');
 const own=await s.request('/v1/me/collaboration/switch',{token,method:'POST',data:{workspaceId:'b'}});assert.equal(own.status,200);
 assert.equal((await(await s.request('/v1/me',{token:(await own.json()).token})).json()).home.id,'b');
 assert.equal((await s.request('/v1/me',{tenant:'b'})).status,200);
});
test('低等级不能邀请、过期会员不能协作，撤销或过期邀请不能接受，不能切换无权工作台',async t=>{
 const s=await setup(t),invite=await s.invite();
 assert.equal((await s.request('/v1/me/collaboration/invitations/'+invite.id,{method:'DELETE'})).status,200);
 assert.equal((await s.accept(invite)).status,410);
 const old=await s.invite();await s.db.query('UPDATE collaboration_invitations SET expires_at=1 WHERE id=$1',[old.id]);assert.equal((await s.accept(old)).status,410);
 const fresh=await s.invite(),{token}=await(await s.accept(fresh)).json();
 await s.db.query("UPDATE tenants SET plan='basic',member_status=1 WHERE id='a'");
 assert.equal((await s.request('/v1/me/collaboration/invitations',{method:'POST',data:{permission:'full'}})).status,403);
 assert.equal((await s.request('/v1/me',{token})).status,403);
 assert.equal((await s.request('/v1/me/collaboration/workspaces',{token})).status,200);
 assert.equal((await s.request('/v1/me/collaboration/switch',{tenant:'b',method:'POST',data:{workspaceId:'a'}})).status,403);
 assert.equal((await s.request('/v1/me/collaboration/switch',{method:'POST',data:{workspaceId:'b'}})).status,403);
});


test('协作下单校验成员自己的微信身份，并使用正常计价',async t=>{
 const s=await setup(t),invite=await s.invite('full'),{token}=await(await s.accept(invite)).json();
 await s.db.query("UPDATE tenants SET membership_expires_at=$1 WHERE id='a'",[Math.floor(Date.now()/1000)+365*86400]);
 Object.assign(s.env,{WECHAT_APP_ID:'wx-collaboration',WECHAT_APP_SECRET:'test-only',WECHAT_VIRTUAL_OFFER_ID:'test',WECHAT_VIRTUAL_APP_KEY:'test-only-key'});
 await s.db.query("UPDATE tenants SET wechat_app_id='wx-collaboration',wechat_open_id='openid-'||id");
 s.env.WECHAT_FETCH=async url=>{const u=new URL(url);assert.equal(u.pathname,'/sns/jscode2session');return Response.json({openid:u.searchParams.get('js_code')==='member'?'openid-b':'openid-a',session_key:'test-session-key'});};
 const quoteResponse=await s.request('/v1/me/payment-quote?productId=vip_pro_12m',{token});assert.equal(quoteResponse.status,200,await quoteResponse.clone().text());
 const quote=await quoteResponse.json();
 assert(!("testPrice" in quote));assert.equal(quote.totalFen,32900);
 const requestKey='collaboration-order-1234';
 const create=code=>s.request('/v1/me/payment-orders',{token,method:'POST',data:{productId:'vip_pro_12m',requestKey,code,expectedTotalFen:quote.totalFen}});
 assert.equal((await create('owner')).status,403);
 const paid=await create('member');assert.equal(paid.status,201,await paid.clone().text());
 const order=await paid.json();const stored=await s.db.prepare('SELECT tenant_id,openid FROM virtual_payment_orders WHERE id=?').bind(order.order.id).first();
 assert.deepEqual(stored,{tenant_id:'a',openid:'openid-b'});
});
