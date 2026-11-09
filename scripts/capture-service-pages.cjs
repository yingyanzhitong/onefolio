const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
async function capture(kind) {
  const restored = kind === 'restored';
  const baseline = JSON.parse(await fs.readFile(`${directory}/service-management-baseline-provenance.json`));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  if (restored) assert.equal(createHash('sha256').update(await fs.readFile('.reference-weapp/fixtures/service-management.js')).digest('hex'), baseline.localFixtureSHA256);
  const result = {kind, capturedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, screenshots: [], geometry: {}, values: {}};
  let previous;
  async function locate(page, selector, scope) {
    const direct = await page.$(selector); if (direct) return direct;
    if (restored && scope) {const component = await page.$(`[u-i="${scope}"]`); if (component) return component.$(selector);}
    return null;
  }
  async function shot(name, page, specs) {
    await page.waitFor(800);
    const file = `${directory}/services-paired-${kind}-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    result.geometry[name] = {};
    for (const [label, selector, scope] of specs) {
      const node = await locate(page, selector, scope); assert(node, `${name} missing ${label}: ${selector}`);
      result.geometry[name][label] = {size: await node.size(), offset: await node.offset(), fontFamily: await node.style('font-family'), lineHeight: await node.style('line-height'), fontSize: await node.style('font-size'), boxSizing: await node.style('box-sizing')};
    }
  }
  const listRoute = restored ? '/pages/sub-index/service-combo/index' : '/packages/services/index';
  const editRoute = restored ? '/pages/sub-index/create-combo/index' : '/packages/services/edit';
  const editorGeometry = [['content', '.p-content'], ['first-section', '.section'], ['images', '.img-wrap'], ['save', '.btn-wrap']];
  try {
    if (!restored) {
      previous = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      const session = JSON.parse(await fs.readFile('backend/.tmp/services-qa-session.json'));
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
      const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${session.token}`}}); assert.equal(response.status, 200);
      const {home} = await response.json();
      const canonical = {sort: home.serviceSort || 0, services: home.services.map(item => ({id: item.id, name: item.name, amount: item.amount, deposit: item.deposit ?? '', published: item.published !== false,
        description: item.description || '', tips: item.tips || '', images: (item.images || [item.cover]).map(url => url.split(/[?#]/)[0])}))};
      result.contentSHA256 = createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
    } else result.contentSHA256 = baseline.contentSHA256;
    const manager = await mp.reLaunch(restored ? '/pages/sub-index/edit-index/index' : '/pages/home-manage/index'); await manager.waitFor('.m-section');
    let page = await mp.navigateTo(listRoute); await page.waitFor('.search-combo'); await page.waitFor(1600);
    await shot('list', page, [['search', '.search-combo'], ['row', '.combo-list__item', 'a823b4b4-1'], ['add', '.w__add-btn']]);
    await (await page.$('.sort')).tap(); await page.waitFor(600);
    await shot('sort-popup', page, [['popup', '.m-popup__wrapper', 'a823b4b4-2'], ['choices', '.popup-wrap', 'a823b4b4-2']]);
    await (await locate(page, '.popup-mask', 'a823b4b4-2')).tap();
    page = await mp.navigateTo(editRoute); await page.waitFor('.p-content'); await page.waitFor(1000);
    await shot('new-editor', page, editorGeometry);
    const description = await mp.navigateTo(restored ? '/pages/sub-index/combo-desc/index' : '/packages/services/description'); await description.waitFor('.section-item');
    await shot('description-empty', description, [['section', '.section-item'], ['textarea-wrap', '.section-textarea'], ['save', '.global-btn']]);
    await mp.navigateBack(); await mp.navigateBack();
    page = await mp.navigateTo(`${editRoute}?id=${encodeURIComponent(baseline.serviceId)}`); await page.waitFor('.p-content'); await page.waitFor(1600);
    const nameInput = restored ? await (await page.$('[u-i="4615ce8e-0"]')).$('input') : await page.$('.m-input input');
    const amountInput = restored ? await (await page.$('[u-i="4615ce8e-2"]')).$('input') : (await page.$$('.horitical-item .input'))[0];
    const depositInput = restored ? await (await page.$('[u-i="4615ce8e-3"]')).$('input') : (await page.$$('.horitical-item .input'))[1];
    result.values.savedEditor = {name: await nameInput.value(), amount: String(await amountInput.value()), deposit: String(await depositInput.value())};
    await shot('saved-editor', page, editorGeometry);
    await mp.navigateBack();
    page = await mp.navigateTo(restored ? '/pages/sub-index/combo-sort/index' : '/packages/services/sort'); await page.waitFor('.combo-item'); await page.waitFor(1400);
    await shot('custom-order', page, [['row', '.combo-item'], ['end-indicator', '.m-waterfall-indicator']]);
    console.log({kind, frames: result.screenshots.length, productionCompared: false});
  } catch (error) {result.failure = error.message; throw error;}
  finally {
    try {
      if (previous !== undefined) {await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, previous); await mp.reLaunch('/pages/home/index');}
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    finally {
      await fs.writeFile(`${directory}/services-paired-${kind}-${result.failure || result.restoreFailure ? `failed-${Date.now()}` : 'capture'}.json`, JSON.stringify(result, null, 2) + '\n');
      await mp.disconnect();
    }
  }
}
module.exports = {capture};
if (require.main === module) capture(process.argv[2] || 'migrated').catch(error => {console.error(error.stack); process.exitCode = 1;});
