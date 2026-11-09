const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');

const directory = 'evidence/visual-reference/2026-11-05';

async function measure(kind) {
  const restored = kind === 'restored';
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const result = {
    capturedAt: new Date().toISOString(),
    kind,
    productionCompared: false,
    nativeMocksUsed: false,
    snapshots: [],
    exceptions: [],
    passed: false,
  };
  const onException = error => result.exceptions.push(String(error.message || error.text || error));
  mp.on('exception', onException);
  let originalSession;
  try {
    result.stage = 'session';
    if (!restored) {
      originalSession = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
    }
    const route = restored ? '/pages/tab-page/pageIndex?userId=17' : '/pages/portfolio/index?home=reference-5';
    result.stage = 'relaunch';
    const page = await mp.reLaunch(route);
    await page.waitFor(2200);
    const prefix = restored ? '.data-v-74c5813f >>> ' : '.theme-5 ';
    const selectors = ['.more', '.classify-work-list', '.classify-title', '.classify-title .image', '.work-item', '.contact', '.toshow'];
    selectors.push(restored ? '.m-tabbar__placeholder' : '.nav-spacer');
    for (const position of ['top', 'bottom']) {
      result.stage = position + '-scroll';
      if (position === 'bottom') {
        await mp.pageScrollTo(100000);
        await page.waitFor(1000);
        await mp.pageScrollTo(100000);
        await page.waitFor(1000);
      }
      result.stage = position + '-bounds';
      const measurements = await mp.evaluate(selectors => new Promise(resolve => {
        const query = wx.createSelectorQuery();
        for (const selector of selectors) query.selectAll(selector).boundingClientRect();
        query.exec(resolve);
      }), selectors.map(selector => prefix + selector));
      const computedStyles = {};
      const properties = ['box-sizing', 'height', 'border-top-width', 'border-bottom-width', 'margin-top', 'margin-bottom', 'display', 'line-height'];
      for (const selector of selectors) {
        result.stage = position + '-styles-' + selector;
        const node = await page.$(prefix + selector);
        if (node) {
          const values = await Promise.all(properties.map(property => node.style(property)));
          computedStyles[selector] = Object.fromEntries(properties.map((property, index) => [property, values[index]]));
        }
      }
      const scrollTop = await mp.evaluate(() => new Promise(resolve => {
        wx.createSelectorQuery().selectViewport().scrollOffset(value => resolve(value.scrollTop)).exec();
      }));
      const file = `${directory}/template5-layout-${kind}-${position}.png`;
      result.stage = position + '-screenshot';
      await mp.screenshot({path: file});
      result.snapshots.push({
        position,
        scrollTop,
        measurements: Object.fromEntries(selectors.map((selector, index) => [selector, measurements[index]])),
        computedStyles,
        screenshot: {file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')},
      });
    }
    assert.equal(result.snapshots[0].measurements['.more'].length, 3);
    assert.equal(result.snapshots[1].measurements['.more'].length, 5);
    assert.equal(result.exceptions.length, 0);
    result.passed = true;
  } catch (error) {
    result.failure = error.message;
    throw error;
  } finally {
    if (!restored && originalSession !== undefined) {
      await mp.evaluate(value => {
        if (value) wx.setStorageSync('yingji.session', value);
        else wx.removeStorageSync('yingji.session');
        return true;
      }, originalSession);
      result.originalSessionRestored = true;
    }
    mp.removeListener('exception', onException);
    await fs.writeFile(`${directory}/template5-layout-${kind}.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({kind, snapshots: result.snapshots.length, passed: result.passed});
}

module.exports = {measure};
if (require.main === module) measure(process.argv[2] || 'migrated').catch(error => {
  console.error(error.stack);
  process.exitCode = 1;
});
