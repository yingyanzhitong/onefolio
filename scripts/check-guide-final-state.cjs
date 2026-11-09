const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {canonical} = require('./prepare-home-video-baseline.cjs');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const before = JSON.parse(await fs.readFile('backend/.tmp/guide-before-account.json'));
  const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${owner.token}`}});
  assert.equal(response.status, 200); const after = await response.json();
  assert.deepEqual(canonical(after.home), canonical(before.home)); assert.deepEqual(after.quota, before.quota);
  const provenance = JSON.parse(await fs.readFile(`${directory}/guide-baseline-provenance.json`));
  const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
  for (const file of provenance.files) assert.equal(createHash('sha256').update(await fs.readFile(path.join(source, file.file))).digest('hex'), file.sha256);
  assert.equal((await fs.stat('backend/.tmp/guide-before-account.json')).mode & 0o777, 0o600);
  const config = JSON.parse(await fs.readFile('project.config.json')); assert.equal(config.miniprogramRoot, 'dist/');
  const compiler = JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  const pageCount = compiler.pages.length + compiler.subPackages.reduce((count, group) => count + group.pages.length, 0);
  assert.equal(pageCount, 46); assert.equal(compiler.passed, true);
  const original = JSON.parse(await fs.readFile('backend/.tmp/account-original-session.json'));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  let result;
  try {
    const sessionRestored = await mp.evaluate(value => JSON.stringify(wx.getStorageSync('yingji.session') || null) === JSON.stringify(value), original);
    assert.equal(sessionRestored, true);
    const flags = await mp.evaluate(() => ({guide: Boolean(wx.getStorageSync('guide.fixture.enabled')), account: Boolean(wx.getStorageSync('account.fixture.enabled')), homeVideo: Boolean(wx.getStorageSync('home-video.fixture.enabled')), workDetail: Boolean(wx.getStorageSync('work-detail.fixture.enabled'))}));
    assert(Object.values(flags).every(value => !value));
    const page = await mp.currentPage(); assert.equal(page.path, 'pages/home/index');
    result = {checkedAt: new Date().toISOString(), projectRoot: config.miniprogramRoot, pagePath: page.path, originalSessionRestored: sessionRestored, profileHomeContentRestored: true, quotaUnchanged: true, quota: after.quota, sourceFilesUnchanged: provenance.files.length, fixtureFlags: flags, compiledPages: pageCount, mainBytes: compiler.mainPackageBytes, guideBytes: compiler.subPackageBytes['packages/guide/'], newCosUploads: 0, guideAssetsOwnCosMigrated: false, deployed: false, cdn: false, productionCompared: false, wholeFeatureAccepted: false};
  } finally {await mp.disconnect();}
  await fs.writeFile(`${directory}/guide-final-state.json`, JSON.stringify(result, null, 2) + '\n'); console.log(result);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
