import test from 'node:test';
import assert from 'node:assert/strict';
import {Writable} from 'node:stream';
import {createApiServer} from '../.tmp/node/server.mjs';
import {createLogger} from '../.tmp/node/logger.mjs';
import {HttpDatabase} from '../.tmp/node/d1-http.mjs';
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
test('并发D1调用的requestId和uploadId保持隔离，日志只包含SQL指纹',async()=>{
  const events=[],seen=[];
  const transport=async (_url,init)=>{
    const headers=new Headers(init.headers);seen.push(headers.get('x-request-id'));
    await new Promise(resolve=>setTimeout(resolve,Math.random()*15));
    return Response.json({results:[{success:true,results:[{value:1}],meta:{changes:0,duration:2}}]},{headers:{'x-request-id':headers.get('x-request-id')}});
  };
  const db=new HttpDatabase('https://db.test/query','s'.repeat(64),transport);
  await Promise.all(Array.from({length:12},(_,i)=>{
    const requestId=i.toString(16).padStart(32,'0'),uploadId='upload-'+i;
    return db.withObservation({requestId,instanceId:'api-1',version:'0.4.0',uploadId,emit:(level,event,fields)=>events.push({level,event,...fields,requestId,uploadId})})
      .prepare('SELECT ? AS value').bind('SQL_PARAM_CANARY').first();
  }));
  assert.equal(new Set(seen).size,12);assert.equal(events.length,12);
  for(const row of events){assert.equal(row.gatewayRequestId,row.requestId);assert.equal(row.uploadId,'upload-'+parseInt(row.requestId,16));assert.equal(row.dbDurationMs,2);}
  assert(!JSON.stringify(events).includes('SQL_PARAM_CANARY'));assert(!JSON.stringify(events).includes('SELECT'));
});
test('D1网关异常透传为内部cause，客户端日志记录上游错误码和耗时',async()=>{
  const events=[];const db=new HttpDatabase('https://db.test/query','s'.repeat(64),async()=>Response.json({error:'D1_QUERY_FAILED',diagnostic:{message:'missing table',stack:'Error: missing table\n at gateway.ts:42'}},{status:502}));
  const observed=db.withObservation({requestId:'a'.repeat(32),instanceId:'api-1',version:'0.4.0',emit:(level,event,fields)=>events.push({level,event,...fields})});
  await assert.rejects(observed.prepare('SELECT 1').first(),err=>err.message==='D1_QUERY_FAILED'&&err.cause.stack.includes('gateway.ts:42'));
  assert.equal(events[0].statusCode,502);assert.equal(events[0].errorCode,'D1_QUERY_FAILED');assert(events[0].durationMs>=0);
});
test('COS校验失败记录操作、状态、上游请求标识与uploadId',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:403,headers:{'x-cos-request-id':'COS_REQUEST_CANARY'}}));
  const events=[],env={...baseEnv(goodDb),COS_SECRET_ID:'test-secret-id',COS_SECRET_KEY:'test-secret-key',OBS:{requestId:'b'.repeat(32),instanceId:'api-2',version:'0.4.0',uploadId:'test-upload',emit:(level,event,fields)=>events.push({level,event,...fields,uploadId:'test-upload'})}};
  await assert.rejects(confirmAndPublish(env,{id:'test-upload',staging_key:'yingji/staging/demo/test.png',object_key:'yingji/published/demo/test.png',expected_size:100,mime:'image/png'}),err=>err.code==='COS_VERIFY_FAILED');
  assert.equal(events[0].dependency,'cos');assert.equal(events[0].operation,'verify');assert.equal(events[0].statusCode,403);assert.equal(events[0].upstreamRequestId,'COS_REQUEST_CANARY');assert.equal(events[0].uploadId,'test-upload');
});
