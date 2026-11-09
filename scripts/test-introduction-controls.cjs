const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const qa = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  async function request(path, data) {
    const response = await fetch(`http://127.0.0.1:8787${path}`, {method: data ? 'PATCH' : 'GET', headers: {Authorization: `Bearer ${qa.token}`, 'Content-Type': 'application/json'}, ...(data ? {body: JSON.stringify(data)} : {})});
    assert.equal(response.status, 200); return response.json();
  }
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, passed: false, steps: [], screenshots: []};
  let original;
  async function shot(name) {
    const file = `${directory}/introduction-controls-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  async function open() {
    const settings = await mp.reLaunch('/pages/introduction/index'); await settings.waitFor('.preview-card'); await settings.waitFor(400);
    const page = await mp.navigateTo('/pages/introduction-content/index'); await page.waitFor('textarea'); await page.waitFor(500); return page;
  }
  try {
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, qa);
    const before = await request('/v1/me'); original = before.home.brandIntroduction;
    assert(original.images.length === 1 && original.cover);
    const images = Array.from({length: 15}, (_, index) => index % 2 ? original.cover : original.images[0]);
    await request('/v1/me/introduction', {images: images.map(url => ({url}))});
    let page = await open();
    assert.equal((await page.$$('#intro-images .drag-item')).length, 15);
    assert.equal(await page.$('#intro-images .add-img'), null);
    assert.equal(String(await (await page.$('textarea')).attribute('maxlength')), '300');
    await shot('maximum-fifteen');
    result.steps.push({action: 'fifteen-images-hide-add-and-text-limit-300', passed: true, fixture: 'API以两份本账号已确认图片交替填入15项，未冒充15次原生上传'});
    const items = await page.$$('#intro-images .drag-item'), grid = await page.$('#intro-images'), offset = await grid.offset();
    const second = items[1], expected = await (await second.$('.media-image')).attribute('src');
    await second.longpress(); await page.waitFor(300);
    await second.touchmove({touches: [{identifier: 0, pageX: offset.left + 40, pageY: offset.top + 40}]});
    await second.touchend(); await page.waitFor(300);
    assert.equal(new URL(await (await (await page.$$('#intro-images .drag-item'))[0].$('.media-image')).attribute('src')).pathname, new URL(expected).pathname);
    await (await page.$('.global-btn')).tap(); await page.waitFor(2400);
    const after = await request('/v1/me');
    assert.equal(new URL(after.home.brandIntroduction.images[0]).pathname, new URL(original.cover).pathname);
    assert.equal(after.quota.usedBytes, before.quota.usedBytes);
    result.steps.push({action: 'longpress-reorder-save-and-quota-unchanged', passed: true});
    page = await open();
    await (await page.$$('.intro-tab'))[1].tap(); await page.waitFor('.upload-content');
    await (await page.$('.global-btn')).tap(); await page.waitFor(2400);
    assert.equal((await mp.currentPage()).path, 'pages/introduction/index');
    assert.equal((await request('/v1/me')).home.brandIntroduction.images.length, 15);
    result.steps.push({action: 'empty-video-save-returns-without-clearing-text', passed: true});
    result.passed = true;
  } catch (failure) {result.failure = failure.message; console.error(failure.stack); process.exitCode = 1;}
  finally {
    if (original) {
      const images = original.images.map(url => ({mediaId: new URL(url).pathname.match(/\/([a-f0-9-]{36})\.[a-z]+$/)[1]}));
      await request('/v1/me/introduction', {images});
      result.testImageListRestored = true;
    }
    await fs.writeFile(`${directory}/introduction-controls-runtime.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({passed: result.passed, checks: result.steps.length});
})();
