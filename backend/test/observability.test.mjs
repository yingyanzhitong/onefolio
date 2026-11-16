import test from 'node:test';
import assert from 'node:assert/strict';
import {Writable} from 'node:stream';
import {createApiServer} from '../.tmp/node/server.mjs';
import {createLogger} from '../.tmp/node/logger.mjs';
import {nativeContext} from './native-context.mjs';
import {confirmAndPublish} from '../.tmp/node/cos.mjs';

function capture(){
  let text='';const stream=new Writable({write(chunk,_encoding,done){text+=chunk.toString();done();}});
  return {stream,lines:()=>text.trim().split('\n').filter(Boolean).map(JSON.parse),text:()=>text};
}
const baseEnv=db=>({DB:db,API_VERSION:'0.4.0',APP_ENV:'test',DEFAULT_HOME_ID:'demo',COS_BUCKET:'onefolio-test-1234567890',COS_REGION:'ap-shanghai',CDN_BASE_URL:'https://media.test'});
const goodDb={prepare:()=>({bind(){return this;},first:async()=>({'1':1})})};
test('Fastify返回实例版本及requestId，不信任客户端伪造ID，普通日志不记录凭据和查询串',async t=>{
  const logs=capture(),app=createApiServer(baseEnv(goodDb),{instanceId:'api-1',cdnConfigured:true,logDestination:logs.stream});t.after(()=>app.close());
  const live=await app.inject({url:'/live'});assert.equal(live.json().framework,'fastify');assert.equal(logs.lines().length,0);
  const response=await app.inject({url:'/v1/me?token=QUERY_CANARY',headers:{'x-request-id':'a'.repeat(32),authorization:'Bearer AUTH_CANARY',cookie:'SESSION_CANARY'}});
  assert.equal(response.statusCode,401);assert.match(response.headers['x-request-id'],/^[a-f0-9]{32}$/);assert.notEqual(response.headers['x-request-id'],'a'.repeat(32));
  assert.equal(response.json().requestId,response.headers['x-request-id']);assert.equal(response.headers['x-onefolio-version'],'0.4.0');
  assert(!/QUERY_CANARY|AUTH_CANARY|SESSION_CANARY/.test(logs.text()));
  const row=logs.lines().find(row=>row.event==='http.request.completed');assert.equal(row.route,'/v1/me');assert.equal(row.instanceId,'api-1');assert.equal(row.requestId,response.json().requestId);
  const trusted=createApiServer(baseEnv(goodDb),{instanceId:'api-2',cdnConfigured:true,trustProxy:true,logDestination:logs.stream});t.after(()=>trusted.close());
  const passed=await trusted.inject({url:'/health',headers:{'x-request-id':'b'.repeat(32)}});assert.equal(passed.headers['x-request-id'],'b'.repeat(32));assert.equal(passed.json().framework,'fastify');
  const tooLarge=await trusted.inject({method:'POST',url:'/v1/auth/access-code',headers:{'content-type':'application/json'},payload:'x'.repeat(32769)});
  assert.equal(tooLarge.statusCode,413);assert.equal(tooLarge.json().requestId,tooLarge.headers['x-request-id']);
});
test('未知异常在内部保留堆栈和cause，对外只返回通用错误与requestId',async t=>{
  const logs=capture();
  const db={prepare:()=>({first:async function queryFailure(){throw new Error('SECRET_VALUE https://media.test/a?signature=SIGNED_CANARY password=PASSWORD_CANARY',{cause:new Error('CAUSE_CANARY')});}})};
  const app=createApiServer(baseEnv(db),{instanceId:'api-2',cdnConfigured:true,secrets:['SECRET_VALUE'],logDestination:logs.stream});t.after(()=>app.close());
  const response=await app.inject({url:'/health'});assert.equal(response.statusCode,500);
  assert(!/SECRET_VALUE|SIGNED_CANARY|PASSWORD_CANARY|CAUSE_CANARY|stack/.test(response.body));
  const row=logs.lines().find(row=>row.event==='business.request.failed');assert(row.err.stack.includes('queryFailure'));assert.equal(row.err.cause.message,'CAUSE_CANARY');
  assert.equal(row.requestId,response.json().requestId);assert(!/SECRET_VALUE|SIGNED_CANARY|PASSWORD_CANARY/.test(logs.text()));
});
test('Pino最终输出过滤嵌套字段、自动生成消息和异常堆栈中的敏感数据',()=>{
  const logs=capture(),logger=createLogger({instanceId:'api-1',version:'0.4.0',secrets:['KEY_CANARY'],destination:logs.stream});
  logger.error({err:new Error('KEY_CANARY Bearer BEARER_CANARY https://cos.test/file?q-signature=QUERY_CANARY'),nested:{password:'PASSWORD_CANARY',token:'TOKEN_CANARY'},headers:{authorization:'AUTH_CANARY'} });
  const text=logs.text();assert(!/KEY_CANARY|BEARER_CANARY|QUERY_CANARY|PASSWORD_CANARY|TOKEN_CANARY|AUTH_CANARY/.test(text));
  assert(logs.lines()[0].err.stack);assert.equal(logs.lines()[0].version,'0.4.0');
});
test('并发PostgreSQL观测上下文隔离，只记录SQL指纹',async t=>{
 const s=await nativeContext({seed:false});t.after(()=>s.dispose());const events=[];
 await Promise.all(Array.from({length:12},(_,i)=>{
  const requestId=i.toString(16).padStart(32,'0'),uploadId='upload-'+i;
  return s.db.withObservation({requestId,instanceId:'api-1',version:'0.4.0',uploadId,emit:(level,event,fields)=>events.push({level,event,...fields,requestId,uploadId})})
   .prepare('SELECT ? AS value').bind('SQL_PARAM_CANARY').first();
 }));
 assert.equal(events.length,12);assert.equal(new Set(events.map(row=>row.requestId)).size,12);
 for(const row of events){assert.equal(row.uploadId,'upload-'+parseInt(row.requestId,16));assert(row.durationMs>=0);assert.match(row.queryId,/^[a-f0-9]{16}$/);}
 assert(!JSON.stringify(events).includes('SQL_PARAM_CANARY'));assert(!JSON.stringify(events).includes('SELECT'));
});
test('原生查询异常带内部错误码和耗时，不记录SQL参数',async t=>{
 const s=await nativeContext({seed:false});t.after(()=>s.dispose());const events=[];
 const observed=s.db.withObservation({requestId:'a'.repeat(32),instanceId:'api-1',version:'0.4.0',emit:(level,event,fields)=>events.push({level,event,...fields})});
 await assert.rejects(observed.prepare('SELECT * FROM missing_test_table').first(),error=>error.code==='42P01');
 assert.equal(events[0].event,'postgres.query.failed');assert(events[0].durationMs>=0);
});
test('COS校验失败记录操作、状态、上游请求标识与uploadId',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:403,headers:{'x-cos-request-id':'COS_REQUEST_CANARY'}}));
  const events=[],env={...baseEnv(goodDb),COS_SECRET_ID:'test-secret-id',COS_SECRET_KEY:'test-secret-key',OBS:{requestId:'b'.repeat(32),instanceId:'api-2',version:'0.4.0',uploadId:'test-upload',emit:(level,event,fields)=>events.push({level,event,...fields,uploadId:'test-upload'})}};
  await assert.rejects(confirmAndPublish(env,{id:'test-upload',staging_key:'yingji/staging/demo/test.png',object_key:'yingji/published/demo/test.png',expected_size:100,mime:'image/png'}),err=>err.code==='COS_VERIFY_FAILED');
  assert.equal(events[0].dependency,'cos');assert.equal(events[0].operation,'verify');assert.equal(events[0].statusCode,403);assert.equal(events[0].upstreamRequestId,'COS_REQUEST_CANARY');assert.equal(events[0].uploadId,'test-upload');
});
