const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const sharp = require('../backend/node_modules/sharp');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {canonical} = require('./prepare-home-video-baseline.cjs');
const directory = 'evidence/visual-reference/2026-11-05';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const other = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json')).basic;
  const account = async actor => {
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${actor.token}`}});
    assert.equal(response.status, 200); return response.json();
  };
  const before = await account(owner), otherBefore = await account(other);
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, nativeMocksUsed: false, nativeShareApiInstrumented: true, formalShareSent: false, formalShareCodeAvailable: false, nativeFilePickerUsed: false, newCloudUploads: 0, passed: false, steps: [], screenshots: [], posters: [], exceptions: []};
  const wait = async (test, message, attempts = 100) => {
    for (let index = 0; index < attempts; index++) {
      if (await test()) return;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw Error(message);
  };
  const exception = error => result.exceptions.push({message: String(error.message || error.text || '运行异常').replace(/https?:\/\/\S+/g, '[url]')});
  mp.on('exception', exception);
  const shot = async name => {
    const file = `${directory}/calendar-runtime-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: hash(await fs.readFile(file))});
  };
  const open = async () => {
    const page = await mp.reLaunch('/pages/home/index');
    await wait(async () => (await page.$$('.action-item')).length === 13, '工作台入口未就绪');
    const items = await page.$$('.action-item'), labels = await Promise.all(items.map(item => item.text()));
    await items[labels.findIndex(name => name.includes('摄影日历'))].tap();
    await wait(async () => (await mp.currentPage())?.path !== 'pages/home/index', '摄影日历入口未响应');
    return mp.currentPage();
  };
  const readImage = async path => Buffer.from(await mp.evaluate(path => new Promise((resolve, reject) => wx.getFileSystemManager().readFile({filePath: path, encoding: 'base64', success: result => resolve(result.data), fail: error => reject(error.errMsg)})), path), 'base64');
  const generate = async (page, name) => {
    await mp.evaluate(() => {wx.__calendarRuntimePaths = []; return true;});
    await (await page.$('.generate-btn')).tap();
    await wait(async () => await mp.evaluate(() => wx.__calendarRuntimePaths.length) > 0, '海报未传入真实原生分享接口');
    const path = await mp.evaluate(() => wx.__calendarRuntimePaths.slice(-1)[0]);
    const bytes = await readImage(path), metadata = await sharp(bytes).metadata();
    assert.equal(metadata.width, 1014); assert.equal(metadata.height, 1778);
    const file = `${directory}/calendar-runtime-poster-${name}.png`;
    await fs.writeFile(file, bytes);
    const record = {name, file, bytes: bytes.length, sha256: hash(bytes), width: metadata.width, height: metadata.height, actualButtonExport: true};
    result.posters.push(record);
    return {path, record};
  };
  try {
    assert(await mp.evaluate(() => {
      if (typeof wx.showShareImageMenu !== 'function') return false;
      wx.__calendarRuntimeOriginal = wx.showShareImageMenu;
      wx.__calendarRuntimePaths = [];
      wx.__calendarRuntimeRecorder = function(options) {wx.__calendarRuntimePaths.push(options.path); return wx.__calendarRuntimeOriginal.call(wx, options);};
      wx.showShareImageMenu = wx.__calendarRuntimeRecorder;
      const events = [];
      wx.__calendarChooseEvents = events;
      wx.__calendarOriginalChoose = wx.chooseImage;
      wx.__calendarChooseRecorder = function(options) {
        events.push({type: 'invoked'});
        return wx.__calendarOriginalChoose.call(wx, {...options,
          success: value => {events.push({type: 'success', files: value.tempFilePaths.length}); options.success?.(value);},
          fail: error => {events.push({type: 'fail', message: error.errMsg}); options.fail?.(error);}});
      };
      wx.chooseImage = wx.__calendarChooseRecorder; return true;
    }));
    await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
    let page = await open();
    assert.equal(page.path, 'packages/account/login-select'); await shot('guest-login');
    result.steps.push({action: '游客从工作台正常入口进入登录选择', passed: true});
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, owner);
    page = await open();
    assert.equal(page.path, 'packages/calendar/index');
    await wait(async () => Boolean(await page.$('.hero-image')), '日历未加载');
    assert.equal(await (await page.$('.user-name')).text(), before.home.name);
    result.steps.push({action: '已登录工作台进入当前账号日历', passed: true});
    const initial = await generate(page, 'before-change');
    result.steps.push({action: '实际按钮生成PNG并传入真实原生分享接口', passed: true});
    const previousImage = await (await page.$('.hero-image')).property('src');
    await page.waitFor(1200);
    await (await page.$('.change-btn')).tap();
    await fs.writeFile('backend/.tmp/calendar-picker-progress.json', JSON.stringify({phase: 'waiting-native-file-picker', expectedFile: '/Users/bigo/Desktop/workplace/onefolio/backend/.tmp/watermark-fixture.png', startedAt: new Date().toISOString()}, null, 2) + '\n', {mode: 0o600});
    await wait(async () => {
      const events = await mp.evaluate(() => wx.__calendarChooseEvents);
      const failure = events.find(event => event.type === 'fail');
      if (failure) throw Error(failure.message);
      return await (await page.$('.hero-image')).property('src') !== previousImage;
    }, '真实文件选择未完成', 600);
    const src = await (await page.$('.hero-image')).property('src');
    const info = await mp.callWxMethod('getImageInfo', {src});
    assert.equal(info.width, 522); assert.equal(info.height, 784);
    const bytes = await readImage(info.path);
    const cropFile = `${directory}/calendar-runtime-native-crop.jpg`;
    await fs.writeFile(cropFile, bytes);
    result.nativeFilePickerUsed = true;
    result.crop = {width: info.width, height: info.height, file: cropFile, sha256: hash(bytes), bytes: bytes.length};
    await page.waitFor(800); await shot('changed-photo');
    result.steps.push({action: '真实文件选择并使用原生画布中心裁剪为522×784', passed: true});
    const changed = await generate(page, 'after-change');
    assert.notEqual(changed.record.sha256, initial.record.sha256);
    assert.notEqual(changed.path, initial.path);
    result.steps.push({action: '换图后清除旧海报缓存并生成新图片', passed: true});
    await page.waitFor(1200);
    const cached = await generate(page, 'cached');
    assert.equal(cached.path, changed.path); assert.equal(cached.record.sha256, changed.record.sha256);
    result.steps.push({action: '未换图时再次点击复用相同原生海报文件', passed: true});
    const auxiliary = await mp.navigateTo('/packages/official/index');
    await wait(async () => Boolean(await auxiliary.$('.global-btn')), '辅助页面未就绪');
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, other);
    await mp.navigateBack(); page = await mp.currentPage();
    await wait(async () => Boolean(await page.$('.user-name')) && await (await page.$('.user-name')).text() === otherBefore.home.name, '切换账号后日历信息未更新');
    result.steps.push({action: '切换会话返回日历后显示新账号资料', passed: true});
    const after = await account(owner), otherAfter = await account(other);
    assert.deepEqual(canonical(after.home), canonical(before.home)); assert.equal(after.version, before.version); assert.deepEqual(after.quota, before.quota);
    assert.deepEqual(canonical(otherAfter.home), canonical(otherBefore.home)); assert.equal(otherAfter.version, otherBefore.version); assert.deepEqual(otherAfter.quota, otherBefore.quota);
    result.ownerDataUnchanged = true; result.ownerQuotaUnchanged = true; result.otherAccountDataUnchanged = true;
    assert.equal(result.exceptions.length, 0); result.passed = true;
  } catch (error) {result.failure = String(error.message || error).replace(/https?:\/\/\S+/g, '[url]'); process.exitCode = 1;}
  finally {
    try {
      result.nativeShareApiRestored = await mp.evaluate(() => {
        const restored = wx.showShareImageMenu === wx.__calendarRuntimeRecorder;
        if (restored) wx.showShareImageMenu = wx.__calendarRuntimeOriginal;
        delete wx.__calendarRuntimeOriginal; delete wx.__calendarRuntimeRecorder; delete wx.__calendarRuntimePaths; return restored;
      });
      result.nativeChooseEvents = await mp.evaluate(() => wx.__calendarChooseEvents || []);
      result.nativeChooseApiRestored = await mp.evaluate(() => {
        const restored = wx.chooseImage === wx.__calendarChooseRecorder;
        if (restored) wx.chooseImage = wx.__calendarOriginalChoose;
        delete wx.__calendarOriginalChoose; delete wx.__calendarChooseRecorder; delete wx.__calendarChooseEvents; return restored;
      });
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile('backend/.tmp/calendar-picker-progress.json', JSON.stringify({phase: 'terminal', passed: result.passed}, null, 2) + '\n', {mode: 0o600});
    mp.removeListener('exception', exception);
    await fs.writeFile(`${directory}/calendar-runtime.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({passed: result.passed, steps: result.steps.length, nativeFilePickerUsed: result.nativeFilePickerUsed, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
