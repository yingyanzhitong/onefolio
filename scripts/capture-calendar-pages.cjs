const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sharp = require('../backend/node_modules/sharp');

async function capture(kind) {
  const restored = kind === 'restored';
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const result = {capturedAt: new Date().toISOString(), referenceType: restored ? 'restored-code-local-fixture' : 'migrated-taro-local-worker', productionCompared: false, wholeFeatureAccepted: false, nativeMocksUsed: false, screenshots: [], geometry: {}, fixtures: [], posters: [], exceptions: []};
  let original;
  const wait = async (check, message) => {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await check()) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error(message);
  };
  const failure = error => result.exceptions.push({message: String(error.message || error.text || '运行异常').replace(/https?:\/\/\S+/g, '[url]')});
  mp.on('exception', failure);
  try {
    if (process.env.CALENDAR_EXPORT === '1') {
      result.nativeShareApiInstrumented = await mp.evaluate(() => {
        if (typeof wx.showShareImageMenu !== 'function') return false;
        wx.__calendarOriginalShare = wx.showShareImageMenu;
        wx.__calendarSharePaths = [];
        wx.__calendarShareRecorder = function(options) {
          wx.__calendarSharePaths.push(options.path);
          return wx.__calendarOriginalShare.call(wx, options);
        };
        wx.showShareImageMenu = wx.__calendarShareRecorder;
        return true;
      });
      assert(result.nativeShareApiInstrumented, '当前环境不提供原生图片分享接口');
    }
    if (!restored) {
      original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, owner);
    }
    const fixtures = restored ? JSON.parse(await fs.readFile('backend/.tmp/calendar-paired-fixtures.json')) : [];
    for (const name of ['workbench-entry', 'cover-parameter']) {
      let page;
      if (restored) {
        const fixture = fixtures.find(item => item.name === name);
        await mp.evaluate(value => {wx.setStorageSync('calendar.fixture.current', value); return true;}, fixture);
        assert(!fixture.cover.includes('&'), '原版原始入口未编码含查询参数的图片链接');
        if (name === 'workbench-entry') {
          const home = await mp.reLaunch('/pages/index/index');
          await wait(async () => {
            result.sourceWorkbenchObservedPath = (await mp.currentPage())?.path;
            return (await home.$$('.action-item')).length >= 13;
          }, '还原代码工作台未加载');
          const items = await home.$$('.action-item');
          const labels = await Promise.all(items.map(item => item.text()));
          const index = labels.findIndex(text => text.includes('摄影日历')); assert(index >= 0);
          await items[index].tap();
          await wait(async () => (await mp.currentPage())?.path === 'pages/common/photo-date/index', '还原代码正常入口未打开');
          page = await mp.currentPage();
        } else page = await mp.reLaunch(`/pages/common/photo-date/index?shareUrlCover=${fixture.cover}`);
      } else if (name === 'workbench-entry') {
        const home = await mp.reLaunch('/pages/home/index');
        await wait(async () => Boolean(await home.$('.my-btns')), '工作台未登录');
        const items = await home.$$('.action-item');
        const labels = await Promise.all(items.map(item => item.text()));
        const index = labels.findIndex(text => text.includes('摄影日历')); assert(index >= 0);
        await items[index].tap();
        await wait(async () => (await mp.currentPage())?.path === 'packages/calendar/index', '正常日历入口未打开');
        page = await mp.currentPage();
      } else page = await mp.reLaunch('/packages/calendar/index?shareUrlCover=' + encodeURIComponent('https://image.toshow.cc/qiniu/v_home/1/homeCover/d7492d24949c4e3b832a4f3f408adb8f.jpg'));
      await wait(async () => Boolean(await page.$('.hero-image')), '日历页面未加载');
      const image = await page.$('.hero-image');
      const imageUrl = await image.property('src');
      await mp.callWxMethod('getImageInfo', {src: imageUrl});
      await wait(async () => Boolean((await (await page.$('.desc')).text()).trim()), '日历文案未加载');
      await page.waitFor(1200);
      const fixture = {name, cover: name === 'workbench-entry' ? imageUrl.replace(/\?imageView2\/1\/w\/800\/q\/75$/, '') : 'https://image.toshow.cc/qiniu/v_home/1/homeCover/d7492d24949c4e3b832a4f3f408adb8f.jpg', ownerName: await (await page.$('.user-name')).text(), quote: await (await page.$('.desc')).text(), date: await (await page.$('.left')).text()};
      if (restored) {
        const expected = fixtures.find(item => item.name === name);
        assert.equal(fixture.ownerName, expected.ownerName); assert.equal(fixture.quote, expected.quote); assert.equal(fixture.date, expected.date);
      }
      result.fixtures.push(fixture);
      const file = `${directory}/calendar-paired-${kind}-${name}.png`;
      await mp.screenshot({path: file});
      result.screenshots.push({name, file, sha256: hash(await fs.readFile(file))});
      result.geometry[name] = {};
      for (const selector of ['.page', '.card', '.card-content', '.image-wrap', '.hero-image', '.change-btn', '.user-name', '.info-wrap', '.left', '.day', '.center', '.desc', '.right', '.generate-btn']) {
        const element = await page.$(selector); assert(element, selector);
        result.geometry[name][selector] = {size: await element.size(), offset: await element.offset()};
      }
      if (process.env.CALENDAR_EXPORT === '1') {
        await page.waitFor(500);
        await mp.evaluate(() => {wx.__calendarSharePaths = []; return true;});
        await (await page.$('.generate-btn')).tap();
        await wait(async () => (await mp.evaluate(() => wx.__calendarSharePaths.length)) > 0, '实际生成图片尚未传入原生分享接口');
        const value = await mp.evaluate(restored => new Promise((resolve, reject) => {
          const poster = restored ? getCurrentPages().slice(-1)[0].$vm?.$refs?.poster : undefined;
          wx.getFileSystemManager().readFile({filePath: wx.__calendarSharePaths.slice(-1)[0], encoding: 'base64',
            success: file => resolve({base64: file.data, scale: poster ? {width: poster.cv_width, height: poster.cv_height, negative: poster.getPX(-30), pixel: poster.pixel} : null}),
            fail: error => reject(error.errMsg)});
        }), restored);
        const png = Buffer.from(value.base64, 'base64'), sourceScale = value.scale;
        assert((await sharp(png).stats()).channels[0].stdev > 20, '实际生成的海报为空白');
        const posterFile = `${directory}/calendar-poster-${kind}-${name}.png`;
        await fs.writeFile(posterFile, png);
        const metadata = await sharp(png).metadata();
        result.posters.push({name, file: posterFile, sha256: hash(png), bytes: png.length, width: metadata.width, height: metadata.height, sourceScale, actualGenerateButtonTapped: true, imagePassedToRealNativeShareApi: true, canvasExportedAgainForMeasurement: false, nativeApisMocked: false, imageShareSent: false, formalShareCodeIncluded: false});
      }
    }
    if (!restored) await fs.writeFile('backend/.tmp/calendar-paired-fixtures.json', JSON.stringify(result.fixtures, null, 2) + '\n', {mode: 0o600});
  } catch (error) {result.failure = error.message; throw error;}
  finally {
    if (result.nativeShareApiInstrumented) {
      result.nativeShareApiRestored = await mp.evaluate(() => {
        const restored = wx.showShareImageMenu === wx.__calendarShareRecorder;
        if (restored) wx.showShareImageMenu = wx.__calendarOriginalShare;
        delete wx.__calendarOriginalShare; delete wx.__calendarShareRecorder; delete wx.__calendarSharePaths;
        return restored;
      });
    }
    if (!restored && original !== undefined) {
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    }
    mp.removeListener('exception', failure);
    await fs.writeFile(`${directory}/calendar-paired-${kind}-capture.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  return result;
}
module.exports = {capture};
if (require.main === module) capture(process.argv[2] || 'migrated').then(result => console.log({frames: result.screenshots.length})).catch(error => {console.error(error.message); process.exitCode = 1;});
