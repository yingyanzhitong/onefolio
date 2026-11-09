const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

async function capture(kind) {
  const restored = kind === 'restored';
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const result = {kind, capturedAt: new Date().toISOString(), referenceType: restored ? 'restored-code-local-fixture' : 'migrated-taro-local-worker', productionCompared: false, wholeFeatureAccepted: false, actualNativePanelsAccepted: false, screenshots: [], geometry: {}, steps: []};
  let original;
  async function wait(page, selector) {
    for (let index = 0; index < 100; index++) {const element = await page.$(selector); if (element) return element; await page.waitFor(100);}
    throw Error(`节点未出现 ${selector}`);
  }
  async function element(page, selector) {
    if (restored && selector.startsWith('.popup-wrap')) {
      const component = await page.$('[u-i="7d059753-0"]');
      const projected = component && await component.$(selector); if (projected) return projected;
    }
    return page.$(selector);
  }
  async function shot(name, page, selectors, nativeChoiceMocked) {
    const file = `${directory}/collaboration-paired-${kind}-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, pagePath: page.path, nativeChoiceMocked, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    result.geometry[name] = {};
    for (const selector of selectors) {const item = await element(page, selector); assert(item, selector); result.geometry[name][selector] = {size: await item.size(), offset: await item.offset()};}
  }
  try {
    if (!restored) {
      original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json'));
      await mp.evaluate(owner => {wx.setStorageSync('yingji.session', owner); return true;}, owners.password);
    }
    let page = await mp.reLaunch(restored ? '/pages/index/index' : '/pages/home/index');
    await wait(page, '.action-item'); const entries = await page.$$('.action-item'), texts = await Promise.all(entries.map(item => item.text()));
    const index = texts.findIndex(text => text.includes('多人管理')); assert(index >= 0); await entries[index].tap();
    const path = restored ? 'pages/sub-index/people-manage/index' : 'packages/collaboration/index';
    for (let index = 0; index < 100 && (await mp.currentPage())?.path !== path; index++) await page.waitFor(100);
    page = await mp.currentPage(); assert.equal(page.path, path); await wait(page, '.img-4'); await page.waitFor(1800);
    await shot('body', page, ['.img-1', '.img-2', '.img-3', '.img-4', '.global-btn'], false); result.steps.push({action: '正常工作台入口', passed: true});
    await mp.mockWxMethod('showActionSheet', {tapIndex: 0}); await (await page.$('.global-btn')).tap();
    let popup, visible = false;
    for (let index = 0; index < 120; index++) {
      popup = await element(page, '.popup-wrap');
      const size = popup && await popup.size();
      visible = Boolean(size && size.width > 0 && size.height > 0);
      if (visible) break;
      await page.waitFor(100);
    }
    assert(visible, '自定义邀请弹层必须实际可见'); await mp.restoreWxMethod('showActionSheet'); await page.waitFor(400);
    assert((await (await element(page, '.popup-wrap .content')).text()).includes('18800001104'));
    await shot('popup', page, ['.popup-wrap', '.popup-wrap .title', '.popup-wrap .content', '.popup-wrap .btns', '.popup-wrap .border'], true);
    await (await element(page, '.popup-wrap .border')).tap(); await page.waitFor(450);
    if (restored) assert.equal(await (await page.$('[u-i="7d059753-0"]')).data('a'), false);
    else assert.equal(await element(page, '.popup-wrap'), null);
    await shot('cancelled', page, ['.img-1', '.img-4', '.global-btn'], true);
    result.steps.push({action: '模拟菜单选择后真实弹层取消', nativeChoiceMocked: true, passed: true});
  } catch (error) {result.failure = error.message; throw error;}
  finally {
    try {
      await mp.restoreWxMethod('showActionSheet'); result.nativeMocksRestored = true;
      if (restored) await mp.evaluate(() => {wx.removeStorageSync('collaboration.fixture.enabled'); return true;});
      else {await mp.evaluate(owner => {if (owner) wx.setStorageSync('yingji.session', owner); else wx.removeStorageSync('yingji.session'); return true;}, original); await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;}
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/collaboration-paired-${kind}-${result.failure || result.restoreFailure ? 'failed-' + Date.now() : 'capture'}.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();
  }
  console.log({kind, frames: result.screenshots.length});
}
module.exports = {capture};
if (require.main === module) capture(process.argv[2] || 'migrated').catch(error => {console.error(error.message); process.exitCode = 1;});
