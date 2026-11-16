import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {nativeContext,nativeHome} from './native-context.mjs';
import {seedHome} from './native-model.mjs';
import {diagnosticHistory,recordRequest,recordRuntimeError,setDiagnosticAccount} from '../../src/services/diagnostics.ts';

const diagnostic=()=>({appVersion:'qa',environment:'develop',page:'/pages/home/index',device:{model:'QA',system:'QA OS'},requests:[{time:Date.now(),method:'GET',path:'/v1/me',status:500,durationMs:20,requestId:'a'.repeat(32)}],errors:[]});
async function setup(t) {
 const context=await nativeContext({plan:'basic',home:id=>({...nativeHome(id),name:'反馈测试',memberStatus:0})});t.after(()=>context.dispose());
 const {db,env}=context,home=nativeHome('a');home.name='反馈测试';
 async function api(data,auth=context.token) {const r=await context.request('/v1/me/feedback',{method:'POST',token:auth,data});return {status:r.status,data:await r.json()};}
 async function image(tenant='a',mime='image/png',status='complete',size=1024){const id=randomUUID();
 const value={id,tenant_id:tenant,request_key:id,original_name:'image.png',mime,expected_size:size,staging_key:`yingji/staging/_feedback/${tenant}/${id}.png`,object_key:`yingji/published/_feedback/${tenant}/${id}.png`,status,authorization_expires_at:9999999999,expires_at:9999999999,created_at:1,etag:'"qa"',feedback_id:null,lease_token:null,lease_until:null};
 await env.STATE.put('feedback-upload',tenant+':'+id,value,86400);return id;}
 return {db,env,api,image,home,mf:context.runtime,payload:(patch={})=>({requestKey:'feedback-request-12345',content:'页面异常，请帮助查看',imageIds:[],diagnostics:diagnostic(),...patch})};
}
test('反馈鉴权、非会员提交、服务端账号归属及诊断字段白名单',async t=>{
 const s=await setup(t),payload=s.payload();assert.equal((await s.api(payload,'')).status,401);
 const response=await s.api(payload);assert.equal(response.status,201);assert.match(response.data.id,/^[a-f0-9]{24}$/);
 const saved=await s.db.prepare('SELECT * FROM feedbacks WHERE id=?').bind(response.data.id).first();assert.equal(saved.tenant_id,'a');assert.equal(saved.account_snapshot.name,s.home.name);assert.equal(saved.diagnostics.requests[0].requestId,'a'.repeat(32));assert(!('diagnostics' in response.data));
 for(const patch of [{tenantId:'b'},{content:'',imageIds:[]},{content:'a'.repeat(1001)},{diagnostics:{...diagnostic(),token:'secret'}},{diagnostics:{...diagnostic(),device:{token:'secret'}}},{diagnostics:{...diagnostic(),page:'/pages/home/index?token=secret'}}])assert.equal((await s.api(s.payload({...patch,requestKey:randomUUID()}))).status,400);
});
test('图片附件只能引用本人已完成且未释放的三张以内图片',async t=>{
 const s=await setup(t),own=await s.image(),other=await s.image('b'),pending=await s.image('a','image/png','reserved'),released=await s.image();
 await s.env.STATE.consume('feedback-upload','a:'+released);
 assert.equal((await s.api(s.payload({content:'',imageIds:[own]}))).status,201);
 for(const id of [other,pending,released,randomUUID()])assert.equal((await s.api(s.payload({requestKey:randomUUID(),imageIds:[id]}))).status,409);
 assert.equal((await s.api(s.payload({requestKey:randomUUID(),imageIds:[own,own]}))).status,400);
 assert.equal((await s.api(s.payload({requestKey:randomUUID(),imageIds:Array.from({length:4},()=>randomUUID())}))).status,400);
});
test('并发重复提交及响应丢失后重试只保存一条，内容变化需新编号，限流不丢失已提交结果',async t=>{
 const s=await setup(t),payload=s.payload();const replies=await Promise.all(Array.from({length:8},()=>s.api(payload)));assert(replies.every(x=>[200,201].includes(x.status)));assert.equal(new Set(replies.map(x=>x.data.id)).size,1);assert.equal((await s.api({...payload,diagnostics:{...payload.diagnostics,device:{system:'QA OS',model:'QA'}}})).status,200);assert.equal((await s.db.prepare('SELECT count(*) n FROM feedbacks').first()).n,1);
 assert.equal((await s.api({...payload,content:'更换内容'})).status,400);
 for(let i=0;i<9;i++)assert.equal((await s.api({...payload,requestKey:randomUUID()})).status,201);
 assert.equal((await s.api({...payload,requestKey:randomUUID()})).status,429);assert.equal((await s.api(payload)).status,200);
});
test('反馈图片独立保存，删除普通作品不影响反馈附件',async t=>{
 const s=await setup(t),id=await s.image();await s.api(s.payload({imageIds:[id]}));
 const home={...s.home,works:[{id:'work1',name:'反馈共用图',images:[`https://image.test/yingji/published/a/${id}.png`],detail:{media:[{id,url:`https://image.test/yingji/published/a/${id}.png`}]}}]};
 await seedHome(s.db,'a',home);
 const r=await s.mf.dispatchFetch('https://api.test/v1/me/works/work1',{method:'DELETE',headers:{authorization:'Bearer '+'a'.repeat(64)}});assert.equal(r.status,200);
 assert.equal((await s.db.prepare('SELECT images FROM feedbacks').first()).images[0].id,id);
});
test('诊断摘要有条数上限并移除查询参数、登录凭据与手机号',()=>{
 for(let i=0;i<25;i++)recordRequest({time:i,method:'GET',path:'/v1/me?token=do-not-store',status:500,durationMs:1,requestId:'a'.repeat(32)});
 for(let i=0;i<8;i++)recordRuntimeError(new Error('request https://example.test/x?token=do-not-store Bearer session-credential phone 13800001111'));
 const history=diagnosticHistory();assert.equal(history.requests.length,20);assert.equal(history.errors.length,5);const serialized=JSON.stringify(history);for(const value of ['do-not-store','session-credential','13800001111'])assert(!serialized.includes(value));
});

test('切换账号清空前一个账号的诊断历史',()=>{
 setDiagnosticAccount('first');recordRequest({time:1,method:'GET',path:'/v1/me',status:200,durationMs:1,requestId:'a'.repeat(32)});recordRuntimeError('first account error');
 setDiagnosticAccount('second');assert.deepEqual(diagnosticHistory(),{requests:[],errors:[]});
});
