const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/account-original-session.json'));
  const getAccount = async () => {
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${owner.token}`}});
    assert.equal(response.status, 200); return response.json();
  };
  const before = await getAccount();
  const work = before.home.works.find(work => !work.videoUrl && work.images.length === 1 && work.images[0].includes('/yingji/published/'));
  assert(work, '复用独立QA账号已确认的COS图片');
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, storage: 'real-private-tencent-cos', api: 'local-worker-and-d1', cdn: false, newUpload: false, passed: false, screenshots: []};
  try {
    const page = await mp.reLaunch(`/packages/works/detail?home=${owner.homeId}&id=${work.id}&isShare=1`);
    await page.waitFor('.single-work'); await page.waitFor('.detail-image image');
    const image = await page.$('.detail-image image');
    for (let attempt = 0; attempt < 80 && await image.style('opacity') !== '1'; attempt++) await page.waitFor(100);
    assert.equal(await image.style('opacity'), '1');
    const url = await image.property('src'), native = await mp.callWxMethod('getImageInfo', {src: url});
    assert.equal(native.width, 96); assert.equal(native.height, 64);
    const response = await fetch(url); assert.equal(response.status, 200);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert(bytes.equals(await fs.readFile('backend/.tmp/ui-cos-image.png')), '原生图片与测试文件字节应一致');
    const size = await image.size(); assert.equal(size.width, 390); assert.equal(size.height, 260);
    const file = `${directory}/work-detail-real-cos-single.png`; await mp.screenshot({path: file});
    result.screenshots.push({file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    result.media = {bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), nativeWidth: native.width, nativeHeight: native.height, renderedSize: size};
    const after = await getAccount(); assert.equal(after.version, before.version); assert.deepEqual(after.quota, before.quota);
    result.quotaUnchanged = true; result.passed = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/work-detail-real-cos.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();
  }
  console.log({passed: result.passed, originalSessionRestored: result.originalSessionRestored, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
