const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const session = JSON.parse(await fs.readFile('backend/.tmp/services-qa-session.json'));
  const result = JSON.parse(await fs.readFile(`${directory}/service-management-native-upload.json`));
  async function owner() {const r = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${session.token}`}}); assert.equal(r.status, 200); return r.json();}
  async function route(path) {
    for (let attempt = 0; attempt < 100; attempt++) {const p = await mp.currentPage(); if (p?.path === path) return p; await new Promise(resolve => setTimeout(resolve, 200));}
    throw new Error(`Route did not open: ${path}`);
  }
  async function shot(name) {
    const file = `${directory}/service-management-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  try {
    let page = await mp.currentPage(); assert.equal(page.path, 'packages/services/edit');
    await page.waitFor('.drag-item'); assert.equal((await page.$$('.drag-item')).length, 1);
    const before = await owner(); assert.equal(before.home.id, session.homeId);
    assert.equal(before.quota.usedBytes, 284);
    result.nativeImageSelectionCompleted = true;
    result.stages.push({action: 'native-file-picker-and-real-cos-upload', passed: true, usedBytes: 284, imagesInEditor: 1});
    await shot('native-image-in-editor');
    const fields = await page.$$('.horitical-item .input');
    await fields[0].input('899'); await fields[1].input('100');
    await (await page.$$('.horitical-item'))[3].tap(); page = await route('packages/services/description'); await page.waitFor('.use-module');
    await (await page.$$('.use-module'))[0].tap(); await (await page.$$('.use-module'))[1].tap();
    await page.waitFor(300); await shot('description-templates');
    await (await page.$('.global-btn')).tap(); page = await route('packages/services/edit'); await page.waitFor('.evan-switch');
    assert.equal((await page.$$('.drag-item')).length, 1);
    await (await page.$('.evan-switch')).tap(); await page.waitFor(400); await shot('hidden-editor-before-save');
    await (await page.$('.btn-wrap .global-btn')).tap(); page = await route('packages/services/index'); await page.waitFor('.combo-list__item'); await page.waitFor(500);
    assert(await page.$('.lock-icon'));
    const saved = await owner(); const service = saved.home.services.find(item => item.name === '套餐原生上传验收'); assert(service);
    assert.equal(service.amount, 899); assert.equal(service.deposit, 100); assert.equal(service.published, false);
    assert(service.description.includes('精修照片100张')); assert(service.tips.includes('节假日请提前3天预约'));
    const file = await fetch(service.cover); assert.equal(file.status, 200);
    const bytes = Buffer.from(await file.arrayBuffer()), expected = await fs.readFile('backend/.tmp/ui-cos-image.png'); assert.deepEqual(bytes, expected);
    const publicHome = await (await fetch(`http://127.0.0.1:8787/v1/public/homes/${session.homeId}`)).json();
    assert(!publicHome.services.some(item => item.id === service.id));
    result.stages.push({action: 'ui-save-price-deposit-description-and-hidden-state', passed: true, publicHidden: true, cosDownloadBytes: bytes.length, cosSHA256: createHash('sha256').update(bytes).digest('hex')});
    await shot('hidden-package-list');
    await (await page.$('.combo-item')).tap(); page = await route('packages/services/detail'); await page.waitFor('.combo-name');
    assert.equal(await (await page.$('.combo-name')).text(), service.name);
    result.stages.push({action: 'owner-preview-hidden-service', passed: true, layoutCompared: false});
    await fs.writeFile('backend/.tmp/services-created-record.json', JSON.stringify({id: service.id, homeId: session.homeId}), {mode: 0o600});
    await mp.navigateBack(); page = await route('packages/services/index');
    await (await page.$('.do-btn')).tap(); page = await route('packages/services/edit'); await page.waitFor('.drag-item');
    await (await page.$('.source-image-sort .add-img')).tap();
    result.stages.push({action: 'second-native-image-requested', passed: true, selectionCompleted: false});
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {await fs.writeFile(`${directory}/service-management-native-upload.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();}
  console.log({stages: result.stages.length, firstImagePassed: result.nativeImageSelectionCompleted, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
