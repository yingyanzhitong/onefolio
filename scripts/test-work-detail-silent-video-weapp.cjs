const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/home-video-qa-session.json'));
  async function request(path = '/v1/me', method = 'GET', body) {
    const response = await fetch(`http://127.0.0.1:8787${path}`, {
      method, headers: {Authorization: `Bearer ${owner.token}`, 'Content-Type': 'application/json'},
      ...(body ? {body: JSON.stringify(body)} : {}),
    });
    assert([200, 201].includes(response.status)); return response.json();
  }
  const before = await request(); assert.equal(before.home.videoUrl, '');
  await fs.writeFile('backend/.tmp/work-detail-silent-before.json', JSON.stringify(before), {mode: 0o600});
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, screenshots: [], steps: [], passed: false, audioStreams: 0};
  async function record(action) {
    result.steps.push({action, passed: true});
    await fs.writeFile(`${directory}/work-detail-silent-video-runtime.json`, JSON.stringify(result, null, 2) + '\n');
  }
  async function shot(name) {
    const file = `${directory}/work-detail-silent-video-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  try {
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, owner);
    let page = await mp.reLaunch('/packages/media/home-video');
    await page.waitFor('.upload-content'); await (await page.$('.upload-content')).tap();
    await record('native-mp4-file-chooser-requested');
    for (let attempt = 0; attempt < 900; attempt++) {
      if (await page.$('.video-wrapper')) break;
      await page.waitFor(500);
    }
    assert(await page.$('.video-wrapper'), '等待原生文件选择和真实COS上传');
    const url = await (await page.$('video')).property('src');
    const mediaId = new URL(url).pathname.match(/\/([a-f0-9-]+)\.mp4$/)?.[1];
    assert(mediaId, '已确认COS媒体ID');
    const response = await fetch(url); assert.equal(response.status, 200);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert(bytes.equals(await fs.readFile('backend/.tmp/ui-cos-video.mp4')));
    result.media = {bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), mediaId};
    await fs.writeFile('backend/.tmp/work-detail-silent-media.json', JSON.stringify({id: mediaId}), {mode: 0o600});
    await shot('uploaded'); await record('native-file-uploaded-and-cos-bytes-verified');
    const created = await request('/v1/me/works', 'POST', {name: '作品详情静音视频验收-20261105', mediaIds: [mediaId]});
    const work = created.work || created.home?.works.find(item => item.videoUrl?.includes(mediaId));
    assert(work?.id); result.retainedTestWork = {id: work.id, homeId: owner.homeId};
    await request('/v1/me/home/video', 'PATCH', {video: null});
    await record('confirmed-media-published-and-home-video-reference-restored');
    page = await mp.reLaunch(`/packages/works/detail?home=${owner.homeId}&id=${work.id}&isShare=1`);
    await page.waitFor('.only-video video');
    await mp.evaluate(() => {const context = wx.createVideoContext('detailVideo0'); context.pause(); context.seek(0); return true;});
    await page.waitFor(300); await shot('paused-start');
    await mp.evaluate(() => {wx.createVideoContext('detailVideo0').play(); return true;});
    await page.waitFor(1800); await shot('playing');
    await page.waitFor(1800); await shot('progress');
    await mp.evaluate(() => {wx.createVideoContext('detailVideo0').pause(); return true;});
    result.nativePropertyGetters = await (await page.$('video')).domProperty(['currentTime', 'duration', 'paused']);
    result.numericProgressVerified = false;
    await record('native-video-context-play-and-three-frame-capture');
    const after = await request();
    assert.equal(after.home.videoUrl, '');
    assert.equal(after.quota.usedBytes - before.quota.usedBytes, bytes.length);
    assert.equal(after.quota.reservedBytes, 0);
    result.quotaBefore = before.quota; result.quotaAfter = after.quota;
    result.homeVideoReferenceRestored = true; result.passed = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {
      const current = await request();
      if (result.media && current.home.videoUrl?.includes(result.media.mediaId)) await request('/v1/me/home/video', 'PATCH', {video: null});
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/work-detail-silent-video-runtime.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({passed: result.passed, steps: result.steps.length, frames: result.screenshots.length, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
