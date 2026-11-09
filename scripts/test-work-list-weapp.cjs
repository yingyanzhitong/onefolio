const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory='evidence/visual-reference/2026-11-05';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
 const owners=JSON.parse(await fs.readFile('backend/.tmp/work-list-qa-sessions.json'));
 const original=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);
 await fs.writeFile('backend/.tmp/work-list-original-session.json',JSON.stringify(original),{mode:0o600});await fs.chmod('backend/.tmp/work-list-original-session.json',0o600);
 const result={checkedAt:new Date().toISOString(),nativeMocksUsed:false,productionCompared:false,wholeFeatureAccepted:false,steps:[],screenshots:[],exceptions:[],passed:false};
 const exception=error=>result.exceptions.push({message:String(error.message||error.text||'运行异常').replace(/https?:\/\/\S+/g,'[url]')});mp.on('exception',exception);
 const wait=async(check,message)=>{for(let i=0;i<100;i++){if(await check())return;await pause(100);}throw Error(message);};
 const route=async path=>{await wait(async()=>(await mp.currentPage())?.path===path,'路由未打开 '+path);const p=await mp.currentPage();await p.waitFor(500);return p;};
 const shot=async name=>{const file=`${directory}/work-list-runtime-${name}.png`;await mp.screenshot({path:file});result.screenshots.push({name,file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});};
 const open=async(mode,query='')=>{await mp.reLaunch(`/packages/works/list?home=${owners[mode].homeId}${query}`);const p=await route('packages/works/list');await p.waitFor('.list-item');await p.waitFor(600);return p;};
 const count=async p=>(await p.$$('.list-item')).length;
 const tabs=async p=>p.$$('.m-tab');
 try{
   await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},owners.active);
   let page=await open('active');assert.equal(await count(page),15);assert.equal((await tabs(page)).length,2);assert(await page.$('.fix-bottom'));assert.equal((await page.$$('.site-nav')).length,0);
   result.steps.push({action:'独立访客页首批15项、作品套餐页签及底部操作条',passed:true});await shot('active');
   await(await page.$('.classify-expand-trigger')).tap();assert(await page.$('.classify-expanded-panel'));
   await(await tabs(page))[1].tap();await page.waitFor('.combo-item');assert.equal((await page.$$('.classify-expanded-panel')).length,0);
   await(await tabs(page))[0].tap();await page.waitFor('.classify-expanded-panel');await(await page.$('.classify-expand-trigger')).tap();
   result.steps.push({action:'分类展开后切换套餐再返回，保留原版展开状态并可正常收起',passed:true});
   const categories=await page.$$('.sort-item');await categories[1].tap();await wait(async()=>await count(page)===14,'父分类未过滤');
   const children=await page.$$('.child-item');await children[1].tap();await wait(async()=>await count(page)===7,'子分类未过滤');
   const metadata=await mp.evaluate(()=>{const p=getCurrentPages().slice(-1)[0];return{share:p.onShareAppMessage({from:'button'}),timeline:p.onShareTimeline(),favorite:p.onAddToFavorites()};});
   for(const value of Object.values(metadata)){const text=value.path||value.query;assert(text.includes('home='+owners.active.homeId));assert(text.includes('tabId=7101'));}
   result.steps.push({action:'父子分类过滤，三类分享元数据均保留当前访客主页及父分类',passed:true});await shot('child');
   page=await open('active','&tabId=7102');assert.equal(await count(page),7);assert((await(await page.$$('.sort-item'))[2].attribute('class')).includes('active'));
   result.steps.push({action:'冷开旧tabId参数恢复指定分类',passed:true});
   page=await open('active');const list=await page.$('.list');await list.scrollTo(0,100000);await wait(async()=>await count(page)===21,'第二批没有追加至21项');
   await list.scrollTo(0,0);await page.waitFor(300);await list.scrollTo(0,100000);await wait(async()=>Boolean(await page.$('.source-contact')),'空分页后没有显示页尾');
   result.steps.push({action:'15到21项追加，空分页后显示页尾联系区',passed:true});await shot('end');
   await(await tabs(page))[1].tap();await page.waitFor('.combo-item');assert.equal((await page.$$('.combo-item')).length,3);assert.equal((await page.$$('.fix-bottom')).length,0);
   const serviceCategories=await page.$$('.classify-item');await serviceCategories[2].tap();await wait(async()=>(await page.$$('.combo-item')).length===1,'套餐分类未过滤');
   result.steps.push({action:'切换套餐及套餐分类，底部作品操作条按原版隐藏',passed:true});await shot('services');
   await(await page.$('.header-search-btn')).tap();let search=await route('pages/search/index');assert.equal(search.query.kind,'services');assert.equal(search.query.home,owners.active.homeId);
   result.steps.push({action:'套餐页签搜索保留主页且搜索类型为套餐',passed:true});await mp.navigateBack();page=await route('packages/works/list');
   await(await tabs(page))[0].tap();await page.waitFor('.list-item');await(await page.$('.list-item .img-wrap')).tap();const detail=await route('packages/works/detail');await detail.waitFor('.work-detail-page');assert.equal(detail.query.home,owners.active.homeId);
   result.steps.push({action:'作品详情进入及返回保留访客主页',passed:true});await mp.navigateBack();await route('packages/works/list');
   page=await open('active','&isShare=1');await(await page.$('.fix-left')).tap();const about=await route('pages/about/index');assert.equal(about.query.home,owners.active.homeId);assert.equal(about.query.isShare,'1');
   result.steps.push({action:'底部关于入口保留访问主页及分享身份',passed:true});
   for(const mode of['unopened','expired']){
     page=await open(mode);assert.equal(await count(page),3);assert(await page.$('.source-contact'));
     await(await page.$('.list')).scrollTo(0,100000);await page.waitFor(600);assert.equal(await count(page),3);
     result.steps.push({action:`${mode==='unopened'?'未开通':'已到期'}主页只展示3项，其他账号已登录也不扩大额度`,passed:true});await shot(mode);
   }
   await mp.reLaunch(`/pages/works/index?home=${owners.active.homeId}`);page=await route('pages/works/index');await page.waitFor('.list-item');assert.equal(await count(page),15);assert(await page.$('.site-nav'));assert.equal((await page.$$('.fix-bottom')).length,0);
   result.steps.push({action:'普通作品路由保持底部导航，与独立路由区分',passed:true});
   assert.equal(result.exceptions.length,0);result.passed=true;
 }catch(error){result.failure=error.message;process.exitCode=1;}
 finally{
   await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},original);result.originalSessionRestored=true;
   mp.removeListener('exception',exception);await fs.writeFile(`${directory}/work-list-runtime.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();
 }
 console.log({passed:result.passed,steps:result.steps.length,failure:result.failure});
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
