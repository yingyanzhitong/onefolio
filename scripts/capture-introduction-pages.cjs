const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
async function capture(kind) {
  const restored = kind === 'restored';
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const result = {kind, checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, screenshots: [], geometry: {}};
  const settingsRoute = restored ? '/pages/sub-index/brand-intro/index' : '/pages/introduction/index';
  let previous;
  async function shot(name, page, selectors) {
    await page.waitFor(700);
    const file = `${directory}/introduction-paired-${kind}-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    result.geometry[name] = {};
    for (const selector of selectors) {
      const element = await page.$(selector) || (restored && name === 'video-empty' ? await (await page.$('[u-i="1cb09256-5"]')).$(selector) : null);
      assert(element, `Missing measured element: ${selector}`);
      result.geometry[name][selector] = {size: await element.size(), offset: await element.offset()};
    }
    if (name.startsWith('text')) {
      const textRoot = restored ? await page.$('[u-i="1cb09256-2"]') : page;
      for (const selector of ['.m-textarea', '.textarea', '.textarea-footer']) {
        const element = await textRoot.$(selector);
        assert(element);
        result.geometry[name][selector] = {size: await element.size(), offset: await element.offset()};
      }
      const grid = restored ? await page.$('[u-i="1cb09256-3"]') : await page.$('#intro-images');
      for (const selector of ['.add-img', '.drag-item']) {
        const element = await grid.$(selector);
        if (element) result.geometry[name][selector] = {size: await element.size(), offset: await element.offset()};
      }
    }
  }
  try {
    if (!restored) {
      previous = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      const qa = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, qa);
      const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${qa.token}`}});
      assert.equal(response.status, 200);
      const {home} = await response.json(), value = home.brandIntroduction;
      const canonical = {...value, cover: (value.cover || '').split('?')[0], images: (value.images || []).map(url => url.split('?')[0]), videoUrl: (value.videoUrl || '').split('?')[0]};
      result.contentSHA256 = createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
    } else result.contentSHA256 = JSON.parse(await fs.readFile(`${directory}/introduction-baseline-provenance.json`)).contentSHA256;
    const manager = await mp.reLaunch(restored ? '/pages/sub-index/edit-index/index' : '/pages/home-manage/index');
    await manager.waitFor('.m-section'); await manager.waitFor(500);
    const page = await mp.navigateTo(settingsRoute);
    await page.waitFor('.preview-card'); await page.waitFor(1000);
    result.entry = '正常管理页面后通过官方navigateTo进入品牌介绍';
    await shot('settings', page, ['.preview-tip', '.preview-card', '.cover-row', '.cover-upload', '.split-space', '.description', '.button-wrap', '.global-btn']);
    const content = await mp.navigateTo(restored ? '/pages/sub-index/img-txt/index' : '/pages/introduction-content/index');
    await content.waitFor(restored ? '[u-i="1cb09256-2"]' : 'textarea'); await content.waitFor(800);
    const textareaRoot = restored ? await content.$('[u-i="1cb09256-2"]') : content;
    const text = await textareaRoot.$('textarea');
    const textSelectors = ['.p-txt', '.img-do', '.img__label-info', '.btn-wrap', '.global-btn'];
    await shot('text-right', content, textSelectors);
    await (await content.$$('.align-button'))[1].tap();
    await shot('text-center', content, textSelectors);
    await text.input('');
    const grid = restored ? await content.$('[u-i="1cb09256-3"]') : await content.$('#intro-images');
    assert(grid);
    for (const item of await grid.$$('.del-image')) await item.tap();
    await shot('text-empty', content, textSelectors);
    const tabsRoot = restored ? await content.$('[u-i="1cb09256-1"]') : content;
    const tabs = await tabsRoot.$$(restored ? '.tui-tabs__item' : '.intro-tab');
    assert.equal(tabs.length, 2); await tabs[1].tap(); await content.waitFor(restored ? '[u-i="1cb09256-5"]' : '.upload-content'); await content.waitFor(800);
    await shot('video-empty', content, ['.p-video', '.upload-content', '.upload-icon', '.upload-txt', '.upload-info', '.global-btn']);
    await tabs[0].tap(); await content.waitFor(restored ? '[u-i="1cb09256-2"]' : 'textarea');
    const afterRoot = restored ? await content.$('[u-i="1cb09256-2"]') : content;
    assert.equal(await (await afterRoot.$('textarea')).value(), '');
    result.localDraftKeptAcrossTabs = true;
    console.log({kind, frames: result.screenshots.length, productionCompared: false});
  } catch (failure) {result.failure = failure.message; throw failure;}
  finally {
    if (previous !== undefined) await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, previous);
    const file = `${directory}/introduction-paired-${kind}-${result.failure ? `failed-${Date.now()}` : 'capture'}.json`;
    await fs.writeFile(file, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
}
module.exports = {capture};
if (require.main === module) capture(process.argv[2] || 'migrated').catch(error => {console.error(error.stack); process.exitCode = 1;});
