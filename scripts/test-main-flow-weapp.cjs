const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');

const directory = 'evidence/visual-reference/2026-11-05';
const base = 'http://127.0.0.1:8787';
const homeId = 'qa-profile-20261104';
const testName = '主流程验证';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

(async () => {
  const ownerSession = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  assert.equal(ownerSession.homeId, homeId);
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const result = {startedAt: new Date().toISOString(), identity: 'existing-local-advanced-qa-owner', membershipPurchasedInThisRun: false, formalWechatPayment: false, formalShareSent: false, nativeMocksUsed: false, originalOnlinePaired: false, steps: [], screenshots: [], auditCompleted: false, mainFlowComplete: false};
  let originalSession, before, chosenTemplate, uploadSaved = false, serviceMenuEnabled = false;
  async function request(path, method = 'GET', body) {
    const response = await fetch(base + path, {method, headers: {Authorization: `Bearer ${ownerSession.token}`, 'content-type': 'application/json'}, body: body ? JSON.stringify(body) : undefined});
    assert(response.ok, `${method} ${path} HTTP ${response.status}`);
    return response.json();
  }
  const owner = () => request('/v1/me');
  async function save() {await fs.writeFile(`${directory}/main-flow-runtime.json`, JSON.stringify(result, null, 2) + '\n');}
  async function shot(name) {
    const file = `${directory}/main-flow-${name}.png`;
    await mp.screenshot({path: file});
    const image = {name, file, sha256: sha(await fs.readFile(file))};
    result.screenshots.push(image);
    return image;
  }
  async function record(name, status, detail = {}) {
    result.steps.push({name, status, ...detail});
    await save();
    console.log(name, status);
  }
  async function route(path) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === path) return page;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw Error('页面未打开 ' + path);
  }
  async function ready(page, selector) {
    for (let attempt = 0; attempt < 60; attempt++) {
      if (await page.$(selector)) return;
      await page.waitFor(200);
    }
    throw Error('页面元素未就绪 ' + selector);
  }
  async function clickText(page, selector, text) {
    for (const item of await page.$$(selector)) {
      if ((await item.text()).includes(text)) {await item.tap(); return;}
    }
    throw Error('入口未找到 ' + text);
  }
  async function workbench() {
    const page = await mp.reLaunch('/pages/home/index');
    await ready(page, '.action-manage');
    await page.waitFor(500);
    return page;
  }
  async function management() {
    const page = await workbench();
    await clickText(page, '.action-manage .action-item', '主页管理');
    const next = await route('pages/home-manage/index');
    await ready(next, '.horitical-item');
    return next;
  }
  async function sharedHome(path) {
    const page = await mp.reLaunch(path);
    await ready(page, `.theme-${chosenTemplate}`);
    await page.waitFor(900);
    assert.equal(page.query.home, homeId);
    assert.equal(page.query.isShare, '1');
    return page;
  }
  try {
    originalSession = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
    await fs.writeFile('backend/.tmp/main-flow-original-session.json', JSON.stringify(originalSession), {mode: 0o600});
    await fs.chmod('backend/.tmp/main-flow-original-session.json', 0o600);
    before = await owner();
    await fs.writeFile('backend/.tmp/main-flow-before.json', JSON.stringify(before), {mode: 0o600});
    await fs.chmod('backend/.tmp/main-flow-before.json', 0o600);
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, ownerSession);
    let page = await workbench();
    await (await page.$('.open-icon-wrap')).tap();
    await page.waitFor(400);
    await (await page.$('.workbench-drawer .vip-info')).tap();
    await page.waitFor(600);
    assert.equal((await mp.currentPage()).path, 'pages/home/index');
    await record('membership-purchase', 'blocked', {reason: '会员中心入口当前仍为未实现操作，会员分包已新补提取', screenshot: await shot('member-entry-unimplemented')});
    await (await page.$('.workbench-drawer .popup-mask')).tap();
    page = await management();
    await clickText(page, '.horitical-item', '品牌信息');
    page = await route('pages/brand-info/index');
    await ready(page, '.logo-wrap');
    await clickText(page, '.horitical-item', '主页名称');
    page = await route('pages/profile-name/index');
    await ready(page, '.name-input');
    await (await page.$('.name-input')).input(testName);
    await (await page.$('.global-btn')).tap();
    page = await route('pages/brand-info/index');
    assert.equal((await owner()).home.name, testName);
    await record('home-name-save', 'passed', {savedViaNormalForm: true, screenshot: await shot('saved-profile')});
    page = await management();
    await clickText(page, '.horitical-item', '主页模板');
    page = await route('pages/templates/index');
    await ready(page, '.module-item');
    assert.equal((await page.$$('.module-item')).length, 10);
    chosenTemplate = before.home.templateId === 3 ? 2 : 3;
    const catalog = await (await fetch(base + '/v1/public/templates')).json();
    const position = catalog.findIndex(item => item.id === chosenTemplate);
    assert(position >= 0);
    await (await page.$$('.module-item'))[position].tap();
    await ready(page, '.go-use');
    await (await page.$('.go-use')).tap();
    for (let attempt = 0; attempt < 40 && (await owner()).home.templateId !== chosenTemplate; attempt++) await page.waitFor(200);
    assert.equal((await owner()).home.templateId, chosenTemplate);
    await record('template-select-save', 'passed', {selectedTemplate: chosenTemplate, screenshot: await shot('template-saved')});
    const serviceMenu = before.home.menus.find(menu => menu.kind === 'services');
    if (serviceMenu && serviceMenu.enabled === false) {
      page = await management();
      await clickText(page, '.horitical-item', '导航菜单');
      page = await route('pages/navigation/index');
      await ready(page, `#navigation-menu-${serviceMenu.id} .navigator-item-icon`);
      await (await page.$(`#navigation-menu-${serviceMenu.id} .navigator-item-icon`)).tap();
      for (let attempt = 0; attempt < 40 && !(await owner()).home.menus.find(menu => menu.kind === 'services')?.enabled; attempt++) await page.waitFor(200);
      assert.equal((await owner()).home.menus.find(menu => menu.kind === 'services').enabled, true);
      serviceMenuEnabled = true;
      await record('navigation-enable-service-menu', 'passed', {savedViaNormalMenuSetting: true, screenshot: await shot('menu-services-enabled')});
    }
    page = await workbench();
    await (await page.$('.workbench-tabbar .single-icon')).tap();
    await page.waitFor(300);
    await clickText(page, '.workbench-tabbar .action-btns .action-btn', '创建作品');
    await page.waitFor(400);
    assert.equal((await mp.currentPage()).path, 'pages/home/index');
    await record('work-image-publication', 'blocked', {reason: '创建作品入口当前仍为未实现操作，作品分包仍缺失', screenshot: await shot('create-work-unimplemented')});
    if (process.env.MAIN_FLOW_NATIVE_UPLOAD === '1') {
      page = await management();
      await clickText(page, '.horitical-item', '主页封面');
      page = await route('pages/home-cover/index');
      await ready(page, '#carousel-cover-grid .add-img');
      const quotaBefore = (await owner()).quota.usedBytes;
      await (await page.$('#carousel-cover-grid .add-img')).tap();
      await record('cover-image-picker', 'waiting-native-picker', {purpose: 'home-carousel', nativeSelectionMocked: false});
      for (let attempt = 0; attempt < 240; attempt++) {
        if ((await owner()).quota.usedBytes > quotaBefore && (await page.$$('#carousel-cover-grid .drag-item')).length > before.home.covers.length) break;
        await page.waitFor(500);
      }
      const uploaded = await owner();
      assert(uploaded.quota.usedBytes > quotaBefore, '原生选图上传尚未完成');
      await (await page.$('.btn-wrap .global-btn')).tap();
      await route('pages/home-manage/index');
      const saved = await owner();
      assert(saved.home.covers.length > before.home.covers.length);
      uploadSaved = true;
      const response = await fetch(saved.home.covers.at(-1));
      assert.equal(response.status, 200);
      const bytes = Buffer.from(await response.arrayBuffer());
      await record('cover-image-upload-save', 'passed', {bytesAdded: saved.quota.usedBytes - quotaBefore, cosReadBackSha256: sha(bytes), screenshot: await shot('cover-uploaded')});
    }
    page = await workbench();
    const share = await mp.evaluate(() => getCurrentPages().at(-1).onShareAppMessage({from: 'button'}));
    const query = new URLSearchParams(share.path.split('?')[1]);
    assert.equal(query.get('home'), homeId);
    assert.equal(query.get('isShare'), '1');
    assert.equal(query.has('template'), false);
    assert.equal(share.title, testName);
    assert(share.imageUrl);
    await record('workbench-share-callback', 'passed', {titleMatchesSavedHome: true, imagePresent: true, visitorFlag: true, actualWechatCardSent: false, screenshot: await shot('share-entry')});
    await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
    page = await sharedHome(share.path);
    assert.equal((await page.$$('.brand-back')).length, 0);
    await record('guest-open-generated-share', 'passed', {homeIdentityPreserved: true, savedTemplateVisible: true, screenshot: await shot('guest-home')});
    const published = await (await fetch(base + '/v1/public/homes/' + homeId)).json();
    for (const kind of ['works', 'services', 'about']) {
      page = await sharedHome(share.path);
      const menu = published.menus.find(item => item.kind === kind && item.enabled !== false);
      assert(menu, '公开主页缺少菜单 ' + kind);
      await clickText(page, '.site-nav .nav-item', menu.name);
      page = await route(kind === 'about' ? 'pages/about/index' : 'pages/works/index');
      await ready(page, kind === 'about' ? '.profile-about' : kind === 'services' ? '.service-portfolio' : '.works-page');
      await page.waitFor(600);
      assert.equal(page.query.home, homeId);
      assert.equal(page.query.isShare, '1');
      await record('guest-browse-' + kind, 'passed', {emptyState: kind === 'services' && published.services.length === 0, screenshot: await shot('guest-' + kind)});
      if (kind === 'works') {
        const first = await page.$('.list-item .img-wrap') || await page.$('.waterfall-item');
        assert(first, '作品列表尚未渲染首个作品');
        await first.tap();
        page = await route('packages/works/detail');
        await ready(page, '.work-detail-page');
        await page.waitFor(1000);
        assert.equal(page.query.home, homeId);
        await record('guest-work-detail', 'passed', {screenshot: await shot('guest-work-detail')});
      }
    }
    page = await sharedHome(share.path);
    const category = await page.$('.classify-list .classify-item');
    if (category) {
      await category.tap();
      page = await route('pages/works/index');
      await ready(page, '.works-page');
      assert.equal(page.query.home, homeId);
      assert.equal(page.query.isShare, '1');
      await record('guest-category-keeps-share-context', 'passed', {categoryPreserved: Boolean(page.query.category), screenshot: await shot('guest-category')});
    }
    result.auditCompleted = true;
  } catch (error) {
    result.failure = error.message;
    result.failureStack = error.stack;
    process.exitCode = 1;
  } finally {
    if (before) {
      const current = await owner();
      const patch = {};
      if (current.home.name === testName) patch.name = before.home.name;
      if (current.home.templateId === chosenTemplate) patch.templateId = before.home.templateId;
      if (Object.keys(patch).length) await request('/v1/me/home', 'PATCH', patch);
      if (serviceMenuEnabled) {
        const menu = current.home.menus.find(item => item.kind === 'services');
        if (menu?.enabled) await request('/v1/me/navigation/' + encodeURIComponent(menu.id), 'PATCH', {enabled: false});
      }
      if (uploadSaved && current.home.covers.length === before.home.covers.length + 1 && before.home.covers.every((url, index) => current.home.covers[index] === url)) {
        await request('/v1/me/covers', 'PATCH', {covers: before.home.covers.map(url => ({url})), shareCover: before.home.shareCover ? {url: before.home.shareCover} : null});
      }
      const after = await owner();
      result.qaRestore = {name: after.home.name === before.home.name, template: after.home.templateId === before.home.templateId, menus: JSON.stringify(after.home.menus) === JSON.stringify(before.home.menus), covers: JSON.stringify(after.home.covers) === JSON.stringify(before.home.covers), usedBytesAdded: after.quota.usedBytes - before.quota.usedBytes, reservedBytes: after.quota.reservedBytes};
    }
    if (originalSession !== undefined) {
      const current = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      assert(!current || current.homeId === homeId, '检测到其他登录操作，保留用户当前会话');
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, originalSession);
      result.originalSessionRestored = true;
      await mp.reLaunch('/pages/home/index');
    }
    result.finishedAt = new Date().toISOString();
    await save();
    await mp.disconnect();
  }
  console.log({auditCompleted: result.auditCompleted, steps: result.steps.length, mainFlowComplete: false, failure: result.failure});
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
