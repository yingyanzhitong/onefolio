const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

async function capture(kind) {
  const restored = kind === 'restored';
  const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  async function request(method = 'GET', patch) {
    const response = await fetch('http://127.0.0.1:8787/v1/me/work-display', {method, headers: {Authorization: `Bearer ${owner.token}`, 'content-type': 'application/json'}, ...(patch ? {body: JSON.stringify(patch)} : {})});
    assert.equal(response.status, 200); return response.json();
  }
  const before = restored ? null : await request();
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const onlyEntry = process.env.GUIDE_ENTRY_ONLY === '1';
  const result = onlyEntry ? JSON.parse(await fs.readFile(`${directory}/guide-paired-${kind}-capture.json`)) : {kind, capturedAt: new Date().toISOString(), referenceType: restored ? 'restored-code-local-fixture' : 'migrated-taro-local-worker', productionCompared: false, wholeFeatureAccepted: false, animationsFrozen: false, screenshots: [], geometry: {}, values: []};
  if (onlyEntry) {result.screenshots = result.screenshots.filter(frame => frame.name !== 'step-1-entry'); result.values = result.values.filter(value => value.name !== 'step-1-entry');}
  let original;
  async function shot(name, page, selectors) {
    const file = `${directory}/guide-paired-${kind}-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, pagePath: page.path, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    result.geometry[name] = {};
    for (const selector of selectors) {
      let element;
      if (restored && selector === '.evan-switch') {
        const component = await page.$('[u-i="312e26be-1"]');
        element = component && await component.$('.evan-switch');
        if (!element) await fs.writeFile(`${directory}/guide-switch-component-diagnostic.xml`, await page.wxml());
      } else element = await page.$(selector);
      assert(element, selector);
      result.geometry[name][selector] = {size: await element.size(), offset: await element.offset()};
    }
    await fs.writeFile(`${directory}/guide-${kind}-capture-progress.json`, JSON.stringify(result, null, 2) + '\n');
  }
  try {
    if (restored) await mp.evaluate(() => {wx.setStorageSync('guide.fixture.enabled', true); return true;});
    else {
      original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, owner);
    }
    let page;
    if (!onlyEntry) {
      page = await mp.reLaunch(restored ? '/pages/common/user-guide/index' : '/packages/guide/index');
      await page.waitFor('.step-section'); await page.waitFor(1400);
      for (let step = 1; step <= 4; step++) {
        if (step > 1) {await (await page.$('.next-btn')).tap(); await page.waitFor(1100);}
        const text = await (await page.$('.step-no')).text();
        result.values.push({name: `step-${step}`, text});
        const selectors = ['.step-no', '.step-desc', '.go-to', '.image-content', '.btns'];
        if (step < 4) selectors.push('.show-txt'); else selectors.push('.indicator-dots');
        await shot(`step-${step}`, page, selectors);
      }
      for (const style of [0, 1]) for (const hidden of [false, true]) {
        if (restored) await mp.evaluate(value => {wx.setStorageSync('guide.fixture.config', value); return true;}, {classifyStyle: style, hideAll: hidden});
        else await request('PATCH', {classifyStyle: style, hideAll: hidden});
        page = await mp.reLaunch(restored ? '/pages/sub-index/classify-manage/index' : '/packages/guide/categories');
        await page.waitFor('.choose-item.active'); await page.waitFor(1400);
        const name = `categories-${style}-${hidden ? 'hidden' : 'shown'}`;
        const text = await (await page.$('.choose-item.active .choose-txt')).text();
        result.values.push({name, text, classifyStyle: style, hideAll: hidden});
        await shot(name, page, ['.line-item', '.line-item .title', '.line-item .label', '.evan-switch', '.manage-title', '.choose-item.active', '.choose-item.active image']);
      }
    }
    page = await mp.reLaunch(restored ? '/pages/index/index' : '/pages/home/index');
    for (let index = 0; index < 100 && !await page.$('.step-to'); index++) await page.waitFor(200);
    assert(await page.$('.step-to'), '工作台入口前置条件未满足');
    await (await page.$('.step-to')).tap();
    const guidePath = restored ? 'pages/common/user-guide/index' : 'packages/guide/index';
    for (let index = 0; index < 100; index++) {
      page = await mp.currentPage(); if (page?.path === guidePath) break;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    assert.equal(page?.path, guidePath); await page.waitFor('.step-no'); await page.waitFor(1800);
    result.values.push({name: 'step-1-entry', text: await (await page.$('.step-no')).text()});
    await shot('step-1-entry', page, ['.step-no', '.step-desc', '.go-to', '.image-content', '.btns', '.show-txt']);
  } catch (error) {result.failure = error.message; throw error;}
  finally {
    try {
      if (restored) await mp.evaluate(() => {wx.removeStorageSync('guide.fixture.enabled'); wx.removeStorageSync('guide.fixture.config'); return true;});
      else {
        await request('PATCH', before.config); result.configurationRestored = true;
        await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
        await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
      }
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/guide-paired-${kind}-${result.failure || result.restoreFailure ? 'failed-' + Date.now() : 'capture'}.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({kind, frames: result.screenshots.length});
}
module.exports = {capture};
if (require.main === module) capture(process.argv[2] || 'migrated').catch(error => {console.error(error.message); process.exitCode = 1;});
