const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory='evidence/visual-reference/2026-11-04';
(async()=>{
 const qa=JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json','utf8'));
 const previous=JSON.parse(await fs.readFile('backend/.tmp/cover-original-session.json','utf8'));
 const original=JSON.parse(await fs.readFile('backend/.tmp/cover-original-fields.json','utf8'));
 const headers={Authorization:`Bearer ${qa.token}`,'Content-Type':'application/json'};
 const owner=async()=>{const r=await fetch('http://127.0.0.1:8787/v1/me',{headers});assert.equal(r.status,200);return r.json();};
 const patch=async data=>{const r=await fetch('http://127.0.0.1:8787/v1/me/covers',{method:'PATCH',headers,body:JSON.stringify(data)});assert.equal(r.status,200);};
 const before=await owner(),result={checkedAt:new Date().toISOString(),productionCompared:false,shareImageSeededViaAPI:true,nativeCropVerified:false,steps:[],passed:false};
 const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
 async function route(path){for(let i=0;i<100;i++){const p=await mp.currentPage();if(p?.path===path)return p;await new Promise(r=>setTimeout(r,200));}throw new Error('Route unavailable '+path);}
 async function shareImage(){const p=await mp.reLaunch(`/pages/portfolio/index?home=${qa.homeId}&isShare=1`);await p.waitFor('.home-template');await p.waitFor(1500);return mp.evaluate(()=>getCurrentPages().at(-1).onShareAppMessage({from:'menu'}).imageUrl);}
 try{
  const logoId=new URL(before.home.logo).pathname.match(/\/([a-f0-9-]{36})\.[a-z]+$/)?.[1];assert(logoId);
  await patch({covers:before.home.covers.map(url=>({url})),shareCover:{mediaId:logoId}});
  await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true},qa);
  const configured=(await owner()).home;
  assert.notEqual(new URL(configured.shareCover).pathname,new URL(configured.covers[0]).pathname);
  assert.equal(new URL(await shareImage()).pathname,new URL(configured.shareCover).pathname);
  result.steps.push({action:'existing-share-cover-overrides-carousel-first',passed:true});
  const manager=await mp.reLaunch('/pages/home-manage/index');await manager.waitFor('.horitical-item');await manager.waitFor(1500);
  let page=await mp.navigateTo('/pages/home-cover/index');await page.waitFor('#share-cover-grid .drag-item');await page.waitFor(2000);
  const version=(await owner()).version;await(await page.$('#share-cover-grid .del-image')).tap();await page.waitFor(300);
  assert.equal((await owner()).version,version);assert.equal((await page.$$('#share-cover-grid .add-img')).length,1);
  const file=`${directory}/cover-share-cleared-draft.png`;await mp.screenshot({path:file});result.screenshot={file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')};
  await(await page.$('.global-btn')).tap();await route('pages/home-manage/index');
  const cleared=await owner();assert.equal(cleared.home.shareCover,'');assert.equal(cleared.quota.usedBytes,before.quota.usedBytes);
  assert.equal(new URL(await shareImage()).pathname,new URL(cleared.home.covers[0]).pathname);
  result.steps.push({action:'remove-share-save-falls-back-to-carousel-first',draftOnlyBeforeSave:true,quotaRetained:true,passed:true});
  result.passed=true;
 }catch(error){result.failure=error.message;process.exitCode=1;}
 finally{
  try{await patch({covers:original.covers.map(url=>({url})),shareCover:original.shareCover?{url:original.shareCover}:null});const after=await owner();assert.equal(after.quota.usedBytes,before.quota.usedBytes);assert.equal(after.home.covers.length,original.covers.length);result.originalReferencesRestored=true;result.qaUsedBytes=after.quota.usedBytes;}
  finally{await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true},previous);const page=await mp.reLaunch('/pages/home/index');await page.waitFor('.action-manage');result.originalSessionRestored=true;await mp.disconnect();await fs.writeFile(`${directory}/cover-share-controls-runtime.json`,JSON.stringify(result,null,2)+'\n');}
  if(result.originalReferencesRestored){await fs.rename('backend/.tmp/cover-original-fields.json',`backend/.tmp/cover-restored-fields-${Date.now()}.json`);await fs.rm('backend/.tmp/cover-crop-outcome.json',{force:true});}
 }
 console.log(JSON.stringify({passed:result.passed,steps:result.steps.length,restored:result.originalReferencesRestored,failure:result.failure||null}));
})().catch(error=>{console.error(error.stack);process.exitCode=1});
