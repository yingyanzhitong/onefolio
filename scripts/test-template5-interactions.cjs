const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');

const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const home = await (await fetch('http://127.0.0.1:8787/v1/public/homes/reference-5')).json();
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const originalSession = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {
    checkedAt: new Date().toISOString(),
    productionCompared: false,
    nativeMocksUsed: false,
    explicitBackendMutations: false,
    homepageVisitAnalyticsMayWriteLocalD1: true,
    checks: [],
    exceptions: [],
    passed: false,
  };
  const onException = error => result.exceptions.push(String(error.message || error.text || error));
  mp.on('exception', onException);
  async function screenshot(name) {
    const file = `${directory}/template5-interaction-${name}.png`;
    await mp.screenshot({path: file});
    return {file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')};
  }
  async function openHome() {
    const page = await mp.reLaunch('/pages/portfolio/index?home=reference-5');
    await page.waitFor('.theme-5 .classify-work-list .work-item');
    await page.waitFor(600);
    return page;
  }
  async function firstRowPosition() {
    return mp.evaluate(() => new Promise(resolve => {
      const query = wx.createSelectorQuery();
      query.select('.theme-5 .classify-work-list').boundingClientRect();
      query.select('.theme-5 .classify-work-list .work-item').boundingClientRect();
      query.exec(resolve);
    }));
  }
  async function waitForRoute(path) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === path) return page;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('Route did not open: ' + path);
  }
  try {
    await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
    let page = await openHome();
    await mp.pageScrollTo(650);
    await page.waitFor(600);
    const row = await page.$('.theme-5 .classify-work-list');
    const before = await firstRowPosition();
    const y = before[0].top + 50;
    const touch = x => ({identifier: 1, pageX: x, pageY: y, clientX: x, clientY: y});
    await row.touchstart({touches: [touch(340)], changedTouches: [touch(340)]});
    for (const x of [280, 220, 160, 100, 60]) {
      await row.touchmove({touches: [touch(x)], changedTouches: [touch(x)]});
    }
    await row.touchend({touches: [], changedTouches: [touch(60)]});
    await page.waitFor(500);
    const after = await firstRowPosition();
    result.horizontalGesture = {
      sdkTouchEventsSent: true,
      before,
      after,
      scrollObserved: after[1].left < before[1].left - 20,
      screenshot: await screenshot('horizontal-touch'),
    };

    page = await openHome();
    await (await page.$$('.theme-5 .menu-item'))[1].tap();
    await page.waitFor('.original-contact-popup');
    const title = await (await page.$('.original-contact-popup .code-title')).text();
    const expectedTitle = home.qrCode ? '长按添加微信' : '暂未上传二维码';
    const placeholder = Boolean(await page.$('.original-contact-popup .mask-wxcode'));
    result.checks.push({
      name: 'wechat-code-popup', title, expectedTitle, placeholder,
      passed: title === expectedTitle && (Boolean(home.qrCode) || placeholder),
      screenshot: await screenshot('wechat-code-popup'),
    });
    await (await page.$('.original-contact-popup .close-icon')).tap();
    assert.equal(await page.$('.original-contact-popup'), null);
    result.checks.push({name: 'wechat-code-popup-close', passed: true});

    await mp.pageScrollTo(650);
    await page.waitFor(500);
    await (await page.$('.theme-5 .more')).tap();
    page = await waitForRoute('pages/works/index');
    await page.waitFor('.works-page');
    assert.equal(page.path, 'pages/works/index');
    assert.equal(page.query.home, home.id);
    assert.equal(page.query.category, home.categories[0].id);
    result.checks.push({name: 'category-more-to-work-list', passed: true, query: page.query, screenshot: await screenshot('category-work-list')});

    page = await openHome();
    await mp.pageScrollTo(650);
    await page.waitFor(500);
    await (await page.$('.theme-5 .classify-work-list .work-item')).tap();
    page = await waitForRoute('packages/works/detail');
    await page.waitFor(1200);
    const work = home.works.find(item => item.categoryIds.includes(home.categories[0].id));
    assert.equal(page.path, 'packages/works/detail');
    assert.equal(page.query.home, home.id);
    assert.equal(page.query.id, work.id);
    result.checks.push({name: 'work-card-to-detail', passed: Boolean(await page.$('.work-detail-page')), query: page.query, screenshot: await screenshot('work-detail')});

    page = await openHome();
    assert.equal((await page.$$('.theme-5 .category-work-block')).length, 3);
    await mp.pageScrollTo(100000);
    await page.waitFor(1000);
    await mp.pageScrollTo(100000);
    await page.waitFor(600);
    const count = (await page.$$('.theme-5 .category-work-block')).length;
    result.checks.push({name: 'reach-bottom-load-next-categories', initialCount: 3, count, expectedCount: home.categories.length, passed: count === home.categories.length, screenshot: await screenshot('pagination')});
    assert.equal(result.exceptions.length, 0);
    result.passed = result.checks.every(check => check.passed);
    assert(result.passed, '存在未通过的初见交互');
  } catch (error) {
    result.failure = error.message;
    process.exitCode = 1;
  } finally {
    await mp.evaluate(value => {
      if (value) wx.setStorageSync('yingji.session', value);
      else wx.removeStorageSync('yingji.session');
      return true;
    }, originalSession);
    result.originalSessionRestored = true;
    mp.removeListener('exception', onException);
    await fs.writeFile(`${directory}/template5-interactions.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({passed: result.passed, checks: result.checks.map(check => ({name: check.name, passed: check.passed})), horizontalGesture: result.horizontalGesture?.scrollObserved, failure: result.failure});
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
