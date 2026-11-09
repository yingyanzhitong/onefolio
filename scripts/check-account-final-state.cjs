const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';

(async () => {
  const original = JSON.parse(await fs.readFile('backend/.tmp/account-original-session.json'));
  const qa = JSON.parse(await fs.readFile('backend/.tmp/account-qa-session.json'));
  const config = JSON.parse(await fs.readFile('project.config.json'));
  assert.equal(config.miniprogramRoot, 'dist/');
  const provenance = JSON.parse(await fs.readFile(`${directory}/account-baseline-provenance.json`));
  const sourceRoot = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
  for (const file of provenance.files) assert.equal(createHash('sha256').update(await fs.readFile(path.join(sourceRoot, file.file))).digest('hex'), file.sha256);
  const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${qa.token}`}});
  assert.equal(response.status, 200); const account = await response.json();
  assert.equal(account.home.name, '片刻留光登录验收');
  assert(account.home.logo); assert.equal(account.quota.usedBytes, 852); assert.equal(account.quota.reservedBytes, 0);
  const privateFiles = ['account-qa-credentials.json', 'account-qa-session.json', 'account-original-session.json', 'account-history-original-session.json'];
  for (const file of privateFiles) assert.equal((await fs.stat(`backend/.tmp/${file}`)).mode & 0o777, 0o600);
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  let state;
  try {
    const sessionRestored = await mp.evaluate(value => JSON.stringify(wx.getStorageSync('yingji.session') || null) === JSON.stringify(value), original);
    assert(sessionRestored, '应恢复原工作台会话');
    await mp.reLaunch('/pages/home/index');
    const flags = await mp.evaluate(() => ({account: Boolean(wx.getStorageSync('account.fixture.enabled')), homeVideo: Boolean(wx.getStorageSync('home-video.fixture.enabled'))}));
    assert(!flags.account && !flags.homeVideo);
    state = {checkedAt: new Date().toISOString(), projectRoot: config.miniprogramRoot, originalSessionRestored: sessionRestored, sourceFilesUnchanged: provenance.files.length, privateFilesMode600: privateFiles.length, fixtureFlags: flags, homeId: qa.homeId, quota: account.quota, actualCosAvatarUploads: 3, eachUploadBytes: 284, deployed: false, productionCompared: false, wholeFeatureAccepted: false};
  } finally {await mp.disconnect();}
  await fs.writeFile(`${directory}/account-final-state.json`, JSON.stringify(state, null, 2) + '\n');
  console.log(state);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
