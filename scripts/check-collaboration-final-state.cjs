const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {canonical} = require('./prepare-home-video-baseline.cjs');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json'));
  const before = JSON.parse(await fs.readFile('backend/.tmp/collaboration-before-accounts.json'));
  const accounts = {}, versionDeltas = {};
  for (const [mode, owner] of Object.entries(owners)) {
    const request = async endpoint => {
      const response = await fetch(`http://127.0.0.1:8787${endpoint}`, {headers: {Authorization: `Bearer ${owner.token}`}});
      assert.equal(response.status, 200); return response.json();
    };
    const first = await request('/v1/me'), collaboration = await request('/v1/me/collaboration'), after = await request('/v1/me');
    assert.equal(first.version, after.version);
    assert.deepEqual(canonical(after.home), canonical(before[mode].home)); assert.deepEqual(after.quota, before[mode].quota);
    versionDeltas[mode] = after.version - before[mode].version;
    if (mode !== 'noPassword') assert.equal(versionDeltas[mode], 0);
    assert.equal(collaboration.eligible, ['password', 'noPassword'].includes(mode));
    assert.equal(collaboration.passwordPhones.length, mode === 'password' ? 1 : 0);
    accounts[mode] = {homeId: owner.homeId, quota: after.quota, eligible: collaboration.eligible, passwordPhoneCount: collaboration.passwordPhones.length};
  }
  const provenance = JSON.parse(await fs.readFile(`${directory}/collaboration-baseline-provenance.json`));
  const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
  for (const file of provenance.files) assert.equal(createHash('sha256').update(await fs.readFile(path.join(source, file.file))).digest('hex'), file.sha256);
  const assets = JSON.parse(await fs.readFile(`${directory}/collaboration-assets.json`));
  for (const file of assets.files) assert.equal(createHash('sha256').update(await fs.readFile(file.file.replace('src/packages/collaboration/assets/', 'dist/packages/collaboration/static/'))).digest('hex'), file.sha256);
  for (const file of ['collaboration-qa-sessions.json', 'collaboration-before-accounts.json', 'collaboration-original-session.json']) assert.equal((await fs.stat(`backend/.tmp/${file}`)).mode & 0o777, 0o600);
  assert.equal(JSON.parse(await fs.readFile('project.config.json')).miniprogramRoot, 'dist/');
  const compiler = JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  const pages = compiler.pages.length + compiler.subPackages.reduce((sum, group) => sum + group.pages.length, 0); assert.equal(pages, 47);
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  let result;
  try {
    const original = JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
    const restored = await mp.evaluate(value => JSON.stringify(wx.getStorageSync('yingji.session') || null) === JSON.stringify(value), original); assert(restored);
    const flags = await mp.evaluate(() => ({collaboration: Boolean(wx.getStorageSync('collaboration.fixture.enabled')), guide: Boolean(wx.getStorageSync('guide.fixture.enabled')), account: Boolean(wx.getStorageSync('account.fixture.enabled')), homeVideo: Boolean(wx.getStorageSync('home-video.fixture.enabled')), workDetail: Boolean(wx.getStorageSync('work-detail.fixture.enabled'))}));
    assert(Object.values(flags).every(value => !value)); assert.equal((await mp.currentPage()).path, 'pages/home/index');
    const nativeImages = [];
    for (const file of ['intro-1.png', 'intro-2.png', 'intro-3.png', 'intro-4.png', 'share.jpg']) {
      const image = await mp.callWxMethod('getImageInfo', {src: `/packages/collaboration/static/${file}`});
      assert(image.width > 0 && image.height > 0); nativeImages.push({file, width: image.width, height: image.height});
    }
    result = {checkedAt: new Date().toISOString(), projectRoot: 'dist/', page: 'pages/home/index', originalSessionRestored: restored, homeContentsRestored: true, quotasUnchanged: true, finalEndpointReadOnly: true, versionDeltas, versionDeltaExplanation: 'noPassword账号由本轮引导回归临时保存设置并恢复内容，版本保持递增', accounts, sourceFilesUnchanged: provenance.files.length, fixtureFlags: flags, nativeImages, assetBytes: assets.totalBytes, compiledPages: pages, mainBytes: compiler.mainPackageBytes, collaborationBytes: compiler.subPackageBytes['packages/collaboration/'], createdQaTenants: 2, newCosUploads: 0, deployed: false, cdn: false, productionCompared: false, actualNativePanelsAccepted: false, wholeFeatureAccepted: false};
  } finally {await mp.disconnect();}
  await fs.writeFile(`${directory}/collaboration-final-state.json`, JSON.stringify(result, null, 2) + '\n'); console.log(result);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
