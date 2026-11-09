const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {canonical}=require('./prepare-home-video-baseline.cjs');
const directory='evidence/visual-reference/2026-11-04';
(async()=>{
 const session=JSON.parse(await fs.readFile('backend/.tmp/home-video-qa-session.json'));
 const original=JSON.parse(await fs.readFile('backend/.tmp/home-video-original-session.json'));
 const request=async()=>{const response=await fetch('http://127.0.0.1:8787/v1/me',{headers:{Authorization:`Bearer ${session.token}`}});assert.equal(response.status,200);return response.json();};
 const before=await request();assert(before.home.videoUrl);
 const result={checkedAt:new Date().toISOString(),productionCompared:false,wholeFeatureAccepted:false,steps:[],screenshots:[],passed:false,sessionRestored:false};
 const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
 async function route(path){for(let index=0;index<70;index++){const page=await mp.currentPage();if(page?.path===path){await page.waitFor(700);return page;}await new Promise(resolve=>setTimeout(resolve,200));}throw Error(`Route did not open: ${path}`);}
 async function shot(name){const file=`${directory}/home-video-runtime-${name}.png`;await mp.screenshot({path:file});result.screenshots.push({name,file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});}
 async function step(action){result.steps.push({action,passed:true});await fs.writeFile(`${directory}/home-video-controls-runtime.json`,JSON.stringify(result,null,2)+'\n');}
 async function acknowledgement(name){const file=`backend/.tmp/home-video-delete-${name}.json`;for(let attempt=0;attempt<600;attempt++){try{const value=JSON.parse(await fs.readFile(file));assert.equal(value.observedBy,'Computer Use');assert.equal(value.confirmed,name==='confirm');return;}catch(error){if(error.code!=='ENOENT')throw error;}await new Promise(resolve=>setTimeout(resolve,500));}throw Error('原生删除弹窗观察仍未完成');}
 try{
  for(const name of ['cancel','confirm'])await fs.rm(`backend/.tmp/home-video-delete-${name}.json`,{force:true});
  await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},session);
  let page=await mp.reLaunch('/packages/media/overview');await page.waitFor('.username');
  await(await(await page.$$('.m-module__info'))[1].$('.edit-icon')).tap();page=await route('packages/media/home-video');await page.waitFor('.video-wrapper');
  await step('overview-existing-video-opens-settings');
  await(await page.$('.global-btn')).tap();page=await route('packages/media/overview');await page.waitFor('video');
  assert.equal(canonical((await request()).home).videoUrl,canonical(before.home).videoUrl);await step('save-existing-video-returns-and-preserves-reference');
  await(await(await page.$$('.m-module__info'))[1].$('.edit-icon')).tap();page=await route('packages/media/home-video');await page.waitFor('.video-wrapper');await shot('existing-video-reentry');
  await(await page.$('.del-icon')).tap();result.pendingNativeAction='cancel';await fs.writeFile(`${directory}/home-video-controls-runtime.json`,JSON.stringify(result,null,2)+'\n');await acknowledgement('cancel');
  assert(await page.$('.video-wrapper'));assert.equal(canonical((await request()).home).videoUrl,canonical(before.home).videoUrl);await step('native-delete-cancel-preserves-video');
  await(await page.$('.del-icon')).tap();result.pendingNativeAction='confirm';await fs.writeFile(`${directory}/home-video-controls-runtime.json`,JSON.stringify(result,null,2)+'\n');await acknowledgement('confirm');
  await page.waitFor('.upload-content');const cleared=await request();assert.equal(cleared.home.videoUrl,'');assert.deepEqual(cleared.quota,before.quota);await shot('deleted-empty');await step('native-delete-confirm-clears-reference-and-retains-quota');
  await(await page.$('.global-btn')).tap();page=await route('packages/media/overview');await page.waitFor('.username');assert(!(await page.$('video')));await step('save-empty-video-returns-to-empty-overview');
  await(await page.$('.user-info .edit-btn')).tap();page=await route('pages/brand-info/index');await page.waitFor('.logo-wrap');await mp.navigateBack();page=await route('packages/media/overview');await step('overview-brand-edit-and-return');
  await(await(await page.$$('.m-module__info'))[0].$('.edit-icon')).tap();page=await route('pages/home-cover/index');await page.waitFor('.p-indexcover');await mp.navigateBack();page=await route('packages/media/overview');await step('overview-cover-edit-and-return');
  await(await page.$$('.bottom-button .btn-item'))[1].tap();page=await route('pages/templates/index');await page.waitFor('.module-item');await mp.navigateBack();page=await route('packages/media/overview');await step('overview-template-entry-and-return');
  await(await page.$$('.bottom-button .btn-item'))[2].tap();page=await route('pages/home-manage/index');await page.waitFor('.p-editindex');await mp.navigateBack();page=await route('packages/media/overview');await step('overview-home-management-and-return');
  await(await page.$('.bottom-button .btn-item')).tap();page=await route('pages/portfolio/index');await page.waitFor('.home-template');await step('overview-preview-opens-current-home');
  const after=await request();assert.deepEqual(canonical(after.home),canonical({...before.home,videoUrl:'',videoPoster:''}));assert.deepEqual(after.quota,before.quota);result.otherFieldsUnchanged=true;result.quotaAfter=after.quota;result.passed=true;
 }catch(error){result.failure=error.message;process.exitCode=1;}
 finally{
  try{await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},original);await mp.reLaunch('/pages/home/index');result.sessionRestored=true;}
  catch(error){result.restoreFailure=error.message;process.exitCode=1;}
  finally{delete result.pendingNativeAction;await fs.writeFile(`${directory}/home-video-controls-runtime.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();}
 }
 console.log({passed:result.passed,steps:result.steps.length,sessionRestored:result.sessionRestored,failure:result.failure});
})().catch(error=>{console.error(error.message);process.exitCode=1});
