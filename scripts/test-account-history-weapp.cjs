const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';

(async () => {
  const phase = process.argv[2];
  assert(['choose', 'finish'].includes(phase));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const session = JSON.parse(await fs.readFile('backend/.tmp/account-qa-session.json'));
  async function account() {
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${session.token}`}});
    assert.equal(response.status, 200); return response.json();
  }
  let original;
  const result = {checkedAt: new Date().toISOString(), phase, productionCompared: false, wholeFeatureAccepted: false, setup: '独立QA账号直接打开基本资料页复测保存历史', steps: [], screenshots: []};
  try {
    if (phase === 'choose') {
      original = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      assert(original?.homeId !== session.homeId, '复测开始前应为原工作台账号');
      await fs.writeFile('backend/.tmp/account-history-original-session.json', JSON.stringify(original), {mode: 0o600});
      await fs.writeFile('backend/.tmp/account-history-before.json', JSON.stringify(await account()), {mode: 0o600});
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, session);
      const page = await mp.reLaunch('/packages/account/base-info'); await page.waitFor('.avatar-img');
      await (await page.$$('.m-input input'))[0].input('片刻留光登录验收');
      await (await page.$('.avatar-img')).tap();
      result.nativeFileChooserRequested = true;
    } else {
      original = JSON.parse(await fs.readFile('backend/.tmp/account-history-original-session.json'));
      const page = await mp.currentPage(); assert.equal(page.path, 'packages/account/base-info');
      await page.waitFor('.avatar');
      const url = await (await page.$('.avatar')).property('src');
      const response = await fetch(url); assert.equal(response.status, 200);
      const bytes = Buffer.from(await response.arrayBuffer());
      assert(bytes.equals(await fs.readFile('backend/.tmp/ui-cos-image.png')), '第二次原生选图内容应一致');
      result.media = {bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')};
      const file = `${directory}/account-runtime-base-info-final-avatar.png`;
      await mp.screenshot({path: file});
      result.screenshots.push({name: 'final-avatar', file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
      await (await page.$('.global-btn')).tap();
      for (let attempt = 0; attempt < 100; attempt++) {
        if ((await mp.currentPage())?.path === 'pages/home/index') break;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      const stack = await mp.evaluate(() => getCurrentPages().map(page => page.route));
      assert.deepEqual(stack, ['packages/account/base-info', 'pages/home/index']);
      result.steps.push({action: '保存与原版一致使用navigateTo并保留基本资料页历史', passed: true});
      await mp.navigateBack();
      for (let attempt = 0; attempt < 100; attempt++) {
        if ((await mp.currentPage())?.path === 'packages/account/base-info') break;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      const previous = await mp.currentPage(); assert.equal(previous.path, 'packages/account/base-info');
      await previous.waitFor('.avatar');
      assert.equal(await (await previous.$$('.m-input input'))[0].value(), '片刻留光登录验收');
      result.steps.push({action: '返回基本资料页保留头像和名称', passed: true});
      const before = JSON.parse(await fs.readFile('backend/.tmp/account-history-before.json')), after = await account();
      assert.equal(after.version, before.version + 1);
      assert.equal(after.quota.usedBytes, before.quota.usedBytes + bytes.length);
      assert.equal(after.quota.reservedBytes, 0);
      assert.equal(after.home.name, '片刻留光登录验收');
      result.quota = after.quota;
      result.steps.push({action: '保存仅增加一次配置版本且计入真实上传占用', passed: true});
      result.passed = true;
    }
  } catch (error) {result.failure = error.message; process.exitCode = 1;}
  finally {
    try {
      if (phase === 'finish' || result.failure) {
        await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, original);
        await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
      }
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/account-history-${phase}.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({phase, passed: result.passed, fileChooserRequested: result.nativeFileChooserRequested, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
