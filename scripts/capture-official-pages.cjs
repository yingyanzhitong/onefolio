const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {
  createHash
} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';
async function capture(kind) {
  const restored = kind === 'restored',
    mp = await automator.connect({
      wsEndpoint: 'ws://127.0.0.1:9422'
    });
  const result = {
    capturedAt: new Date().toISOString(),
    referenceType: restored ? 'restored-code-local-fixture' : 'migrated-taro-with-local-api',
    productionCompared: false,
    wholeFeatureAccepted: false,
    nativeMocksUsed: false,
    screenshots: [],
    geometry: {}
  };
  let original;
  async function wait(test, message) {
    for (let index = 0; index < 100; index++) {
      if (await test()) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error(message);
  }
  async function frame(name, page, scrollTop, selectors) {
    await mp.callWxMethod('pageScrollTo', {
      scrollTop,
      duration: 0
    });
    await page.waitFor(500);
    const file = `${directory}/official-paired-${kind}-${name}.png`;
    await mp.screenshot({
      path: file
    });
    result.screenshots.push({
      name,
      file,
      sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex'),
      scrollTop
    });
    result.geometry[name] = {};
    for (const selector of selectors) {
      const items = await page.$$(selector);
      assert(items.length, selector);
      for (const [index, item] of items.entries()) result.geometry[name][`${selector}[${index}]`] = {
        size: await item.size(),
        offset: await item.offset()
      };
    }
  }
  try {
    if (!restored) {
      await wait(async () => {
        try {return (await mp.currentPage())?.path === 'pages/home/index';}
        catch {return false;}
      }, '新版工作台尚未完成载入');
      original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
      await mp.evaluate(value => {
        wx.setStorageSync('yingji.session', value);
        return true;
      }, owner);
    }
    const page = await mp.reLaunch(restored ? '/pages/common/no-public/index' : '/packages/official/index');
    await wait(async () => (await page.$$('.image')).length === 3, '说明图片节点未加载');
    const assets = JSON.parse(await fs.readFile(`${directory}/official-guide-assets.json`));
    for (const file of assets.files) await mp.callWxMethod('getImageInfo', {
      src: file.url
    });
    await wait(async () => (await (await page.$$('.image'))[2].size()).height > 300, '说明图尚未完成widthFix布局');
    await page.waitFor(1000);
    for (const [name, top] of [['guide-top', 0], ['guide-middle', 580], ['guide-bottom', 2000]]) await frame(name, page, top, ['.title', '.image', '.global-btn']);
    await (await page.$('.global-btn')).tap();
    const path = restored ? 'pages/common/path-list/index' : 'packages/official/paths';
    await wait(async () => (await mp.currentPage())?.path === path, '路径列表未打开');
    const paths = await mp.currentPage();
    await wait(async () => (await paths.$$('.path-copy')).length === 4, '路径列表未就绪');
    result.paths = await Promise.all((await paths.$$('.path-content')).map(item => item.text()));
    await frame('paths', paths, 0, ['.title', '.path-wrapper', '.path-item', '.path-label', '.path-content', '.path-copy']);
  } catch (error) {
    result.failure = error.message;
    throw error;
  } finally {
    if (!restored && original !== undefined) {
      await mp.evaluate(value => {
        if (value) wx.setStorageSync('yingji.session', value);else wx.removeStorageSync('yingji.session');
        return true;
      }, original);
      await mp.reLaunch('/pages/home/index');
      result.originalSessionRestored = true;
    }
    await fs.writeFile(`${directory}/official-paired-${kind}-capture.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  return result;
}
module.exports = {
  capture
};
if (require.main === module) capture(process.argv[2] || 'migrated').then(result => console.log({
  frames: result.screenshots.length
})).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
