const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory='evidence/visual-reference/2026-11-05';
(async()=>{
 const home=await(await fetch('http://127.0.0.1:8787/v1/public/homes/qa-work-list-active-20261105')).json();
 assert.equal(home.templateId,1);
 const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
 const originalSession=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);
 const result={checkedAt:new Date().toISOString(),productionCompared:false,actualWechatFavoriteSaved:false,actualMessageSent:false,nativeCallbacksInvokedThroughOfficialSdk:true,explicitBackendMutations:false,homepageVisitAnalyticsMayWriteLocalD1:true,analyticsRowsCounted:false,observations:[],exceptions:[],passed:false};
 const exception=e=>result.exceptions.push({message:String(e.message||e.text||'运行异常').replace(/https?:\/\/\S+/g,'[url]')});mp.on('exception',exception);
 try{
  await mp.evaluate(()=>{wx.removeStorageSync('yingji.session');return true;});
  let page=await mp.reLaunch(`/pages/portfolio/index?home=${home.id}&template=8&isShare=1`);
  await page.waitFor('.theme-8 .contact');
  const values=await mp.evaluate(()=>{const p=getCurrentPages().slice(-1)[0];return{share:p.onShareAppMessage({from:'menu'}),timeline:p.onShareTimeline(),favorite:p.onAddToFavorites()};});
  for(const [kind,v]of Object.entries(values)){
   const params=new URLSearchParams((v.path||v.query).split('?').pop());
   assert.equal(params.get('home'),home.id);assert.equal(params.has('template'),false);assert.equal(params.has('isShare'),kind!=='favorite');assert.equal(v.title,home.name);
  }
  assert.equal(values.favorite.imageUrl,home.covers[0]||'/static/reference/default-home-share.jpg');
  result.metadata=values;
  for(const kind of['favorite','share','timeline']){
   const v=values[kind],url=v.path||`/pages/portfolio/index?${v.query}`;
   page=await mp.reLaunch(url);await page.waitFor('.theme-1 .swiper');
   await page.waitFor(700);assert.equal(await page.$('.theme-8'),null);
   const controls=await mp.evaluate(()=>new Promise(resolve=>wx.createSelectorQuery().selectAll('.custom-nav').boundingClientRect().exec(resolve)));
   const file=`${directory}/home-favorite-reopen-${kind}.png`;await mp.screenshot({path:file});
   result.observations.push({kind,query:page.query,renderedTemplate:1,savedTemplate:home.templateId,previewOverride:8,controls,screenshot:{file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')}});
  }
  assert.equal(result.exceptions.length,0);result.passed=true;
 }catch(e){result.failure=e.message;process.exitCode=1;}
 finally{
  await mp.evaluate(v=>{if(v)wx.setStorageSync('yingji.session',v);else wx.removeStorageSync('yingji.session');return true;},originalSession);result.originalSessionRestored=true;
  mp.removeListener('exception',exception);await fs.writeFile(`${directory}/home-favorite-runtime.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();
 }
 console.log({passed:result.passed,cases:result.observations.length,failure:result.failure});
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
