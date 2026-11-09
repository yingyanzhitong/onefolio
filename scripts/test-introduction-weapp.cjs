const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
(async () => {
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const qa = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const headers = {Authorization: `Bearer ${qa.token}`};
  const owner = async () => {const response = await fetch('http://127.0.0.1:8787/v1/me', {headers}); assert.equal(response.status, 200); return response.json();};
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, passed: false, steps: [], screenshots: []};
  async function record(action, details = {}) {
    result.steps.push({action, passed: true, ...details});
    await fs.writeFile(`${directory}/introduction-runtime.json`, JSON.stringify(result, null, 2) + '\n');
  }
  async function route(expected) {
    for (let index = 0; index < 100; index++) {
      const page = await mp.currentPage();
      if (page?.path === expected) {await page.waitFor(500); return page;}
      await sleep(200);
    }
    throw new Error(`Route unavailable: ${expected}`);
  }
  async function open() {
    const manager = await mp.reLaunch('/pages/home-manage/index');
    await manager.waitFor('.horitical-item'); await manager.waitFor(400);
    await (await manager.$$('.horitical-item')).at(-1).tap();
    const page = await route('pages/introduction/index');
    await page.waitFor('.preview-card'); await page.waitFor(500);
    return page;
  }
  async function content(page) {
    await (await page.$$('.horitical-item')).at(-1).tap();
    const child = await route('pages/introduction-content/index');
    await child.waitFor('textarea'); return child;
  }
  async function shot(name) {
    const file = `${directory}/introduction-runtime-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  try {
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, qa);
    const initial = await owner(); assert.equal(initial.home.id, 'qa-profile-20261104');
    let page = await open(); await shot('settings-entry');
    assert.equal(String(await (await page.$$('input'))[0].attribute('maxlength')), '10');
    assert.equal(String(await (await page.$$('input'))[1].attribute('maxlength')), '30');
    await record('normal-management-introduction-entry-and-input-limits');
    await (await page.$$('input'))[0].input(''); await (await page.$('.global-btn')).tap(); await page.waitFor(300);
    assert.equal((await owner()).version, initial.version); assert.equal((await mp.currentPage()).path, 'pages/introduction/index');
    await record('empty-title-does-not-save');
    await (await page.$$('input'))[0].input('品牌图文联调');
    await (await page.$$('input'))[1].input('Brand Story');
    page = await content(page);
    await (await page.$('textarea')).input('不保存的正文');
    await (await page.$$('.align-button'))[2].tap(); await mp.navigateBack();
    page = await route('pages/introduction/index');
    assert.equal(await (await page.$$('input'))[0].value(), '品牌图文联调');
    page = await content(page);
    assert.equal(await (await page.$('textarea')).value(), initial.home.brandIntroduction?.synopsis || '');
    assert.equal(await (await page.$('textarea')).style('text-align'), initial.home.brandIntroduction?.textAlign || 'left');
    await record('child-back-discards-local-text-keeps-parent-metadata-draft');
    const text = '第一行品牌介绍\n第二行同内容对照';
    await (await page.$('textarea')).input(text); await (await page.$$('.align-button'))[2].tap();
    await (await page.$$('.intro-tab'))[1].tap(); await page.waitFor('.upload-content');
    await (await page.$$('.intro-tab'))[0].tap(); await page.waitFor('textarea');
    assert.equal(await (await page.$('textarea')).value(), text);
    assert.equal(await (await page.$('textarea')).style('text-align'), 'right');
    await (await page.$('.global-btn')).tap();
    page = await route('pages/introduction/index');
    let current = await owner();
    assert.equal(current.home.brandIntroduction.title, '品牌图文联调');
    assert.equal(current.home.brandIntroduction.subtitle, 'Brand Story');
    assert.equal(current.home.brandIntroduction.synopsis, text);
    assert.equal(current.home.brandIntroduction.textAlign, 'right');
    await record('child-save-persists-dirty-parent-and-text-alignment');
    const quotaBeforeCover = current.quota.usedBytes;
    await (await page.$('.cover-upload')).tap();
    console.log(JSON.stringify({pickerRequested: 'introduction-cover', file: 'backend/.tmp/ui-cos-image.png'}));
    for (let index = 0; index < 480; index++) {
      if ((await owner()).quota.usedBytes > quotaBeforeCover && await page.$('.cover-upload image')) break;
      await page.waitFor(500);
    }
    const coverImage = await page.$('.cover-upload image'); assert(coverImage, 'Native cover upload did not complete');
    const coverURL = await coverImage.attribute('src');
    const download = await fetch(coverURL); assert.equal(download.status, 200);
    const bytes = Buffer.from(await download.arrayBuffer());
    const expected = await fs.readFile('backend/.tmp/ui-cos-image.png');
    assert.equal(createHash('sha256').update(bytes).digest('hex'), createHash('sha256').update(expected).digest('hex'));
    current = await owner(); assert.equal(current.quota.usedBytes - quotaBeforeCover, expected.length);
    assert.equal(current.home.brandIntroduction.cover, initial.home.brandIntroduction?.cover || '');
    await shot('cover-upload-draft');
    await (await page.$('.global-btn')).tap(); await route('pages/home-manage/index');
    current = await owner(); assert.equal(new URL(current.home.brandIntroduction.cover).pathname, new URL(coverURL).pathname);
    assert.equal(current.home.brandIntroduction.synopsis, text);
    await record('native-cover-real-cos-save-preserves-text', {uploadedBytes: bytes.length, hashVerified: true, cropBehavior: '原版3:2请求失败后回退原图；真机裁剪待测'});
    page = await open(); page = await content(page);
    const imageCount = (await page.$$('#intro-images .drag-item')).length;
    const quotaBeforeImage = (await owner()).quota.usedBytes;
    await (await page.$('#intro-images .add-img')).tap();
    console.log(JSON.stringify({pickerRequested: 'introduction-content-images', file: 'backend/.tmp/ui-cos-image.png'}));
    for (let index = 0; index < 480; index++) {
      if ((await page.$$('#intro-images .drag-item')).length > imageCount) break;
      await page.waitFor(500);
    }
    assert.equal((await page.$$('#intro-images .drag-item')).length, imageCount + 1);
    current = await owner(); assert.equal(current.quota.usedBytes - quotaBeforeImage, expected.length);
    assert.equal((current.home.brandIntroduction.images || []).length, imageCount);
    await shot('content-upload-draft');
    await (await page.$('.global-btn')).tap(); await route('pages/introduction/index');
    current = await owner(); assert.equal(current.home.brandIntroduction.images.length, imageCount + 1);
    await record('native-content-real-cos-draft-and-save', {uploadedBytes: expected.length});
    page = await content(await route('pages/introduction/index'));
    await (await page.$('#intro-images .del-image')).tap(); await mp.navigateBack(); await route('pages/introduction/index');
    assert.equal((await owner()).home.brandIntroduction.images.length, imageCount + 1);
    await record('image-delete-discard-retains-published-list');
    page = await mp.reLaunch(`/pages/about/index?home=${qa.homeId}&isShare=1`); await page.waitFor('.brand-card'); await page.waitFor(800);
    await (await page.$('.brand-card')).tap(); page = await route('pages/brand-article/index'); await page.waitFor('.article-text');
    assert.equal(await (await page.$('.article-text')).text(), text);
    assert.equal((await page.$$('.article-image')).length, imageCount + 1);
    await shot('visitor-reader-unverified-layout');
    await (await page.$('.brand-back')).tap(); await route('pages/about/index');
    await record('visitor-about-entry-content-and-back', {sourceLayoutVerified: false});
    const manager = await mp.reLaunch('/pages/brand-info/index'); await manager.waitFor('.horitical-item');
    const fields = await manager.$$('.horitical-item');
    const entry = [];
    for (const field of fields) if ((await field.text()).includes('品牌介绍')) entry.push(field);
    assert.equal(entry.length, 1); await entry[0].tap(); await route('pages/introduction/index');
    await record('brand-info-secondary-entry');
    result.passed = true;
  } catch (failure) {result.failure = failure.message; process.exitCode = 1; console.error(failure.stack);}
  finally {await fs.writeFile(`${directory}/introduction-runtime.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();}
  console.log({passed: result.passed, steps: result.steps.length, failure: result.failure});
})();
