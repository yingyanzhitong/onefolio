const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const result = {checkedAt: new Date().toISOString(), referenceType: 'replica-local-api-real-cos', productionCompared: false,
    wholeFeatureAccepted: false, nativeImageSelectionCompleted: false, stages: [], screenshots: []};
  async function route(expected) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const page = await mp.currentPage(); if (page?.path === expected) return page;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Route did not open: ${expected}`);
  }
  async function shot(name) {
    const file = `${directory}/service-management-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  try {
    const previous = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
    assert.equal(previous?.homeId, 'demo');
    await fs.writeFile('backend/.tmp/services-original-session.json', JSON.stringify(previous), {mode: 0o600});
    await mp.evaluate(() => {wx.removeStorageSync('yingji.session'); return true;});
    const credentials = JSON.parse(await fs.readFile('backend/.tmp/services-qa-access.json'));
    const login = await mp.reLaunch('/packages/account/debug'); await login.waitFor('.workspace-input');
    await (await login.$('.workspace-input')).input(credentials.advanced.code);
    await (await login.$('.nut-button')).tap(); await login.waitFor('.logout-link');
    const session = await mp.evaluate(() => wx.getStorageSync('yingji.session'));
    assert.equal(session.homeId, credentials.advanced.homeId);
    await fs.writeFile('backend/.tmp/services-qa-session.json', JSON.stringify(session), {mode: 0o600});
    result.stages.push({action: 'local-test-access-code-login', passed: true, formalWechatLogin: false});
    const home = await mp.reLaunch('/pages/home/index'); await home.waitFor('.action-manage');
    const entries = await home.$$('.action-manage .action-item');
    const entry = (await Promise.all(entries.map(async item => ({item, text: await item.text()})))).find(item => item.text.includes('套餐管理'));
    assert(entry); await entry.item.tap();
    let page = await route('packages/services/index'); await page.waitFor('.w__add-btn'); await page.waitFor(600); await shot('qa-list-before-create');
    result.stages.push({action: 'normal-workbench-service-management-entry', passed: true});
    await (await page.$('.w__add-btn')).tap(); page = await route('packages/services/edit'); await page.waitFor('.p-content');
    await (await page.$('.m-input input')).input('套餐原生上传验收');
    await page.waitFor(400); await shot('editor-before-native-choose');
    await (await page.$('.source-image-sort .add-img')).tap();
    result.stages.push({action: 'native-chooseMedia-requested', passed: true, selectionCompleted: false});
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {await fs.writeFile(`${directory}/service-management-native-upload.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();}
  console.log({stages: result.stages.length, selectionCompleted: false, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
