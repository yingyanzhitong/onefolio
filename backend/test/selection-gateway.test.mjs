import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeContext,nativeHome} from './native-context.mjs';
import {seedDesktop} from './native-model.mjs';
test('1500张带备注选片通过真实HTTP上限并原子保存，重复提交保持同一结果',async t=>{
 const s=await nativeContext({home:nativeHome});t.after(()=>s.dispose());
 await seedDesktop(s.db,'a','selectPhoto','1',{id:1,name:'1500张选片',status:2,noteSwitch:1});
 const ids=Array.from({length:1500},(_,i)=>i.toString(16).padStart(32,'0'));
 await s.db.query(`INSERT INTO selection_photos(tenant_id,project_id,id,type,metadata)
 SELECT 'a','1',value,0,jsonb_build_object('legacy',jsonb_build_object('id',value,'selectPhotoId',1,'type',0),'fields',jsonb_build_array('id','selectPhotoId','type')) FROM jsonb_array_elements_text($1::jsonb)`,[JSON.stringify(ids)]);
 const key='a'.repeat(32),stamp=Math.floor(Date.now()/1000);
 await s.db.query("INSERT INTO selection_links(tenant_id,project_id,share_key,created_at,expires_at) VALUES('a','1',$1,$2,$3)",[key,stamp,stamp+3600]);
 const notes=Object.fromEntries(ids.map(id=>[id,'请调亮并去掉背景中的杂物'])),input={requestKey:'native-submit-1500',selectedIds:ids,notes};
 assert(Buffer.byteLength(JSON.stringify(input))>100000);
 const response=await s.request('/v1/public/selections/'+key+'/submit',{method:'POST',data:input,token:''});
 assert.equal(response.status,200,await response.clone().text());assert.equal((await response.json()).selectedTotal,1500);
 const repeated=await s.request('/v1/public/selections/'+key+'/submit',{method:'POST',data:input,token:''});assert.equal(repeated.status,200);
 assert.equal(await s.db.prepare('SELECT COUNT(*) n FROM selection_photos WHERE selected=1 AND note=?').bind(notes[ids[0]]).first('n'),1500);
 assert.equal(await s.db.prepare('SELECT COUNT(*) n FROM selection_submissions').first('n'),1);
 const overflow=await s.runtime.dispatchFetch('http://test/v1/public/selections/'+key+'/submit',{method:'POST',headers:{'content-type':'application/json'},body:'x'.repeat(262145)});assert.equal(overflow.status,413);
});
