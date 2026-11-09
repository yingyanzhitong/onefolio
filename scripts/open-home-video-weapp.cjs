const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const session = JSON.parse(await fs.readFile('backend/.tmp/home-video-qa-session.json'));
  const response = await fetch('http://127.0.0.1:8787/v1/me', {headers:{Authorization:`Bearer ${session.token}`}});
  assert.equal(response.status,200);
  const account = await response.json();
  await fs.writeFile('backend/.tmp/home-video-original-account.json',JSON.stringify(account),{mode:0o600});
  const result = {checkedAt:new Date().toISOString(),productionCompared:false,wholeFeatureAccepted:false,steps:[],screenshots:[]};
  const mp = await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
  async function route(path) {
    for (let index=0;index<60;index++) {const page=await mp.currentPage();if(page?.path===path){await page.waitFor(700);return page;}await new Promise(resolve=>setTimeout(resolve,200));}
    throw new Error(`Route did not open: ${path}`);
  }
  async function shot(name) {
    const file=`${directory}/home-video-${name}.png`;await mp.screenshot({path:file});
    result.screenshots.push({name,file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  try {
    const original = await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);
    if (original?.homeId!==session.homeId) await fs.writeFile('backend/.tmp/home-video-original-session.json',JSON.stringify(original),{mode:0o600});
    await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},session);
    let page=await mp.reLaunch('/pages/home/index');await page.waitFor('.user-index_entry');await page.waitFor(700);
    await(await page.$('.user-baseinfo')).tap();page=await route('packages/media/overview');await page.waitFor('.username');await page.waitFor(1200);
    assert.equal(await(await page.$('.username')).text(),account.home.name);
    const modules=await page.$$('.m-module__info');assert.equal(modules.length,5);
    await shot('overview-first');result.steps.push({action:'workbench-profile-opens-overview',passed:true});
    await(await modules[1].$('.empty-txt')).tap();page=await route('packages/media/home-video');await page.waitFor('.upload-content');await page.waitFor(1000);
    assert((await(await page.$('.upload-info')).text()).includes('30M'));await shot('native-empty');
    result.steps.push({action:'overview-video-edit-opens-empty-settings',passed:true});
    await(await page.$('.upload-content')).tap();result.nativeVideoChooserRequested=true;
  } catch (error) {result.failure=error.message;process.exitCode=1;}
  finally {await fs.writeFile(`${directory}/home-video-open-runtime.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();}
  console.log({steps:result.steps.length,nativeVideoChooserRequested:result.nativeVideoChooserRequested,failure:result.failure});
})().catch(error=>{console.error(error.message);process.exitCode=1;});
