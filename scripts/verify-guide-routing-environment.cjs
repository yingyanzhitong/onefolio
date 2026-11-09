const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const a=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const tmp='backend/.tmp/guide-routing',dir='evidence/guide-routing/2026-11-06',hash=v=>createHash('sha256').update(v).digest('hex');
function matchesFixture(actual,expected){
  if(Array.isArray(expected)){assert.equal(actual.length,expected.length);expected.forEach((value,index)=>matchesFixture(actual[index],value));}
  else if(expected&&typeof expected==='object'){for(const[key,value]of Object.entries(expected))matchesFixture(actual[key],value);}
  else assert.deepEqual(actual,expected);
}
(async()=>{
  const result={checkedAt:new Date().toISOString(),files:[]};
  for(const file of ['project.config.json','project.private.config.json']){const restored=(await fs.readFile(file)).equals(await fs.readFile(`${tmp}/gold-${file}`));assert(restored,file);result.files.push({file,restoredExactly:restored});}
  const gold=JSON.parse(await fs.readFile(tmp+'/gold-storage.json')),device=JSON.parse(await fs.readFile(tmp+'/gold-device.json'));
  const m=await a.connect({wsEndpoint:'ws://127.0.0.1:9425'});
  try{
    const storage=await m.evaluate(()=>Object.fromEntries(wx.getStorageInfoSync().keys.map(k=>[k,wx.getStorageSync(k)])));
    result.changedStorageKeys=[...new Set([...Object.keys(gold),...Object.keys(storage)])].filter(k=>JSON.stringify(gold[k])!==JSON.stringify(storage[k]));assert.deepEqual(result.changedStorageKeys,[]);result.storageKeyCount=Object.keys(storage).length;
    const current=await m.evaluate(()=>wx.getSystemInfoSync());result.changedDeviceFields=['model','windowWidth','windowHeight','pixelRatio','statusBarHeight'].filter(k=>current[k]!==device[k]);assert.deepEqual(result.changedDeviceFields,[]);
    result.currentPath=(await m.currentPage()).path;assert.equal(result.currentPath.replace(/^\//,''),'pages/home/index');
  }finally{await m.disconnect();}
  const fixture=JSON.parse(await fs.readFile(tmp+'/fixture.json')),session=JSON.parse(await fs.readFile(tmp+'/session.json'));assert.equal(session.homeId,fixture.home.id);assert(session.homeId.startsWith('qa-guide-routing-'));
  const response=await fetch('http://127.0.0.1:8788/v1/me',{headers:{authorization:'Bearer '+session.token}});assert(response.ok);const account=await response.json();assert.equal(account.home.id,fixture.home.id);matchesFixture(account.home.works,fixture.home.works);assert.equal(account.home.categories.length,3);result.qaHomeVerified=true;
  const runtime=JSON.parse(await fs.readFile(dir+'/runtime.json'));assert(runtime.passed&&runtime.worksUnchanged&&runtime.quotaUnchanged);result.runtimeFullWorkAndQuotaInvariantVerified=true;
  const provenance=JSON.parse(await fs.readFile(dir+'/source-provenance.json'));result.sourceHashesVerified=0;
  for(const f of provenance.files){assert.equal(hash(await fs.readFile('.priority-reference-weapp/'+f.file)),f.originalSha256);assert.equal(hash(await fs.readFile(tmp+'/reference/'+f.file)),f.referenceSha256);result.sourceHashesVerified++;}
  const assets=JSON.parse(await fs.readFile(dir+'/assets.json'));for(const asset of assets)assert.equal(hash(await fs.readFile(asset.file)),asset.sha256);result.assetHashesVerified=assets.length;
  result.buildFiles=[];
  for(const file of ['package.json','src/components/OriginalFieldRow.tsx','src/packages/guide/categories.tsx','src/pages/work-display/index.tsx','src/packages/works/category-edit.tsx','src/packages/works/manage.tsx','src/packages/works/manage.scss','dist/packages/guide/categories.js','dist/pages/work-display/index.js','dist/packages/works/manage.js','dist/packages/works/manage.wxss'])result.buildFiles.push({file,sha256:hash(await fs.readFile(file))});
  result.passed=true;await fs.writeFile(dir+'/environment-restored.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({passed:true,storageKeys:result.storageKeyCount,changedStorageKeys:result.changedStorageKeys,changedDeviceFields:result.changedDeviceFields,sourceFiles:result.sourceHashesVerified}));
})().catch(error=>{console.error(error.message);process.exitCode=1});
