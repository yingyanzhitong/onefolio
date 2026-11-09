const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const {light: qa} = JSON.parse(await fs.readFile('backend/.tmp/work-detail-qa-sessions.json'));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  await fs.writeFile('backend/.tmp/work-detail-original-session.json', JSON.stringify(original), {mode: 0o600});
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, formalShareSent: false, steps: [], screenshots: [], exceptions: [], passed: false};
  const failures = value => result.exceptions.push({message: String(value.message || value.text || 'Runtime exception').replace(/https?:\/\/\S+/g, '[url]')});
  mp.on('exception', failures);
  async function request(path, method = 'GET', data) {
    const response = await fetch('http://127.0.0.1:8787' + path, {method, headers: {Authorization: `Bearer ${qa.token}`, 'content-type': 'application/json'}, ...(data ? {body: JSON.stringify(data)} : {})});
    assert.equal(response.status, 200); return response.json();
  }
  async function waitRoute(path) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const page = await mp.currentPage(); if (page?.path === path) {await page.waitFor(500); return page;}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error('页面未打开 ' + path);
  }
  async function poll(check, message) {
    for (let attempt = 0; attempt < 70; attempt++) {if (await check()) return; await new Promise(resolve => setTimeout(resolve, 100));}
    throw Error(message);
  }
  async function step(action) {result.steps.push({action, passed: true});}
  async function shot(name) {
    const file = `${directory}/work-detail-runtime-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  const before = await request('/v1/me');
  const states = await request(`/v1/me/likes/${qa.homeId}/states`);
  const initiallyLiked = states.works.includes('original');
  try {
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, qa);
    let page = await mp.reLaunch(`/pages/works/index?home=${qa.homeId}`); await page.waitFor('.list-item');
    await (await page.$('.list-item .img-wrap')).tap(); page = await waitRoute('packages/works/detail');
    await page.waitFor('.work-name'); assert.equal(page.query.home, qa.homeId); assert.equal(page.query.id, 'original');
    await step('正常作品列表点击进入专用详情并保留主页身份');
    await page.waitFor(1500);
    const callbacks = await mp.evaluate(() => {
      const page = getCurrentPages().slice(-1)[0];
      return {share: page.onShareAppMessage({from: 'button'}), timeline: page.onShareTimeline(), favorite: page.onAddToFavorites()};
    });
    for (const value of Object.values(callbacks)) assert((value.path || value.query).includes(qa.homeId));
    assert(callbacks.share.path.includes('id=original') && callbacks.share.path.includes('isShare=1'));
    assert(!callbacks.favorite.query.includes('isShare='));
    await step('好友朋友圈和收藏回调保留正确作品及主页参数');
    await poll(async () => (await (await page.$('.fix-bottom .action-item image')).property('src')).includes(initiallyLiked ? 'liked-icon' : 'like-icon-black'), '喜欢初始状态未加载');
    await (await page.$('.fix-bottom .action-item')).tap();
    await poll(async () => (await request(`/v1/me/likes/${qa.homeId}/states`)).works.includes('original') !== initiallyLiked, '喜欢未持久化');
    await shot('liked'); await step('详情喜欢按钮写入真实本机D1');
    page = await mp.reLaunch(`/packages/works/detail?home=${qa.homeId}&id=original`); await page.waitFor('.work-name');
    await poll(async () => (await (await page.$('.fix-bottom .action-item image')).property('src')).includes(initiallyLiked ? 'like-icon-black' : 'liked-icon'), '重新进入未保留喜欢');
    await (await page.$('.fix-bottom .action-item')).tap();
    await poll(async () => (await request(`/v1/me/likes/${qa.homeId}/states`)).works.includes('original') === initiallyLiked, '取消喜欢未恢复');
    await step('重新进入保留喜欢且可取消恢复原状态');
    await (await page.$('.work-name image')).tap(); await page.waitFor('.detail-waterfall');
    await (await page.$('.work-name image')).tap(); await page.waitFor('.detail-image');
    await step('默认单列与瀑布流按钮实际切换');
    page = await mp.reLaunch(`/packages/works/detail?home=${qa.homeId}&id=composition`); await page.waitFor('.detail-composition');
    await (await page.$('.work-name image')).tap(); await page.waitFor('.detail-image');
    await (await page.$('.work-name image')).tap(); await page.waitFor('.detail-composition');
    await step('组合布局切回单列后恢复原组合布局');
    page = await mp.reLaunch(`/packages/works/detail?home=${qa.homeId}&id=paged`); await page.waitFor('.detail-image'); await page.waitFor(2000);
    assert.equal((await page.$$('.detail-image')).length, 11);
    const scroll = await page.$('.detail'); await scroll.scrollTo(0, 100000);
    await poll(async () => (await page.$$('.detail-image')).length === 22, '第二页未加载到22张');
    await scroll.scrollTo(0, 100000); await poll(async () => (await page.$$('.detail-image')).length === 24, '最后一页未加载到24张');
    await scroll.scrollTo(0, 100000); await page.waitFor(300); assert.equal((await page.$$('.detail-image')).length, 24);
    await step('24张不同图片按11与22与24分页并在末尾保持无重复');
    page = await mp.reLaunch(`/packages/works/detail?home=${qa.homeId}&id=single`); await page.waitFor('.is-collapsed');
    await (await page.$('.is-collapsed')).tap(); await page.waitFor('.is-expanded'); await shot('single-expanded');
    await (await page.$('.is-expanded')).tap(); await page.waitFor('.is-collapsed');
    await step('单图长描述可展开和收起');
    page = await mp.reLaunch(`/pages/detail/index?workId=original&userId=${qa.homeId}&isShare=1`); page = await waitRoute('packages/works/detail'); await page.waitFor('.work-name');
    assert.equal(page.query.userId, qa.homeId); await step('旧详情入口兼容workId和userId');
    page = await mp.reLaunch(`/packages/works/detail?scene=${encodeURIComponent(`u=${qa.homeId}&i=original`)}`); await page.waitFor('.work-name');
    assert.equal(await (await page.$('.txt-wrap')).text(), before.home.works[0].name); await shot('qr-scene');
    await step('二维码scene参数打开相应作品');
    const after = await request('/v1/me');
    assert.equal(after.version, before.version); assert.deepEqual(after.quota, before.quota); assert.deepEqual(after.home, before.home);
    assert.equal(result.exceptions.length, 0); result.passed = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {
      await request(`/v1/me/likes/${qa.homeId}/work/original`, 'PATCH', {liked: initiallyLiked});
      assert.deepEqual(await request(`/v1/me/likes/${qa.homeId}/states`), states); result.likesRestored = true;
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    } catch (error) {result.restoreFailure = error.message; result.passed = false; process.exitCode = 1;}
    mp.removeListener('exception', failures);
    await fs.writeFile(`${directory}/work-detail-runtime.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();
  }
  console.log({passed: result.passed, steps: result.steps.length, likesRestored: result.likesRestored, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
