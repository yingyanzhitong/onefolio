const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const Launcher = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator/out/Launcher').default;

const output = path.resolve(__dirname, '../../onefolio-pc/reports/ui-refinement-20261110');
(async () => {
  const mp = await new Launcher().connectTool({wsEndpoint: process.env.WEAPP_AUTOMATION_URL || 'ws://127.0.0.1:9433'});
  const original = await mp.currentPage();
  const storage = await mp.evaluate(() => ({session: wx.getStorageSync('yingji.session') || null, invitation: wx.getStorageSync('yingji.invitation') || null}));
  const checks = [];
  const report = {provider: '微信官方开发者工具运行构建产物，wx.login 与 wx.request 使用模拟响应', passed: false, checks};
  const id = 'c'.repeat(32);
  async function scenario(status, expiresAt = Math.floor(Date.now() / 1000) + 300, fail = false) {
    await mp.mockWxMethod('login', {code: 'ui-login-code', errMsg: 'login:ok'});
    await mp.mockWxMethod('request', function(options, fixture) {
      const route = options.url.replace(/^https?:\/\/[^/]+/, '');
      wx.uiLoginRequests.push({route, data: options.data});
      let data = {error: {message: '模拟请求失败'}};
      let statusCode = 404;
      if (route.endsWith('/scan')) {data = fixture.ticket; statusCode = fixture.fail ? 410 : 200;}
      else if (route.endsWith('/confirm')) {data = {...fixture.ticket, status: 'approved'}; statusCode = 200;}
      else if (route.endsWith('/deny')) {data = {...fixture.ticket, status: 'denied'}; statusCode = 200;}
      else if (route === '/v1/auth/wechat') {data = {token: 'd'.repeat(64), homeId: 'ui-test', expiresAt: fixture.ticket.expiresAt + 1000}; statusCode = 200;}
      else if (route === '/v1/me') {data = {home: {id: 'ui-test', name: '测试工作室', covers: [], works: [], services: [], categories: []}, quota: {totalBytes: 1, usedBytes: 0, reservedBytes: 0}, capabilities: {}, plan: 'basic'}; statusCode = 200;}
      if (fixture.fail && route.endsWith('/scan')) data = {error: {message: '二维码已过期，请重新扫码'}};
      return {statusCode, data, errMsg: 'request:ok'};
    }, {ticket: {id, status, expiresAt, clientName: '片刻留光电脑端'}, fail});
    await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); wx.removeStorageSync('yingji.invitation'); wx.uiLoginRequests = [];});
    const page = await mp.reLaunch('/pages/desktop-login/index?scene=' + id);
    for (let i = 0; i < 60; i++) {
      const text = await (await page.$('.desktop-login-message')).text();
      if (!text.includes('正在读取')) return page;
      await page.waitFor(150);
    }
    assert.fail('小程序确认页加载超时');
  }
  try {
    await fs.mkdir(output, {recursive: true});
    let page = await scenario('scanned');
    assert.equal(await page.$('.desktop-login-icon'), null);
    assert.equal(String(await (await page.$('.desktop-login-confirm')).property('disabled')), 'true');
    await mp.screenshot({path: path.join(output, 'phone-confirmation.png')});
    await (await page.$('.check-box')).tap();
    await page.waitFor(200);
    await (await page.$('.desktop-login-confirm')).tap();
    for (let i = 0; i < 60; i++) {
      if (await page.$('.desktop-login-return')) break;
      await page.waitFor(150);
    }
    assert.equal(await (await page.$('.desktop-login-title')).text(), '登录成功');
    assert.equal(await page.$('.desktop-login-confirm'), null);
    assert.equal(await page.$('.desktop-login-icon'), null);
    const button = await page.$('.desktop-login-return');
    const size = await button.size();
    const offset = await button.offset();
    assert(Number(size.height) >= 44 && Number(size.width) >= 280);
    assert.match(await button.style('background-color'), /52,\s*120,\s*229/);
    checks.push({action: '协议确认、微信授权、成功状态与醒目底部返回按钮', size, offset, passed: true});
    const requests = await mp.evaluate(() => wx.uiLoginRequests);
    assert.deepEqual(requests.find(item => item.route.endsWith('/confirm')).data, {approve: true, agreementAccepted: true});
    await mp.screenshot({path: path.join(output, 'phone-success.png')});
    await button.tap();
    for (let i = 0; i < 30; i++) {
      if ((await mp.currentPage()).path === 'pages/home/index') break;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    assert.equal((await mp.currentPage()).path, 'pages/home/index');
    checks.push({action: '返回小程序按钮进入首页', passed: true});
    page = await scenario('scanned');
    await (await page.$('.desktop-login-cancel')).tap();
    await page.waitFor(300);
    assert.equal(await (await page.$('.desktop-login-title')).text(), '已取消登录');
    assert(await page.$('.desktop-login-return'));
    await mp.screenshot({path: path.join(output, 'phone-cancelled.png')});
    checks.push({action: '取消登录使用独立状态', passed: true});
    page = await scenario('scanned', Math.floor(Date.now() / 1000) - 1);
    assert.equal(await (await page.$('.desktop-login-title')).text(), '二维码已过期');
    assert.equal(await page.$('.desktop-login-confirm'), null);
    await mp.screenshot({path: path.join(output, 'phone-expired.png')});
    checks.push({action: '过期登录码隐藏确认操作并可返回', passed: true});
    page = await scenario('claimed');
    assert.equal(await (await page.$('.desktop-login-title')).text(), '登录成功');
    assert.equal(await page.$('.desktop-login-confirm'), null);
    checks.push({action: '重复扫描已确认二维码显示完成状态', passed: true});
    page = await scenario('scanned', undefined, true);
    assert(await page.$('.desktop-login-return'));
    assert.equal(await page.$('.desktop-login-confirm'), null);
    checks.push({action: '读取失败可返回小程序', passed: true});
    report.passed = true;
  } catch (error) {
    report.error = String(error);
    await mp.screenshot({path: path.join(output, 'phone-failure.png')}).catch(() => {});
    throw error;
  } finally {
    await fs.writeFile(path.join(output, 'phone-verification.json'), JSON.stringify(report, null, 2));
    await mp.restoreWxMethod('request');
    await mp.restoreWxMethod('login');
    await mp.evaluate(values => {
      for (const [key, value] of [['yingji.session', values.session], ['yingji.invitation', values.invitation]]) {
        if (value) wx.setStorageSync(key, value); else wx.removeStorageSync(key);
      }
      delete wx.uiLoginRequests;
    }, storage);
    await mp.reLaunch('/' + (original?.path || 'pages/home/index'));
    await mp.disconnect();
  }
  console.log(JSON.stringify(report, null, 2));
})().catch(error => {console.error(error); process.exitCode = 1;});
