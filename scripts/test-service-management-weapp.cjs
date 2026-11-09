const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const session = JSON.parse(await fs.readFile('backend/.tmp/services-qa-session.json'));
  assert.equal(session.homeId, 'qa-services-advanced-20261104');
  const headers = {Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json'};
  async function request(path, data, method = 'PATCH') {
    const response = await fetch(`http://127.0.0.1:8787${path}`, {headers, ...(data === undefined && method !== 'DELETE' ? {} : {method, ...(data === undefined ? {} : {body: JSON.stringify(data)})})});
    assert([200, 201].includes(response.status), `${path}: ${response.status}`); return response.json();
  }
  const before = await request('/v1/me');
  const original = JSON.parse(await fs.readFile('backend/.tmp/services-original-session.json'));
  const record = JSON.parse(await fs.readFile('backend/.tmp/services-created-record.json'));
  const savedService = before.home.services.find(item => item.id === record.id); assert(savedService);
  const mediaId = savedService.cover.match(/\/([0-9a-f-]{36})\.[a-z]+(?:\?|$)/)?.[1]; assert(mediaId);
  const created = [];
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false,
    fixtureCreation: 'local-api-reusing-confirmed-owned-media', formalCardSent: false, passed: false, steps: [], screenshots: [], exceptions: [], sessionRestored: false, fixturesRemoved: false};
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const onException = error => result.exceptions.push({message: String(error.message || error.text || 'Runtime exception').replace(/https?:\/\/\S+/g, '[url]')});
  mp.on('exception', onException);
  async function route(path) {
    for (let index = 0; index < 100; index++) {const page = await mp.currentPage(); if (page?.path === path) {await page.waitFor(700); return page;} await new Promise(resolve => setTimeout(resolve, 200));}
    throw new Error(`Route did not open: ${path}`);
  }
  async function shot(name) {
    const file = `${directory}/service-runtime-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  async function step(action, data = {}) {
    result.steps.push({action, passed: true, ...data});
    await fs.writeFile(`${directory}/service-management-runtime.json`, JSON.stringify(result, null, 2) + '\n');
  }
  async function waitFirst(name, page) {
    for (let index = 0; index < 70; index++) {
      const node = await page.$('.combo-list__item .combo-content .title');
      if (node && (await node.text()).includes(name)) return;
      await page.waitFor(150);
    }
    throw new Error(`First row did not change to ${name}`);
  }
  try {
    for (let index = 0; index < 12; index++) {
      const fixture = await request('/v1/me/services', {requestKey: `service-ui-sort-20261104-${index}`, name: `排序套餐${index}`, amount: index === 0 ? 100 : index === 1 ? 5000 : 1000 + index * 50, images: [{mediaId}]}, 'POST');
      created.push(fixture.service.id);
    }
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
    let page = await mp.reLaunch('/pages/home-manage/index'); await page.waitFor('.horitical-item');
    const entries = await Promise.all((await page.$$('.horitical-item')).map(async item => ({item, text: await item.text()})));
    await entries.find(item => item.text.includes('套餐价目')).item.tap(); page = await route('packages/services/index'); await page.waitFor('.combo-list__item');
    assert.equal((await page.$$('.combo-list__item')).length, 10);
    await step('home-management-service-pricelist-entry-and-first-ten');
    async function chooseSort(value, expectedName) {
      await (await page.$('.sort')).tap(); await page.waitFor('.service-sort-popup');
      await (await page.$$('.service-sort-popup .sort-item'))[value].tap();
      if (value === 3) return;
      await page.waitFor(500); await waitFirst(expectedName, page);
    }
    await chooseSort(1, '排序套餐0'); await shot('price-ascending'); await step('ascending-price-sort-click-and-list');
    await chooseSort(2, '排序套餐1'); await step('descending-price-sort-click-and-list');
    await chooseSort(0, '排序套餐11'); await step('creation-order-sort-click-and-list');
    for (let index = 0; index < 6 && (await page.$$('.combo-list__item')).length < 13; index++) {await mp.pageScrollTo(100000); await page.waitFor(700);}
    assert.equal((await page.$$('.combo-list__item')).length, 13, '到达列表底部应加载第二页');
    await shot('pagination-thirteen'); await step('scroll-to-bottom-loads-second-page', {items: 13});
    await mp.pageScrollTo(0); await chooseSort(3);
    page = await route('packages/services/sort'); await page.waitFor('.service-drag-list .combo-item');
    assert.equal((await page.$$('.service-drag-list .combo-item')).length, 13);
    const rows = await page.$$('.service-drag-list .combo-item'), area = await rows[0].offset();
    const moving = rows[1], offset = await moving.offset();
    const orderedBefore = (await request('/v1/me')).home.services.map(item => item.id);
    await moving.touchstart({touches: [{identifier: 0, pageX: offset.left + 80, pageY: offset.top + 30}]}); await page.waitFor(600);
    await moving.touchmove({touches: [{identifier: 0, pageX: area.left + 80, pageY: area.top + 10}]}); await moving.touchend(); await page.waitFor(1000);
    const afterOrder = await request('/v1/me'); assert.equal(afterOrder.home.services[0].id, orderedBefore[1]);
    assert.equal(afterOrder.home.serviceSort, 3); await shot('custom-drag-order'); await step('native-longpress-drag-persists-custom-order');
    await mp.navigateBack(); page = await route('packages/services/index'); await page.waitFor('.combo-list__item');
    const shareId = afterOrder.home.services[0].id; assert(shareId);
    const share = await mp.evaluate(id => getCurrentPages().slice(-1)[0].onShareAppMessage({from: 'button', target: {dataset: {id}}}), shareId);
    assert(share.path && share.path.includes(`id=${shareId}`) && share.path.includes(`home=${session.homeId}`) && share.path.includes('isShare=1'));
    assert(!share.path.includes('ownerPreview'));
    const menu = await mp.evaluate(() => getCurrentPages().slice(-1)[0].onShareAppMessage({from: 'menu'})); assert.equal(menu.path, undefined);
    await step('row-share-callback-has-public-service-identity', {formalCardSent: false});
    await (await page.$('.search-combo .m-input')).tap(); page = await route('packages/services/search');
    const input = await page.$('input'); await input.input('没有对应套餐'); await page.waitFor(200); await input.trigger('confirm'); await page.waitFor('.empty-wrap');
    await step('service-name-search-empty-result');
    await input.input('排序套餐'); await page.waitFor(200); await input.trigger('confirm'); await page.waitFor('.combo-list__item');
    for (let index = 0; index < 6 && (await page.$$('.combo-list__item')).length < 12; index++) {await mp.pageScrollTo(100000); await page.waitFor(700);}
    assert.equal((await page.$$('.combo-list__item')).length, 12); await shot('search-twelve'); await step('service-name-search-and-pagination', {items: 12});
    assert.deepEqual((await request('/v1/me')).quota, before.quota);
    assert.equal(result.exceptions.length, 0);
    result.passed = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {
      for (const id of created) await request(`/v1/me/services/${id}`, undefined, 'DELETE');
      await request('/v1/me/service-settings', {sort: before.home.serviceSort || 0});
      const after = await request('/v1/me');
      const canonical = items => items.map(item => ({...item, cover: item.cover.split(/[?#]/)[0], images: item.images?.map(url => url.split(/[?#]/)[0])}));
      assert.deepEqual(canonical(after.home.services), canonical(before.home.services)); assert.deepEqual(after.quota, before.quota);
      result.fixturesRemoved = true;
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, original); result.sessionRestored = true;
      await mp.reLaunch('/pages/home/index');
    } catch (error) {result.cleanupFailure = error.message; result.passed = false; process.exitCode = 1;}
    finally {mp.removeListener('exception', onException); await fs.writeFile(`${directory}/service-management-runtime.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();}
  }
  console.log({passed: result.passed, steps: result.steps.length, fixturesRemoved: result.fixturesRemoved, sessionRestored: result.sessionRestored, failure: result.failure, cleanupFailure: result.cleanupFailure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
