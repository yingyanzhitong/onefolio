const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {
  createHash
} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {
  canonical
} = require('./prepare-home-video-baseline.cjs');
const directory = 'evidence/visual-reference/2026-11-05';
(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json'));
  const request = async endpoint => {
    const response = await fetch('http://127.0.0.1:8787' + endpoint, {
      headers: {
        Authorization: `Bearer ${owner.token}`
      }
    });
    assert.equal(response.status, 200);
    return response.json();
  };
  const before = await request('/v1/me'),
    paths = await request('/v1/me/official-account-paths');
  const mp = await automator.connect({
    wsEndpoint: 'ws://127.0.0.1:9422'
  });
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {
    checkedAt: new Date().toISOString(),
    referenceType: 'migrated-taro-with-local-api',
    nativeMocksUsed: false,
    productionCompared: false,
    wholeFeatureAccepted: false,
    formalOfficialAccountBound: false,
    passed: false,
    steps: [],
    screenshots: [],
    exceptions: []
  };
  let clipboardBefore, lastCopied;
  const onException = failure => result.exceptions.push({
    message: String(failure.message || failure.text || '运行异常').replace(/https?:\/\/\S+/g, '[url]')
  });
  mp.on('exception', onException);
  async function wait(test, message) {
    for (let index = 0; index < 100; index++) {
      if (await test()) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error(message);
  }
  async function route(path) {
    await wait(async () => (await mp.currentPage())?.path === path, `页面未进入 ${path}`);
    const page = await mp.currentPage();
    await page.waitFor(600);
    return page;
  }
  async function screenshot(name) {
    const file = `${directory}/official-runtime-${name}.png`;
    await mp.screenshot({
      path: file
    });
    result.screenshots.push({
      name,
      file,
      sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')
    });
  }
  async function tool(page) {
    await wait(async () => (await page.$$('.action-item')).length === 13, '工作台工具未加载');
    const items = await page.$$('.action-item');
    const names = await Promise.all(items.map(item => item.text()));
    const index = names.findIndex(name => name.includes('关联公众号'));
    assert(index >= 0);
    await items[index].tap();
  }
  try {
    clipboardBefore = (await mp.callWxMethod('getClipboardData')).data;
    await mp.evaluate(() => {
      wx.removeStorageSync('yingji.session');
      return true;
    });
    let page = await mp.reLaunch('/pages/home/index');
    await tool(page);
    await route('packages/account/login-select');
    result.steps.push({
      action: '游客从关联公众号工具进入登录选择',
      passed: true
    });
    await mp.evaluate(value => {
      wx.setStorageSync('yingji.session', value);
      return true;
    }, owner);
    page = await mp.reLaunch('/pages/home/index');
    await wait(async () => Boolean(await page.$('.my-btns')), '已登录工作台尚未完成载入');
    await tool(page);
    page = await route('packages/official/index');
    await wait(async () => (await page.$$('.image')).length === 3, '公众号说明图未加载');
    await page.waitFor(1400);
    assert.deepEqual(await Promise.all((await page.$$('.title')).map(item => item.text())), ['什么是关联公众号？', '如何关联？', '自定义公众号菜单']);
    await screenshot('guide-top');
    result.steps.push({
      action: '已登录工作台进入三节原版说明',
      passed: true
    });
    const button = await page.$('.global-btn'),
      offset = await button.offset();
    await mp.callWxMethod('pageScrollTo', {
      scrollTop: Math.max(0, offset.top - 500),
      duration: 0
    });
    await page.waitFor(400);
    await screenshot('guide-bottom');
    await button.tap();
    page = await route('packages/official/paths');
    await wait(async () => (await page.$$('.path-copy')).length === 4, '路径列表未加载');
    assert.deepEqual(await Promise.all((await page.$$('.path-content')).map(item => item.text())), [...paths.items.map(item => item.path), paths.website]);
    await screenshot('paths');
    result.steps.push({
      action: '生成当前账号三条路径及备用网址',
      passed: true
    });
    for (const [index, value] of [...paths.items.map(item => item.path), paths.website].entries()) {
      await (await page.$$('.path-copy'))[index].tap();
      await wait(async () => (await mp.callWxMethod('getClipboardData')).data === value, '原生剪贴板未更新');
      lastCopied = value;
      result.steps.push({
        action: '实际复制并读回原生剪贴板',
        field: index,
        passed: true
      });
    }
    await page.waitFor(1200);
    for (const mode of ['guest', 'otherAccount']) {
      await mp.evaluate(value => {
        if (value) wx.setStorageSync('yingji.session', value);else wx.removeStorageSync('yingji.session');
        return true;
      }, mode === 'guest' ? null : owners.basic);
      for (const [index, item] of paths.items.entries()) {
        page = await mp.reLaunch('/' + item.path);
        result.lastAlias = {
          page: page.path,
          uid: page.query.uid,
          isShare: page.query.isShare
        };
        await wait(async () => Boolean(await page.$('.home-template')), '兼容入口未显示主页');
        await page.waitFor(500);
        assert.equal(Buffer.from(page.query.uid, 'base64').toString(), owner.homeId);
        assert.equal(page.query.isShare, '1');
        const share = await mp.evaluate(() => getCurrentPages().slice(-1)[0].onShareAppMessage({
          from: 'menu'
        }));
        assert.equal(share.title, before.home.name);
        assert(share.path.includes(`home=${owner.homeId}`));
        if (mode === 'guest') await screenshot(`alias-${index}`);
        result.steps.push({
          action: '复制路径实际打开对应账号页面',
          mode,
          entry: item.name,
          actualPage: page.path,
          passed: true
        });
      }
    }
    const after = await request('/v1/me');
    assert.deepEqual(canonical(after.home), canonical(before.home));
    assert.deepEqual(after.quota, before.quota);
    assert.equal(after.version, before.version);
    result.ownerDataUnchanged = true;
    result.ownerQuotaUnchanged = true;
    assert.equal(result.exceptions.length, 0, '出现未处理运行异常');
    result.passed = true;
  } catch (error) {
    result.failure = error.message;
    process.exitCode = 1;
  } finally {
    try {
      if (clipboardBefore !== undefined && lastCopied !== undefined && (await mp.callWxMethod('getClipboardData')).data === lastCopied) {
        await mp.callWxMethod('setClipboardData', {
          data: clipboardBefore
        });
        result.clipboardRestored = true;
      } else result.clipboardRestored = clipboardBefore !== undefined && lastCopied === undefined;
      await mp.evaluate(value => {
        if (value) wx.setStorageSync('yingji.session', value);else wx.removeStorageSync('yingji.session');
        return true;
      }, original);
      await mp.reLaunch('/pages/home/index');
      result.originalSessionRestored = true;
    } catch (error) {
      result.restoreFailure = error.message;
      process.exitCode = 1;
    }
    mp.removeListener('exception', onException);
    await fs.writeFile(`${directory}/official-runtime.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({
    passed: result.passed,
    steps: result.steps.length,
    failure: result.failure,
    clipboardRestored: result.clipboardRestored
  });
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
