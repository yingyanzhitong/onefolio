const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const config = JSON.parse(await fs.readFile('project.config.json'));
  assert.equal(config.miniprogramRoot, 'dist/');
  const provenance = JSON.parse(await fs.readFile(`${directory}/work-detail-baseline-provenance.json`));
  const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
  for (const file of provenance.files) assert.equal(createHash('sha256').update(await fs.readFile(path.join(source, file.file))).digest('hex'), file.sha256);
  const sessions = JSON.parse(await fs.readFile('backend/.tmp/work-detail-qa-sessions.json'));
  const videoOwner = JSON.parse(await fs.readFile('backend/.tmp/home-video-qa-session.json'));
  const quotas = {};
  for (const session of [...Object.values(sessions), videoOwner]) {
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${session.token}`}});
    assert.equal(response.status, 200); const account = await response.json();
    assert.equal(account.quota.reservedBytes, 0);
    assert.equal(account.quota.usedBytes, session.homeId === videoOwner.homeId ? 607201 : 0);
    if (session.homeId === videoOwner.homeId) assert.equal(account.home.videoUrl, '');
    quotas[session.homeId] = account.quota;
  }
  const privateFiles = ['work-detail-public-reference.json', 'work-detail-qa-sessions.json', 'work-detail-color-video-before.json', 'work-detail-color-video-work.json', 'work-detail-silent-before.json', 'work-detail-silent-media.json'];
  for (const file of privateFiles) assert.equal((await fs.stat(`backend/.tmp/${file}`)).mode & 0o777, 0o600);
  const original = JSON.parse(await fs.readFile('backend/.tmp/account-original-session.json'));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  let state;
  try {
    const restored = await mp.evaluate(value => JSON.stringify(wx.getStorageSync('yingji.session') || null) === JSON.stringify(value), original);
    assert(restored, '原工作台会话应恢复');
    const flags = await mp.evaluate(() => ({account: Boolean(wx.getStorageSync('account.fixture.enabled')), homeVideo: Boolean(wx.getStorageSync('home-video.fixture.enabled')), workDetail: Boolean(wx.getStorageSync('work-detail.fixture.enabled'))}));
    assert(Object.values(flags).every(value => value === false));
    const page = await mp.currentPage(); assert.equal(page.path, 'pages/home/index');
    state = {checkedAt: new Date().toISOString(), projectRoot: config.miniprogramRoot, pagePath: page.path, originalSessionRestored: restored, sourceFilesUnchanged: provenance.files.length, privateFilesMode600: privateFiles.length, fixtureFlags: flags, quotas, retainedNewVideoWorks: 2, actualNewCosUploads: 1, newCosBytes: 112569, homeVideoReferenceRestored: true, deployed: false, cdn: false, productionCompared: false, wholeFeatureAccepted: false};
  } finally {await mp.disconnect();}
  await fs.writeFile(`${directory}/work-detail-final-state.json`, JSON.stringify(state, null, 2) + '\n');
  console.log(state);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
