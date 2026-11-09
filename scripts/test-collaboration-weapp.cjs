const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json'));
  async function account(owner) {
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${owner.token}`}});
    assert.equal(response.status, 200); return response.json();
  }
  const before = {};
  for (const [name, owner] of Object.entries(owners)) before[name] = await account(owner);
  await fs.writeFile('backend/.tmp/collaboration-before-accounts.json', JSON.stringify(before), {mode: 0o600});
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  await fs.writeFile('backend/.tmp/collaboration-original-session.json', JSON.stringify(original), {mode: 0o600});
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, formalShareSent: false, passed: false, steps: [], screenshots: [], nativeObservations: [], exceptions: []};
  mp.on('exception', value => result.exceptions.push(String(value?.message || value)));
  async function persist() {await fs.writeFile(`${directory}/collaboration-runtime.json`, JSON.stringify(result, null, 2) + '\n');}
  async function record(action) {result.steps.push({action, passed: true}); await persist();}
  async function route(path) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const page = await mp.currentPage(); if (page?.path === path) {await page.waitFor(500); return page;}
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw Error(`页面未打开 ${path}`);
  }
  async function waitElement(page, selector) {
    for (let attempt = 0; attempt < 120; attempt++) {const element = await page.$(selector); if (element) return element; await page.waitFor(100);}
    throw Error(`节点未出现 ${selector}`);
  }
  async function shot(name) {
    const file = `${directory}/collaboration-runtime-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  async function native(id, kind, selected) {
    const file = `backend/.tmp/collaboration-native-${id}.json`; await fs.rm(file, {force: true});
    result.pendingNative = {id, kind, selected}; await persist();
    for (let attempt = 0; attempt < 600; attempt++) {
      try {
        const observation = JSON.parse(await fs.readFile(file));
        assert.equal(observation.observedBy, 'Computer Use'); assert.equal(observation.id, id); assert.equal(observation.selected, selected);
        result.nativeObservations.push(observation); delete result.pendingNative; await persist(); return;
      } catch (error) {if (error.code !== 'ENOENT') throw error;}
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    throw Error(`原生面板操作等待超时 ${id}`);
  }
  let page;
  async function menu(id, selected) {await (await page.$('.global-btn')).tap(); await native(id, 'action-sheet', selected);}
  async function open(mode) {
    await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, owners[mode] || null);
    page = await mp.reLaunch('/packages/collaboration/index'); await waitElement(page, '.img-4'); await page.waitFor(900);
  }
  try {
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, owners.password);
    page = await mp.reLaunch('/pages/home/index'); await waitElement(page, '.action-item');
    const entries = await page.$$('.action-item');
    const texts = await Promise.all(entries.map(item => item.text())); const index = texts.findIndex(text => text.includes('多人管理')); assert(index >= 0);
    await entries[index].tap(); page = await route('packages/collaboration/index'); await waitElement(page, '.img-4'); await page.waitFor(1800);
    await shot('normal-entry'); await record('工作台多人管理正常入口及原始插图');
    await menu('cancel-menu', 'cancel'); assert.equal((await mp.currentPage()).path, page.path); await record('邀请方式菜单真实取消');
    await menu('password-popup', 'shared'); await waitElement(page, '.popup-wrap'); await page.waitFor(400);
    assert((await (await page.$('.popup-wrap .content')).text()).includes('18800001104')); await shot('password-popup'); await record('高级且已设密码显示当前登录手机号弹层');
    assert.equal(await (await page.$('.popup-wrap button')).attribute('open-type'), 'share');
    const shared = await mp.evaluate(() => getCurrentPages().slice(-1)[0].onShareAppMessage({from: 'button'}));
    assert.equal(shared.title, '邀请你一起管理'); assert.equal(shared.path, '/pages/home/index'); assert.equal(shared.imageUrl, '/packages/collaboration/static/share.jpg');
    result.authenticatedShare = {title: shared.title, path: shared.path, image: shared.imageUrl}; await record('登录态邀请回调和分享按钮属性核对');
    await (await page.$('.popup-wrap .border')).tap(); await page.waitFor(450); assert.equal(await page.$('.popup-wrap'), null); await record('邀请弹层取消关闭');
    await menu('password-mask', 'shared'); await waitElement(page, '.popup-wrap'); await (await page.$('.popup-mask')).tap(); await page.waitFor(450); assert.equal(await page.$('.popup-wrap'), null); await record('邀请弹层遮罩关闭');
    await menu('employee-menu', 'employee'); await native('employee-modal', 'modal', 'cancel'); await record('岗位员工原版App提示及取消');
    for (const [mode, modal] of [['basic', 'upgrade'], ['expired', 'upgrade'], ['noPassword', 'password']]) {
      await open(mode); await menu(`${mode}-menu`, 'shared'); await native(`${mode}-modal`, modal, 'cancel');
      assert.equal(await page.$('.popup-wrap'), null); await record(`${mode}会员或密码前置条件实际拦截并取消`);
    }
    await open('guest');
    const guest = await mp.evaluate(() => getCurrentPages().slice(-1)[0].onShareAppMessage({from: 'menu'}));
    assert.equal(guest.path, '/packages/collaboration/index'); result.guestShare = {title: guest.title, path: guest.path}; await record('游客分享回调保留工具页入口');
    await menu('guest-menu', 'shared'); page = await route('packages/account/login-select'); await waitElement(page, '.login-protocal'); await shot('guest-login'); await record('游客共用手机号入口转到真实登录选择页');
    for (const [name, owner] of Object.entries(owners)) {
      const after = await account(owner); assert.equal(after.version, before[name].version); assert.deepEqual(after.quota, before[name].quota);
    }
    result.accountVersionsUnchanged = true; result.quotasUnchanged = true; result.passed = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    delete result.pendingNative; await persist(); await mp.disconnect();
  }
  console.log({passed: result.passed, steps: result.steps.length, nativeObservations: result.nativeObservations.length, failure: result.failure, exceptions: result.exceptions});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
