const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {canonical} = require('./prepare-home-video-baseline.cjs');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const provenance = JSON.parse(await fs.readFile(`${directory}/watermark-baseline-provenance.json`));
  for (const file of provenance.files) assert.equal(createHash('sha256').update(await fs.readFile(path.join('../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored', file.file))).digest('hex'), file.sha256);
  const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json'));
  const before = JSON.parse(await fs.readFile('backend/.tmp/collaboration-before-accounts.json'));
  const versions = {};
  for (const [mode, owner] of Object.entries(owners)) {
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${owner.token}`}});
    assert.equal(response.status, 200); const current = await response.json();
    assert.deepEqual(canonical(current.home), canonical(before[mode].home));
    assert.deepEqual(current.quota, before[mode].quota);
    versions[mode] = current.version - before[mode].version;
    assert.equal(versions[mode], mode === 'noPassword' ? 4 : 0);
  }
  const owner = JSON.parse(await fs.readFile('backend/.tmp/watermark-qa-session.json'));
  const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${owner.token}`}});
  assert.equal(response.status, 200); const account = await response.json();
  assert.equal(account.home.watermark.enabled, false);
  assert.equal(account.home.works.length, 1);
  assert.equal(account.quota.usedBytes, 14270); assert.equal(account.quota.reservedBytes, 0);
  const compiler = JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  const pages = compiler.pages.length + compiler.subPackages.reduce((sum, group) => sum + group.pages.length, 0);
  assert.equal(pages, 54);
  assert.equal(JSON.parse(await fs.readFile('project.config.json')).miniprogramRoot, 'dist/');
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  let flags;
  try {
    flags = await mp.evaluate(() => Object.fromEntries(['watermark', 'official', 'examples', 'collaboration', 'guide', 'account', 'home-video', 'work-detail'].map(name => [name, Boolean(wx.getStorageSync(name + '.fixture.enabled'))])));
    assert(Object.values(flags).every(value => !value));
    const original = JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
    assert(await mp.evaluate(value => JSON.stringify(wx.getStorageSync('yingji.session') || null) === JSON.stringify(value), original));
    await mp.reLaunch('/pages/home/index');
  } finally {await mp.disconnect();}
  const result = {checkedAt: new Date().toISOString(), projectRoot: 'dist/', compiledPages: pages, sourceFilesUnchanged: provenance.files.length, mainBytes: compiler.mainPackageBytes, watermarkBytes: compiler.subPackageBytes['packages/watermark/'], existingQaContentsUnchanged: true, existingQaQuotasUnchanged: true, existingQaVersionDeltas: versions, originalSessionRestored: true, fixtureFlags: flags, newQaAccounts: 1, newQaWorks: 1, newCosUploads: 1, newBytes: 14270, reservedBytes: 0, watermarkDisabledAtEnd: true, deployed: false, cdnConnected: false, previewImages: '原版公开图片与处理地址', nativeImagePreviewVerified: false, normalEntryVerified: false, productionCompared: false, wholeFeatureAccepted: false};
  await fs.writeFile(`${directory}/watermark-final-state.json`, JSON.stringify(result, null, 2) + '\n');
  console.log(result);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
