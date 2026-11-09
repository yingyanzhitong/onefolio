const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const qa = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, namePositionOptionsVerified: false, passed: false, steps: [], screenshots: []};
  async function account() {
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${qa.token}`}});
    assert.equal(response.status, 200); return response.json();
  }
  async function route(path) {
    for (let index = 0; index < 100; index++) {const p = await mp.currentPage(); if (p?.path === path) {await p.waitFor(400); return p;} await new Promise(resolve => setTimeout(resolve, 200));}
    throw new Error(`Route unavailable: ${path}`);
  }
  async function waitConfig(key, value) {
    for (let index = 0; index < 60; index++) {
      const current = await account();
      if (current.home.workDisplay?.[key] === value) return current;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error(`Config did not persist: ${key}`);
  }
  async function shot(name) {
    const file = `${directory}/work-display-runtime-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  async function record(action, details = {}) {
    result.steps.push({action, passed: true, ...details});
    await fs.writeFile(`${directory}/work-display-runtime.json`, JSON.stringify(result, null, 2) + '\n');
  }
  async function open() {
    const manager = await mp.reLaunch('/pages/home-manage/index'); await manager.waitFor('.horitical-item'); await manager.waitFor(400);
    await (await manager.$$('.horitical-item'))[4].tap();
    const p = await route('pages/work-display/index'); await p.waitFor('.work-wrap'); await p.waitFor(700); return p;
  }
  let previous, before;
  try {
    previous = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
    assert(['demo', qa.homeId].includes(previous.homeId));
    if (previous.homeId === 'demo') await fs.writeFile('backend/.tmp/work-display-original-session.json', JSON.stringify(previous), {mode: 0o600});
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, qa);
    before = await account();
    try {assert.equal(JSON.parse(await fs.readFile('backend/.tmp/work-display-original-fields.json')).homeId, qa.homeId);}
    catch (failure) {if (failure.code !== 'ENOENT') throw failure; await fs.writeFile('backend/.tmp/work-display-original-fields.json', JSON.stringify({homeId: qa.homeId, config: before.home.workDisplay || null}), {mode: 0o600});}
    let page = await open();
    assert.equal((await page.$$('.list .item')).length, 5);
    assert.equal((await page.$$('.items-wrap .item')).length, 2);
    assert.equal((await page.$$('.name-options .choose-item')).length, 0);
    await shot('normal-entry'); await record('normal-manager-entry-and-known-options', {namePositionOptions: 'missing-authenticated-source-response'});
    for (const layout of [4, 3, 2, 0, 1]) {
      const index = [4, 3, 2, 0, 1].indexOf(layout);
      if (index > 2) await (await page.$('.list')).scrollTo(10000, 0);
      await (await page.$$('.list .item'))[index].tap(); await waitConfig('layoutType', layout); await page.waitFor(400);
      const selected = await page.$('.list .selected'); assert(selected);
      assert.equal(await (await selected.$('.info')).text(), ['单列适应', '双列适应', '双列竖图', '单列横图', '双列横图'][index]);
      const visitor = await mp.navigateTo(`/pages/works/index?home=${qa.homeId}&isShare=1`); await visitor.waitFor('.works-page'); await visitor.waitFor(2000);
      const className = await (await visitor.$('.list')).attribute('class');
      const expected = {4: 'auto-single', 3: 'waterfall-list', 2: 'double-list__vertical', 0: '', 1: 'double-list__horitical'}[layout];
      if (expected) assert(className.includes(expected)); else assert(!/auto-single|waterfall-list|double-list__/.test(className));
      assert((await visitor.$$(layout === 3 ? '.waterfall-item' : '.list-item')).length > 0);
      await shot(`visitor-layout-${layout}`);
      await record('layout-click-persists-and-changes-visitor', {layoutType: layout});
      await mp.navigateBack(); page = await route('pages/work-display/index');
    }
    page = await open();
    await (await page.$$('.classification-options .choose-item'))[1].tap(); await waitConfig('classifyStyle', 1);
    let visitor = await mp.navigateTo(`/pages/works/index?home=${qa.homeId}&isShare=1`); await visitor.waitFor('.sort-content2');
    await record('left-classification-menu-in-visitor');
    page = await open();
    if ((await account()).home.workDisplay.hideAll) {await (await page.$('.evan-switch')).tap(); await waitConfig('hideAll', false);}
    await (await page.$('.evan-switch')).tap(); await waitConfig('hideAll', true);
    visitor = await mp.navigateTo(`/pages/works/index?home=${qa.homeId}&isShare=1`); await visitor.waitFor('.sort-item'); await visitor.waitFor(400);
    const labels = await Promise.all((await visitor.$$('.sort-item')).map(item => item.text())); assert(!labels.includes('全部'));
    await record('hide-all-removes-summary-and-selects-first-category');
    page = await open(); await (await page.$('.warn-icon')).tap(); await page.waitFor('.display-help'); await page.waitFor(500); await shot('help-popup');
    await (await page.$('.display-help .close-icon')).tap(); await page.waitFor(400); assert.equal(await page.$('.display-help'), null);
    await (await page.$('.warn-icon')).tap(); await page.waitFor('.display-help'); await (await page.$('.popup-mask')).tap(); await page.waitFor(300); assert.equal(await page.$('.display-help'), null);
    await record('help-open-close-icon-and-mask');
    const work = (await account()).home.works.find(item => !item.videoUrl && item.images.length);
    assert(work);
    const initialPhotos = work.images.length;
    await mp.pageScrollTo(100000); await page.waitFor(400);
    await (await page.$$('.header-options .choose-item'))[1].tap(); await waitConfig('showHeaders', false);
    let detail = await mp.navigateTo(`/pages/detail/index?home=${qa.homeId}&id=${work.id}&kind=work&isShare=1`); detail = await route('packages/works/detail'); await detail.waitFor('.work-name');
    assert.equal(await detail.$('.cover-image'), null); assert.equal((await detail.$$('.detail-image')).length, initialPhotos);
    await record('hidden-detail-cover-keeps-all-body-images');
    page = await open(); await mp.pageScrollTo(100000); await page.waitFor(400); await (await page.$$('.header-options .choose-item'))[0].tap(); await waitConfig('showHeaders', true);
    detail = await mp.navigateTo(`/pages/detail/index?home=${qa.homeId}&id=${work.id}&kind=work&isShare=1`); detail = await route('packages/works/detail'); await detail.waitFor('.cover-image');
    assert.equal((await detail.$$('.detail-image')).length, work.images.filter(url => url !== work.cover).length);
    await record('shown-detail-cover-does-not-duplicate-body-image');
    const hiddenEntries = await mp.reLaunch('/pages/work-display/index?from=work'); await hiddenEntries.waitFor('.work-wrap');
    assert.equal(await hiddenEntries.$('.items-wrap'), null); await shot('from-work');
    await record('from-work-hides-manager-shortcuts');
    assert.deepEqual((await account()).quota, before.quota);
    result.passed = true;
  } catch (failure) {result.failure = failure.message; console.error(failure.stack); process.exitCode = 1;}
  finally {
    try {
      if (before?.home.workDisplay) {
        const response = await fetch('http://127.0.0.1:8787/v1/me/work-display', {method: 'PATCH', headers: {Authorization: `Bearer ${qa.token}`, 'content-type': 'application/json'}, body: JSON.stringify(before.home.workDisplay)});
        assert.equal(response.status, 200); result.configurationRestored = true;
      }
      if (previous !== undefined) {
        await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, previous);
        await mp.reLaunch('/pages/home/index'); result.sessionRestored = true;
      }
    } catch (failure) {result.cleanupFailure = failure.message; result.passed = false; process.exitCode = 1;}
    await fs.writeFile(`${directory}/work-display-runtime.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();
  }
  console.log({passed: result.passed, steps: result.steps.length, failure: result.failure});
})();
