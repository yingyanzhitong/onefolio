const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/account-original-session.json'));
  const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${owner.token}`}});
  assert.equal(response.status, 200); const before = await response.json();
  const work = before.home.works.find(item => item.videoUrl?.includes('/yingji/published/'));
  assert(work, '复用原有隔离demo账号的已确认MP4');
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, newUpload: false, screenshots: [], observations: [], progressVerified: false};
  async function frame(name, video) {
    const file = `${directory}/work-detail-video-${name}.png`;
    await mp.screenshot({path: file}); result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    let state;
    try {state = await video.domProperty(['currentTime', 'duration', 'paused', 'ended']);}
    catch (error) {state = {getterFailure: error.message};}
    result.observations.push({name, state});
  }
  try {
    const page = await mp.reLaunch(`/packages/works/detail?home=${owner.homeId}&id=${work.id}&isShare=1`);
    await page.waitFor('.only-video video'); const video = await page.$('video');
    await mp.evaluate(() => {const context = wx.createVideoContext('detailVideo0'); context.pause(); context.seek(0); return true;}); await page.waitFor(150);
    await frame('paused-start', video);
    await mp.evaluate(() => {wx.createVideoContext('detailVideo0').play(); return true;}); await page.waitFor(500); await frame('playing', video);
    await page.waitFor(800); await frame('after-play', video);
    const current = result.observations.map(item => item.state?.[0]);
    result.progressVerified = current.every(value => typeof value === 'number') && current[2] > current[0];
    const mediaResponse = await fetch(work.videoUrl); assert.equal(mediaResponse.status, 200);
    const bytes = Buffer.from(await mediaResponse.arrayBuffer());
    result.media = {bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), matchesLocalFixture: bytes.equals(await fs.readFile('backend/.tmp/fixture.mp4'))};
    const after = await (await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${owner.token}`}})).json();
    assert.equal(after.version, before.version); assert.deepEqual(after.quota, before.quota); result.readOnly = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/work-detail-video-probe.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();
  }
  console.log({frames: result.screenshots.length, progressVerified: result.progressVerified, observations: result.observations, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
