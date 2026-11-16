import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {nativeContext,nativeHome} from './native-context.mjs';
import {failureTrigger,seedSecurity} from './native-model.mjs';
import {feedbackObjectPrefix} from '../.tmp/node/feedback-images.mjs';
import {cleanupClosedAccounts} from '../.tmp/node/account-security.mjs';
const stamp=()=>Math.floor(Date.now()/1000);
async function setup(t) {
 const objects=new Map(),deletes=[],copies=[],tags=[];
 const context=await nativeContext({configured:true,plan:'basic',quota:1024,home:id=>({...nativeHome(id),memberStatus:1}),transport:async(url,init)=>{
  const request=new Request(url,init),key=decodeURIComponent(new URL(request.url).pathname.slice(1));
  if(request.method==='HEAD'){
   const file=objects.get(key);
   return new Response(null,{status:file?200:404,headers:file?{'content-length':String(file.size),'content-type':file.mime,'x-cos-meta-upload-id':file.id,etag:file.etag || '"qa"'}:{}});
  }
  if(request.method==='PUT'){
   const source=request.headers.get('x-cos-copy-source'),file=objects.get(decodeURIComponent(new URL('https://'+source).pathname.slice(1)));
   assert(file);
   if(objects.has(key)&&request.headers.get('x-cos-forbid-overwrite')==='true')return new Response(null,{status:409});
   copies.push(request.headers.get('cache-control'));tags.push(request.headers.get('x-cos-tagging'));objects.set(key,{...file});return new Response('<CopyObjectResult/>');
  }
  assert.equal(request.method,'DELETE');deletes.push(key);objects.delete(key);return new Response(null,{status:204});
 }});t.after(()=>context.dispose());
 const {db,env}=context;await db.query('UPDATE tenants SET used_bytes=1024');
 const api=async(path,method='POST',data={},credential=context.token)=>{const r=await context.request(path,{method,data:method==='GET'?undefined:data,token:credential});return {status:r.status,data:await r.json()};};
 const row=id=>env.STATE.get('feedback-upload','a:'+id);
 const reserve=(patch={},legacy=false)=>api(legacy?'/v1/me/uploads':'/v1/me/feedback/images','POST',{name:'qa.png',mime:'image/png',size:1024,requestKey:'feedback-'+randomUUID(),...patch});
 async function upload(legacy=false){
  const ticket=await reserve({},legacy);assert.equal(ticket.status,201,JSON.stringify(ticket.data));
  const id=ticket.data.id,image=await row(id);objects.set(image.staging_key,{id,mime:'image/png',size:1024});
  const completed=await api(legacy?`/v1/me/uploads/${id}/complete`:`/v1/me/feedback/images/${id}/complete`);assert.equal(completed.status,200,JSON.stringify(completed.data));return id;
 }
 const feedback=ids=>({requestKey:randomUUID(),content:'图片反馈',imageIds:ids,diagnostics:{appVersion:'qa',environment:'develop',page:'/pages/home/index',device:{},requests:[],errors:[]}});
 return {...context,api,row,reserve,upload,feedback,objects,deletes,copies,tags};
}
test('空间已满仍可上传反馈，新旧入口不占配额且不能用作作品',async t=>{
 const s=await setup(t),before=(await s.db.query("SELECT used_bytes,reserved_bytes FROM tenants WHERE id='a'")).results[0];
 for(const legacy of [false,true]){
  const id=await s.upload(legacy);assert.equal((await s.api('/v1/me/feedback','POST',s.feedback([id]))).status,201);
  assert.equal(await s.db.prepare('SELECT id FROM uploads WHERE id=?').bind(id).first(),null);
  assert((await s.row(id)).object_key.startsWith(feedbackObjectPrefix+'a/'));
  assert.equal((await s.api('/v1/me/works','POST',{name:'不能复用',mediaIds:[id]})).status,400);
 }
 assert.deepEqual((await s.db.query("SELECT used_bytes,reserved_bytes FROM tenants WHERE id='a'")).results[0],before);
 assert(s.copies.every(value=>value==='private,no-store,max-age=0'));assert(s.tags.every(value=>value===null));
 assert.equal((await s.reserve({mime:'video/mp4'})).status,400);assert.equal((await s.reserve({size:5*1024**2+1})).status,400);
 const id=await s.upload();assert.equal((await s.api(`/v1/me/feedback/images/${id}/complete`,'POST',{},s.tokens.b)).status,410);
});
test('生命周期配置覆盖正式反馈30天和临时反馈1天',async()=>{
 const config=JSON.parse(await readFile('deploy/feedback-lifecycle.json','utf8'));
 const published=config.Rules.find(rule=>rule.Filter.Prefix===feedbackObjectPrefix);
 assert.equal(published.Status,'Enabled');assert.equal(published.Expiration.Days,30);
 const staging=config.Rules.find(rule=>rule.Filter.Prefix==='yingji/staging/_feedback/');
 assert.equal(staging.Status,'Enabled');assert.equal(staging.Expiration.Days,1);
});
test('绑定元数据留在单表，重复提交不延长临时TTL，图片不可用于第二条反馈',async t=>{
 const s=await setup(t),id=await s.upload(),input=s.feedback([id]),before=await s.row(id);
 const response=await s.api('/v1/me/feedback','POST',input);assert.equal(response.status,201);
 assert.equal((await s.api('/v1/me/feedback','POST',input)).status,200);assert.equal((await s.row(id)).expires_at,before.expires_at);
 assert.equal((await s.api('/v1/me/feedback','POST',s.feedback([id]))).status,409);
 const saved=await s.db.prepare('SELECT images,status FROM feedbacks').first();assert.equal(saved.images[0].id,id);assert.equal(saved.images[0].etag,'"qa"');assert.equal(saved.status,'submitted');
 await s.state.consume('feedback-upload','a:'+id);
 assert.equal((await s.api(`/v1/me/feedback/images/${id}/complete`)).status,200);
 assert.equal((await s.api('/v1/me/feedback','POST',input)).status,200);
});
test('确认后原临时上传被覆盖不会改变已发布反馈内容',async t=>{
 const s=await setup(t),id=await s.upload(),image=await s.row(id);
 s.objects.set(image.staging_key,{id,size:1024,mime:'image/png',etag:'"changed"'});
 assert.equal((await s.api(`/v1/me/feedback/images/${id}/complete`)).status,200);
 assert.equal(s.objects.get(image.object_key).etag,undefined);assert.equal(s.copies.length,1);
 const old={...image,status:'reserved',lease_token:null,lease_until:null};await s.state.put('feedback-upload','a:'+id,old,3600);
 assert.equal((await s.api(`/v1/me/feedback/images/${id}/complete`)).status,200);
 assert.equal(s.copies.length,1);assert.equal((await s.row(id)).etag,'"qa"');
});
test('临时票据到期拒绝绑定，注销清除反馈记录，COS生命周期承担对象到期回收',async t=>{
 const s=await setup(t),temporary=await s.upload(),attached=await s.upload(),image=await s.row(temporary);
 assert(Math.abs(image.expires_at-stamp()-86400)<5);
 await s.state.put('feedback-upload','a:'+temporary,{...image,expires_at:stamp()-1},10);
 assert.equal((await s.api(`/v1/me/feedback/images/${temporary}/complete`)).status,410);
 assert.equal((await s.api('/v1/me/feedback','POST',s.feedback([temporary]))).status,409);
 assert.equal((await s.api('/v1/me/feedback','POST',s.feedback([attached]))).status,201);
 await seedSecurity(s.db,'a',{closure_requested_at:stamp()-10,closure_due_at:stamp()-1});await cleanupClosedAccounts(s.env);
 assert.equal((await s.db.prepare('SELECT count(*) n FROM feedbacks').first()).n,0);
 assert.equal(s.deletes.length,0);
});
test('反馈保存失败整体回滚，完成图片保留并可重试',async t=>{
 const s=await setup(t),id=await s.upload(),input=s.feedback([id]);
 await failureTrigger(s.db,'qa_binding_failure','feedbacks','INSERT');
 assert.equal((await s.api('/v1/me/feedback','POST',input)).status,500);
 assert.equal((await s.db.prepare('SELECT count(*) n FROM feedbacks').first()).n,0);assert.equal((await s.row(id)).feedback_id,null);
 await s.owner.query('DROP TRIGGER qa_binding_failure ON feedbacks');assert.equal((await s.api('/v1/me/feedback','POST',input)).status,201);
});
test('数据库约束拒绝重用图片和修改已绑定元数据',async t=>{
 const s=await setup(t),id=await s.upload();await s.api('/v1/me/feedback','POST',s.feedback([id]));
 const saved=await s.db.prepare('SELECT * FROM feedbacks').first();
 await assert.rejects(s.db.query("UPDATE feedbacks SET images='[]' WHERE id=$1",[saved.id]),/FEEDBACK_IMAGES_IMMUTABLE/);
 await assert.rejects(s.db.query(`INSERT INTO feedbacks(id,tenant_id,request_key,fingerprint,content,images,diagnostics,account_snapshot,server_snapshot,created_at,updated_at)
 SELECT 'duplicate',tenant_id,'different-request-key',fingerprint,content,images,diagnostics,account_snapshot,server_snapshot,created_at,updated_at FROM feedbacks WHERE id=$1`,[saved.id]),/FEEDBACK_IMAGE_ALREADY_BOUND/);
});
