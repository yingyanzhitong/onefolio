const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');

const directory = 'evidence/visual-reference/2026-11-05';

async function capture(kind) {
  const restored = kind === 'restored';
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const result = {capturedAt: new Date().toISOString(), kind, productionCompared: false, nativeMocksUsed: false, exceptions: [], attempts: [], passed: false};
  const onException = error => result.exceptions.push(String(error.message || error.text || error));
  mp.on('exception', onException);
  let originalSession;
  try {
    if (!restored) {
      originalSession = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
    }
    const page = await mp.reLaunch(restored ? '/pages/tab-page/pageIndex?userId=17' : '/pages/portfolio/index?home=reference-5');
    await page.waitFor(1800);
    const root = await page.$(restored ? '[u-i="74c5813f-0"]' : '.theme-5');
    assert(root);
    const menus = await root.$$('.menu-item');
    assert.equal(menus.length, 4);
    await menus[1].tap();
    await page.waitFor(700);
    const prefix = restored ? '.data-v-74c5813f >>> ' : '.original-contact-popup ';
    const selectors = [restored ? '.m-popup__wrapper' : '.popup-wrapper', '.code-title', '.mask-wxcode', '.wx-code', '.close-icon'];
    const bounds = await mp.evaluate(selectors => new Promise(resolve => {
      const query = wx.createSelectorQuery();
      for (const selector of selectors) query.selectAll(selector).boundingClientRect();
      query.exec(resolve);
    }), selectors.map(selector => prefix + selector));
    result.geometry = Object.fromEntries(selectors.map((selector, index) => [selector, bounds[index].filter(box => box.width > 0 && box.height > 0)]));
    assert.equal(result.geometry['.mask-wxcode'].length, 1);
    if (!restored) {
      result.title = await (await page.$('.original-contact-popup .code-title')).text();
      assert.equal(result.title, '暂未上传二维码');
    }
    const swiper = await root.$('.swiper');
    const coverCount = (await root.$$('.swiper-item')).length;
    assert(coverCount > 0);
    const file = `${directory}/template5-popup-${kind}.png`;
    for (let attempt = 0; attempt < 12; attempt++) {
      if (attempt) await page.waitFor(173 * attempt);
      if (coverCount > 1) {
        await swiper.swipeTo(1);
        await page.waitFor(550);
      }
      await swiper.swipeTo(0);
      await page.waitFor(550);
      const before = Number(await swiper.property('current'));
      if (before !== 0) {result.attempts.push({attempt, before, captured: false}); continue;}
      await mp.screenshot({path: file});
      const after = Number(await swiper.property('current'));
      result.attempts.push({attempt, before, after, captured: true});
      if (after === 0) {result.carouselVerified = true; break;}
    }
    assert(result.carouselVerified);
    result.screenshot = {file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')};
    if (restored) {
      result.apiRequests = await mp.evaluate(() => wx.__homeBaselineRequests || []);
      assert(!result.apiRequests.some(request => !request.matched));
    }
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
    await fs.writeFile(`${directory}/template5-popup-${kind}.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({kind, passed: result.passed});
}

module.exports = {capture};
if (require.main === module) capture(process.argv[2] || 'migrated').catch(error => {console.error(error.stack); process.exitCode = 1;});
