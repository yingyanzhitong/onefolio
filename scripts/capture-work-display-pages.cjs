const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
async function capture(kind) {
  const restored = kind === 'restored';
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const result = {kind, productionCompared: false, wholeFeatureAccepted: false, namePositionOptionsVerified: false, screenshots: [], geometry: {}};
  let previous;
  async function shot(name, page, selectors) {
    await page.waitFor(800);
    const file = `${directory}/work-display-paired-${kind}-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    result.geometry[name] = {};
    for (const selector of selectors) {
      let element = await page.$(selector);
      if (!element && restored && ['.m-popup__wrapper', '.pop-title', '.pop-image', '.pop-txt'].includes(selector)) element = await (await page.$('[u-i="a0bed772-3"]')).$(selector);
      assert(element, `Missing measured node: ${selector}`);
      result.geometry[name][selector] = {size: await element.size(), offset: await element.offset()};
    }
  }
  try {
    if (!restored) {
      previous = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      const qa = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, qa);
      const response = await fetch('http://127.0.0.1:8787/v1/me/work-display', {headers: {Authorization: `Bearer ${qa.token}`}});
      assert.equal(response.status, 200);
      const {config} = await response.json();
      result.contentSHA256 = createHash('sha256').update(JSON.stringify(config)).digest('hex');
    } else result.contentSHA256 = JSON.parse(await fs.readFile(`${directory}/work-display-baseline-provenance.json`)).contentSHA256;
    const manager = await mp.reLaunch(restored ? '/pages/sub-index/edit-index/index' : '/pages/home-manage/index');
    await manager.waitFor('.m-section'); await manager.waitFor(600);
    const page = await mp.navigateTo(restored ? '/pages/sub-index/index-room/index' : '/pages/work-display/index');
    await page.waitFor('.work-wrap'); await page.waitFor(1600);
    result.styles = {};
    for (const selector of ['.work-wrap', '.list .item', '.list .item image', '.container .choose-item image', '.line-item .title', '.choose-txt']) {
      const element = await page.$(selector);
      if (element) result.styles[selector] = {size: await element.size(), offset: await element.offset(), family: await element.style('font-family'), fontSize: await element.style('font-size'), lineHeight: await element.style('line-height'), verticalAlign: await element.style('vertical-align')};
    }
    result.entry = '通过正常主页管理页面及官方navigateTo进入作品展示';
    await shot('top', page, ['.items-wrap', '.work-wrap', '.list', '.list .item', '.list .image-wrap', '.list .info']);
    await mp.pageScrollTo(100000); await page.waitFor(500);
    await shot('bottom', page, ['.line-item', '.line-item .label', '.container']);
    await mp.pageScrollTo(300); await page.waitFor(400);
    await (await page.$('.warn-icon')).tap(); await page.waitFor(800);
    await shot('help', page, ['.m-popup__wrapper', '.pop-title', '.pop-image', '.pop-txt']);
    if (restored) await (await page.$('.close-icon') || await (await page.$('[u-i="a0bed772-3"]')).$('.close-icon')).tap();
    else await (await page.$('.display-help .close-icon')).tap();
    console.log({kind, frames: result.screenshots.length, nameOptionsVerified: false});
  } catch (failure) {result.failure = failure.message; throw failure;}
  finally {
    if (previous !== undefined) await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, previous);
    await fs.writeFile(`${directory}/work-display-paired-${kind}-${result.failure ? `failed-${Date.now()}` : 'capture'}.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
}
module.exports = {capture};
if (require.main === module) capture(process.argv[2] || 'migrated').catch(error => {console.error(error.stack); process.exitCode = 1;});
