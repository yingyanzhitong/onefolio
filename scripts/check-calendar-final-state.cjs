const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {canonical} = require('./prepare-home-video-baseline.cjs');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/calendar-baseline-provenance.json`));
  for (const file of source.files) assert.equal(createHash('sha256').update(await fs.readFile(path.join('../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored', file.file))).digest('hex'), file.sha256);
  const lunar = await fs.readFile('src/packages/calendar/lunar-calendar.js');
  assert.equal(createHash('sha256').update(lunar).digest('hex'), source.files.find(file => file.file.endsWith('lunar-alendar.js')).sha256);
  const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json'));
  const before = JSON.parse(await fs.readFile('backend/.tmp/collaboration-before-accounts.json'));
  const versions = {};
  const account = async owner => {
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${owner.token}`}});
    assert.equal(response.status, 200); return response.json();
  };
  for (const [mode, owner] of Object.entries(owners)) {
    const current = await account(owner);
    assert.deepEqual(canonical(current.home), canonical(before[mode].home)); assert.deepEqual(current.quota, before[mode].quota);
    versions[mode] = current.version - before[mode].version; assert.equal(versions[mode], mode === 'noPassword' ? 4 : 0);
  }
  const profile = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const profileBefore = JSON.parse(await fs.readFile('backend/.tmp/calendar-before-profile.json'));
  const profileAfter = await account(profile);
  assert.deepEqual(canonical(profileAfter.home), canonical(profileBefore.home));
  assert.equal(profileAfter.version, profileBefore.version); assert.deepEqual(profileAfter.quota, profileBefore.quota);
  const compiler = JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  const pages = compiler.pages.length + compiler.subPackages.reduce((sum, item) => sum + item.pages.length, 0);
  assert.equal(pages, 55); assert.equal(JSON.parse(await fs.readFile('project.config.json')).miniprogramRoot, 'dist/');
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  let flags, canonicalSessionNeededRestore;
  try {
    const original = JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
    const current = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
    assert([original?.homeId, profile.homeId, ...Object.values(owners).map(owner => owner.homeId)].includes(current?.homeId), '当前会话超出已知QA范围，保留用户会话');
    canonicalSessionNeededRestore = JSON.stringify(current) !== JSON.stringify(original);
    if (canonicalSessionNeededRestore) await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
    flags = await mp.evaluate(() => Object.fromEntries(['calendar', 'watermark', 'official', 'examples', 'collaboration', 'guide', 'account', 'home-video', 'work-detail'].map(name => [name, Boolean(wx.getStorageSync(name + '.fixture.enabled'))])));
    assert(Object.values(flags).every(value => !value));
    assert(await mp.evaluate(value => JSON.stringify(wx.getStorageSync('yingji.session') || null) === JSON.stringify(value), original));
    await mp.reLaunch('/pages/home/index');
  } finally {await mp.disconnect();}
  const result = {checkedAt: new Date().toISOString(), projectRoot: 'dist/', compiledPages: pages, sourceFilesUnchanged: source.files.length, lunarCopiedWithoutChanges: true, mainBytes: compiler.mainPackageBytes, calendarBytes: compiler.subPackageBytes['packages/calendar/'], existingQaContentsUnchanged: true, existingQaQuotasUnchanged: true, existingQaVersionDeltas: versions, profileDataUnchanged: true, profileQuotaUnchanged: true, originalSessionRestored: true, canonicalSessionNeededRestore, fixtureFlags: flags, nativeShareSent: false, newCloudUploads: 0, newQaAccounts: 0, deployed: false, cdnConnected: false, formalShareCodeAvailable: false, previewDelivery: 'original-public-image-addresses', quoteCatalogueComplete: false, backendQuoteSamples: 4, originalNativeCompared: false, wholeFeatureAccepted: false};
  await fs.writeFile(`${directory}/calendar-final-state.json`, JSON.stringify(result, null, 2) + '\n');
  console.log(result);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
