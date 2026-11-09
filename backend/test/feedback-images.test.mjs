import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {Miniflare,convertV4MiniflareOptions,Response as MFResponse} from 'miniflare';
import {cleanupFeedbackImages,feedbackImageRetentionSeconds,feedbackObjectPrefix,nextFeedbackCleanupAt,feedbackCleanupCron} from '../.tmp/node/feedback-images.mjs';
import {cleanupClosedAccounts} from '../.tmp/node/account-security.mjs';
const stamp=()=>Math.floor(Date.now()/1000);
async function setup(t) {
 const objects=new Map(),deletes=[],copies=[],tags=[];let failures=0;
 function provider(request,ResponseType) {
  const key=decodeURIComponent(new URL(request.url).pathname.slice(1));
  if(request.method==='HEAD'){const file=objects.get(key);return new ResponseType(null,{status:file?200:404,headers:file?{'content-length':String(file.size),'content-type':file.mime,'x-cos-meta-upload-id':file.id,etag:'"qa"'}:{}});}
  if(request.method==='PUT'){
   const source=request.headers.get('x-cos-copy-source');const file=objects.get(decodeURIComponent(new URL('https://'+source).pathname.slice(1)));assert(file);
   copies.push(request.headers.get('cache-control'));tags.push({value:request.headers.get('x-cos-tagging'),directive:request.headers.get('x-cos-tagging-directive')});objects.set(key,file);return new ResponseType('<CopyObjectResult/>');
  }
  assert.equal(request.method,'DELETE');deletes.push(key);
  if(key.startsWith('yingji/published/')&&failures>0){failures--;return new ResponseType('temporary failure',{status:503});}
  objects.delete(key);return new ResponseType(null,{status:204});
 }
 const bindings={APP_ENV:'local',COS_BUCKET:'qa-feedback-1234567890',COS_REGION:'ap-shanghai',CDN_BASE_URL:'http://127.0.0.1:8791',COS_SECRET_ID:'local-only',COS_SECRET_KEY:'local-only-feedback-test',LOCAL_UPLOAD_URL:'http://127.0.0.1:8791/__mock_upload'};
 const mf=new Miniflare(convertV4MiniflareOptions({modules:true,scriptPath:'.tmp/index.js',compatibilityDate:'2026-11-09',d1Databases:['DB'],bindings,outboundService:request=>provider(request,MFResponse)}));t.after(()=>mf.dispose());
 const db=await mf.getD1Database('DB');for(const file of(await readdir('migrations')).filter(f=>f.endsWith('.sql')).sort())for(const sql of(await readFile('migrations/'+file,'utf8')).split(/;\n(?=CREATE|PRAGMA)/))if(sql.trim())await db.prepare(sql).run();
 const token='c'.repeat(64),otherToken='b'.repeat(64);
 for(const[id,credential]of[['a',token],['b',otherToken]]){await db.prepare('INSERT INTO tenants(id,plan,home_json,quota_bytes,used_bytes) VALUES(?,?,?,?,?)').bind(id,'basic',JSON.stringify({id,name:'图片验收',memberStatus:1,works:[],covers:[],categories:[],services:[]}),1024,1024).run();await db.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(createHash('sha256').update(credential).digest('hex'),id,stamp()+3600).run();}
 const api=async(path,method='POST',data={},credential=token)=>{const r=await mf.dispatchFetch('https://api.test'+path,{method,headers:{'content-type':'application/json',authorization:'Bearer '+credential},...(method==='GET'?{}:{body:JSON.stringify(data)})});return {status:r.status,data:await r.json()};};
 const row=id=>db.prepare('SELECT * FROM feedback_uploads WHERE id=?').bind(id).first();
 const reserve=async(patch={},legacy=false)=>api(legacy?'/v1/me/uploads':'/v1/me/feedback/images','POST',{name:'qa.png',mime:'image/png',size:1024,requestKey:'feedback-'+randomUUID(),...patch});
 async function upload(legacy=false){const ticket=await reserve({},legacy);assert.equal(ticket.status,201);const id=ticket.data.id;const image=await row(id);objects.set(image.staging_key,{id,mime:'image/png',size:1024});const completed=await api(legacy?`/v1/me/uploads/${id}/complete`:`/v1/me/feedback/images/${id}/complete`);assert.equal(completed.status,200);return id;}
 const feedback=ids=>({requestKey:randomUUID(),content:'图片反馈',imageIds:ids,diagnostics:{appVersion:'qa',environment:'develop',page:'/pages/home/index',device:{},requests:[],errors:[]}});
 const originalFetch=globalThis.fetch;globalThis.fetch=(input,init)=>Promise.resolve(provider(new Request(input,init),Response));t.after(()=>{globalThis.fetch=originalFetch;});
 return {mf,db,api,row,reserve,upload,feedback,objects,deletes,copies,tags,env:{...bindings,DB:db},otherToken,fail:()=>{failures=1;}};
}
test('账号空间已满仍能上传反馈图片，新旧客户端入口均不占额度且不允许用作作品',async t=>{
 const s=await setup(t),before=await s.db.prepare("SELECT used_bytes,reserved_bytes FROM tenants WHERE id='a'").first();
 for(const legacy of [false,true]){const id=await s.upload(legacy);assert.equal((await s.api('/v1/me/feedback','POST',s.feedback([id]))).status,201);assert.equal(await s.db.prepare('SELECT id FROM uploads WHERE id=?').bind(id).first(),null);assert((await s.row(id)).object_key.startsWith(feedbackObjectPrefix+'a/'));const work=await s.api('/v1/me/works','POST',{name:'不能复用反馈图片',mediaIds:[id]});assert.equal(work.status,400);}
 assert.deepEqual(await s.db.prepare("SELECT used_bytes,reserved_bytes FROM tenants WHERE id='a'").first(),before);assert(s.copies.every(value=>value==='private,no-store,max-age=0'));assert(s.tags.every(tag=>tag.value===null));
 assert.equal((await s.reserve({mime:'video/mp4'})).status,400);assert.equal((await s.reserve({size:5*1024**2+1})).status,400);
 const image=await s.upload();assert.equal((await s.api(`/v1/me/feedback/images/${image}/complete`,'POST',{},s.otherToken)).status,404);
});
test('COS生命周期限定反馈专用目录，并设置固定30天',async()=>{
 const config=JSON.parse(await readFile('deploy/feedback-lifecycle.json','utf8'));
 const rule=config.Rules[0];
 assert.equal(rule.Status,'Enabled');assert.equal(rule.Expiration.Days,30);
 assert.equal(feedbackImageRetentionSeconds,rule.Expiration.Days*86400);
 assert.equal(rule.Filter.Prefix,feedbackObjectPrefix);assert.equal(feedbackObjectPrefix,'yingji/published/_feedback/');
});
test('提交后固定到期时间，重复提交不延期，图片不能绑定到第二条反馈',async t=>{
 const s=await setup(t),id=await s.upload(),payload=s.feedback([id]);const temporaryExpiry=(await s.row(id)).expires_at;const result=await s.api('/v1/me/feedback','POST',payload);assert.equal(result.status,201);const image=await s.row(id);assert.equal(image.expires_at,temporaryExpiry-86400+feedbackImageRetentionSeconds);
 assert.equal((await s.api('/v1/me/feedback','POST',payload)).status,200);assert.equal((await s.row(id)).expires_at,image.expires_at);assert.equal((await s.api('/v1/me/feedback','POST',s.feedback([id]))).status,409);
});
test('到期清理两份对象，删除失败可重试，重复及并发清理保持配额不变',async t=>{
 const s=await setup(t),id=await s.upload(),payload=s.feedback([id]);await s.api('/v1/me/feedback','POST',payload);await s.db.prepare('UPDATE feedback_uploads SET expires_at=? WHERE id=?').bind(stamp()-1,id).run();
 s.fail();await cleanupFeedbackImages(s.env);assert.equal((await s.row(id)).status,'expired');assert.equal((await s.row(id)).deleted_at,null);assert.equal((await s.api(`/v1/me/feedback/images/${id}/complete`)).status,410);
 await Promise.all([cleanupFeedbackImages(s.env),cleanupFeedbackImages(s.env)]);const image=await s.row(id);assert(image.deleted_at);assert(!s.objects.has(image.staging_key));assert(!s.objects.has(image.object_key));assert.equal((await s.db.prepare('SELECT count(*) n FROM feedbacks').first()).n,1);
 assert.deepEqual(await s.db.prepare("SELECT used_bytes,reserved_bytes FROM tenants WHERE id='a'").first(),{used_bytes:1024,reserved_bytes:0});
});
test('未提交临时图片在24小时后回收，账号注销提前清理反馈图片',async t=>{
 const s=await setup(t),temporary=await s.upload(),attached=await s.upload();assert(Math.abs((await s.row(temporary)).expires_at-stamp()-86400)<5);
 await s.api('/v1/me/feedback','POST',s.feedback([attached]));await s.db.prepare('UPDATE feedback_uploads SET expires_at=? WHERE id=?').bind(stamp()-1,temporary).run();await cleanupFeedbackImages(s.env);assert((await s.row(temporary)).deleted_at);assert.equal((await s.row(attached)).deleted_at,null);
 await s.db.prepare('INSERT INTO account_security(tenant_id,closure_requested_at,closure_due_at) VALUES(?,?,?)').bind('a',stamp()-10,stamp()-1).run();await cleanupClosedAccounts(s.env);await cleanupFeedbackImages(s.env);assert((await s.row(attached)).deleted_at);assert.equal((await s.db.prepare('SELECT count(*) n FROM feedbacks').first()).n,0);
});
test('反馈绑定失败时整批回滚，图片继续作为临时文件保留，可重试提交',async t=>{
 const s=await setup(t),id=await s.upload(),payload=s.feedback([id]);
 await s.db.prepare("CREATE TRIGGER qa_binding_failure BEFORE UPDATE OF feedback_id ON feedback_uploads WHEN NEW.feedback_id IS NOT NULL BEGIN SELECT RAISE(ABORT,'QA_BINDING_FAILURE'); END").run();
 assert.equal((await s.api('/v1/me/feedback','POST',payload)).status,500);assert.equal((await s.db.prepare('SELECT count(*) n FROM feedbacks').first()).n,0);assert.equal((await s.row(id)).feedback_id,null);
 await s.db.prepare('DROP TRIGGER qa_binding_failure').run();assert.equal((await s.api('/v1/me/feedback','POST',payload)).status,201);
});

test('每天北京时间03:00清理，跨日和启动时间均计算到下一次固定时刻',()=>{
 const next=value=>new Date(nextFeedbackCleanupAt(Date.parse(value)/1000)*1000).toISOString();
 assert.equal(feedbackCleanupCron,'0 19 * * *');
 assert.equal(next('2026-11-09T18:59:59.500Z'),'2026-11-09T19:00:00.000Z');
 assert.equal(next('2026-11-09T19:00:00Z'),'2026-11-10T19:00:00.000Z');
 assert.equal(next('2026-11-09T23:30:00Z'),'2026-11-10T19:00:00.000Z');
 assert.equal(next('2026-12-31T19:00:01Z'),'2027-01-01T19:00:00.000Z');
});
test('15分钟常规任务不清理反馈图片，每日任务才删除到期COS对象',async t=>{
 const s=await setup(t),id=await s.upload();
 await s.api('/v1/me/feedback','POST',s.feedback([id]));
 await s.db.prepare('UPDATE feedback_uploads SET expires_at=? WHERE id=?').bind(stamp()-1,id).run();
 const worker=await s.mf.getWorker();
 await worker.scheduled({cron:'*/15 * * * *'});
 assert.equal((await s.row(id)).deleted_at,null);
 assert(s.objects.has((await s.row(id)).object_key));
 await worker.scheduled({cron:feedbackCleanupCron});
 assert((await s.row(id)).deleted_at);
 assert(!s.objects.has((await s.row(id)).object_key));
});
test('每日清理分页处理所有到期和临时对象，失败项保留到下一次且不阻塞后续页',async t=>{
 const s=await setup(t),original=await s.upload(),image=await s.row(original),expired=[];
 await s.db.prepare('DELETE FROM feedback_uploads WHERE id=?').bind(original).run();s.objects.clear();
 for(let i=0;i<83;i++){
  const id=String(i).padStart(36,'0'),staging=`yingji/staging/a/feedback/${id}.png`,published=`yingji/published/a/feedback/${id}.png`;
  const expires=i<52?stamp()-1:stamp()+86400;
  await s.db.prepare(`INSERT INTO feedback_uploads(id,tenant_id,request_key,original_name,mime,expected_size,staging_key,object_key,status,authorization_expires_at,expires_at,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id,'a',id,image.original_name,image.mime,image.expected_size,staging,published,'complete',stamp()-1,expires,stamp()-10).run();
  s.objects.set(staging,{id,size:1024,mime:'image/png'});s.objects.set(published,{id,size:1024,mime:'image/png'});
  if(i<52)expired.push(id);
 }
 s.fail();await cleanupFeedbackImages(s.env);
 assert.equal((await s.row(expired[0])).deleted_at,null);
 for(const id of expired.slice(1))assert((await s.row(id)).deleted_at);
 assert.equal((await s.db.prepare("SELECT count(*) n FROM feedback_uploads WHERE status='complete' AND staging_deleted_at IS NULL").first()).n,0);
 assert.equal(s.objects.size,32);
 await cleanupFeedbackImages(s.env);
 assert((await s.row(expired[0])).deleted_at);assert.equal(s.objects.size,31);
});

test('上传后延迟提交仍从上传确认起保留30天，重复确认和提交均不延期',async t=>{
 const s=await setup(t),id=await s.upload();
 const publishedAt=stamp()-23*3600;
 await s.db.prepare('UPDATE feedback_uploads SET expires_at=? WHERE id=?').bind(publishedAt+86400,id).run();
 assert.equal((await s.api(`/v1/me/feedback/images/${id}/complete`)).status,200);
 const input=s.feedback([id]);assert.equal((await s.api('/v1/me/feedback','POST',input)).status,201);
 assert.equal((await s.row(id)).expires_at,publishedAt+30*86400);
 assert.equal((await s.api('/v1/me/feedback','POST',input)).status,200);
 assert.equal((await s.row(id)).expires_at,publishedAt+30*86400);
});
