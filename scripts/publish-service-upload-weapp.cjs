const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const session = JSON.parse(await fs.readFile('backend/.tmp/services-qa-session.json'));
  const original = JSON.parse(await fs.readFile('backend/.tmp/services-original-session.json'));
  const savedRecord = JSON.parse(await fs.readFile('backend/.tmp/services-created-record.json'));
  const result = JSON.parse(await fs.readFile(`${directory}/service-management-native-upload.json`));
  try {
    const page = await mp.currentPage(); assert.equal(page.path, 'packages/services/edit');
    await page.waitFor('.drag-item'); assert.equal((await page.$$('.drag-item')).length, 2);
    const images = await page.$$('.drag-item');
    const second = new URL(await (await images[1].$('.media-image')).attribute('src')).pathname;
    const offset = await (await page.$('#service-image-grid')).offset();
    await images[1].longpress(); await page.waitFor(400);
    await images[1].touchmove({touches: [{identifier: 0, pageX: offset.left + 40, pageY: offset.top + 40}]});
    await images[1].touchend(); await page.waitFor(400);
    assert.equal(new URL(await (await (await page.$$('.drag-item'))[0].$('.media-image')).attribute('src')).pathname, second);
    await (await page.$('.evan-switch')).tap();
    await (await page.$('.btn-wrap .global-btn')).tap();
    let list;
    for (let attempt = 0; attempt < 100; attempt++) {list = await mp.currentPage(); if (list.path === 'packages/services/index') break; await new Promise(resolve => setTimeout(resolve, 200));}
    assert.equal(list.path, 'packages/services/index'); await list.waitFor('.combo-list__item'); await list.waitFor(800);
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${session.token}`}});
    const account = await response.json(), service = account.home.services.find(item => item.id === savedRecord.id);
    assert.equal(account.quota.usedBytes, 568); assert.equal(service.images.length, 2); assert.equal(service.published, true);
    assert.equal(new URL(service.cover).pathname, second);
    const publicHome = await (await fetch(`http://127.0.0.1:8787/v1/public/homes/${session.homeId}`)).json();
    assert.equal(publicHome.services.find(item => item.id === service.id).images.length, 2);
    const shot = `${directory}/service-management-published-after-drag.png`; await mp.screenshot({path: shot});
    result.screenshots.push({name: 'published-after-drag', file: shot, sha256: createHash('sha256').update(await fs.readFile(shot)).digest('hex')});
    result.stages.push({action: 'second-native-image-drag-to-cover-save-and-public-read', passed: true, imageCount: 2, usedBytes: 568});
    result.publishedServiceId = service.id; result.published = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, original);
    await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
    await fs.writeFile(`${directory}/service-management-native-upload.json`, JSON.stringify(result, null, 2) + '\n'); await mp.disconnect();
  }
  console.log({stages: result.stages.length, published: result.published, sessionRestored: result.originalSessionRestored, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
