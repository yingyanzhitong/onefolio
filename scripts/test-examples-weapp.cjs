const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const snapshot = JSON.parse(await fs.readFile('backend/.tmp/example-references.json'));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {checkedAt: new Date().toISOString(), referenceType: 'migrated-taro-with-public-snapshot-in-local-d1', originalNativeCompared: false, wholeFeatureAccepted: false, nativeMocksUsed: false, passed: false, steps: [], screenshots: []};
  async function wait(test, message) {
    for (let index = 0; index < 100; index++) {if (await test()) return; await new Promise(resolve => setTimeout(resolve, 100));}
    throw Error(message);
  }
  async function route(path) {await wait(async () => (await mp.currentPage())?.path === path, `页面未进入 ${path}`); return mp.currentPage();}
  async function names(page) {return Promise.all((await page.$$('.user-name')).map(item => item.text()));}
  async function shot(name) {
    const file = `${directory}/examples-runtime-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  try {
    await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
    let page = await mp.reLaunch('/pages/home/index');
    await wait(async () => (await page.$$('.m-recomm__item')).length === 10, '工作台案例未加载');
    const first = await page.$('.m-recomm__item');
    assert((await first.text()).includes(snapshot.entries[0].homeName));
    await (await page.$('.view-more')).tap(); page = await route('packages/examples/index');
    await wait(async () => (await page.$$('.classify-item')).length === 10 && (await names(page)).length === 10, '案例首屏未加载');
    assert.deepEqual(await names(page), snapshot.entries.slice(0, 10).map(item => item.homeName));
    await page.waitFor(1800); await shot('all-first'); result.steps.push({action: '游客工作台10项横栏及查看更多进入全部案例', passed: true});
    for (const count of [20, 30, 40, 43]) {
      const scroll = await page.$('.content'); await scroll.scrollTo(0, 0); await page.waitFor(200);
      await scroll.scrollTo(0, await scroll.scrollHeight());
      await wait(async () => (await names(page)).length === count, `案例追加未达到${count}`);
    }
    assert.deepEqual(await names(page), snapshot.entries.map(item => item.homeName));
    const scroll = await page.$('.content'); await scroll.scrollTo(0, await scroll.scrollHeight()); await page.waitFor(400);
    assert.equal((await names(page)).length, 43); await shot('all-end'); result.steps.push({action: '原生ScrollView触底10→20→30→40→43，末页无重复', passed: true});
    for (const [index, category] of snapshot.types.entries()) {
      await (await page.$$('.classify-item'))[index + 1].tap();
      const expected = snapshot.entries.filter(item => item.caseTypeId === category.id).map(item => item.homeName);
      await wait(async () => JSON.stringify(await names(page)) === JSON.stringify(expected), `分类未匹配 ${category.id}`);
      assert.equal(await (await page.$('.classify-item.active')).text(), category.name);
      result.steps.push({action: '分类切换实际接口结果', category: String(category.id), items: expected.length, passed: true});
    }
    await (await page.$$('.classify-item'))[8].tap(); await wait(async () => (await names(page)).length === 1, '活动分类未加载');
    await (await page.$('.content')).scrollTo(0, 0); await page.waitFor(1000); await shot('activity');
    await (await page.$$('.classify-item'))[0].tap(); await wait(async () => (await names(page)).length === 10, '回到全部未重置分页');
    await (await page.$('.content')).scrollTo(0, 0); await page.waitFor(300); await (await page.$('.work-item')).tap();
    page = await route('pages/portfolio/index'); assert.equal(page.query.home, `example-${snapshot.entries[0].userId}`);
    await wait(async () => Boolean(await page.$('.home-template')), '案例主页未显示'); await page.waitFor(1000); await shot('case-home');
    await mp.navigateBack(); page = await route('packages/examples/index'); assert.equal((await names(page)).length, 10);
    result.steps.push({action: '全部重置分页、进入复刻案例主页并返回', passed: true});
    const share = await mp.evaluate(() => {const page=getCurrentPages().slice(-1)[0];return {share:page.onShareAppMessage({from:'menu'}),timeline:page.onShareTimeline()};});
    assert.equal(share.share.path, '/packages/examples/index'); assert(share.timeline.title.includes('图秀'));
    result.steps.push({action: '分享及朋友圈回调，不实际发送', passed: true});
    await mp.reLaunch('/pages/home/index'); page = await route('pages/home/index'); await wait(async () => (await page.$$('.m-recomm__item')).length===10,'工作台返回未加载');
    await (await page.$('.m-recomm__item')).tap(); page = await route('pages/portfolio/index'); assert.equal(page.query.home, `example-${snapshot.entries[0].userId}`);
    result.steps.push({action: '工作台横栏直接进入对应复刻主页', passed: true}); result.passed = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {await mp.evaluate(value => {if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},original);await mp.reLaunch('/pages/home/index');result.originalSessionRestored=true;} catch(error){result.restoreFailure=error.message;process.exitCode=1;}
    await fs.writeFile(`${directory}/examples-runtime.json`, JSON.stringify(result,null,2)+'\n');await mp.disconnect();
  }
  console.log({passed:result.passed,steps:result.steps.length,failure:result.failure});
})().catch(error=>{console.error(error.message);process.exitCode=1;});
