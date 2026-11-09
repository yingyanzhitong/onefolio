import test from 'node:test';
import assert from 'node:assert/strict';
import {createHomeCodeService} from '../.tmp/node/home-code.mjs';
const jpg=new Uint8Array([255,216,255,224,0,16,74,70,73,70]);
const env={WECHAT_APP_ID:'wx-code-test',WECHAT_APP_SECRET:'private-test-secret',WECHAT_CODE_ENV:'develop'};
const tenant={id:'wx_'+ 'a'.repeat(64)};
const ok=()=>new Response(jpg,{headers:{'content-type':'image/jpeg'}});
function transport(handler){return async(url,init)=>{assert.equal(init.redirect,'manual');assert(init.signal);return handler(new URL(url),JSON.parse(init.body));};}
test('真实微信接口协议：服务端构造访客路径，凭据不进入响应，重复及并发请求只生成一次',async()=>{
 let tokens=0,codes=0;
 const code=createHomeCodeService(transport(async(url,body)=>{if(url.pathname.endsWith('stable_token')){tokens++;assert.deepEqual(body,{grant_type:'client_credential',appid:env.WECHAT_APP_ID,secret:env.WECHAT_APP_SECRET,force_refresh:false});return Response.json({access_token:'hidden-token',expires_in:7200});}codes++;assert.equal(url.pathname,'/wxa/getwxacode');assert.equal(url.searchParams.get('access_token'),'hidden-token');assert.deepEqual(body,{path:`pages/portfolio/index?home=${tenant.id}&isShare=1`,width:430,env_version:'develop'});return ok();}));
 const results=await Promise.all([code(env,tenant),code(env,tenant),code(env,tenant)]);assert.equal(tokens,1);assert.equal(codes,1);assert.deepEqual(results[0],results[1]);assert.deepEqual(Buffer.from(results[0].imageBase64,'base64'),Buffer.from(jpg));assert.equal(results[0].contentType,'image/jpeg');assert(!JSON.stringify(results).includes('hidden-token'));assert(!JSON.stringify(results).includes(env.WECHAT_APP_SECRET));
});
test('不同租户和环境的小程序码隔离，共享稳定令牌；默认正式版',async()=>{
 const paths=[];let tokens=0;
 const code=createHomeCodeService(transport((url,body)=>{if(url.pathname.endsWith('stable_token')){tokens++;return Response.json({access_token:'token',expires_in:7200});}paths.push(body);return ok();}));
 await Promise.all([code(env,tenant),code(env,{id:'another-user'})]);await code({...env,WECHAT_CODE_ENV:undefined},tenant);assert.equal(tokens,1);assert.equal(paths.length,3);assert.equal(paths[2].env_version,'release');assert.notEqual(paths[0].path,paths[1].path);
});
test('令牌失效仅刷新并重试一次；失败不缓存，可重试',async()=>{
 let tokens=0,codes=0;
 const code=createHomeCodeService(transport((url,body)=>{if(url.pathname.endsWith('stable_token')){tokens++;assert.equal(body.force_refresh,tokens>1);return Response.json({access_token:'token-'+tokens,expires_in:7200});}codes++;return codes===1?Response.json({errcode:40001,errmsg:'hidden'}):ok();}));
 await code(env,tenant);assert.equal(tokens,2);assert.equal(codes,2);
 let count=0;const retry=createHomeCodeService(transport(url=>url.pathname.endsWith('stable_token')?Response.json({access_token:'token',expires_in:7200}):++count===1?Response.json({errcode:41030,errmsg:'secret-upstream-message'}):ok()));
 await assert.rejects(retry(env,tenant),e=>e.code==='WECHAT_CODE_PAGE_UNAVAILABLE'&&!e.message.includes('secret-upstream'));await retry(env,tenant);assert.equal(count,2);
});
test('缺配置、无效环境和超长主页标识在外部请求前失败，绝不截断ID',async()=>{
 let calls=0;const code=createHomeCodeService(async()=>{calls++;return ok()});
 for(const invalid of [{...env,WECHAT_APP_ID:''},{...env,WECHAT_APP_SECRET:''},{...env,WECHAT_CODE_ENV:'bad'}])await assert.rejects(code(invalid,tenant),e=>e.code==='WECHAT_NOT_CONFIGURED');
 await assert.rejects(code(env,{id:'x'.repeat(140)}),e=>e.code==='WECHAT_CODE_PATH_TOO_LONG');assert.equal(calls,0);
});
test('HTML、伪图片、超大响应、网络异常和上游错误不会作为图片或泄漏凭据',async()=>{
 for(const response of [()=>new Response('not-image',{headers:{'content-type':'image/png'}}),()=>Response.json({errcode:45009,errmsg:'private-test-secret'}),()=>new Response(new Uint8Array(2097153).fill(255))]){
 const events=[];const code=createHomeCodeService(transport(url=>url.pathname.endsWith('stable_token')?Response.json({access_token:'sensitive-token',expires_in:7200}):response()));
 await assert.rejects(code({...env,OBS:{emit:(...v)=>events.push(v)}},tenant),e=>e.code==='WECHAT_CODE_UNAVAILABLE'&&!e.message.includes(env.WECHAT_APP_SECRET));assert(!JSON.stringify(events).includes('sensitive-token'));assert(!JSON.stringify(events).includes(env.WECHAT_APP_SECRET));}
 const events=[];const code=createHomeCodeService(async()=>{throw Error('URL contains private-test-secret')});await assert.rejects(code({...env,OBS:{emit:(...v)=>events.push(v)}},tenant),e=>e.status===503);assert(!JSON.stringify(events).includes(env.WECHAT_APP_SECRET));
});
test('PNG响应按签名字节识别而非信任HTTP类型；密钥变更重新取码',async()=>{
 let calls=0;const png=new Uint8Array([137,80,78,71,13,10,26,10,1]);const code=createHomeCodeService(transport(url=>{calls++;return url.pathname.endsWith('stable_token')?Response.json({access_token:'t',expires_in:7200}):new Response(png,{headers:{'content-type':'application/octet-stream'}});}));
 assert.equal((await code(env,tenant)).contentType,'image/png');await code({...env,WECHAT_APP_SECRET:'rotated'},tenant);assert.equal(calls,4);
});
