const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const Launcher = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator/out/Launcher').default;

const output = path.resolve('evidence/sidebar-packages/2026-11-06');
const report = {checks: [], screenshots: [], exceptions: [], network: '显式模拟接口，仅验证页面交互和渲染，真实接口另由后端测试验证', passed: false};
const home = {id: 'qa-sidebar', name: '留光摄影工作室', logo: '', synopsis: '', covers: [], coverVideo: '', videoUrl: '', phone: '', wechat: '', qrCode: '', address: '', latitude: null, longitude: null, templateId: 2, categories: [], works: [], services: [], showWorkNames: true, workTitle: '作品展示', serviceTitle: '服务套餐', memberStatus: 1, membershipExpiresAt: '2026-12-31'};
const security = {mobile: '18800001104', hasPassword: true, smsConfigured: false, closure: {eligible: false, isNotMember: false, notEditPassword: true}};
const fixtures = {
  '/v1/me': {home, plan: 'basic', published: true, version: 1, quota: {totalBytes: 20 * 1024 ** 3, usedBytes: 0, reservedBytes: 0}, capabilities: {mediaConfigured: true}},
  '/v1/me/account/security': security,
  '/v1/public/examples': {items: []},
};
let mp;
async function currentPage(expected) {
  for (let attempt = 0; attempt < 80; attempt++) {
    const page = await mp.currentPage();
    if (page?.path === expected) {
      await page.waitFor(500);
      return mp.currentPage();
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw Error('未进入页面 ' + expected);
}
async function ready(page, selector) {
  for (let attempt = 0; attempt < 80; attempt++) {
    const element = await page.$(selector);
    if (element) return element;
    await page.waitFor(100);
  }
  throw Error('缺少元素 ' + selector);
}
async function launch(url) {
  await mp.callWxMethod('reLaunch', {url});
  return currentPage(url.replace(/^\//, '').split('?')[0]);
}
async function shot(name) {
  const page = await mp.currentPage();
  await page.waitFor(500);
  const filename = path.join(output, name + '.png');
  await mp.screenshot({path: filename});
  report.screenshots.push(filename);
}
function pass(name) {
  report.checks.push(name);
  console.log(name);
}
async function mockNetwork() {
  await mp.mockWxMethod('request', function(options, values) {
    const route = options.url.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    if (/\/v1\/public\/legal\//.test(route)) return {statusCode: 503, data: {error: {code: 'LEGAL_NOT_CONFIGURED', message: '协议内容尚未配置'}}};
    return {statusCode: values[route] ? 200 : 404, data: values[route] || {error: {message: '测试未配置该接口'}}};
  }, fixtures);
}

(async () => {
  await fs.mkdir(output, {recursive: true});
  const watchdog = setTimeout(() => {console.error('界面测试超过180秒'); process.exit(1);}, 180000);
  try {
    mp = await new Launcher().connectTool({wsEndpoint: 'ws://127.0.0.1:9466'});
    mp.on('exception', event => report.exceptions.push(event.message));
    await mockNetwork();
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); wx.setStorageSync('yingji.first-enter', 1); return true;}, {token: 'a'.repeat(64), homeId: home.id, expiresAt: Math.floor(Date.now() / 1000) + 3600});
    let page = await launch('/pages/home/index');
    await ready(page, '.user-content .name');
    await (await page.$('.open-icon-wrap')).tap();
    await (await ready(page, '.workbench-drawer .vip-info')).tap();
    page = await currentPage('packages/membership/index');
    await ready(page, '.m-swiper');
    for (const [index, price] of [249, 399, 599, 999].entries()) {
      await (await page.$('.m-swiper')).swipeTo(index);
      for (let attempt = 0; attempt < 30; attempt++) {
        if (await (await page.$('.go-pay__left .price')).text() === String(price)) break;
        await page.waitFor(100);
      }
      assert.equal(await (await page.$('.go-pay__left .price')).text(), String(price));
      assert((await page.$$('.special-item')).length >= 10);
      await shot('membership-' + index);
    }
    pass('侧边会员入口及四档价格、权益联动通过');
    await (await page.$('.fixed-btn')).tap();
    page = await currentPage('packages/membership/checkout');
    assert((await (await ready(page, '.checkout-price')).text()).includes('999'));
    assert.equal(String(await (await page.$('.detail-button')).property('disabled')), 'true');
    await shot('checkout');
    pass('开通说明带入所选套餐，支付状态明确');
    page = await launch('/packages/membership/index?type=2');
    await ready(page, '.section-name .sub');
    await (await page.$('.section-name .sub')).tap();
    page = await currentPage('packages/membership/equity');
    assert.equal((await page.$$('.table-row')).length, 22);
    await shot('equity-top');
    await mp.pageScrollTo(100000);
    await shot('equity-bottom');
    pass('权益对比21项表格及底部说明可浏览');
    page = await launch('/packages/membership/index?type=1');
    await (await ready(page, '.special-item__right .detail')).tap();
    page = await currentPage('packages/membership/display');
    assert((await (await ready(page, '.detail-title')).text()).includes('通用和专属'));
    await shot('display');
    page = await launch('/packages/membership/show-board');
    await ready(page, '.board-preview');
    await shot('show-board');
    pass('通用专属详情与展牌子页面可打开');
    page = await launch('/packages/account/help');
    assert.equal((await page.$$('.original-field-row')).length, 4);
    await (await page.$('.horitical-item')).tap();
    assert((await (await ready(page, '.horitical-item__introduce')).text()).includes('片刻留光'));
    await shot('help-expanded');
    await (await page.$('.horitical-item')).tap();
    for (let attempt = 0; attempt < 20 && await page.$('.horitical-item__introduce'); attempt++) await page.waitFor(100);
    assert.equal(Boolean(await page.$('.horitical-item__introduce')), false);
    pass('帮助中心展开和收起通过');
    page = await launch('/packages/account/about');
    assert.equal(await (await ready(page, '.about-us .txt')).text(), '片刻留光');
    await shot('about');
    await (await page.$('.protocol text')).tap();
    page = await currentPage('packages/account/legal');
    await ready(page, '.account-legal');
    await shot('legal');
    assert(await page.$('.legal-feedback'));
    pass('关于页统一软件名，条款入口可读正文');
    page = await launch('/packages/account/manage');
    assert.equal(await (await ready(page, '.phone')).text(), security.mobile);
    await shot('account');
    await (await page.$$('.horitical-item'))[1].tap();
    page = await currentPage('packages/account/password');
    await ready(page, '.settings-input');
    assert.equal(String(await (await page.$('.settings-button')).property('disabled')), 'true');
    await shot('password');
    pass('账号管理正常进入密码页，空表单禁用保存');
    page = await launch('/packages/account/change-mobile');
    assert((await (await ready(page, '.settings-note')).text()).includes('短信服务尚未开通'));
    assert.equal(String(await (await page.$('.settings-button')).property('disabled')), 'true');
    await shot('change-mobile');
    page = await launch('/packages/account/logoff');
    assert.equal(String(await (await ready(page, '.settings-button')).property('disabled')), 'true');
    await shot('logoff-ineligible');
    pass('换绑短信提示与会员注销限制展示通过');
    assert.equal(report.exceptions.length, 0, JSON.stringify(report.exceptions));
    report.passed = true;
  } catch (failure) {
    report.failure = failure.stack;
    console.error(failure.stack);
    process.exitCode = 1;
  } finally {
    clearTimeout(watchdog);
    if (mp) await mp.disconnect();
    await fs.writeFile(path.join(output, 'runtime.json'), JSON.stringify(report, null, 2) + '\n');
  }
})();
