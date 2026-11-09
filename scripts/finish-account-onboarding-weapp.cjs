const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';

(async () => {
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const credentials = JSON.parse(await fs.readFile('backend/.tmp/account-qa-credentials.json'));
  const original = JSON.parse(await fs.readFile('backend/.tmp/account-original-session.json'));
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, steps: [], screenshots: []};
  async function step(action) {result.steps.push({action, passed: true});}
  async function screenshot(name) {
    const file = `${directory}/account-runtime-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  async function waitRoute(path) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === path) {await page.waitFor(600); return page;}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error(`页面未打开 ${path}`);
  }
  try {
    let page = await mp.currentPage();
    assert.equal(page.path, 'packages/account/base-info');
    await page.waitFor('.avatar');
    const avatar = await (await page.$('.avatar')).property('src');
    const remote = await fetch(avatar);
    assert.equal(remote.status, 200);
    const bytes = Buffer.from(await remote.arrayBuffer()), expected = await fs.readFile('backend/.tmp/ui-cos-image.png');
    assert(bytes.equals(expected), 'COS返回内容应与原生选择文件一致');
    result.media = {bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), source: 'native-file-selection-to-real-private-COS', deviceChooseAvatarVerified: false, devtoolsAdapter: 'chooseImage'};
    await screenshot('base-info-avatar');
    await step('native-file-selection-uploaded-original-bytes-to-real-cos');
    const active = await mp.evaluate(() => wx.getStorageSync('yingji.session'));
    const account = async () => {
      const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${active.token}`}});
      assert.equal(response.status, 200);
      return response.json();
    };
    const before = await account();
    await (await page.$('.global-btn')).tap();
    page = await waitRoute('pages/home/index');
    await page.waitFor('.user-baseinfo'); await page.waitFor(1000);
    const after = await account();
    assert.equal(after.home.name, '片刻留光登录验收');
    assert.equal(after.home.phone, credentials.phone);
    assert(after.home.logo, '基本资料应持久化头像');
    assert.equal(after.quota.usedBytes, bytes.length);
    assert.equal(after.quota.reservedBytes, 0);
    assert.equal(after.version, before.version + 1);
    await fs.writeFile('backend/.tmp/account-after-onboarding.json', JSON.stringify(after), {mode: 0o600});
    await screenshot('onboarding-workbench');
    await step('save-base-info-persists-home-and-enters-normal-workbench');

    // 退出接口补充检查。正式管理端退出入口仍在全应用迁移清单中。
    const logout = await fetch('http://127.0.0.1:8787/v1/auth/logout', {method: 'POST', headers: {Authorization: `Bearer ${active.token}`}});
    assert(logout.ok, 'QA会话退出应成功');
    assert.equal((await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${active.token}`}})).status, 401);
    await step('supplemental-http-logout-revokes-qa-token');
    await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
    page = await mp.reLaunch('/pages/home/index'); await page.waitFor('.user-baseinfo');
    await (await page.$('.user-baseinfo')).tap(); page = await waitRoute('packages/account/login-select');
    await (await page.$('.other-btn')).tap(); page = await waitRoute('packages/account/login');
    await (await page.$('.switch-login')).tap(); await page.waitFor(300);
    const inputs = await page.$$('.m-input input');
    await inputs[0].input(credentials.phone); await inputs[1].input(credentials.password);
    for (let attempt = 0; attempt < 60 && await page.$('.global-btn.disabled'); attempt++) await page.waitFor(100);
    assert(!(await page.$('.global-btn.disabled')), '密码填写后按钮应启用');
    await (await page.$('.check-box')).tap(); await page.waitFor(200);
    await (await page.$('.global-btn')).tap(); page = await waitRoute('pages/home/index');
    await page.waitFor('.user-baseinfo');
    const renewed = await mp.evaluate(() => wx.getStorageSync('yingji.session'));
    assert(renewed.homeId === credentials.homeId && renewed.token !== active.token, '应创建新的QA会话');
    await fs.writeFile('backend/.tmp/account-qa-session.json', JSON.stringify(renewed), {mode: 0o600});
    await step('existing-logo-password-login-enters-workbench-with-new-session');
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index');
      result.originalSessionRestored = await mp.evaluate(value => JSON.stringify(wx.getStorageSync('yingji.session') || null) === JSON.stringify(value), original);
      assert(result.originalSessionRestored);
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/account-finish-runtime.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({steps: result.steps.length, originalSessionRestored: result.originalSessionRestored, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
