const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';

async function capture(kind) {
  const restored = kind === 'restored';
  const provenance = JSON.parse(await fs.readFile(`${directory}/account-baseline-provenance.json`));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const result = {kind, capturedAt: new Date().toISOString(), referenceType: restored ? 'restored-code-local-fixture' : 'migrated-taro-local-worker', productionCompared: false, wholeFeatureAccepted: false, documentSHA256: provenance.documentSHA256, screenshots: [], geometry: {}};
  let previous;
  const routes = restored ? {selection: '/pages/common/login-select/index', login: '/pages/common/login/index', legal: '/pages/common/common-page/index', base: '/pages/common/base-info/index'} : {selection: '/packages/account/login-select', login: '/packages/account/login', legal: '/packages/account/legal', base: '/packages/account/base-info'};
  async function open(name, query = '') {
    const page = await mp.reLaunch(routes[name] + query);
    await page.waitFor(name === 'base' ? '.p-baseinfo' : name === 'legal' ? '.common-page' : '.p-login');
    await page.waitFor(1200);
    return page;
  }
  async function screenshot(name, page, selectors) {
    await page.waitFor(600);
    const file = `${directory}/account-paired-${kind}-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, pagePath: page.path, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    result.geometry[name] = {};
    for (const selector of selectors) {
      const element = await page.$(selector); assert(element, selector);
      result.geometry[name][selector] = {size: await element.size(), offset: await element.offset()};
    }
  }
  try {
    if (restored) {
      assert.equal(createHash('sha256').update(await fs.readFile('.reference-weapp/fixtures/account.js')).digest('hex'), provenance.fixtureSHA256);
    } else {
      previous = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      const session = JSON.parse(await fs.readFile('backend/.tmp/account-qa-session.json'));
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
    }
    let page = await open('selection');
    const selectionGeometry = ['.logo-img', '.global-btn', '.other-btn', '.login-protocal', '.buttom-area'];
    await screenshot('selection', page, selectionGeometry);
    await (await page.$('.login-mask')).tap(); await page.waitFor('.login-protocal.tips');
    await screenshot('selection-tip', page, selectionGeometry);
    await (await page.$('.check-box')).tap(); await page.waitFor(300);
    assert(!(await page.$('.login-mask')));
    await screenshot('selection-checked', page, selectionGeometry);

    page = await open('login');
    const loginGeometry = ['.login-title', '.form-content', '.login-protocal', '.global-btn', '.switch-login'];
    await screenshot('sms-empty', page, loginGeometry);
    await (await page.$('.switch-login')).tap(); await page.waitFor(300);
    const inputs = restored ? await Promise.all(['8d31bc3e-1', '8d31bc3e-3'].map(async id => (await page.$(`[u-i="${id}"]`)).$('input'))) : await page.$$('.m-input input');
    assert.equal(inputs.length, 2); assert(inputs.every(Boolean));
    await inputs[0].input('18800001104'); await inputs[1].input('QA-visual-20261104');
    await page.waitFor(600);
    assert(!(await page.$('.global-btn.disabled')));
    await screenshot('password-hidden', page, loginGeometry);
    await (await page.$('.global-btn')).tap(); await page.waitFor('.login-protocal.tips');
    await screenshot('password-tip', page, loginGeometry);
    await (await page.$('.pwd-icon_show')).tap(); await page.waitFor(300);
    await screenshot('password-visible', page, loginGeometry);

    for (const type of ['terms', 'privacy']) {
      const query = restored ? `?id=${type === 'privacy' ? 0 : 1}&title=${encodeURIComponent(type === 'privacy' ? '隐私政策' : '用户条款')}` : `?type=${type}`;
      page = await open('legal', query);
      assert(String(await (await page.$('rich-text')).property('nodes')).includes('本机联调'));
      await screenshot(`legal-${type}`, page, ['.common-page']);
    }
    page = await open('base');
    const values = restored ? await Promise.all(['1f2cf8e2-0', '1f2cf8e2-1'].map(async id => (await page.$(`[u-i="${id}"]`)).$('input'))) : await page.$$('.m-input input');
    assert.equal(await values[0].value(), '');
    assert.equal(await values[1].value(), '18800001104');
    await screenshot('base-empty', page, ['.m-avatar', '.avatar-img', '.label-txt', '.form-content', '.global-btn', '.bottom-area']);
  } catch (error) {result.failure = error.message; throw error;}
  finally {
    try {
      if (restored) await mp.evaluate(() => {wx.removeStorageSync('account.fixture.enabled'); return true;});
      else {
        await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, previous);
        await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
      }
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/account-paired-${kind}-${result.failure || result.restoreFailure ? 'failed-' + Date.now() : 'capture'}.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({kind, frames: result.screenshots.length});
}
module.exports = {capture};
if (require.main === module) capture(process.argv[2] || 'migrated').catch(error => {console.error(error.message); process.exitCode = 1;});
