const fs=require('node:fs/promises'),assert=require('node:assert/strict');
const a=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator'),{run}=require('./guide-routing-ui.cjs');
(async()=>{
  const tmp='backend/.tmp/guide-routing',gold=JSON.parse(await fs.readFile(tmp+'/gold-storage.json')),session=JSON.parse(await fs.readFile(tmp+'/session.json')),fixture=JSON.parse(await fs.readFile(tmp+'/fixture.json'));
  assert.equal(session.homeId,fixture.home.id);assert(session.homeId.startsWith('qa-guide-routing-'));
  const m=await a.connect({wsEndpoint:'ws://127.0.0.1:9425'});let result={steps:[],screenshots:[]};const exceptions=[];m.on('exception',e=>exceptions.push(e.message));
  async function account(){const r=await fetch('http://127.0.0.1:8788/v1/me',{headers:{authorization:'Bearer '+session.token}});assert(r.ok);return r.json();}
  try{
    const before=await account();assert.deepEqual(before.home.categories.map(x=>x.name),fixture.home.categories.map(x=>x.name));
    await m.evaluate(value=>{wx.setStorageSync('yingji.session',value);wx.setStorageSync('yingji.workCategories.closeRecommendation',true);wx.removeStorageSync('yingji.workManagement.guide.complete');return true;},session);
    result=await run(m,{state:async()=>{const v=await account();return{categories:v.home.categories.map(({id,name})=>({id,name})),works:v.home.works.map(({id,name})=>({id,name})),config:v.home.workDisplay};}});
    const after=await account();assert.deepEqual(after.quota,before.quota);assert.deepEqual(after.home.works,before.home.works);assert.deepEqual(after.home.workDisplay,before.home.workDisplay);result.quotaUnchanged=true;result.worksUnchanged=true;
  }catch(error){result=error.result||result;result.passed=false;result.failure=error.message;process.exitCode=1;console.error(error.stack);}
  finally{
    try{await m.evaluate(value=>{for(const k of wx.getStorageInfoSync().keys)if(!(k in value))wx.removeStorageSync(k);for(const[k,v]of Object.entries(value))wx.setStorageSync(k,v);return true;},gold);await m.reLaunch('/pages/home/index');const after=await m.evaluate(()=>Object.fromEntries(wx.getStorageInfoSync().keys.map(k=>[k,wx.getStorageSync(k)])));result.changedStorageKeys=[...new Set([...Object.keys(gold),...Object.keys(after)])].filter(k=>JSON.stringify(gold[k])!==JSON.stringify(after[k]));assert.deepEqual(result.changedStorageKeys,[]);}catch(e){result.restoreFailure=e.message;process.exitCode=1;}
    result.exceptions=exceptions;result.checkedAt=new Date().toISOString();await fs.writeFile('evidence/guide-routing/2026-11-06/runtime.json',JSON.stringify(result,null,2)+'\n');await m.disconnect();
  }
  console.log(JSON.stringify({passed:result.passed,steps:result.steps.length,screenshots:result.screenshots.length,failure:result.failure}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
