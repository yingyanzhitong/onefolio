const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory='evidence/visual-reference/2026-11-05';
(async()=>{
 const compiler=JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
 const pages=compiler.pages.length+compiler.subPackages.reduce((s,p)=>s+p.pages.length,0);
 assert(compiler.passed&&pages===57);
 const project=JSON.parse(await fs.readFile('project.config.json'));assert.equal(project.miniprogramRoot,'dist/');
 const switched=JSON.parse(await fs.readFile(`${directory}/home-current-project-switch.json`));assert(switched.originalBytesRestored&&switched.privateConfigBytesRestored&&!switched.failure);
 const template5Switches=[];
 for(const suite of['template5-layout','template5-frame','template5-popup','template5-left-frame']){
  const state=JSON.parse(await fs.readFile(`${directory}/${suite}-project-switch.json`));
  assert(state.originalBytesRestored&&state.privateConfigBytesRestored&&!state.failure);
  template5Switches.push({suite,projectRestored:true,privateConfigRestored:true});
 }
 const integrity=JSON.parse(await fs.readFile(`${directory}/home-baseline-integrity.json`));assert(integrity.passed);
 const template9Scenarios=[];
 for(const suite of ['home-nine-empty','home-nine-catalog']){
  const state=JSON.parse(await fs.readFile(`${directory}/${suite}-scenario.json`));
  const project=JSON.parse(await fs.readFile(`${directory}/${suite}-project-switch.json`));
  assert(state.passed&&state.visualGatePassed&&state.restoredFiles.every(file=>file.restored));
  assert(project.originalBytesRestored&&project.privateConfigBytesRestored&&!project.failure);
  template9Scenarios.push({suite,passed:true,temporaryDataRestored:true,projectRestored:true});
 }
 const owners=JSON.parse(await fs.readFile('backend/.tmp/work-list-qa-sessions.json')),before=JSON.parse(await fs.readFile('backend/.tmp/work-theme-before-capture.json'));
 const qa=[];
 for(const[mode,owner]of Object.entries(owners)){
  const response=await fetch('http://127.0.0.1:8787/v1/me',{headers:{Authorization:`Bearer ${owner.token}`}});assert.equal(response.status,200);const current=await response.json();
  assert.deepEqual(current.home,before[mode].home);assert.deepEqual(current.quota,before[mode].quota);
  qa.push({mode,homeConfigurationUnchanged:true,quotaUnchanged:true,usedBytes:current.quota.usedBytes,reservedBytes:current.quota.reservedBytes});
 }
 const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});let state;
 try{
  const original=JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
  state=await mp.evaluate(value=>({originalSessionRestored:JSON.stringify(wx.getStorageSync('yingji.session')||null)===JSON.stringify(value),fixtureFlags:Object.fromEntries(['work-list','onboarding','calendar','watermark','official','examples','collaboration','guide','account','home-video','work-detail'].map(name=>[name,Boolean(wx.getStorageSync(name+'.fixture.enabled'))])),workListCasePresent:Boolean(wx.getStorageSync('work-list.fixture.case'))}),original);
  assert(state.originalSessionRestored,'用户会话改变，请核对，不覆盖');assert(Object.values(state.fixtureFlags).every(x=>!x));assert(!state.workListCasePresent);
  const page=await mp.reLaunch('/pages/home/index');assert.equal(page.path,'pages/home/index');
 }finally{await mp.disconnect();}
 const result={checkedAt:new Date().toISOString(),...state,projectRoot:'dist/',compiledPages:pages,mainPackageBytes:compiler.mainPackageBytes,sourceBaselineIntegrityPassed:integrity.passed,template5Switches,template9Scenarios,qa,newQaAccounts:0,newCloudUploads:0,backendBusinessCodeChanged:false,localReference5InputCorrectedFromOriginalPagedCategorySnapshot:true,analyticsRowsCounted:false,originalNativeCompared:false,wholeAppAccepted:false,deployed:false,cdnConnected:false,foregroundRequested:false};
 await fs.writeFile(`${directory}/home-current-final-state.json`,JSON.stringify(result,null,2)+'\n');console.log({compiledPages:pages,sessionRestored:state.originalSessionRestored,qaUnchanged:qa.length});
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
