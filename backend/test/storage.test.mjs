import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {nativeContext,nativeHome} from './native-context.mjs';
import {seedHome,inspectTenant,seedSecurity,failureTrigger} from './native-model.mjs';
import {requestStorage,cancelStorage,applyStorage} from '../.tmp/node/storage.mjs';
const G=1024**3;
async function setup(t) {
 const context=await nativeContext({plan:'basic',quota:20*G,home:id=>({...nativeHome(id),name:'扩容测试',memberStatus:1,membershipExpiresAt:new Date(Date.now()+45*86400000).toISOString()})});t.after(()=>context.dispose());
 const {db,env}=context;await db.query('UPDATE tenants SET used_bytes=$1,reserved_bytes=$2',[2*G,G]);
 const tenant=(id='a')=>inspectTenant(db,id);
 const api=async(path,method='GET',data,auth=context.token)=>{const r=await context.request(path,{method,data,token:auth});return {status:r.status,data:await r.json()};};
 return {db,env,tenant,api,owner:context.owner};
}
test('HTTP鉴权、原版四档目录，申请取消不改容量且账号隔离',async t=>{
 const s=await setup(t),before=await s.tenant();
 assert.equal((await s.api('/v1/me/storage','GET',undefined,'')).status,401);
 const info=(await s.api('/v1/me/storage')).data;assert.deepEqual(info.offers.map(x=>[x.additionalGiB,x.monthlyPrice]),[[20,6],[50,14],[100,25],[500,120]]);assert.equal(info.remainingMonths,2);assert.equal(info.quota.availableBytes,17*G);
 for(const data of [{offerId:'40g',requestKey:'invalid-offer-1234'},{offerId:'20g',requestKey:'short'},{offerId:'20g',requestKey:'bad-fields-12345',quota:999}])assert.equal((await s.api('/v1/me/storage/requests','POST',data)).status,400);
 const input={offerId:'50g',requestKey:'http-request-123456'},r=await s.api('/v1/me/storage/requests','POST',input);assert.equal(r.status,200);assert.equal(r.data.status,'pending');assert.deepEqual((await s.api('/v1/me/storage/requests','POST',input)).data,r.data);
 await assert.rejects(cancelStorage(s.env,await s.tenant('b'),r.data.id),e=>e.status===404);
 const url='/v1/me/storage/requests/'+r.data.id;assert.equal((await s.api(url,'DELETE')).data.status,'cancelled');assert.equal((await s.api(url,'DELETE')).status,200);assert.deepEqual(await s.tenant(),before);await assert.rejects(applyStorage(s.env,'a',r.data.id),e=>e.status===400);
});
test('并发申请幂等，不同key只保留一条待处理，拒绝同key更换容量',async t=>{
 const s=await setup(t),tenant=await s.tenant();
 const values=await Promise.all(Array.from({length:8},()=>requestStorage(s.env,tenant,{offerId:'20g',requestKey:'same-request-12345'})));assert.equal(new Set(values.map(x=>x.id)).size,1);
 await assert.rejects(requestStorage(s.env,tenant,{offerId:'50g',requestKey:'same-request-12345'}),e=>e.status===400);await cancelStorage(s.env,tenant,values[0].id);
 const results=await Promise.allSettled(Array.from({length:8},(_,i)=>requestStorage(s.env,tenant,{offerId:'100g',requestKey:'different-key-12345-'+i})));assert.equal(results.filter(x=>x.status==='fulfilled').length,1);for(const x of results.filter(x=>x.status==='rejected'))assert.equal(x.reason.status,409);
});
test('并发开通仅增加一次配额，保留其他字段，两端读到相同扩容容量',async t=>{
 const s=await setup(t),before=await s.tenant(),r=await requestStorage(s.env,before,{offerId:'500g',requestKey:'apply-request-12345'});
 const results=await Promise.allSettled(Array.from({length:8},()=>applyStorage(s.env,'a',r.id)));assert(results.some(x=>x.status==='fulfilled'));
 const after=await s.tenant();assert.equal(after.quota_bytes,520*G);assert.equal(after.version,before.version+1);for(const field of ['home_json','plan','used_bytes','reserved_bytes','published'])assert.equal(after[field],before[field]);
 assert.equal((await applyStorage(s.env,'a',r.id)).status,'applied');assert.equal((await s.tenant()).quota_bytes,520*G);
 const info=(await s.api('/v1/me/storage')).data;assert.equal(info.quota.expansionBytes,500*G);assert.equal(info.quota.availableBytes,517*G);
 const desktop=(await s.api('/v1/desktop/capacity/getCurrentLogin','POST',{})).data.data;assert.equal(desktop.servicePackStorage,500);assert.equal(desktop.baseStorage,20);assert.equal(desktop.usableStorage,520);await assert.rejects(cancelStorage(s.env,after,r.id),e=>e.status===409);
});
test('取消开通竞态保持容量一致；无效会员及注销中账号不可开通',async t=>{
 const s=await setup(t),tenant=await s.tenant(),r=await requestStorage(s.env,tenant,{offerId:'20g',requestKey:'racing-request-12345'});
 await Promise.allSettled([cancelStorage(s.env,tenant,r.id),applyStorage(s.env,'a',r.id)]);const record=await s.db.prepare('SELECT * FROM storage_expansion_requests WHERE id=?').bind(r.id).first();assert.equal((await s.tenant()).quota_bytes,(record.status==='applied'?40:20)*G);
 for(const [status,expiry] of [[0,'2027-12-01'],[5,'2027-12-01'],[6,'2027-12-01'],[1,'2000-01-01']]){await seedHome(s.db,'a',{...JSON.parse(tenant.home_json),memberStatus:status,membershipExpiresAt:expiry});await assert.rejects(requestStorage(s.env,await s.tenant(),{offerId:'20g',requestKey:'inactive-request-12345'}),e=>e.status===403);}
 await seedHome(s.db,'a',tenant.home_json);const next=await requestStorage(s.env,await s.tenant(),{offerId:'20g',requestKey:'closure-request-12345'});await seedSecurity(s.db,'a',{closure_requested_at:Math.floor(Date.now()/1000)});await assert.rejects(applyStorage(s.env,'a',next.id),e=>e.status===404);
});
test('申请状态写入失败时配额事务回滚；待处理期间会员到期则拒绝开通',async t=>{
 const s=await setup(t),before=await s.tenant(),r=await requestStorage(s.env,before,{offerId:'50g',requestKey:'rollback-request-12345'});
 await failureTrigger(s.db,'qa_storage_failure','storage_expansion_requests','UPDATE','QA_STORAGE_FAILURE',"NEW.status='applied'");
 await assert.rejects(applyStorage(s.env,'a',r.id));assert.deepEqual(await s.tenant(),before);assert.equal((await s.db.prepare('SELECT status FROM storage_expansion_requests WHERE id=?').bind(r.id).first()).status,'pending');
 await s.owner.query('DROP TRIGGER qa_storage_failure ON storage_expansion_requests');
 await seedHome(s.db,'a',{...JSON.parse(before.home_json),membershipExpiresAt:'2000-01-01'});
 await assert.rejects(applyStorage(s.env,'a',r.id),e=>e.status===400);assert.equal((await s.tenant()).quota_bytes,before.quota_bytes);
});

test('历史365天有效期按12个自然月估算，两年按24个月估算',async t=>{
 const s=await setup(t),before=await s.tenant(),home=JSON.parse(before.home_json);
 for(const [months,expected] of [[12,12],[24,24]]){
  const expiry=new Date(Date.now()+months/12*365*86400000);
  const value={...home,membershipExpiresAt:expiry.toISOString()};
  await seedHome(s.db,'a',value);
  const result=await s.api('/v1/me/storage');assert.equal(result.status,200);assert.equal(result.data.remainingMonths,expected);
  assert.equal(result.data.offers[0].monthlyPrice*result.data.remainingMonths,6*expected);
 }
});
