const fs = require('node:fs/promises'), assert = require('node:assert/strict'), {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/priority-flow/2026-11-05', phase = process.argv[2] || 'start';
(async () => {
  const session = JSON.parse(await fs.readFile('backend/.tmp/priority-flow/session-visual.json', 'utf8'));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9425'});
  let result = {checkedAt: new Date().toISOString(), screenshots: [], nativePickerMocked: false, isolatedVisualQA: true};
  if (phase !== 'start') result = JSON.parse(await fs.readFile(`${directory}/target-capture.json`, 'utf8'));
  async function shot(name, page, selectors) {
    await page.waitFor(700); const file = `${directory}/target-${name}.png`; await mp.screenshot({path: file}); const geometry = {};
    for (const selector of selectors) {const element = await page.$(selector); if (element) geometry[selector] = {offset: await element.offset(), size: await element.size()};}
    result.screenshots = result.screenshots.filter(item => item.name !== name); result.screenshots.push({name, file, geometry, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  async function ready(page, selector) {for (let i = 0; i < 100; i++) {if (await page.$(selector)) return; await page.waitFor(200);} throw Error('目标元素未就绪 ' + selector);}
  try {
    if (phase === 'start') {
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
      let page = await mp.reLaunch('/packages/works/manage'); await ready(page, '.p-work'); assert.equal((await page.$$('.work-item')).length, 0);
      await shot('work-management-empty', page, ['.p-work', '.sort-module', '.operate-do', '.empty', '.w__add-btn']);
      page = await mp.navigateTo('/packages/works/create'); await ready(page, '.upload-content');
      await shot('create-images-empty', page, ['.upload-content', '.bottom-section', '.upload-icon', '.upload-txt']);
      await (await page.$$('.upload-tab'))[1].tap(); await page.waitFor(300); assert.equal(await (await page.$('.upload-tab.active')).text(), '上传视频');
      await shot('create-videos-empty', page, ['.upload-content', '.upload-info', '.bottom-section']);
      await (await page.$$('.upload-tab'))[0].tap(); await page.waitFor(300); await (await page.$('.upload-content')).tap(); result.waitingNativePicker = true;
    } else {
      const page = await mp.currentPage(); await ready(page, '.work-image-cell'); await (await page.$('.bottom-section .global-btn')).tap(); await ready(page, '.work-title-input');
      await shot('work-settings', page, ['.second-content', '.bottom-section']); result.waitingNativePicker = false; result.passed = true;
    }
    delete result.failure;
  } catch (error) {result.failure = error.message; process.exitCode = 1; console.error(error.message);}
  finally {await fs.writeFile(`${directory}/target-capture.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();}
  console.log(JSON.stringify({phase, screenshots: result.screenshots.length, failure: result.failure}));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
