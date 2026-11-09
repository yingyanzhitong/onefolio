const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const other = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json')).basic;
  const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${other.token}`}});
  assert.equal(response.status, 200); const expected = await response.json();
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {checkedAt: new Date().toISOString(), nativeMocksUsed: false, productionCompared: false, wholeFeatureAccepted: false, passed: false};
  const wait = async (check, message) => {
    for (let index = 0; index < 100; index++) {
      if (await check()) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error(message);
  };
  try {
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, owner);
    let page = await mp.reLaunch('/packages/calendar/index');
    await wait(async () => Boolean(await page.$('.hero-image')), '日历未就绪');
    const previousName = await (await page.$('.user-name')).text();
    const auxiliary = await mp.navigateTo('/packages/official/index');
    await wait(async () => Boolean(await auxiliary.$('.global-btn')), '辅助页面未就绪');
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, other);
    await mp.navigateBack(); page = await mp.currentPage();
    assert.equal(page.path, 'packages/calendar/index');
    await wait(async () => Boolean(await page.$('.user-name')) && await (await page.$('.user-name')).text() === expected.home.name, '返回日历后未更新会话资料');
    const currentName = await (await page.$('.user-name')).text();
    assert.notEqual(currentName, previousName);
    result.previousName = previousName; result.currentName = currentName;
    result.pageReturned = page.path; result.passed = true;
  } catch (error) {result.failure = String(error.message || error); process.exitCode = 1;}
  finally {
    await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
    await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    await fs.writeFile(`${directory}/calendar-account-return.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log(result);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
