const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';

(async () => {
  const sessions = JSON.parse(await fs.readFile('backend/.tmp/visitor-qa-sessions.json'));
  const owner = sessions.owner, homeId = owner.homeId;
  async function request(path, data, actor = owner) {
    const response = await fetch(`http://127.0.0.1:8787${path}`, {headers: {Authorization: `Bearer ${actor.token}`, 'Content-Type':'application/json'},
      ...(data === undefined ? {} : {method:'PATCH',body:JSON.stringify(data)})});
    assert.equal(response.status,200); return response.json();
  }
  const home = (await request('/v1/me')).home;
  const before = await request(`/v1/me/likes/${homeId}/states`);
  assert.equal(before.works.length,0); assert.equal(before.services.length,0);
  const result = {checkedAt:new Date().toISOString(),productionCompared:false,wholeFeatureAccepted:false,
    formalLoginVerified:false,formalShareSent:false,ordersImplemented:false,steps:[],screenshots:[],exceptions:[],passed:false,sessionRestored:false,likesRestored:false};
  const mp = await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  await fs.writeFile('backend/.tmp/visitor-original-session.json',JSON.stringify(original),{mode:0o600});
  const onException = error => result.exceptions.push({message:String(error.message || error.text || 'Runtime exception').replace(/https?:\/\/\S+/g,'[url]')});
  mp.on('exception',onException);
  async function route(path) {
    for(let attempt=0;attempt<80;attempt++) {const page=await mp.currentPage();if(page?.path===path){await page.waitFor(700);return page;}await new Promise(resolve=>setTimeout(resolve,150));}
    throw new Error(`Route did not open: ${path}`);
  }
  async function poll(check,message) {
    for(let attempt=0;attempt<70;attempt++){if(await check())return;await new Promise(resolve=>setTimeout(resolve,150));}
    throw new Error(message);
  }
  async function shot(name) {
    const page = await mp.currentPage(); await page.waitFor(1000);
    const file=`${directory}/visitor-runtime-${name}.png`;await mp.screenshot({path:file});
    result.screenshots.push({name,file,pagePath:page.path,transitionWaitMs:1000,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  async function step(action,data={}) {result.steps.push({action,passed:true,...data});await fs.writeFile(`${directory}/visitor-personal-runtime.json`,JSON.stringify(result,null,2)+'\n');}
  try {
    await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},owner);
    let page=await mp.reLaunch(`/pages/portfolio/index?home=${homeId}&isShare=1`);await page.waitFor('.like-icon');
    await(await page.$('.like-icon')).tap();page=await route('packages/visitor/index');await page.waitFor('.username');
    assert.equal(await(await page.$('.username')).text(),home.name);
    const rows=await Promise.all((await page.$$('.content .horitical-item')).map(node=>node.text()));
    assert(rows[0].includes('我的订单') && rows[1].includes('我的喜欢'));
    assert(await page.$('.home-icon-wrap'));await shot('personal-from-shared-home');
    await step('shared-home-my-opens-personal-orders-and-likes');
    await(await page.$$('.action-item'))[1].tap();await page.waitFor('.original-contact-popup');await shot('personal-wechat-popup');
    await(await page.$('.original-contact-popup .close-icon')).tap();
    await step('personal-wechat-popup-opens-and-closes');
    const personalShare=await mp.evaluate(()=>getCurrentPages().slice(-1)[0].onShareAppMessage({from:'menu'}));
    assert.equal(personalShare.title,home.name);assert(personalShare.path.includes('/packages/visitor/index?') && personalShare.path.includes(`home=${homeId}`));
    await step('personal-share-callback-preserves-home');
    await(await page.$$('.content .horitical-item'))[1].tap();page=await route('packages/visitor/likes');await page.waitFor('.work-empty');
    assert((await(await page.$('.empty-txt')).text()).includes('暂无喜欢作品'));await shot('empty-works');
    await(await page.$$('.m-tab'))[1].tap();await page.waitFor(500);
    assert((await(await page.$('.empty-txt')).text()).includes('暂无喜欢套餐'));await shot('empty-services');
    await step('personal-my-likes-and-both-empty-tabs');
    page=await mp.reLaunch(`/pages/works/index?home=${homeId}&isShare=1`);await page.waitFor('.work-name');
    const name=await(await page.$('.work-name')).text();const first=home.works.find(item=>item.name===name.trim());assert(first,'实际渲染作品应能映射原主页');
    await(await page.$('.work-name .like-wrap image')).tap();
    await poll(async()=> (await request(`/v1/me/likes/${homeId}/states`)).works.includes(first.id),'作品喜欢未写入');
    await shot('work-liked');await step('work-list-like-button-persists');
    await(await page.$('.like-icon')).tap();page=await route('packages/visitor/index');await page.waitFor('.username');
    await(await page.$$('.content .horitical-item'))[1].tap();page=await route('packages/visitor/likes');await page.waitFor('.list-item');
    assert((await(await page.$('.work-name')).text()).includes(first.name));
    await(await page.$('.like-wrap')).tap();await poll(async()=>!(await request(`/v1/me/likes/${homeId}/states`)).works.includes(first.id),'取消喜欢未写入');
    await mp.reLaunch(`/packages/visitor/likes?home=${homeId}`);page=await route('packages/visitor/likes');await page.waitFor('.work-empty');
    await step('my-likes-unlike-persists-after-reentry');
    for(const item of home.works.slice(0,23))await request(`/v1/me/likes/${homeId}/work/${item.id}`,{liked:true});
    for(const item of home.services)await request(`/v1/me/likes/${homeId}/service/${item.id}`,{liked:true});
    page=await mp.reLaunch(`/packages/visitor/likes?home=${homeId}`);await page.waitFor('.list-item');
    assert.equal((await page.$$('.list-item')).length,10);
    for(let index=0;index<5 && (await page.$$('.list-item')).length<23;index++){await(await page.$('.like-works-list')).scrollTo(0,100000);await page.waitFor(600);}
    assert.equal((await page.$$('.list-item')).length,23);await shot('liked-works-pagination');
    await step('liked-works-scroll-pagination',{items:23,fixtures:'23个喜欢状态由本机API预置'});
    await(await page.$$('.m-tab'))[1].tap();await page.waitFor('.combo-item');assert.equal((await page.$$('.combo-item')).length,home.services.length);await shot('liked-service');
    await step('liked-service-tab',{fixture:'喜欢状态由本机API预置；详情按钮另见套餐详情专项操作'});
    const share=await mp.evaluate(()=>getCurrentPages().slice(-1)[0].onShareAppMessage({from:'button'}));
    assert(share.path.includes('&share=') && share.path.includes(`home=${homeId}`));
    assert(!share.path.includes(owner.token));
    await mp.evaluate(()=>{wx.removeStorageSync('yingji.session');return true;});
    page=await mp.reLaunch(share.path);await page.waitFor('.list-item');assert.equal((await page.$$('.list-item')).length,10);assert(await page.$('.likes-home'));
    await step('liked-list-share-cold-opens-without-account-session',{formalCardSent:false});
    await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},sessions.other);
    page=await mp.reLaunch(`/packages/visitor/likes?home=${homeId}`);await page.waitFor('.work-empty');
    assert.equal((await request(`/v1/me/likes/${homeId}/states`,undefined,sessions.other)).works.length,0);
    await step('second-account-private-likes-are-empty');
    assert.equal(result.exceptions.length,0);result.passed=true;
  }catch(error){result.failure=error.message;process.exitCode=1;}
  finally {
    try {
      for(const item of home.works)await request(`/v1/me/likes/${homeId}/work/${item.id}`,{liked:false});
      for(const item of home.services)await request(`/v1/me/likes/${homeId}/service/${item.id}`,{liked:false});
      assert.deepEqual(await request(`/v1/me/likes/${homeId}/states`),{homeId,works:[],services:[]});result.likesRestored=true;
      await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},original);result.sessionRestored=true;
      await mp.reLaunch('/pages/home/index');
    }catch(error){result.cleanupFailure=error.message;result.passed=false;process.exitCode=1;}
    finally{mp.removeListener('exception',onException);await fs.writeFile(`${directory}/visitor-personal-runtime.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();}
  }
  console.log({passed:result.passed,steps:result.steps.length,likesRestored:result.likesRestored,sessionRestored:result.sessionRestored,failure:result.failure});
})().catch(error=>{console.error(error.message);process.exitCode=1;});
