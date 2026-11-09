const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';

async function capture(kind) {
  const restored = kind === 'restored';
  const sessions = JSON.parse(await fs.readFile('backend/.tmp/work-detail-qa-sessions.json'));
  const provenance = JSON.parse(await fs.readFile(`${directory}/work-detail-baseline-provenance.json`));
  const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
  const result = {kind, capturedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, contentSHA256: provenance.contentSHA256, screenshots: [], geometry: {}, values: {}};
  let previous;
  async function shot(name, page, selectors, component) {
    await page.waitFor(1500);
    const file = `${directory}/work-detail-paired-${kind}-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, pagePath: page.path, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    result.geometry[name] = {};
    for (const selector of selectors) {
      const node = await (component || page).$(selector); assert(node, selector);
      result.geometry[name][selector] = {size: await node.size(), offset: await node.offset()};
    }
    await fs.writeFile(`${directory}/work-detail-${kind}-capture-progress.json`, JSON.stringify({frames: result.screenshots.length, latest: name, checkedAt: new Date().toISOString()}, null, 2) + '\n');
  }
  try {
    if (restored) assert.equal(createHash('sha256').update(await fs.readFile('.reference-weapp/fixtures/work-detail.js')).digest('hex'), provenance.fixtureSHA256);
    else {
      previous = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
      await mp.evaluate(value => {wx.setStorageSync('yingji.session', value); return true;}, sessions.light);
    }
    for (const [id, mode] of [['original', 'light'], ['waterfall', 'light'], ['composition', 'light'], ['dark', 'dark']]) {
      const homeId = sessions[mode].homeId;
      const url = restored ? `/pages/common/detail/index?workId=${id}&userId=${homeId}&isShare=1` : `/packages/works/detail?id=${id}&home=${homeId}&isShare=1`;
      const page = await mp.reLaunch(url); await page.waitFor('.work-name'); await page.waitFor(6000);
      const title = await (await page.$('.txt-wrap')).text(); result.values[id] = {title};
      const scroll = await page.$('.detail'); assert(scroll);
      await scroll.scrollTo(0, 0); await shot(`${id}-top`, page, ['.work-name', '.fix-bottom', '.detail']);
      await scroll.scrollTo(0, 700); await shot(`${id}-middle`, page, ['.fix-bottom']);
      await scroll.scrollTo(0, 100000); await page.waitFor(3000);
      await shot(`${id}-bottom`, page, ['.work-visite', '.split', '.fix-bottom']);
    }
    const homeId = sessions.light.homeId;
    const page = await mp.reLaunch(restored ? `/pages/common/detail/index?workId=single&userId=${homeId}&isShare=1` : `/packages/works/detail?id=single&home=${homeId}&isShare=1`);
    await page.waitFor(restored ? '[u-i="8801b1a2-8"]' : '.single-work'); await page.waitFor(6000);
    const component = restored ? await page.$('[u-i="8801b1a2-8"]') : await page.$('.single-work');
    await shot('single-collapsed', page, ['.work-descrition', '.fix-bottom'], component);
    const open = await component.$('.is-collapsed'); assert(open, '长描述应出现展开入口'); await open.tap();
    for (let attempt = 0; attempt < 60 && !(await component.$('.is-expanded')); attempt++) await page.waitFor(100);
    assert(await component.$('.is-expanded'), '点击后应实际进入展开状态');
    await shot('single-expanded', page, ['.work-descrition', '.fix-bottom'], component);
  } catch (error) {result.failure = error.message; throw error;}
  finally {
    try {
      if (restored) await mp.evaluate(() => {wx.removeStorageSync('work-detail.fixture.enabled'); wx.removeStorageSync('work-detail.fixture.liked'); return true;});
      else {
        await mp.evaluate(value => {if (value) wx.setStorageSync('yingji.session', value); else wx.removeStorageSync('yingji.session'); return true;}, previous);
        await mp.reLaunch('/pages/home/index'); result.originalSessionRestored = true;
      }
    } catch (error) {result.restoreFailure = error.message; process.exitCode = 1;}
    await fs.writeFile(`${directory}/work-detail-paired-${kind}-${result.failure || result.restoreFailure ? 'failed-' + Date.now() : 'capture'}.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  console.log({kind, frames: result.screenshots.length});
}
module.exports = {capture};
if (require.main === module) capture(process.argv[2] || 'migrated').catch(error => {console.error(error.message); process.exitCode = 1;});
