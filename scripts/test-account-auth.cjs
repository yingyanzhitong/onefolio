const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript');
const compile=file=>ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
function apiModule(env={}, platform='devtools', options={}) {
 let stored={token:'old-session',homeId:'fixture',expiresAt:Math.floor(Date.now()/1000)+3600};
 let invitation=options.invitation;
 let resolve, requestOptions, debugCalls=0;
 const requests=[];
 const taro={
  getDeviceInfo:()=>({platform}),
  getAccountInfoSync:()=>({miniProgram:{envVersion:options.envVersion || 'develop'}}),
  setEnableDebug:settings=>{
   assert.equal(settings.enableDebug,true);
   debugCalls++;
   return options.enableDebug ? options.enableDebug() : Promise.resolve();
  },
  login:async()=>({code:'synthetic-wechat-code'}),
  getStorageSync:key=>key==='yingji.session'?stored:key==='yingji.invitation'?invitation:undefined,
  setStorageSync:(key,value)=>{if(key==='yingji.session')stored=value;},
  removeStorageSync:key=>{if(key==='yingji.session')stored=null;if(key==='yingji.invitation')invitation=undefined;},
  request:settings=>{
   requests.push(settings);
   requestOptions=settings;
   return new Promise(callback=>{resolve=callback;});
  },
 };
 const result={exports:{}};
 const invitationModule={exports:{}};
 vm.runInNewContext(compile('src/services/invitation-context.ts'),{exports:invitationModule.exports,require:()=>({__esModule:true,default:taro})});
 vm.runInNewContext(compile('src/services/api.ts'),{
  exports:result.exports,
  require:name=>name==='./invitation-context'?invitationModule.exports:name==='./diagnostics'?{setDiagnosticAccount(){},recordRequest(){}}:({__esModule:true,default:taro}),
  process:{env:{NODE_ENV:'development',TARO_APP_API_BASE_URL:'https://local.invalid',...env}},
  Date:options.now ? class extends Date {static now(){return options.now();}} : Date,
 });
 return {
  api:result.exports,
  replace:value=>{stored=value;},
  stored:()=>stored,
  invitation:()=>invitation,
  respond:value=>resolve(value),
  pendingResponse:()=>resolve,
  request:()=>requestOptions,
  requests,
  debugCalls:()=>debugCalls,
 };
}
test('微信登录透传邀请，失败可重试且成功后清除邀请，保留新会话',async()=>{
 for(const statusCode of [200,503]){
  const invitation={code:'a'.repeat(24),receivedAt:Date.now()};
  const value=apiModule({},'devtools',{invitation});const pending=value.api.loginWithWechat();
  await new Promise(setImmediate);assert.equal(value.request().data.inviteCode,invitation.code);
  value.respond({statusCode,data:statusCode===200?{token:'new',homeId:'new-home',expiresAt:Date.now()/1000+60}:{error:{message:'微信暂不可用'}}});
  if(statusCode===200){await pending;assert.equal(value.invitation(),undefined);assert.equal(value.stored().token,'new');}
  else {await assert.rejects(pending);assert.equal(value.invitation().code,invitation.code);assert.equal(value.stored().token,'old-session');}
 }
});
test('HTTP开发版和体验版等待手机调试开启后发请求，后续请求复用设置',async()=>{
 for(const envVersion of ['develop','trial']) {
  let enableDebug;
  const value=apiModule({TARO_APP_API_BASE_URL:'http://43.142.59.122'},'ios',{
   envVersion,
   enableDebug:()=>new Promise(resolve=>{enableDebug=resolve;}),
  });
  const request=value.api.api('/v1/me');
  assert.equal(value.debugCalls(),1);
  assert.equal(value.request(),undefined);
  enableDebug();
  await new Promise(setImmediate);
  assert.equal(value.request().url,'http://43.142.59.122/v1/me');
  value.respond({statusCode:200,data:{}});
  await request;
  const next=value.api.api('/v1/me');
  await new Promise(setImmediate);
  value.respond({statusCode:200,data:{}});
  await next;
  assert.equal(value.debugCalls(),1);
 }
});
test('HTTPS接口和正式版直接请求，HTTP调试开启失败后允许重试',async()=>{
 for(const env of [
  {url:'https://api.one-folio.cloud',envVersion:'develop'},
  {url:'http://43.142.59.122',envVersion:'release'},
  {url:'http://127.0.0.1:8787',envVersion:'develop',platform:'devtools'},
 ]) {
  const value=apiModule({TARO_APP_API_BASE_URL:env.url},env.platform || 'ios',{envVersion:env.envVersion});
  const request=value.api.api('/v1/me');
  assert.equal(value.debugCalls(),0);
  value.respond({statusCode:200,data:{}});
  await request;
 }
 let fail=true;
 const value=apiModule({TARO_APP_API_BASE_URL:'http://43.142.59.122'},'ios',{
  enableDebug:async()=>{if(fail)throw Error('调试开关失败');},
 });
 await assert.rejects(value.api.api('/v1/me'),/调试开关失败/);
 assert.equal(value.request(),undefined);
 fail=false;
 const request=value.api.api('/v1/me');
 await new Promise(setImmediate);
 value.respond({statusCode:200,data:{}});
 await request;
 assert.equal(value.debugCalls(),2);
});
test('正式构建在开发版、体验版和正式版环境均不调用调试开关',async()=>{
 for(const envVersion of ['develop','trial','release']) {
  const value=apiModule({NODE_ENV:'production',TARO_APP_API_BASE_URL:'http://43.142.59.122'},'ios',{envVersion});
  const request=value.api.api('/v1/me');
  assert.equal(value.debugCalls(),0);
  assert.equal(value.request().url,'http://43.142.59.122/v1/me');
  value.respond({statusCode:200,data:{}});
  await request;
 }
});
test('本地调试包在模拟器使用本地接口，iOS和Android使用服务器接口',async()=>{
 for(const localUrl of ['http://127.0.0.1:8787','http://127.0.0.1:8788'])for(const platform of ['devtools','ios','android']){
  const value=apiModule({TARO_APP_API_BASE_URL:'http://43.142.59.122',TARO_APP_LOCAL_API_BASE_URL:localUrl},platform);
  const request=value.api.loginWithWechat();await new Promise(setImmediate);
  assert.equal(value.request().url,(platform==='devtools'?localUrl:'http://43.142.59.122')+'/v1/auth/wechat');
  assert.equal(value.request().data.code,'synthetic-wechat-code');assert.equal(value.request().data.agreementAccepted,true);
  assert.equal(value.request().header.Authorization,undefined);
  value.respond({statusCode:200,data:{token:'wechat-session',expiresAt:123}});await request;assert.equal(value.stored().token,'wechat-session');
 }
});
test('服务器构建在所有设备使用服务器接口，并允许后续切换HTTPS域名',()=>{
 for(const url of ['http://43.142.59.122','https://api.one-folio.cloud'])for(const platform of ['devtools','ios','android']){
  assert.equal(apiModule({TARO_APP_API_BASE_URL:url,TARO_APP_LOCAL_API_BASE_URL:''},platform).api.API_BASE_URL,url);
 }
});
test('旧请求迟到的401保留新登录会话',async()=>{
 const value=apiModule(),request=value.api.api('/v1/me');
 const current={token:'new-session',homeId:'new-owner',expiresAt:Math.floor(Date.now()/1000)+3600};value.replace(current);
 value.respond({statusCode:401,data:{error:{message:'旧会话失效'}}});await assert.rejects(request,/旧会话失效/);assert.equal(value.stored(),current);
});
test('当前请求401仍清除当前会话，匿名请求不清除账户',async()=>{
 const value=apiModule();let request=value.api.api('/v1/me');value.respond({statusCode:401,data:{}});await assert.rejects(request);assert.equal(value.stored(),null);
 const session={token:'active',expiresAt:Math.floor(Date.now()/1000)+3600};value.replace(session);request=value.api.api('/v1/public/fixture','GET',undefined,false);value.respond({statusCode:401,data:{}});await assert.rejects(request);assert.equal(value.stored(),session);
});
test('手机号校验与原版函数保持一致',()=>{
 const result={exports:{}};vm.runInNewContext(compile('src/domain/auth.ts'),{exports:result.exports});
 const source=fs.readFileSync('../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored/utils/mUtils.js','utf8');
 const literal=source.match(/exports\.isMobile = function\(e\) {\s*return (\/.*\/)\.test\(e\)/)?.[1];assert(literal);
 const original=vm.runInNewContext(literal);
 for(const prefix of ['130','145','149','154','156','165','166','167','170','178','179','188','190','194','199']){
  const phone=prefix+'12345678';assert.equal(result.exports.isAccountPhone(phone),original.test(phone));
 }
 for(const phone of ['','1880000110','188000011044',' 18800001104','18800001104 ','188x0001104'])assert.equal(result.exports.isAccountPhone(phone),original.test(phone));
});
test('密码登录客户端只持久化会话，失败保留原会话',async()=>{
 let stored={token:'original'},shouldFail=false,body;
 const value={exports:{}};vm.runInNewContext(compile('src/services/auth.ts'),{exports:value.exports,require(name){
  if(name==='@tarojs/taro')return {__esModule:true,default:{setStorageSync:(_key,data)=>{stored=data;}}};
  return {api:async(_path,_method,data)=>{body=data;if(shouldFail)throw Error('失败');return {token:'signed-in',homeId:'fixture',expiresAt:123};}};
 }});
 await value.exports.loginWithPassword('18800001104','synthetic-password');assert.equal(stored.token,'signed-in');assert(!('password' in stored));assert.equal(body.agreementAccepted,true);
 shouldFail=true;await assert.rejects(value.exports.loginWithPassword('18800001104','wrong'));assert.equal(stored.token,'signed-in');
});
test('头像和昵称完整才进入工作台，缺资料进入填写页',async()=>{
 let logo='',nickname='用户',route;
 const value={exports:{}};vm.runInNewContext(compile('src/services/auth.ts'),{exports:value.exports,require(name){
  if(name==='@tarojs/taro')return {__esModule:true,default:{reLaunch:async value=>{route=value.url;}}};
  return {getAccount:async()=>({home:{logo,name:nickname}})};
 }});
 await value.exports.enterAccount();assert.equal(route,'/packages/account/base-info');logo='avatar';await value.exports.enterAccount();assert.equal(route,'/pages/home/index');
 nickname=' ';await value.exports.enterAccount();assert.equal(route,'/packages/account/base-info');
});

test('账号资料缓存随会话隔离，请求失败保留资料且退出登录清空',async()=>{
 const value=apiModule();
 assert.equal(value.api.cachedAccount(),null);
 const account={home:{id:'fixture',name:'缓存账号'},plan:'basic'};
 const first=value.api.getAccount();value.respond({statusCode:200,data:account});await first;
 assert.equal(value.api.cachedAccount(),account);
 const failure=value.api.getAccount(true);value.respond({statusCode:503,data:{error:{message:'暂时不可用'}}});await assert.rejects(failure);
 assert.equal(value.api.cachedAccount(),account);
 value.replace({token:'another-session',expiresAt:Date.now()/1000+60});
 assert.equal(value.api.cachedAccount(),null);
 value.api.logoutLocal();assert.equal(value.api.cachedAccount(),null);
});

test('旧会话的迟到响应不能覆盖新账号缓存，401清除当前资料',async()=>{
 const value=apiModule();
 const old=value.api.getAccount(), respondOld=value.pendingResponse();
 value.replace({token:'new-session',expiresAt:Date.now()/1000+60});
 const fresh=value.api.getAccount(), account={home:{id:'new'}};
 value.respond({statusCode:200,data:account});await fresh;
 respondOld({statusCode:200,data:{home:{id:'old'}}});await old;
 assert.equal(value.api.cachedAccount(),account);
 const denied=value.api.getAccount(true);value.respond({statusCode:401,data:{error:{message:'会话失效'}}});await assert.rejects(denied);
 assert.equal(value.api.session(),null);assert.equal(value.api.cachedAccount(),null);
});

test('账号读取合并并发请求，普通返回复用缓存，手动刷新强制请求',async()=>{
 const value=apiModule(),account={home:{id:'fixture'},version:1};
 const first=value.api.getAccount(),second=value.api.getAccount();
 assert.equal(value.requests.length,1);
 value.respond({statusCode:200,data:account});await Promise.all([first,second]);
 assert.equal(await value.api.getAccount(),account);assert.equal(value.requests.length,1);
 const forced=value.api.getAccount(true);assert.equal(value.requests.length,2);
 value.respond({statusCode:200,data:{...account,version:2}});assert.equal((await forced).version,2);
});

test('业务保存使账号缓存失效，点赞、分享、预览和失败写入保留账号缓存',async()=>{
 const value=apiModule(),account={home:{id:'fixture'},version:1};
 const load=value.api.getAccount();value.respond({statusCode:200,data:account});await load;
 for(const [path,method,statusCode] of [
  ['/v1/me/likes/fixture/work/1','PATCH',200],
  ['/v1/me/likes/fixture/share','POST',200],
  ['/v1/me/watermark/preview','POST',200],
  ['/v1/me/home','PATCH',503],
 ]) {
  const write=value.api.api(path,method,{});value.respond({statusCode,data:{}});
  if(statusCode===200)await write;else await assert.rejects(write);
  assert.equal(value.api.cachedAccount(),account,path);
 }
 const mutation=value.api.api('/v1/me/works/1','PATCH',{name:'修改'});
 value.respond({statusCode:200,data:{}});await mutation;
 assert.equal(value.api.cachedAccount(),null);
 const next=value.api.getAccount();assert.equal(value.request().url,'https://local.invalid/v1/me');
 value.respond({statusCode:200,data:{...account,version:2}});assert.equal((await next).version,2);
});

test('账号缓存到期后重新校验，期间读取不延长校验时间',async()=>{
 let now=Date.now();const value=apiModule({},'devtools',{now:()=>now}),account={home:{id:'fixture'}};
 const first=value.api.getAccount();value.respond({statusCode:200,data:account});await first;
 now+=59999;assert.equal(await value.api.getAccount(),account);assert.equal(value.requests.length,1);
 now++;assert.equal(value.api.cachedAccount(),null);
 const next=value.api.getAccount();assert.equal(value.requests.length,2);
 value.respond({statusCode:200,data:account});await next;
});

test('保存期间迟到的旧资料会重新读取，缓存最终对应保存后的数据',async()=>{
 const value=apiModule(),old=value.api.getAccount(),respondOld=value.pendingResponse();
 const write=value.api.api('/v1/me/home','PATCH',{name:'新资料'});
 value.respond({statusCode:200,data:{}});await write;
 respondOld({statusCode:200,data:{home:{id:'fixture',name:'旧资料'}}});
 await new Promise(setImmediate);assert.equal(value.requests.length,3);
 value.respond({statusCode:200,data:{home:{id:'fixture',name:'新资料'}}});
 assert.equal((await old).home.name,'新资料');assert.equal(value.api.cachedAccount().home.name,'新资料');
});

test('公开主页请求携带当前访客会话，匿名访问保持可用，拒绝访问不清除有效会话', async () => {
 const value=apiModule();
 let request=value.api.api('/v1/public/homes/other','GET',undefined,false);
 assert.equal(value.request().header.Authorization,'Bearer old-session');
 value.respond({statusCode:403,data:{error:{code:'VISITOR_BLOCKED',message:'暂时无法访问'}}});
 await assert.rejects(request,/暂时无法访问/);assert.equal(value.stored().token,'old-session');
 value.replace(null);
 request=value.api.api('/v1/public/homes/other','GET',undefined,false);
 assert.equal(value.request().header.Authorization,undefined);
 value.respond({statusCode:200,data:{}});await request;
});
