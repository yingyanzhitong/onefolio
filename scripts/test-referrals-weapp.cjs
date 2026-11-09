const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const Launcher=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator/out/Launcher').default;
const output=path.resolve('evidence/referrals/2026-11-07');
const report={checks:[],screenshots:[],exceptions:[],actualMessageSent:false,network:'显式模拟接口验证页面交互；奖励事务由真实D1兼容数据库测试及线上隔离账号另行验证',passed:false};
const home={id:'qa-invite-ui',name:'邀请验证工作室',logo:'/static/reference/default-avatar.png',memberStatus:1,membershipExpiresAt:'2026-12-31',covers:[],works:[],categories:[],services:[],templateId:2};
const account={home,plan:'basic',published:false,version:1,quota:{totalBytes:20*1024**3,usedBytes:0,reservedBytes:0},capabilities:{mediaConfigured:true}};
const rules=['通过邀请链接首次完成微信注册，双方各获得3天会员奖励。新用户获得3天基础版会员，邀请人的奖励按当前会员等级延期。','邀请人需在会员有效期内领取延期奖励；未开通、已到期或未配置有效期时，奖励保留为待领取。','每个微信账号只能作为新用户参与一次，已有账号再次登录不会重复发奖。','好友付费开通三月、半年、一年会员，对应延期7、15、30天。目前支付尚未开放，暂不产生付费开通奖励。'];
const base={code:'a'.repeat(24),registered:0,purchased:0,appliedDays:0,pendingDays:0,total:0,page:1,pageSize:20,records:[],membership:{active:false,expiresAt:'',plan:'basic'},rules,paymentAvailable:false};
const session={token:'a'.repeat(64),homeId:home.id,expiresAt:Math.floor(Date.now()/1000)+3600};
let mp;
async function ready(page,selector){for(let i=0;i<70;i++){const e=await page.$(selector);if(e)return e;await page.waitFor(100);}throw Error('缺少元素 '+selector);}
async function current(expected){for(let i=0;i<80;i++){const p=await mp.currentPage();if(p?.path===expected){await p.waitFor(400);return mp.currentPage();}await new Promise(r=>setTimeout(r,100));}throw Error('未进入 '+expected);}
async function launch(url){await mp.callWxMethod('reLaunch',{url});return current(url.replace(/^\//,'').split('?')[0]);}
async function shot(name){if(process.env.INVITE_SKIP_SCREENSHOTS==='1'){report.screenshotMethod='官方SDK截图因http://store临时文件读取失败，改用CUA单独捕获实际模拟器窗口';return;}const p=await mp.currentPage();await p.waitFor(350);const file=path.join(output,name+'.png');await mp.screenshot({path:file});report.screenshots.push(file);}
function pass(name){report.checks.push(name);console.log(name);}
async function mock(info=base,fail=false,page2){
 await mp.mockWxMethod('request',function(options,values){
  const relative=options.url.replace(/^https?:\/\/[^/]+/,'');const route=relative.split('?')[0];
  if(route==='/v1/me/referrals'){if(values.fail)return {statusCode:503,data:{error:{message:'邀请信息暂不可用'}}};return {statusCode:200,data:/page=2/.test(relative)?values.page2:values.info};}
  if(route==='/v1/auth/wechat')return options.data.inviteCode===values.info.code?{statusCode:200,data:values.session}:{statusCode:400,data:{error:{message:'测试未收到邀请码'}}};
  if(route==='/v1/me')return {statusCode:200,data:values.account};
  if(route==='/v1/public/examples')return {statusCode:200,data:{items:[]}};
  return {statusCode:404,data:{error:{message:'测试未配置接口'}}};
 },{info,fail,page2,account,session});
}
(async()=>{await fs.mkdir(output,{recursive:true});const watchdog=setTimeout(()=>{console.error('邀请UI测试超时');process.exit(1);},180000);
 try{
  mp=await new Launcher().connectTool({wsEndpoint:'ws://127.0.0.1:9466'});mp.on('exception',e=>report.exceptions.push(e.message));await mock();
  await mp.evaluate(s=>{wx.setStorageSync('yingji.session',s);wx.setStorageSync('yingji.first-enter',1);wx.removeStorageSync('yingji.invitation');},session);
  let p=await launch('/pages/home/index');await ready(p,'.m-module');for(const e of await p.$$('.m-module'))if((await e.text()).includes('推荐好友')){await e.tap();break;}
  p=await current('packages/membership/invite');assert((await(await ready(p,'.invite-empty')).text()).includes('暂无邀请'));await shot('empty-top');
  report.share=await mp.evaluate(()=>getCurrentPages().slice(-1)[0].onShareAppMessage({from:'button'}));assert.equal(report.share.path,'/pages/home/index?inviteCode='+base.code);assert(report.share.title.includes('片刻留光'));assert(!report.share.title.includes('图秀'));pass('工作台推荐入口、空状态和专属邀请分享参数通过');
  p=await launch('/pages/home/index');await(await ready(p,'.open-icon-wrap')).tap();await ready(p,'.workbench-drawer .horitical-item');for(const e of await p.$$('.workbench-drawer .horitical-item'))if((await e.text()).includes('推荐好友')){await e.tap();break;}p=await current('packages/membership/invite');await ready(p,'.invite-title');pass('工作台侧边菜单推荐入口通过');
  p=await launch('/pages/messages/index');await(await ready(p,'.custom-icon')).tap();await ready(p,'.workbench-drawer .horitical-item');for(const e of await p.$$('.workbench-drawer .horitical-item'))if((await e.text()).includes('推荐好友')){await e.tap();break;}await current('packages/membership/invite');pass('消息页侧边菜单推荐入口通过');
  await mock(base,true);p=await launch('/packages/membership/invite');assert((await(await ready(p,'.loading-page')).text()).includes('邀请信息暂不可用'));await shot('error');await mock();p=await launch('/packages/membership/invite');await ready(p,'.invite-empty');pass('接口失败状态和重新加载恢复通过');
  const pending={...base,registered:2,pendingDays:6,total:2,records:[1,2].map(i=>({id:'pending-'+i,kind:'registration',days:3,createdAt:1794035000-i,appliedAt:0}))};await mock(pending);p=await launch('/packages/membership/invite');assert((await(await ready(p,'.pending-rewards')).text()).includes('6 天待领取'));await shot('pending-top');await(await p.$('.records-link')).tap();await p.waitFor(400);assert.equal((await p.$$('.invite-record')).length,2);await shot('pending-records');pass('待领取奖励与明细跳转通过');
  await mock({...pending,membership:{active:true,expiresAt:'',plan:'advanced'}});p=await launch('/packages/membership/invite');assert((await(await ready(p,'.pending-rewards')).text()).includes('有效期尚未配置'));assert.equal(await(await p.$('button.text-button')).attribute('open-type'),'feedback');await shot('missing-expiry');pass('历史无有效期会员提示和反馈入口通过');
  const applied={...base,registered:21,appliedDays:63,total:21,membership:{active:true,expiresAt:'2027-01-01T00:00:00Z',plan:'basic'},records:Array.from({length:20},(_,i)=>({id:'applied-'+i,kind:'registration',days:3,createdAt:1794035000-i,appliedAt:1794035000}))};await mock(applied,false,{...applied,page:2,records:[{...applied.records[0],id:'last-record'}]});p=await launch('/packages/membership/invite');await ready(p,'.invite-stats');await shot('applied-top');await mp.pageScrollTo(100000);await(await ready(p,'.more-records')).tap();for(let i=0;i<30&&(await p.$$('.invite-record')).length!==21;i++)await p.waitFor(100);assert.equal((await p.$$('.invite-record')).length,21);assert.equal(Boolean(await p.$('.more-records')),false);await shot('applied-records');pass('已到账奖励统计与明细分页通过');
  await mock();await mp.evaluate(()=>{wx.removeStorageSync('yingji.session');wx.removeStorageSync('yingji.invitation');});p=await launch('/pages/home/index?inviteCode='+base.code);assert.equal(await mp.evaluate(()=>wx.getStorageSync('yingji.invitation').code),base.code);p=await launch('/packages/account/login-select');assert((await(await ready(p,'.p-login')).text()).includes('已记录好友邀请'));await shot('invited-login');
  await mp.mockWxMethod('login',{code:'synthetic-ui-wechat-code'});await(await p.$('.check-box')).tap();await(await p.$('.login-btn')).tap();p=await current('pages/home/index');assert.equal(await mp.evaluate(()=>Boolean(wx.getStorageSync('yingji.invitation'))),false);assert.equal(await mp.evaluate(()=>wx.getStorageSync('yingji.session').homeId),home.id);await mp.restoreWxMethod('login');pass('邀请链接进入、登录提示、邀请码透传与成功清除通过');
  assert.equal(report.exceptions.length,0,JSON.stringify(report.exceptions));report.passed=true;
 }catch(error){report.failure=error.stack;console.error(error.stack);process.exitCode=1;}finally{clearTimeout(watchdog);if(mp)await mp.disconnect();await fs.writeFile(path.join(output,'runtime.json'),JSON.stringify(report,null,2)+'\n');}
})();
