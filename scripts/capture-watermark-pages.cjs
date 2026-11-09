const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

async function capture(kind) {
  const restored = kind === 'restored';
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const result = {capturedAt: new Date().toISOString(), referenceType: restored ? 'restored-code-local-fixture' : 'migrated-taro-with-local-api', productionCompared: false, wholeFeatureAccepted: false, nativeMocksUsed: false, entry: 'SDK直接路由，原版正常入口待核验', screenshots: [], geometry: {}};
  let original;
  const wait = async (test, message) => {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await test()) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error(message);
  };
  try {
    if (!restored) {
      original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      const owner = JSON.parse(await fs.readFile('backend/.tmp/watermark-qa-session.json'));
      const response = await fetch('http://127.0.0.1:8787/v1/me/watermark', {method: 'PATCH', headers: {Authorization: `Bearer ${owner.token}`, 'content-type': 'application/json'}, body: JSON.stringify({enabled: false, content: '图秀主页', distribution: 0, transparency: 25})});
      assert.equal(response.status, 200);
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, owner);
    }
    const page = await mp.reLaunch(restored ? '/pages/sub-index/wartermark/index' : '/packages/watermark/index');
    await page.waitFor(800);
    if (restored) {
      const root = await page.$('.wartermark');
      const observation = {path: page.path, rootFound: Boolean(root), selectors: {}};
      for (const selector of ['evan-switch', 'horitical-item', '[u-i="55de21d7-0"]', '[slot="right"]', '[u-i^="55de21d7-1"]', '.image-view']) observation.selectors[selector] = (await page.$$(selector)).length;
      if (root) await fs.writeFile('backend/.tmp/watermark-source-root.wxml', await root.outerWxml(), {mode: 0o600});
      await fs.writeFile(`${directory}/watermark-source-query-observation.json`, JSON.stringify(observation, null, 2) + '\n');
    }
    const items = async selector => {
      if (!restored) return page.$$(selector);
      if (selector === '.evan-switch') {
        const component = await page.$('[u-i^="55de21d7-1"]');
        return component ? component.$$('.evan-switch') : [];
      }
      if (selector === '.image-view image') {
        const components = (await Promise.all([2, 3, 4].map(index => page.$(`[u-i="55de21d7-${index}"]`)))).filter(Boolean);
        return (await Promise.all(components.map(item => item.$('image')))).filter(Boolean);
      }
      if (selector === '.horitical-wrap' || selector === 'input') {
        const components = (await Promise.all([0, 5, 6].map(index => page.$(`[u-i="55de21d7-${index}"]`)))).filter(Boolean);
        return (await Promise.all(components.map(item => item.$$(selector)))).flat();
      }
      return page.$$(selector);
    };
    await wait(async () => (await items('.evan-switch')).length > 0, '水印设置未加载');
    const preview = async (name, text, distribution, enabled) => {
      const expected = enabled ? `watermark/2/text/${Buffer.from(text).toString('base64url')}/` : '';
      await wait(async () => {
        const images = await items('.image-view image');
        if (images.length !== 3) return false;
        const src = await images[1].property('src');
        return Boolean(src) && (enabled ? src.includes(expected) && src.includes(distribution === 1 ? '/gravity/center' : '/gravity/SouthEast') && src.includes('/batch/1') === (distribution === 2) : !src.includes('watermark/2'));
      }, '水印预览未更新');
      const images = await items('.image-view image');
      for (const image of images) await mp.callWxMethod('getImageInfo', {src: await image.property('src')});
      await wait(async () => (await images[0].size()).height > 100, '预览图尺寸未完成');
      await page.waitFor(1100);
      const file = `${directory}/watermark-paired-${kind}-${name}.png`;
      await mp.screenshot({path: file});
      result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
      result.geometry[name] = {};
      for (const selector of ['.horitical-wrap', '.image-view', '.evan-switch', '.sort-item', '.save-button', '.btn']) {
        const measured = await items(selector); assert(measured.length, selector);
        for (const [index, item] of measured.entries()) result.geometry[name][`${selector}[${index}]`] = {size: await item.size(), offset: await item.offset()};
      }
    };
    await preview('off', '图秀主页', 0, false);
    await (await items('.evan-switch'))[0].tap();
    await preview('right', '图秀主页', 0, true);
    await (await page.$$('.sort-item'))[1].tap();
    await preview('center', '图秀主页', 1, true);
    await (await page.$$('.sort-item'))[2].tap();
    await preview('tile', '图秀主页', 2, true);
    await (await page.$$('.sort-item'))[0].tap();
    await (await items('input'))[0].input('水印联调');
    await preview('custom', '水印联调', 0, true);
  } catch (error) {result.failure = error.message; throw error;}
  finally {
    if (!restored && original !== undefined) {
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
      await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    }
    await fs.writeFile(`${directory}/watermark-paired-${kind}-capture.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  return result;
}
module.exports = {capture};
if (require.main === module) capture(process.argv[2] || 'migrated').then(result => console.log({frames: result.screenshots.length})).catch(error => {console.error(error.message); process.exitCode = 1;});
