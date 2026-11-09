const fs = require('node:fs/promises'), assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/priority-flow/2026-11-05', privateDirectory = 'backend/.tmp/priority-flow';
const phase = process.argv[2] || 'start';
const hash = value => createHash('sha256').update(value).digest('hex');
(async () => {
  const session = JSON.parse(await fs.readFile(`${privateDirectory}/session.json`, 'utf8'));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9425'});
  const errors = []; mp.on('exception', value => errors.push(String(value.message)));
  let result;
  try {result = JSON.parse(await fs.readFile(`${directory}/runtime.json`, 'utf8'));}
  catch {result = {startedAt: new Date().toISOString(), environment: 'wechat-devtools-online-api-d1-cos', realDeviceRequired: false, isolatedQA: true, steps: [], screenshots: [], originalOnlineCompared: false, actualShareSent: false, nativePickerMocked: false};}
  result.screenshots = [...new Map(result.screenshots.map(item => [item.name, item])).values()];
  result.steps = [...new Map(result.steps.map(item => [item.name, item])).values()];
  async function save() {await fs.writeFile(`${directory}/runtime.json`, JSON.stringify(result, null, 2) + '\n');}
  async function record(name, detail = {}) {result.steps = result.steps.filter(item => item.name !== name); result.steps.push({name, passed: true, ...detail}); await save(); console.log(name);}
  async function request(path, method = 'GET', body, auth = true) {
    const response = await fetch('http://127.0.0.1:8788' + path, {method, headers: {'content-type': 'application/json', ...(auth ? {authorization: `Bearer ${session.token}`} : {})}, ...(body ? {body: JSON.stringify(body)} : {}), signal: AbortSignal.timeout(30000)});
    assert.equal(response.status < 400, true, `${method} ${path}: ${response.status}`); return response.json();
  }
  async function ready(page, selector) {for (let i = 0; i < 100; i++) {if (await page.$(selector)) return page; await page.waitFor(200);} throw Error(`元素未就绪 ${selector}`);}
  async function route(path) {
    for (let i = 0; i < 60; i++) {const page = await mp.currentPage(); if (page?.path === path) return page; await new Promise(resolve => setTimeout(resolve, 200));}
    throw Error(`页面未进入 ${path}`);
  }
  async function textClick(page, selector, text) {
    for (const item of await page.$$(selector)) if ((await item.text()).includes(text)) {await item.tap(); return;}
    throw Error(`未找到入口 ${text}`);
  }
  async function shot(name) {const file = `${directory}/${name}.png`; await mp.screenshot({path: file}); result.screenshots = result.screenshots.filter(item => item.name !== name); result.screenshots.push({name, file, sha256: hash(await fs.readFile(file))}); await save();}
  async function workbench() {const page = await mp.reLaunch('/pages/home/index'); await ready(page, '.action-manage'); if (await mp.evaluate(() => Boolean(wx.getStorageSync('yingji.session')))) await ready(page, '.my-index'); await page.waitFor(500); return page;}
  try {
    if (phase === 'password') {
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
      let page = await workbench(); await textClick(page, '.action-item', '作品管理'); page = await route('packages/works/manage'); await ready(page, '.work-item');
      await (await page.$('.dots')).tap(); await textClick(page, '.do-item', '编辑作品'); page = await route('packages/works/create'); await ready(page, '.work-title-input');
      await textClick(page, '.horitical-item', '访问密码'); page = await route('packages/works/password'); await ready(page, '.password-input');
      await (await page.$('.work-switch')).tap(); await ready(page, '.work-switch.on'); await page.waitFor(200); await (await page.$('.password-input')).input('Qa1201'); await page.waitFor(300); assert.equal(await (await page.$('.password-input')).property('value'), 'Qa1201'); await shot('owner-password-settings'); await (await page.$('.global-btn')).tap(); page = await route('packages/works/create'); await page.waitFor(300);
      await (await page.$('.bottom-section .global-btn')).tap(); page = await route('packages/works/manage'); await ready(page, '.work-item');
      const account = await request('/v1/me'), work = account.home.works[0]; assert.equal(work.accessPasswordEnabled, true); assert(!JSON.stringify(account).includes('scrypt$'));
      const locked = await request(`/v1/public/homes/${session.homeId}`, 'GET', undefined, false); assert.equal(locked.works[0].locked, true); assert.deepEqual(locked.works[0].images, []);
      await record('正常编辑入口开启访问密码，服务端存哈希，公开接口不返回作品原文件');
      await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
      page = await mp.reLaunch(`/packages/works/detail?home=${session.homeId}&id=${work.id}&isShare=1`); await ready(page, '.access-password-input'); await shot('guest-password-required');
      await (await page.$('.access-password-input')).input('bad'); await (await page.$('.access-submit')).tap();
      for (let i = 0; i < 80 && !(await (await page.$('.access-error')).text()); i++) await page.waitFor(200);
      assert((await (await page.$('.access-error')).text()).includes('不正确')); await shot('guest-password-invalid');
      await (await page.$('.access-password-input')).input('Qa1201'); await (await page.$('.access-submit')).tap(); await ready(page, '.work-detail-page'); await page.waitFor(600); await shot('guest-password-unlocked');
      await record('游客错误密码被拒绝，正确密码后加载真实COS作品详情');
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
      page = await workbench(); await textClick(page, '.action-item', '作品管理'); page = await route('packages/works/manage'); await ready(page, '.work-item'); await (await page.$('.dots')).tap(); await textClick(page, '.do-item', '编辑作品');
      page = await route('packages/works/create'); await ready(page, '.work-title-input'); await textClick(page, '.horitical-item', '访问密码'); page = await route('packages/works/password'); await ready(page, '.password-input');
      await (await page.$('.work-switch')).tap(); await page.waitFor(300); await (await page.$('.global-btn')).tap(); page = await route('packages/works/create'); await page.waitFor(300); await (await page.$('.bottom-section .global-btn')).tap(); await route('packages/works/manage');
      const restored = await request(`/v1/public/homes/${session.homeId}`, 'GET', undefined, false); assert.equal(restored.works[0].accessPasswordEnabled, false); assert.equal(restored.works[0].images.length, 1);
      const mediaId = new URL(work.images[0]).pathname.match(/([a-f0-9-]{36})\.[a-z]+$/)?.[1]; assert(mediaId);
      await request('/v1/me/covers', 'PATCH', {covers: [{mediaId}], shareCover: null});
      result.passwordFlowPassed = true; await record('正常UI关闭访问密码并恢复公开作品，QA主页封面按已上传媒体恢复');
    }
    if (phase === 'profile-template') {
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
      let page = await workbench(); await textClick(page, '.action-item', '主页管理'); page = await route('pages/home-manage/index'); await ready(page, '.m-section');
      await textClick(page, '.horitical-item', '品牌信息'); page = await route('pages/brand-info/index'); await ready(page, '.logo-wrap');
      await textClick(page, '.horitical-item', '一句话简介'); page = await route('pages/profile-intro/index'); await ready(page, '.textarea');
      await (await page.$('.textarea')).input('用影像留住每个珍贵瞬间'); await (await page.$('.global-btn')).tap(); await route('pages/brand-info/index');
      await record('正常品牌表单保存一句话简介');
      page = await workbench(); await textClick(page, '.action-item', '主页管理'); page = await route('pages/home-manage/index'); await ready(page, '.m-section');
      await textClick(page, '.horitical-item', '主页模板'); page = await route('pages/templates/index'); await ready(page, '.module-item');
      const catalog = await request('/v1/public/templates', 'GET', undefined, false);
      await (await page.$$('.module-item'))[catalog.findIndex(item => item.id === 3)].tap(); await ready(page, '.go-use'); await (await page.$('.go-use')).tap();
      for (let i = 0; i < 30 && (await request('/v1/me')).home.templateId !== 3; i++) await page.waitFor(200);
      assert.equal((await request('/v1/me')).home.templateId, 3); await shot('template-selected'); await record('修正QA清理后的模板状态，正常UI重新选择模板3');
    }
    if (phase === 'upload') {
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
      let page = await workbench(); await textClick(page, '.action-item', '作品管理'); page = await route('packages/works/manage'); await ready(page, '.p-work'); await page.waitFor(500); await shot('work-management-empty');
      await (await page.$('.w__add-btn')).tap(); page = await route('packages/works/create'); await ready(page, '.upload-content'); await page.waitFor(300); await shot('create-images-empty');
      await (await page.$$('.upload-tab'))[1].tap(); await page.waitFor(300); await shot('create-videos-empty'); await (await page.$$('.upload-tab'))[0].tap(); await page.waitFor(300);
      assert.equal(await (await page.$('.upload-tab.active')).text(), '上传图片');
      await (await page.$('.upload-content')).tap(); result.waitingNativePicker = true; await record('修正标签切换等待和导航尺寸后重新请求真实选图');
    }
    if (phase === 'start') {
      const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      try {await fs.writeFile(`${privateDirectory}/original-session.json`, JSON.stringify(original), {mode: 0o600, flag: 'wx'});} catch (error) {if (error.code !== 'EEXIST') throw error;}
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
      let page = await workbench();
      assert.equal((await page.$$('.actions')).length, 1); assert.equal((await page.$$('.open-app-btn')).length, 0);
      await ready(page, '.m-recomm__item'); assert.equal((await page.$$('.m-recomm__item')).length, 10);
      await shot('workbench-updated'); await record('工作台隐藏工具模块和打开App，案例横栏加载10项');
      await (await page.$('.my-index')).tap(); page = await route('pages/portfolio/index'); await ready(page, '.home-template');
      assert.equal(page.query.ownerPreview, '1'); assert.equal((await request('/v1/me')).published, false);
      await record('未公开主页可由本人预览，未自动公开');
      page = await workbench(); await textClick(page, '.action-item', '主页管理'); page = await route('pages/home-manage/index'); await ready(page, '.m-section'); await shot('home-management');
      await textClick(page, '.horitical-item', '品牌信息'); page = await route('pages/brand-info/index'); await ready(page, '.logo-wrap');
      await textClick(page, '.horitical-item', '主页名称'); page = await route('pages/profile-name/index'); await ready(page, '.name-input');
      await (await page.$('.name-input')).input('片刻留光·主流程'); await (await page.$('.global-btn')).tap(); await route('pages/brand-info/index');
      assert.equal((await request('/v1/me')).home.name, '片刻留光·主流程'); await record('主页管理正常表单修改名称并落库');
      page = await workbench(); await textClick(page, '.action-item', '主页管理'); page = await route('pages/home-manage/index'); await ready(page, '.m-section');
      await textClick(page, '.horitical-item', '主页模板'); page = await route('pages/templates/index'); await ready(page, '.module-item');
      const catalog = await request('/v1/public/templates', 'GET', undefined, false); assert.equal((await page.$$('.module-item')).length, 10);
      await (await page.$$('.module-item'))[catalog.findIndex(item => item.id === 3)].tap(); await ready(page, '.go-use'); await (await page.$('.go-use')).tap();
      for (let i = 0; i < 30 && (await request('/v1/me')).home.templateId !== 3; i++) await page.waitFor(200);
      assert.equal((await request('/v1/me')).home.templateId, 3); await shot('template-selected'); await record('10套模板入口，选择模板3并保存');
      page = await workbench(); await textClick(page, '.action-item', '作品管理'); page = await route('packages/works/manage'); await ready(page, '.p-work'); await page.waitFor(500);
      assert.equal((await page.$$('.work-item')).length, 0); await shot('work-management-empty'); await record('正常作品管理入口及空状态');
      await (await page.$('.w__add-btn')).tap(); page = await route('packages/works/create'); await ready(page, '.upload-content'); await shot('create-images-empty');
      await (await page.$$('.upload-tab'))[1].tap(); await page.waitFor(300); await shot('create-videos-empty'); await (await page.$$('.upload-tab'))[0].tap(); await page.waitFor(300);
      await (await page.$('.upload-content')).tap(); result.waitingNativePicker = true; await record('创建作品两种上传入口，已请求原生选图');
    }
    if (phase === 'publish') {
      let page = await route('packages/works/create');
      for (let i = 0; i < 80 && !(await page.$$('.work-image-cell')).length; i++) await page.waitFor(250);
      assert((await page.$$('.work-image-cell')).length > 0, '原生选图及真实COS上传尚未完成');
      await ready(page, '.work-image-cell'); await shot('image-uploaded'); result.waitingNativePicker = false;
      await record('原生chooseMedia真实图片上传COS，返回封面和缩略图');
      await (await page.$('.bottom-section .global-btn')).tap(); await ready(page, '.work-title-input'); await shot('work-settings');
      await (await page.$('.work-title-input')).input('光影瞬间'); await (await page.$('.m-textarea')).input('来自微信开发者工具的真实COS主流程验收图片');
      await (await page.$('.bottom-section .global-btn')).tap(); page = await route('packages/works/manage'); await ready(page, '.work-item'); await shot('work-created');
      const account = await request('/v1/me'); assert.equal(account.home.works.length, 1); const work = account.home.works[0]; result.workId = work.id;
      assert.equal(work.name, '光影瞬间'); assert.equal(account.quota.reservedBytes, 0); assert(account.quota.usedBytes > 0);
      const bytes = Buffer.from(await (await fetch(work.images[0])).arrayBuffer()); result.upload = {bytes: bytes.length, sha256: hash(bytes), quotaUsedBytes: account.quota.usedBytes};
      await record('下一步填写标题描述并保存，管理列表显示，COS原文件回读与额度核对');
      await (await page.$('.dots')).tap(); await shot('work-actions'); await textClick(page, '.do-item', '编辑作品'); page = await route('packages/works/create'); await ready(page, '.work-title-input');
      await (await page.$('.work-title-input')).input('光影瞬间·已编辑'); await (await page.$('.bottom-section .global-btn')).tap(); page = await route('packages/works/manage'); await ready(page, '.work-item');
      assert.equal((await request('/v1/me')).home.works[0].name, '光影瞬间·已编辑'); await record('作品操作菜单进入编辑，保存标题并回到列表');
      await (await page.$('.dots')).tap(); await textClick(page, '.do-item', '置顶作品'); await page.waitFor(700); await ready(page, '.is-top'); await shot('work-pinned');
      assert.equal((await request('/v1/me')).home.works[0].pinned, true); await record('作品置顶正常入口及持久化');
      page = await workbench(); await (await page.$('.single-icon')).tap(); await page.waitFor(300); await textClick(page, '.action-btn', '创建作品'); page = await route('packages/works/create'); await ready(page, '.upload-content'); await record('底部上传内容到创建作品入口已接通');
      page = await workbench(); await (await page.$('.share-btn')).tap(); result.waitingPublishConfirmation = true; await record('首次分享请求公开主页确认');
    }
    if (phase === 'guest') {
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
      let account = await request('/v1/me'); assert.equal(account.published, true, '主页公开确认尚未完成');
      let page = await workbench(); const share = await mp.evaluate(() => getCurrentPages().at(-1).onShareAppMessage({from: 'button'}));
      assert.equal(share.title, account.home.name); assert.equal(new URLSearchParams(share.path.split('?')[1]).get('home'), session.homeId); assert(share.path.includes('isShare=1'));
      result.share = {title: share.title, path: share.path}; result.waitingPublishConfirmation = false; await shot('home-share-ready'); await record('公开确认已落库，分享回调返回本人主页、标题和访客标记');
      await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
      page = await mp.reLaunch(share.path); await ready(page, '.home-template'); await page.waitFor(700); await shot('guest-home');
      const publicHome = await request(`/v1/public/homes/${session.homeId}`, 'GET', undefined, false); assert.equal(publicHome.templateId, 3); assert.equal(publicHome.works.length, 1);
      await record('清除QA会话，游客打开生成的分享路径，使用已保存模板和真实作品');
      const worksMenu = publicHome.menus?.find(item => item.kind === 'works' && item.enabled !== false) || {name: '作品'};
      await textClick(page, '.site-nav .nav-item', worksMenu.name); page = await route('pages/works/index'); await ready(page, '.works-page'); await shot('guest-work-list');
      const work = await page.$('.list-item .img-wrap') || await page.$('.waterfall-item'); assert(work); await work.tap(); page = await route('packages/works/detail'); await ready(page, '.work-detail-page'); await page.waitFor(700); await shot('guest-work-detail');
      assert.equal(page.query.id, result.workId); assert.equal(page.query.isShare, '1'); await record('访客作品菜单进入真实作品列表与详情');
      page = await mp.reLaunch(share.path); await ready(page, '.home-template'); const aboutMenu = publicHome.menus?.find(item => item.kind === 'about' && item.enabled !== false) || {name: '关于'};
      if (aboutMenu) {await textClick(page, '.site-nav .nav-item', aboutMenu.name); page = await route('pages/about/index'); await ready(page, '.profile-about'); await shot('guest-about'); await record('访客浏览关于页，主页身份保持');}
      result.mainFlowComplete = true;
    }
    if (phase === 'examples') {
      const snapshot = JSON.parse(await fs.readFile('backend/.tmp/example-references.json', 'utf8'));
      const categories = await request('/v1/public/example-categories', 'GET', undefined, false); assert.equal(categories.length, 9);
      let page = await workbench(); await (await page.$('.view-more')).tap(); page = await route('packages/examples/index'); await ready(page, '.user-name'); await page.waitFor(1000); await shot('examples-all');
      for (let i = 0; i < 80 && (await page.$$('.classify-item')).length !== 10; i++) await page.waitFor(200);
      assert.equal((await page.$$('.classify-item')).length, 10);
      for (const [index, category] of snapshot.types.entries()) {
        await (await page.$$('.classify-item'))[index + 1].tap();
        const expected = snapshot.entries.filter(item => item.caseTypeId === category.id).map(item => item.homeName);
        for (let i = 0; i < 80; i++) {const actual = await Promise.all((await page.$$('.user-name')).map(item => item.text())); if (JSON.stringify(actual) === JSON.stringify(expected)) break; await page.waitFor(200);}
        const actual = await Promise.all((await page.$$('.user-name')).map(item => item.text())); assert.deepEqual(actual, expected);
      }
      await record('图秀9个分类逐类切换，43项名称与提取数据一致');
      await (await page.$$('.classify-item'))[0].tap(); for (let i = 0; i < 80 && (await page.$$('.work-item')).length !== 10; i++) await page.waitFor(200); await (await page.$('.work-item')).tap(); page = await route('pages/portfolio/index'); await ready(page, '.home-template'); await page.waitFor(1000); await shot('example-home');
      await record('案例点击打开对应复刻主页，沿用该案例模板和公开内容');
      result.examplesVerified = true;
    }
    result.exceptions = errors; assert.equal(errors.length, 0); delete result.failure; result.checkedAt = new Date().toISOString();
  } catch (error) {result.failure = {phase, message: error.message}; process.exitCode = 1; console.error(error.message);}
  finally {
    if (phase === 'restore') {
      const original = JSON.parse(await fs.readFile(`${privateDirectory}/original-session.json`, 'utf8'));
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await workbench(); result.originalSessionRestored = true;
    }
    await save(); await mp.disconnect();
  }
})().catch(error => {console.error(error.message); process.exitCode = 1;});
