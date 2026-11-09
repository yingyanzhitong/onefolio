const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-04';

(async () => {
  const qa = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const headers = {Authorization: `Bearer ${qa.token}`, 'Content-Type': 'application/json'};
  async function request(path, data) {
    const response = await fetch(`http://127.0.0.1:8787${path}`, {
      headers, ...(data ? {method: 'PATCH', body: JSON.stringify(data)} : {}),
    });
    assert.equal(response.status, 200);
    return response.json();
  }
  const before = await request('/v1/me');
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const session = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false,
    restoredCodeScreenshotCompared: false, dynamicNameOptionsVerified: false,
    configurationSetThrough: 'local-api', nameOptionClicked: false, visitorUIReadThrough: 'official-sdk',
    passed: false, cases: [], exceptions: [], sessionRestored: false, configurationRestored: false};
  const onException = error => result.exceptions.push({message: String(error.message || error.text || 'Runtime exception').replace(/https?:\/\/\S+/g, '[url]')});
  mp.on('exception', onException);
  try {
    await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, qa);
    for (const position of [1, 2]) {
      await request('/v1/me/work-display', {opusShowPosition: position});
      for (const template of [2, 5, 6, 7, 8, 9]) {
        const page = await mp.reLaunch(`/pages/portfolio/index?home=${qa.homeId}&template=${template}&isShare=1`);
        await page.waitFor(`.theme-${template} .work-item`);
        await page.waitFor(1000);
        const item = await page.$(`.theme-${template} .work-item`);
        const overlay = position === 1 || template !== 5;
        assert.equal((await item.attribute('class')).split(/\s+/).includes('top-title'), overlay);
        const name = await item.$(template === 5 || template === 9 ? '.work-name' : '.name');
        const record = {template, position, overlay, nameVisible: Boolean(name), passed: true};
        assert.equal(Boolean(name), position !== 2);
        if (name) {
          record.namePosition = await name.style('position');
          assert.equal(record.namePosition, 'absolute');
          const firstWork = before.home.works.find(work => !work.collectionId || work.collectionId === 'default');
          if (template !== 5) assert.equal(await name.text(), firstWork.name);
          else {
            const category = before.home.categories[0];
            const first = before.home.works.find(work => (work.categoryIds || [work.categoryId]).includes(category.id));
            assert.equal(await name.text(), first.name.length > 10 ? `${first.name.slice(0, 10)}...` : first.name);
          }
        }
        const offset = await item.offset();
        if (template === 8) await (await page.$('.theme-8 .content')).scrollTo(0, offset.top - 120);
        else await mp.pageScrollTo(Math.max(0, offset.top - 120));
        await page.waitFor(500);
        const file = `${directory}/home-work-title-${template}-${position}.png`;
        await mp.screenshot({path: file});
        record.screenshot = {file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')};
        result.cases.push(record);
        await fs.writeFile(`${directory}/home-work-titles-runtime.json`, JSON.stringify(result, null, 2) + '\n');
      }
    }
    assert.equal(result.exceptions.length, 0);
    result.passed = true;
  } catch (error) {
    result.failure = error.message;
    process.exitCode = 1;
  } finally {
    try {
      await request('/v1/me/work-display', before.home.workDisplay);
      await request('/v1/me/home', {showWorkNames: before.home.showWorkNames});
      const after = await request('/v1/me');
      assert.deepEqual(after.home.workDisplay, before.home.workDisplay);
      assert.deepEqual(after.quota, before.quota);
      result.configurationRestored = true;
      await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, session);
      result.sessionRestored = true;
      await mp.reLaunch('/pages/home/index');
    } finally {
      mp.removeListener('exception', onException);
      await fs.writeFile(`${directory}/home-work-titles-runtime.json`, JSON.stringify(result, null, 2) + '\n');
      await mp.disconnect();
    }
  }
  console.log({passed: result.passed, cases: result.cases.length, configurationRestored: result.configurationRestored, failure: result.failure});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
