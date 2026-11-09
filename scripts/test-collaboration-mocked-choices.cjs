const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json'));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {checkedAt: new Date().toISOString(), referenceType: 'mocked-native-choice-with-real-local-api', nativeChoicesMocked: true, actualNativePanelsAccepted: false, productionCompared: false, wholeFeatureAccepted: false, passed: false, steps: [], screenshots: []};
  async function wait(page, selector) {
    for (let attempt = 0; attempt < 100; attempt++) {const item = await page.$(selector); if (item) return item; await page.waitFor(100);}
    throw Error(`节点未出现 ${selector}`);
  }
  async function shot(name) {
    const file = `${directory}/collaboration-mocked-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  async function open(mode) {
    await mp.evaluate(owner => {if (owner) wx.setStorageSync('yingji.session', owner); else wx.removeStorageSync('yingji.session'); return true;}, owners[mode] || null);
    const page = await mp.reLaunch('/packages/collaboration/index'); await wait(page, '.img-4'); await page.waitFor(900); return page;
  }
  try {
    await mp.mockWxMethod('showActionSheet', {tapIndex: 0});
    await mp.mockWxMethod('showModal', function(options) {
      wx.setStorageSync('collaboration.mock.modal', {title: options?.title || '', content: options?.content || ''});
      return {confirm: false, cancel: true};
    });
    let page = await open('password'); await (await page.$('.global-btn')).tap(); await wait(page, '.popup-wrap'); await page.waitFor(400);
    assert((await (await page.$('.popup-wrap .content')).text()).includes('18800001104')); await shot('password-popup');
    result.steps.push({action: '模拟原生首项选择后真实账号弹层显示', passed: true});
    const callback = await mp.evaluate(() => getCurrentPages().slice(-1)[0].onShareAppMessage({from: 'button'}));
    assert.equal(callback.path, '/pages/home/index'); assert.equal(callback.title, '邀请你一起管理');
    assert.equal(await (await page.$('button.btn')).attribute('open-type'), 'share'); result.shareCallback = callback;
    const legal = await mp.navigateTo('/packages/account/legal?type=terms'); await wait(legal, '.common-page');
    await mp.navigateBack(); page = await mp.currentPage(); await wait(page, '.popup-wrap');
    assert((await (await page.$('.popup-wrap .content')).text()).includes('18800001104'));
    result.steps.push({action: '同会话临时离开再返回保留邀请弹层', passed: true});
    await (await page.$('.popup-wrap .border')).tap(); await page.waitFor(450); assert.equal(await page.$('.popup-wrap'), null);
    result.steps.push({action: '自定义弹层取消和邀请回调', passed: true});
    await (await page.$('.global-btn')).tap(); await wait(page, '.popup-wrap'); await (await page.$('.popup-mask')).tap(); await page.waitFor(450); assert.equal(await page.$('.popup-wrap'), null);
    result.steps.push({action: '自定义弹层遮罩关闭', passed: true});
    for (const [mode, title] of [['basic', '高级版会员特权'], ['expired', '高级版会员特权'], ['noPassword', '提示']]) {
      page = await open(mode); await mp.evaluate(() => {wx.removeStorageSync('collaboration.mock.modal'); return true;});
      await (await page.$('.global-btn')).tap(); let observed;
      for (let attempt = 0; attempt < 80; attempt++) {observed = await mp.evaluate(() => wx.getStorageSync('collaboration.mock.modal')); if (observed) break; await page.waitFor(100);}
      assert.equal(observed.title, title); assert.equal(await page.$('.popup-wrap'), null);
      result.steps.push({action: `${mode}模拟取消前捕获实际模态框参数`, passed: true, modal: observed});
    }
    page = await open('password'); await mp.mockWxMethod('showActionSheet', {tapIndex: 1});
    await mp.evaluate(() => {wx.removeStorageSync('collaboration.mock.modal'); return true;}); await (await page.$('.global-btn')).tap(); await page.waitFor(600);
    const employee = await mp.evaluate(() => wx.getStorageSync('collaboration.mock.modal'));
    assert(employee.content.includes('此功能需在App完成')); result.steps.push({action: '岗位员工模拟取消前捕获App提示参数', passed: true, modal: employee});
    await mp.mockWxMethod('showActionSheet', {tapIndex: 0}); page = await open('guest');
    const guest = await mp.evaluate(() => getCurrentPages().slice(-1)[0].onShareAppMessage({from: 'menu'})); assert.equal(guest.path, '/packages/collaboration/index');
    await (await page.$('.global-btn')).tap();
    for (let attempt = 0; attempt < 100 && (await mp.currentPage())?.path !== 'packages/account/login-select'; attempt++) await page.waitFor(100);
    assert.equal((await mp.currentPage()).path, 'packages/account/login-select'); result.steps.push({action: '游客模拟原生选择后进入真实登录页', passed: true});
    result.passed = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {
      await mp.restoreWxMethod('showActionSheet'); await mp.restoreWxMethod('showModal'); result.nativeMocksRestored = true;
      await mp.evaluate(owner => {wx.removeStorageSync('collaboration.mock.modal'); if (owner) wx.setStorageSync('yingji.session', owner); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/collaboration-mocked-runtime.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();
  }
  console.log({passed: result.passed, simulatedSteps: result.steps.length, nativeChoicesMocked: true, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
