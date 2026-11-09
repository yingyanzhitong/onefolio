const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const suite=process.env.WORK_LIST_THEME_MATRIX==='1'?'work-theme':'work-list';
const directory='evidence/visual-reference/2026-11-05';
(async()=>{
 const provenance=JSON.parse(await fs.readFile(`${directory}/${suite}-baseline-provenance.json`));
 for(const file of provenance.files)assert.equal(createHash('sha256').update(await fs.readFile(path.join(file.sourceRoot,file.file))).digest('hex'),file.sha256);
 const compiler=JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
 const pages=compiler.pages.length+compiler.subPackages.reduce((sum,group)=>sum+group.pages.length,0);
 assert(compiler.passed&&pages===57);assert.equal(JSON.parse(await fs.readFile('project.config.json')).miniprogramRoot,'dist/');
 const switchResult=JSON.parse(await fs.readFile(`${directory}/${suite}-project-switch.json`));assert(switchResult.originalBytesRestored&&switchResult.privateConfigBytesRestored&&!switchResult.failure);
 const owners=JSON.parse(await fs.readFile('backend/.tmp/work-list-qa-sessions.json')),before=JSON.parse(await fs.readFile(`backend/.tmp/${suite}-before-capture.json`));
 const qa=[];
 for(const [mode,owner]of Object.entries(owners)){
  const response=await fetch('http://127.0.0.1:8787/v1/me',{headers:{Authorization:`Bearer ${owner.token}`}});assert.equal(response.status,200);const current=await response.json();
  assert.deepEqual(current.home,before[mode].home);assert.deepEqual(current.quota,before[mode].quota);
  qa.push({mode,homeConfigurationRestored:true,quotaUnchanged:true,usedBytes:current.quota.usedBytes,reservedBytes:current.quota.reservedBytes,versionBefore:before[mode].version,versionAfter:current.version,versionRestored:false});
 }
 const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});let state;
 try{
  const original=JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
  state=await mp.evaluate(value=>({originalSessionRestored:JSON.stringify(wx.getStorageSync('yingji.session')||null)===JSON.stringify(value),fixtureFlags:Object.fromEntries(['work-list','onboarding','calendar','watermark','official','examples','collaboration','guide','account','home-video','work-detail'].map(name=>[name,Boolean(wx.getStorageSync(name+'.fixture.enabled'))])),workListCasePresent:Boolean(wx.getStorageSync('work-list.fixture.case'))}),original);
  assert(state.originalSessionRestored,'会话改变，请核对，不覆盖用户会话');assert(Object.values(state.fixtureFlags).every(value=>!value));assert(!state.workListCasePresent);
  await mp.reLaunch('/pages/home/index');assert.equal((await mp.currentPage()).path,'pages/home/index');
 }finally{await mp.disconnect();}
 const result={checkedAt:new Date().toISOString(),...state,projectRoot:'dist/',compiledPages:pages,sourceFilesUnchanged:provenance.files.length,sourceStyleAdapters:provenance.styleAdapters,mainBytes:compiler.mainPackageBytes,qa,newQaAccounts:suite==='work-theme'?0:3,newCloudUploads:0,qaMedia:'D1中种入原版公开图片URL，未上传新对象',deployed:false,cdnConnected:false,originalNativeCompared:false,wholeFeatureAccepted:false};
 await fs.writeFile(`${directory}/${suite}-final-state.json`,JSON.stringify(result,null,2)+'\n');console.log({pages,sourceFilesUnchanged:provenance.files.length,sessionRestored:state.originalSessionRestored,qaRestored:qa.length});
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
