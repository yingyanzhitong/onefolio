const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {canonical} = require('./prepare-home-video-baseline.cjs');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  async function request(path = '/v1/me', method = 'GET', body) {
    const response = await fetch(`http://127.0.0.1:8787${path}`, {method, headers: {Authorization: `Bearer ${owner.token}`, 'content-type': 'application/json'}, ...(body ? {body: JSON.stringify(body)} : {})});
    assert.equal(response.status, 200); return response.json();
  }
  const before = await request(); assert(before.home.workDisplay); assert(before.home.categories.length);
  await fs.writeFile('backend/.tmp/guide-before-account.json', JSON.stringify(before), {mode: 0o600});
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, passed: false, steps: [], screenshots: [], exceptions: []};
  mp.on('exception', value => result.exceptions.push(String(value?.message || value)));
  async function route(path) {
    for (let index = 0; index < 100; index++) {
      const page = await mp.currentPage();
      if (page?.path === path) {await page.waitFor(300); return page;}
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw Error(`页面未打开 ${path}`);
  }
  async function record(action) {result.steps.push({action, passed: true}); await fs.writeFile(`${directory}/guide-runtime.json`, JSON.stringify(result, null, 2) + '\n');}
  async function shot(name) {
    const file = `${directory}/guide-runtime-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  async function config(key, value) {
    for (let index = 0; index < 80; index++) {
      if ((await request()).home.workDisplay[key] === value) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error(`设置未保存 ${key}`);
  }
  try {
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, owner);
    let page = await mp.reLaunch('/pages/home/index'); await page.waitFor('.step-to');
    await (await page.$('.step-to')).tap(); page = await route('packages/guide/index'); await page.waitFor('.step-no');
    assert((await (await page.$('.step-no')).text()).includes('编辑品牌信息'));
    await shot('step-1'); await record('工作台三步引导正常入口');
    await (await page.$('.to-link')).tap(); page = await route('pages/brand-info/index'); await page.waitFor('.logo-wrap');
    await mp.navigateBack(); page = await route('packages/guide/index'); await record('第一步进入品牌信息并返回');
    await (await page.$('.next-btn')).tap(); await page.waitFor(500);
    assert((await (await page.$('.step-no')).text()).includes('编辑作品分类')); await shot('step-2');
    await (await page.$('.to-link')).tap(); page = await route('packages/guide/categories'); await page.waitFor('.choose-item'); await record('第二步进入原版独立分类设置');
    for (const style of [0, 1]) {
      await (await page.$$(`.choose-item`))[style].tap(); await config('classifyStyle', style); await page.waitFor(300);
      assert.equal(await (await page.$('.choose-item.active .choose-txt')).text(), style ? '左侧菜单' : '横向列表');
      const visitor = await mp.navigateTo(`/pages/works/index?home=${owner.homeId}&isShare=1`);
      await visitor.waitFor(style ? '.sort-content2' : '.sort-content');
      await record(style ? '左侧菜单保存并影响访客页' : '横向列表保存并影响访客页');
      await mp.navigateBack(); page = await route('packages/guide/categories');
    }
    for (const hidden of [false, true]) {
      if ((await request()).home.workDisplay.hideAll !== hidden) {await (await page.$('.evan-switch')).tap(); await config('hideAll', hidden);}
      await page.waitFor(350); assert((await (await page.$('.label')).text()).includes(hidden ? '隐藏' : '显示'));
      const visitor = await mp.navigateTo(`/pages/works/index?home=${owner.homeId}&isShare=1`); await visitor.waitFor('.sort-item');
      const names = await Promise.all((await visitor.$$('.sort-item')).map(item => item.text()));
      assert.equal(names.includes('全部'), !hidden);
      await record(hidden ? '隐藏全部首项并在访客页核验' : '显示全部首项并在访客页核验');
      await mp.navigateBack(); page = await route('packages/guide/categories');
    }
    await shot('categories');
    await (await page.$('.original-field-row')).tap(); page = await route('packages/works/categories'); await page.waitFor('.render-list');
    await mp.navigateBack(); page = await route('packages/guide/categories');
    await record('分类编辑入口进入管理并可返回');
    await mp.navigateBack(); page = await route('packages/guide/index');
    await (await page.$('.to-link')).tap(); page = await route('packages/guide/categories'); await page.waitFor('.choose-item');
    assert.equal(await (await page.$('.choose-item.active .choose-txt')).text(), '左侧菜单');
    assert((await (await page.$('.label')).text()).includes('隐藏')); await record('重进分类设置保留后端状态');
    await mp.navigateBack(); page = await route('packages/guide/index');
    await (await page.$('.next-btn')).tap(); await page.waitFor(300);
    assert((await (await page.$('.step-no')).text()).includes('创建作品/案例')); await shot('step-3');
    await (await page.$('.to-link')).tap(); page = await route('pages/work-display/index'); await page.waitFor('.work-wrap');
    await mp.navigateBack(); page = await route('packages/guide/index'); await record('第三步进入作品展示并返回保留步骤');
    await (await page.$('.before-btn')).tap(); await page.waitFor(200); assert((await (await page.$('.step-no')).text()).includes('编辑作品分类'));
    await (await page.$('.next-btn')).tap(); await page.waitFor(200); await (await page.$('.next-btn')).tap(); await page.waitFor(300);
    assert((await (await page.$('.step-no')).text()).includes('准备就绪')); await shot('step-4'); await record('上一步下一步和完成页');
    const dots = await page.$$('.indicator-dot'); assert.equal(dots.length, 3);
    const start = await Promise.all(dots.map(dot => dot.attribute('class')));
    let changed = false;
    for (let index = 0; index < 30; index++) {
      await page.waitFor(150); const next = await Promise.all((await page.$$('.indicator-dot')).map(dot => dot.attribute('class')));
      if (JSON.stringify(next) !== JSON.stringify(start)) {changed = true; break;}
    }
    assert(changed); await record('完成页原生轮播和指示点随播放切换');
    await (await page.$('.visitors-link')).tap(); page = await route('pages/visitors/index'); await page.waitFor('.original-visitors');
    await mp.navigateBack(); page = await route('packages/guide/index'); await record('完成页进入访客数据并返回');
    await (await page.$('.before-btn')).tap(); await page.waitFor(200); assert((await (await page.$('.step-no')).text()).includes('创建作品/案例'));
    await (await page.$('.next-btn')).tap(); await page.waitFor(200); await (await page.$('.next-btn')).tap(); page = await route('pages/home/index');
    await record('我知道了返回工作台');
    const after = await request(); assert.deepEqual(after.quota, before.quota);
    const expected = {...before.home, workDisplay: after.home.workDisplay}; assert.deepEqual(canonical(after.home), canonical(expected));
    result.otherHomeFieldsUnchanged = true; result.quotaUnchanged = true; result.passed = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {
      await request('/v1/me/work-display', 'PATCH', before.home.workDisplay);
      assert.deepEqual(canonical((await request()).home), canonical(before.home)); result.configurationRestored = true;
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/guide-runtime.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();
  }
  console.log({passed: result.passed, steps: result.steps.length, failure: result.failure, exceptions: result.exceptions});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
