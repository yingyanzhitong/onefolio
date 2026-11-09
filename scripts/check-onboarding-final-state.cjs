const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory='evidence/visual-reference/2026-11-05';
(async()=>{
  const provenance=JSON.parse(await fs.readFile(`${directory}/onboarding-baseline-provenance.json`));
  for(const file of provenance.files)assert.equal(createHash('sha256').update(await fs.readFile(path.join('../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored',file.file))).digest('hex'),file.sha256);
  const compiler=JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  const count=compiler.pages.length+compiler.subPackages.reduce((sum,group)=>sum+group.pages.length,0);
  assert(compiler.passed && count===56);assert.equal(JSON.parse(await fs.readFile('project.config.json')).miniprogramRoot,'dist/');
  const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
  let flags,sessionRestored;
  try{
    const original=JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
    sessionRestored=await mp.evaluate(value=>JSON.stringify(wx.getStorageSync('yingji.session')||null)===JSON.stringify(value),original);
    assert(sessionRestored,'会话被改变，请核对而不覆盖用户会话');
    flags=await mp.evaluate(()=>Object.fromEntries(['onboarding','calendar','watermark','official','examples','collaboration','guide','account','home-video','work-detail'].map(name=>[name,Boolean(wx.getStorageSync(name+'.fixture.enabled'))])));
    assert(Object.values(flags).every(value=>!value));
    await mp.reLaunch('/pages/home/index');
    assert.equal((await mp.currentPage()).path,'pages/home/index');
  }finally{await mp.disconnect();}
  const result={checkedAt:new Date().toISOString(),projectRoot:'dist/',compiledPages:count,sourceFilesUnchanged:provenance.files.length,mainBytes:compiler.mainPackageBytes,onboardingBytes:compiler.subPackageBytes['packages/onboarding/'],originalSessionRestored:sessionRestored,fixtureFlags:flags,newCloudUploads:0,newQaAccounts:0,deployed:false,cdnConnected:false,originalNativeCompared:false,wholeFeatureAccepted:false};
  await fs.writeFile(`${directory}/onboarding-final-state.json`,JSON.stringify(result,null,2)+'\n');console.log(result);
})().catch(error=>{console.error(error.message);process.exitCode=1;});
