import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {requestStorage,cancelStorage,applyStorage} from '../.tmp/node/storage.mjs';
const G=1024**3;
async function setup(t) {
 const mf=new Miniflare(convertV4MiniflareOptions({modules:true,scriptPath:'.tmp/index.js',compatibilityDate:'2026-11-07',d1Databases:['DB'],bindings:{APP_ENV:'test',COS_BUCKET:'',COS_REGION:'',CDN_BASE_URL:''}}));t.after(()=>mf.dispose());
 const db=await mf.getD1Database('DB');
 for(const file of(await readdir('migrations')).filter(x=>x.endsWith('.sql')).sort())for(const sql of(await readFile('migrations/'+file,'utf8')).split(/;\n(?=CREATE|PRAGMA)/))if(sql.trim())await db.prepare(sql).run();
 for(const id of ['a','b'])await db.prepare('INSERT INTO tenants(id,plan,home_json,quota_bytes,used_bytes,reserved_bytes) VALUES(?,?,?,?,?,?)').bind(id,'basic',JSON.stringify({id,name:'扩容测试',memberStatus:1,membershipExpiresAt:new Date(Date.now()+45*86400000).toISOString(),covers:[],categories:[],works:[],services:[]}),20*G,2*G,G).run();
 const token='f'.repeat(64);await db.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(createHash('sha256').update(token).digest('hex'),'a',Math.floor(Date.now()/1000)+3600).run();
 const tenant=(id='a')=>db.prepare('SELECT * FROM tenants WHERE id=?').bind(id).first();
 const api=async(path,method='GET',data,auth=token)=>{const r=await mf.dispatchFetch('https://test'+path,{method,headers:{'content-type':'application/json',...(auth?{authorization:'Bearer '+auth}:{})},...(data?{body:JSON.stringify(data)}:{})});return {status:r.status,data:await r.json()};};
 return {db,env:{DB:db},tenant,api};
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
 for(const [status,expiry] of [[0,'2027-12-01'],[5,'2027-12-01'],[6,'2027-12-01'],[1,'2000-01-01']]){await s.db.prepare('UPDATE tenants SET home_json=? WHERE id=?').bind(JSON.stringify({...JSON.parse(tenant.home_json),memberStatus:status,membershipExpiresAt:expiry}),'a').run();await assert.rejects(requestStorage(s.env,await s.tenant(),{offerId:'20g',requestKey:'inactive-request-12345'}),e=>e.status===403);}
 await s.db.prepare('UPDATE tenants SET home_json=? WHERE id=?').bind(tenant.home_json,'a').run();const next=await requestStorage(s.env,await s.tenant(),{offerId:'20g',requestKey:'closure-request-12345'});await s.db.prepare('INSERT INTO account_security(tenant_id,closure_requested_at) VALUES(?,?)').bind('a',Math.floor(Date.now()/1000)).run();await assert.rejects(applyStorage(s.env,'a',next.id),e=>e.status===404);
});
test('申请状态写入失败时配额事务回滚；待处理期间会员到期则拒绝开通',async t=>{
 const s=await setup(t),before=await s.tenant(),r=await requestStorage(s.env,before,{offerId:'50g',requestKey:'rollback-request-12345'});
 await s.db.prepare("CREATE TRIGGER qa_storage_failure BEFORE UPDATE ON storage_expansion_requests WHEN NEW.status='applied' BEGIN SELECT RAISE(ABORT,'QA_STORAGE_FAILURE'); END").run();
 await assert.rejects(applyStorage(s.env,'a',r.id));assert.deepEqual(await s.tenant(),before);assert.equal((await s.db.prepare('SELECT status FROM storage_expansion_requests WHERE id=?').bind(r.id).first()).status,'pending');
 await s.db.prepare('DROP TRIGGER qa_storage_failure').run();
 await s.db.prepare('UPDATE tenants SET home_json=? WHERE id=?').bind(JSON.stringify({...JSON.parse(before.home_json),membershipExpiresAt:'2000-01-01'}),'a').run();
 await assert.rejects(applyStorage(s.env,'a',r.id),e=>e.status===400);assert.equal((await s.tenant()).quota_bytes,before.quota_bytes);
});
