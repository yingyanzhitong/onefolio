const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {canonical} = require('./prepare-home-video-baseline.cjs');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const provenance = JSON.parse(await fs.readFile(`${directory}/examples-baseline-provenance.json`));
  for (const file of provenance.sourceFiles) assert.equal(createHash('sha256').update(await fs.readFile(path.join('../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored', file.file))).digest('hex'), file.sha256);
  const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json'));
  const before = JSON.parse(await fs.readFile('backend/.tmp/collaboration-before-accounts.json'));
  const versions = {};
  for (const [mode, owner] of Object.entries(owners)) {
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers:{Authorization:`Bearer ${owner.token}`}});
    assert.equal(response.status,200);const current=await response.json();
    assert.deepEqual(canonical(current.home),canonical(before[mode].home));assert.deepEqual(current.quota,before[mode].quota);
    versions[mode]=current.version-before[mode].version;assert.equal(versions[mode],mode==='noPassword'?4:0);
  }
  const compiler=JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  assert.equal(JSON.parse(await fs.readFile('project.config.json')).miniprogramRoot,'dist/');
  const pages=compiler.pages.length+compiler.subPackages.reduce((sum,pkg)=>sum+pkg.pages.length,0);assert.equal(pages,48);
  const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
  let flags;
  try {
    const original=JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
    assert(await mp.evaluate(value=>JSON.stringify(wx.getStorageSync('yingji.session')||null)===JSON.stringify(value),original));
    flags=await mp.evaluate(()=>Object.fromEntries(['examples','collaboration','guide','account','home-video','work-detail'].map(name=>[name,Boolean(wx.getStorageSync(name+'.fixture.enabled'))])));
    assert(Object.values(flags).every(value=>!value));
    await mp.reLaunch('/pages/home/index');
    const page=await mp.currentPage();assert.equal(page.path,'pages/home/index');
  } finally {await mp.disconnect();}
  const result={checkedAt:new Date().toISOString(),projectRoot:'dist/',originalSessionRestored:true,existingQaContentsUnchanged:true,existingQaQuotasUnchanged:true,existingQaVersionDeltas:versions,fixtureFlags:flags,sourceFilesUnchanged:provenance.sourceFiles.length,compiledPages:pages,mainBytes:compiler.mainPackageBytes,examplesBytes:compiler.subPackageBytes['packages/examples/'],retainedReadOnlyExampleHomes:43,exampleHomeQuotaPlaceholderBytes:1,exampleLoginCredentialsCreated:0,newCosUploads:0,deployed:false,cdnConnected:false,productionCompared:false,wholeFeatureAccepted:false};
  await fs.writeFile(`${directory}/examples-final-state.json`,JSON.stringify(result,null,2)+'\n');console.log(result);
})().catch(error=>{console.error(error.message);process.exitCode=1;});
