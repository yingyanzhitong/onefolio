const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {canonical}=require('./prepare-home-video-baseline.cjs');
const directory='evidence/visual-reference/2026-11-04';
async function capture(kind){
 const restored=kind==='restored',session=JSON.parse(await fs.readFile('backend/.tmp/home-video-qa-session.json'));
 const manifest=JSON.parse(await fs.readFile(`${directory}/home-video-baseline-provenance.json`));
 const media=JSON.parse(await fs.readFile('backend/.tmp/home-video-created-media.json'));
 const request=async data=>{const response=await fetch('http://127.0.0.1:8787/v1/me'+(data===undefined?'':'/home/video'),{headers:{Authorization:`Bearer ${session.token}`,'content-type':'application/json'},...(data===undefined?{}:{method:'PATCH',body:JSON.stringify({video:data})})});assert.equal(response.status,200);return response.json();};
 const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
 const result={kind,capturedAt:new Date().toISOString(),productionCompared:false,wholeFeatureAccepted:false,contentSHA256:manifest.canonicalHomeSHA256,values:{},geometry:{},screenshots:[]};
 let previous;
 async function shot(name,page,selectors){await page.waitFor(1500);const file=`${directory}/home-video-paired-${kind}-${name}.png`;await mp.screenshot({path:file});result.screenshots.push({name,file,pagePath:page.path,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});result.geometry[name]={};for(const selector of selectors){const node=await page.$(selector);assert(node,selector);const properties=['font-family','font-size','font-weight','line-height','box-sizing','vertical-align'];const values=await Promise.all(properties.map(property=>node.style(property)));result.geometry[name][selector]={size:await node.size(),offset:await node.offset(),computedStyle:Object.fromEntries(properties.map((property,index)=>[property,values[index]]))};}}
 try{
  if(restored){assert.equal(createHash('sha256').update(await fs.readFile('.reference-weapp/fixtures/home-video.js')).digest('hex'),manifest.fixtureSHA256);await mp.evaluate(()=>{wx.__homeVideoFixtureMode('filled');return true;});}
  else{const account=await request();assert.equal(createHash('sha256').update(JSON.stringify(canonical(account.home))).digest('hex'),manifest.canonicalHomeSHA256);previous=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},session);}
  let page=await mp.reLaunch(restored?'/pages/sub-index/overview/index':'/packages/media/overview');await page.waitFor('.username');await page.waitFor(2000);
  result.values.name=await(await page.$('.username')).text();
  const modules=restored?await Promise.all([2,3,5,7,9].map(id=>page.$(`[u-i="162f3e9f-${id}"]`))):await page.$$('.m-module__info');
  assert.equal(modules.length,5);assert(modules.every(Boolean),'概览模块应实际存在');
  result.values.modules=modules.length;
  if(restored){
   result.values.covers=(await page.data('v')).length;
   result.values.categories=(await page.data('F')).length;
   result.values.works=(await page.data('K')).reduce((count,group)=>count+group.a.length,0);
  }else{
   result.values.covers=(await page.$$('.cover-item')).length;
   result.values.categories=(await page.$$('.work-item')).length;
   result.values.works=(await page.$$('.set-item')).length;
  }
  await mp.pageScrollTo(0);await shot('overview-top',page,['.user-info','.username','.bottom-button']);
  await mp.pageScrollTo(550);await shot('overview-middle',page,['.bottom-button']);
  await mp.pageScrollTo(100000);await shot('overview-bottom',page,['.bottom-button','.p-overview']);
  page=await mp.reLaunch(restored?'/pages/sub-index/index-video/index':'/packages/media/home-video');await page.waitFor('.video-wrapper');await shot('video-filled',page,['.video-wrapper','.upload-info','.example-image','.global-btn']);
  if(restored)await mp.evaluate(()=>{wx.__homeVideoFixtureMode('empty');return true;});else await request(null);
  page=await mp.reLaunch(restored?'/pages/sub-index/index-video/index':'/packages/media/home-video');await page.waitFor('.upload-content');await shot('video-empty',page,['.upload-content','.upload-info','.example-image','.global-btn']);
 }catch(error){result.failure=error.message;throw error;}
 finally{
  try{if(!restored){await request({mediaId:media.id});await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},previous);await mp.reLaunch('/pages/home/index');result.configurationRestored=true;}else await mp.evaluate(()=>{wx.removeStorageSync('home-video.fixture.enabled');wx.removeStorageSync('home-video.fixture.mode');return true;});}
  catch(error){result.restoreFailure=error.message;process.exitCode=1;}
  finally{await fs.writeFile(`${directory}/home-video-paired-${kind}-${result.failure||result.restoreFailure?'failed-'+Date.now():'capture'}.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();}
 }
 console.log({kind,frames:result.screenshots.length});
}
module.exports={capture};
if(require.main===module)capture(process.argv[2]||'migrated').catch(error=>{console.error(error.message);process.exitCode=1;});
