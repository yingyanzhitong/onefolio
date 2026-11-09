const fs = require('node:fs/promises'), path = require('node:path'), assert = require('node:assert/strict');
const Launcher = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator/out/Launcher').default;
const output = path.resolve('evidence/login-membership/2026-11-07');
const home = {id:'qa-login-membership',name:'留光工作室',logo:'/static/reference/default-avatar.png',memberStatus:1,membershipExpiresAt:'2026-12-31',covers:[],works:[],categories:[],services:[],templateId:2};
const account = {home,plan:'basic',published:true,version:1,quota:{totalBytes:20*1024**3,usedBytes:0,reservedBytes:0},capabilities:{mediaConfigured:true}};
const session = {token:'a'.repeat(64),homeId:home.id,expiresAt:Math.floor(Date.now()/1000)+3600};
const inviteCode = 'a'.repeat(24);
const report = {checks:[],exceptions:[],network:'官方automator及显式模拟接口，仅核验界面和微信登录参数；无真实微信注册、支付或发送消息',passed:false};
let mp;
async function ready(p,selector) {for(let i=0;i<70;i++){const e=await p.$(selector);if(e)return e;await p.waitFor(100);}throw Error('缺少元素 '+selector);}
async function current(expected) {for(let i=0;i<80;i++){const p=await mp.currentPage();if(p?.path===expected){await p.waitFor(300);return mp.currentPage();}await new Promise(r=>setTimeout(r,100));}throw Error('未进入 '+expected);}
async function launch(url) {await mp.callWxMethod('reLaunch',{url});return current(url.replace(/^\//,'').split('?')[0]);}
function pass(name) {report.checks.push(name);console.log(name);}
async function mock(data=account) {
 await mp.mockWxMethod('request',function(options,values){
  const route=options.url.replace(/^https?:\/\/[^/]+/,'').split('?')[0];
  if(route==='/v1/auth/wechat'){
   wx.__loginMembershipProbe.authCalls++;
   wx.__loginMembershipProbe.lastAuth=options.data;
   return wx.__loginMembershipProbe.fail?{statusCode:503,data:{error:{message:'模拟微信登录失败'}}}:{statusCode:200,data:values.session};
  }
  if(route==='/v1/me')return {statusCode:200,data:values.account};
  if(route==='/v1/public/examples')return {statusCode:200,data:{items:[]}};
  if(route==='/v1/me/account/security')return {statusCode:200,data:{mobile:'18800001104',hasPassword:true,smsConfigured:false,closure:{eligible:false,isNotMember:false,notEditPassword:true}}};
  if(route.startsWith('/v1/public/legal/'))return {statusCode:200,data:{title:'用户条款',html:'<p>本页为界面测试协议正文</p>',version:'qa'}};
  return {statusCode:404,data:{error:{message:'测试未配置接口'}}};
 },{account:data,session});
}
(async()=>{
 await fs.mkdir(output,{recursive:true});const watchdog=setTimeout(()=>{console.error('本轮界面测试超时');process.exit(1);},240000);
 try{
  mp=await new Launcher().connectTool({wsEndpoint:'ws://127.0.0.1:9466'});mp.on('exception',e=>report.exceptions.push(e.message));
  await mp.evaluate(()=>{wx.removeStorageSync('yingji.session');wx.removeStorageSync('yingji.invitation');wx.setStorageSync('yingji.first-enter',1);wx.__loginMembershipProbe={loginCalls:0,authCalls:0,fail:true};});
  await mock();await mp.mockWxMethod('login',function(){wx.__loginMembershipProbe.loginCalls++;return {code:'synthetic-wechat-code'};});
  let p=await launch('/pages/home/index?inviteCode='+inviteCode);const button=await ready(p,'.home-login-button');
  const card=await p.$('.user-info'),agreement=await p.$('.login-protocal'),step=await p.$('.step-to');
  const cardBottom=(await card.offset()).top+(await card.size()).height;
  assert(cardBottom>=(await agreement.offset()).top+(await agreement.size()).height,'协议应完整包含在登录卡片内');
  assert((await step.offset()).top>=cardBottom,'下一模块不能覆盖登录协议');
  assert.equal(Boolean(await p.$('.customer-warp')),false);await button.tap();await p.waitFor(200);
  assert.equal((await mp.currentPage()).path,'pages/home/index');assert.equal(await mp.evaluate(()=>wx.__loginMembershipProbe.loginCalls),0);
  pass('首页未勾选协议不发起登录，停留原页且客服图标隐藏');
  await(await p.$('.login-protocal .tag')).tap();await current('packages/account/legal');await mp.callWxMethod('navigateBack');p=await current('pages/home/index');await ready(p,'.home-login-button');
  pass('首页用户条款入口可打开并返回');
  await(await p.$('.check-box')).tap();await(await p.$('.home-login-button')).tap();
  for(let i=0;i<30&&(await mp.evaluate(()=>wx.__loginMembershipProbe.authCalls))<1;i++)await p.waitFor(100);
  await p.waitFor(300);assert.equal((await mp.currentPage()).path,'pages/home/index');assert.equal(await mp.evaluate(()=>wx.getStorageSync('yingji.invitation').code),inviteCode);
  assert.equal(await mp.evaluate(()=>Boolean(wx.getStorageSync('yingji.session'))),false);pass('微信登录失败保持首页和邀请码，可重试');
  await mp.evaluate(()=>{wx.__loginMembershipProbe.fail=false;});await(await p.$('.home-login-button')).tap();await ready(p,'.my-btns');
  const probe=await mp.evaluate(()=>wx.__loginMembershipProbe);assert.equal(probe.loginCalls,2);assert.equal(probe.lastAuth.inviteCode,inviteCode);assert.equal(probe.lastAuth.agreementAccepted,true);
  assert.equal(await mp.evaluate(()=>Boolean(wx.getStorageSync('yingji.invitation'))),false);assert.equal((await mp.currentPage()).path,'pages/home/index');
  pass('首页直接微信登录成功，无登录二级页，邀请码透传且成功清除');
  await(await p.$('.open-icon-wrap')).tap();assert(!(await(await ready(p,'.workbench-drawer')).text()).includes('联系客服'));await(await p.$('.popup-mask')).tap();pass('首页侧栏隐藏联系客服');
  p=await launch('/pages/messages/index');assert.equal(await(await ready(p,'.feedback-entry')).text(),'反馈');await(await p.$('.custom-icon')).tap();assert(!(await(await ready(p,'.workbench-drawer')).text()).includes('联系客服'));pass('消息页显示反馈入口，侧栏无旧客服文案');
  p=await launch('/packages/account/login-select');await ready(p,'.login-btn');assert.equal(Boolean(await p.$('.other-btn')),false);pass('登录选择页仅保留微信登录');
  p=await launch('/packages/account/manage');await ready(p,'.logout-button');assert.equal(Boolean(await p.$('.phone')),false);assert(!(await(await p.$('.account-management')).text()).includes('登录密码'));pass('账号管理隐藏手机号和密码登录相关入口，保留注销及退出');
  p=await launch('/packages/membership/index?type=0');await ready(p,'.m-swiper');assert.equal((await p.$$('.swiper-item')).length,3);
  for(const [index,name,space,price] of [[0,'初级版',20,249],[1,'高级版',40,399],[2,'专业版',60,599]]){
   await(await p.$('.m-swiper')).swipeTo(index);for(let i=0;i<40&&(await(await p.$('.go-pay__left .price')).text())!==String(price);i++)await p.waitFor(100);
   const text=await(await p.$('.special-items')).text();assert(text.includes('存储空间：'+space+'G'));assert(text.includes('通用展示小程序'));
   for(const hidden of ['专属展示小程序','关联公众号','小程序码','实体码展牌','购买实体相册'])assert(!text.includes(hidden),name+': '+hidden);
   assert.equal(await(await p.$('.go-pay__left .price')).text(),String(price));
  }
  assert.equal((await p.$$('.notice-item')).length,1);assert(!(await(await p.$('.notice-section')).text()).includes('摄影'));pass('会员仅三档20/40/60G，原价及权益联动正确，指定权益和行业提示隐藏');
  await(await p.$('.fixed-btn')).tap();p=await current('packages/membership/checkout');assert((await(await ready(p,'.checkout-price')).text()).includes('599'));assert((await(await p.$('.membership-checkout')).text()).includes('60G'));pass('专业版开通页同步599元和60G，支付仍未开放');
  p=await launch('/packages/membership/equity');await ready(p,'.table-head');assert.equal((await p.$$('.table-head .value')).length,3);
  for(const row of await p.$$('.table-row'))assert.equal((await row.$$('.value')).length,3);
  const equity=await(await p.$('.more')).text();for(const hidden of ['团队版','专属小程序','关联公众号','二维码名片','实体码展牌','购买实体相册'])assert(!equity.includes(hidden),hidden);
  pass('权益对比为三列，所有行列数一致且无隐藏权益');
  p=await launch('/packages/membership/display');assert.equal(await(await ready(p,'.detail-title')).text(),'通用展示小程序');assert(!(await(await p.$('.membership-detail')).text()).includes('专属小程序'));pass('展示小程序详情只说明通用展示');
  p=await launch('/pages/home/index');await ready(p,'.my-btns');await(await p.$('.share-btn')).tap();assert.equal((await p.$$('.share-tab')).length,1);pass('分享主页仅保留通用主页');
  await mock({...account,plan:'team',home:{...home,memberStatus:4}});p=await launch('/packages/membership/index');await ready(p,'.m-swiper');assert.equal((await p.$$('.swiper-item')).length,3);assert((await(await p.$('.user-info .label')).text()).includes('团队版'));pass('存量团队版身份保留，购买目录仍仅三档');
  assert.equal(report.exceptions.length,0,JSON.stringify(report.exceptions));report.passed=true;
 }catch(e){report.failure=e.stack;console.error(e.stack);process.exitCode=1;}
 finally{
  clearTimeout(watchdog);if(mp){try{await mp.restoreWxMethod('login');await mp.restoreWxMethod('request');await mp.evaluate(()=>{wx.removeStorageSync('yingji.session');wx.removeStorageSync('yingji.invitation');delete wx.__loginMembershipProbe;});}catch(e){report.cleanupFailure=e.message;}await mp.disconnect();}
  await fs.writeFile(path.join(output,'runtime.json'),JSON.stringify(report,null,2)+'\n');
 }
})();
