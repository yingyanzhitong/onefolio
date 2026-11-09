const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory='evidence/visual-reference/2026-11-04';
(async()=>{
 const credentials=JSON.parse(await fs.readFile('backend/.tmp/account-qa-credentials.json'));
 const result={checkedAt:new Date().toISOString(),productionCompared:false,wholeFeatureAccepted:false,formalWechatLoginVerified:false,smsDelivered:false,legalDocuments:'显式本机联调示例',steps:[],screenshots:[]};
 const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});let previous;
 async function route(path){for(let index=0;index<80;index++){const page=await mp.currentPage();if(page?.path===path){await page.waitFor(700);return page;}await new Promise(resolve=>setTimeout(resolve,150));}throw Error(`Route did not open: ${path}`);}
 async function shot(name){const file=`${directory}/account-runtime-${name}.png`;await mp.screenshot({path:file});result.screenshots.push({name,file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});}
 async function step(action){result.steps.push({action,passed:true});await fs.writeFile(`${directory}/account-open-runtime.json`,JSON.stringify(result,null,2)+'\n');}
 try{
  previous=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);
  if(previous?.homeId!==credentials.homeId)await fs.writeFile('backend/.tmp/account-original-session.json',JSON.stringify(previous),{mode:0o600});
  await mp.evaluate(()=>{wx.removeStorageSync('yingji.session');return true;});
  let page=await mp.reLaunch('/pages/home/index');await page.waitFor('.user-index_entry');await page.waitFor(700);
  await(await page.$('.user-baseinfo')).tap();page=await route('packages/account/login-select');await page.waitFor('.logo-img');await page.waitFor(1200);await shot('selection');await step('guest-workbench-opens-login-selection');
  await(await page.$('.login-mask')).tap();assert(await page.$('.login-protocal.tips'));await shot('selection-agreement-tip');await step('unchecked-one-click-shows-agreement-tip');
  await(await page.$('.other-btn')).tap();page=await route('packages/account/login');await page.waitFor('.login-title');assert((await(await page.$('.login-title')).text()).includes('验证码'));await step('other-login-opens-sms-mode');
  await(await page.$$('.m-input input'))[0].input(credentials.phone);
  await(await page.$('.get-code')).tap();await page.waitFor(200);assert(/\d+S/.test(await(await page.$('.get-code')).text()));await shot('sms-unconfigured-countdown');await step('sms-unconfigured-error-state-retains-original-countdown');
  await(await page.$('.switch-login')).tap();await page.waitFor(300);assert((await(await page.$('.login-title')).text()).includes('账户密码'));await step('switch-to-password-retains-phone');
  const fields=await page.$$('.m-input input');assert.equal(await fields[0].value(),credentials.phone);await fields[1].input(credentials.password);
  for(let index=0;index<60 && await page.$('.global-btn.disabled');index++)await page.waitFor(100);
  assert(!(await page.$('.global-btn.disabled')),'密码填写后登录按钮应启用');
  await(await page.$('.global-btn')).tap();await page.waitFor('.login-protocal.tips');assert.equal(await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null),null);await step('password-login-blocked-without-agreement');
  for(const [index,type]of ['terms','privacy'].entries()){
   await(await page.$$('.login-protocal .tag'))[index].tap();page=await route('packages/account/legal');await page.waitFor('.common-page');await page.waitFor('rich-text');assert(String(await(await page.$('rich-text')).property('nodes')).includes('本机联调'),'本机测试协议应渲染到原生RichText');await shot(`legal-${type}`);await mp.navigateBack();page=await route('packages/account/login');assert(await(await page.$$('.m-input input'))[1].value()===credentials.password,'协议返回后密码输入状态应保留');
  }
  await step('both-local-test-documents-open-and-return-preserving-input');
  await(await page.$('.check-box')).tap();await page.waitFor(200);assert(!(await page.$('.login-protocal.tips')));
  await(await page.$('.global-btn')).tap();page=await route('packages/account/base-info');await page.waitFor('.p-baseinfo');
  const session=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);assert.equal(session.homeId,credentials.homeId);
  await fs.writeFile('backend/.tmp/account-qa-session.json',JSON.stringify(session),{mode:0o600});
  const response=await fetch('http://127.0.0.1:8787/v1/me',{headers:{Authorization:`Bearer ${session.token}`}});assert.equal(response.status,200);const account=await response.json();assert.equal(account.home.logo,'');
  await fs.writeFile('backend/.tmp/account-before-onboarding.json',JSON.stringify(account),{mode:0o600});
  await page.waitFor(1000);await shot('base-info-empty');await step('real-password-login-with-empty-logo-opens-onboarding');
  await(await page.$('.global-btn')).tap();await(await page.$$('.m-input input'))[0].input('片刻留光登录验收');
  await(await page.$('.avatar-img')).tap();result.nativeAvatarChooserRequested=true;
 }catch(error){result.failure=error.message;process.exitCode=1;
  try{if(previous!==undefined){await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},previous);await mp.reLaunch('/pages/home/index');result.sessionRestoredAfterFailure=true;}}catch(restore){result.restoreFailure=restore.message;}
 }finally{await fs.writeFile(`${directory}/account-open-runtime.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();}
 console.log({steps:result.steps.length,nativeAvatarChooserRequested:result.nativeAvatarChooserRequested,failure:result.failure});
})().catch(error=>{console.error(error.message);process.exitCode=1});
