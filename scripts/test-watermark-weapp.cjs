const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const sharp = require('../backend/node_modules/sharp');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const safeFailure = error => String(error.message || error).replace(/https?:\/\/\S+/g, '[url]');

(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/watermark-qa-session.json'));
  const media = JSON.parse(await fs.readFile('backend/.tmp/watermark-media.json'));
  const request = async (path, method = 'GET', body) => {
    const response = await fetch('http://127.0.0.1:8787' + path, {method, headers: {Authorization: `Bearer ${owner.token}`, 'content-type': 'application/json'}, ...(body ? {body: JSON.stringify(body)} : {})});
    assert.equal(response.status, 200); return response.json();
  };
  const before = await request('/v1/me');
  const raw = await fs.readFile('backend/.tmp/watermark-fixture.png');
  assert.equal(hash(raw), media.sha256);
  const originalPixels = await sharp(raw).removeAlpha().raw().toBuffer();
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const originalSession = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, nativeMocksUsed: false, normalEntryVerified: false, entry: 'SDK从作品展示页压栈进入水印设置', nativeUploadUsed: false, nativeImagePreviewVerified: false, api: 'local-worker-and-d1', storage: 'real-private-tencent-cos', cdn: false, screenshots: [], steps: [], imageProcessing: [], exceptions: [], passed: false};
  const exception = error => result.exceptions.push({message: String(error.message || error.text || '运行异常').replace(/https?:\/\/\S+/g, '[url]')});
  mp.on('exception', exception);
  const wait = async (test, message) => {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await test()) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error(message);
  };
  const screenshot = async name => {
    const file = `${directory}/watermark-runtime-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: hash(await fs.readFile(file))});
  };
  const settingsPage = async () => {
    const parent = await mp.reLaunch('/pages/work-display/index');
    await wait(async () => Boolean(await parent.$('.work-wrap')), '作品展示父页面未就绪');
    await parent.waitFor(400);
    const page = await mp.navigateTo('/packages/watermark/index');
    await wait(async () => Boolean(await page.$('.evan-switch')), '水印设置未就绪');
    return page;
  };
  try {
    await request('/v1/me/watermark', 'PATCH', {enabled: false, content: '图秀主页', distribution: 0, transparency: 25});
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, owner);
    for (const distribution of [0, 1, 2]) {
      let page = await settingsPage();
      const previous = await request('/v1/me/watermark');
      if (!previous.config.enabled) await (await page.$('.evan-switch')).tap();
      await (await page.$('input')).input('水印联调');
      await (await page.$$('.sort-item'))[distribution].tap();
      await (await page.$('.btn')).tap();
      await wait(async () => (await mp.currentPage())?.path === 'pages/work-display/index', '保存未返回作品展示页');
      const saved = await request('/v1/me/watermark');
      assert.deepEqual(saved.config, {enabled: true, content: '水印联调', distribution, transparency: 25});
      result.steps.push({action: '实际设置并保存水印后返回', distribution, passed: true});
      page = await settingsPage();
      assert.equal(await (await page.$('input')).value(), '水印联调');
      const icons = await page.$$('.sort-item image');
      assert((await icons[distribution].property('src')).includes('checked-icon.png'));
      await screenshot(`settings-${distribution}`);
      result.steps.push({action: '重新进入读取持久化配置', distribution, passed: true});
      await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
      const publicHome = await request(`/v1/public/homes/${owner.homeId}`);
      assert(publicHome.watermarkSuffix);
      page = await mp.reLaunch(`/packages/works/detail?home=${owner.homeId}&id=${media.workId}&isShare=1`);
      await wait(async () => Boolean(await page.$('.detail-image image')), '访客作品图片未加载');
      const image = await page.$('.detail-image image');
      await wait(async () => await image.style('opacity') === '1', '水印图片未完成真实加载');
      const url = await image.property('src');
      assert(url.includes(publicHome.watermarkSuffix), '实际图片节点未使用水印参数');
      const native = await mp.callWxMethod('getImageInfo', {src: url});
      assert.equal(native.width, 1200); assert.equal(native.height, 800);
      const response = await fetch(url); assert.equal(response.status, 200);
      const bytes = Buffer.from(await response.arrayBuffer());
      const pixels = await sharp(bytes).removeAlpha().raw().toBuffer();
      assert.equal(pixels.length, originalPixels.length);
      let changed = 0, minX = 1200, minY = 800, maxX = -1, maxY = -1;
      for (let index = 0; index < pixels.length; index += 3) {
        if (Math.max(...[0, 1, 2].map(channel => Math.abs(pixels[index + channel] - originalPixels[index + channel]))) <= 5) continue;
        const x = index / 3 % 1200, y = Math.floor(index / 3 / 1200);
        changed++; minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
      assert(changed > 100, '水印处理未改变足够像素');
      if (distribution === 0) assert(minX > 700 && minY > 600, '右下水印位置不正确');
      if (distribution === 1) assert(minX > 300 && maxX < 900 && minY > 200 && maxY < 600, '居中水印位置不正确');
      if (distribution === 2) assert(maxX - minX > 800 && maxY - minY > 500, '平铺水印未覆盖画面');
      const file = `${directory}/watermark-cos-processed-${distribution}.png`;
      await fs.writeFile(file, bytes);
      result.imageProcessing.push({distribution, status: response.status, file, bytes: bytes.length, sha256: hash(bytes), nativeWidth: native.width, nativeHeight: native.height, changedPixels: changed, changedBounds: {minX, minY, maxX, maxY}, originalUrlExported: false});
      await screenshot(`guest-photo-${distribution}`);
      result.steps.push({action: '未登录访客实际显示COS水印图并校验像素位置', distribution, passed: true});
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, owner);
    }
    const page = await settingsPage();
    await (await page.$('.evan-switch')).tap();
    await (await page.$('.btn')).tap();
    await wait(async () => (await mp.currentPage())?.path === 'pages/work-display/index', '关闭水印保存未返回');
    assert.equal((await request('/v1/me/watermark')).config.enabled, false);
    const after = await request('/v1/me');
    const afterWork = after.home.works.find(work => work.id === media.workId);
    const response = await fetch(afterWork.images[0]); assert.equal(response.status, 200);
    assert.equal(hash(Buffer.from(await response.arrayBuffer())), media.sha256, '原COS文件发生变化');
    assert.deepEqual(after.quota, before.quota);
    assert.equal(after.home.works.length, before.home.works.length);
    assert.equal(after.home.watermarkSuffix, undefined);
    result.originalObjectUnchanged = true; result.quotaUnchanged = true; result.watermarkDisabledAtEnd = true;
    result.steps.push({action: '实际关闭保存，原对象哈希、配额与作品数保持一致', passed: true});
    assert.equal(result.exceptions.length, 0, '发生未处理异常');
    result.passed = true;
  } catch (error) {result.failure = safeFailure(error); process.exitCode = 1;}
  finally {
    try {
      const current = await request('/v1/me/watermark');
      if (current.config.enabled) await request('/v1/me/watermark', 'PATCH', {...current.config, enabled: false});
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, originalSession);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    } catch (error) {result.restoreFailure = safeFailure(error); process.exitCode = 1;}
    mp.removeListener('exception', exception);
    await fs.writeFile(`${directory}/watermark-runtime.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({passed: result.passed, steps: result.steps.length, processingChecks: result.imageProcessing.length, failure: result.failure});
})().catch(error => {console.error(safeFailure(error)); process.exitCode = 1;});
