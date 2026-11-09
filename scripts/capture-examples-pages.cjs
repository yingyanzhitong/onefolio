const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {
  createHash
} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';
async function capture(kind) {
  const restored = kind === 'restored';
  const mp = await automator.connect({
    wsEndpoint: 'ws://127.0.0.1:9422'
  });
  const result = {
    capturedAt: new Date().toISOString(),
    referenceType: restored ? 'restored-code-with-public-snapshot' : 'migrated-taro-with-public-snapshot-in-local-d1',
    productionCompared: false,
    wholeFeatureAccepted: false,
    screenshots: [],
    geometry: {}
  };
  async function wait(test, message) {
    for (let index = 0; index < 100; index++) {
      if (await test()) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error(message);
  }
  try {
    const page = await mp.reLaunch(restored ? '/pages/sub-index/user-example/index' : '/packages/examples/index');
    await wait(async () => (await page.$$('.classify-item')).length === 10 && (await page.$$('.work-item')).length === 10, '案例首屏未加载');
    for (const [name, index, count] of [['all', 0, 10], ['wedding', 2, 3], ['activity', 8, 1]]) {
      if (index) await (await page.$$('.classify-item'))[index].tap();
      await wait(async () => (await page.$$('.work-item')).length === count, '分类未完成');
      await (await page.$('.content')).scrollTo(0, 0);
      await page.waitFor(1800);
      const file = `${directory}/examples-paired-${kind}-${name}.png`;
      await mp.screenshot({
        path: file
      });
      const names = await Promise.all((await page.$$('.user-name')).map(item => item.text()));
      result.screenshots.push({
        name,
        file,
        sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex'),
        names
      });
      result.geometry[name] = {};
      for (const selector of ['.left-c', '.content', '.classify-item.active', '.work-item', '.user-name', '.desc']) {
        const items = await page.$$(selector);
        assert(items.length, selector);
        for (const [index, item] of items.slice(0, 3).entries()) result.geometry[name][`${selector}[${index}]`] = {
          size: await item.size(),
          offset: await item.offset()
        };
      }
    }
  } catch (error) {
    result.failure = error.message;
    throw error;
  } finally {
    await fs.writeFile(`${directory}/examples-paired-${kind}-capture.json`, JSON.stringify(result, null, 2) + '\n');
    await mp.disconnect();
  }
  return result;
}
module.exports = {
  capture
};
if (require.main === module) capture(process.argv[2] || 'migrated').then(result => console.log({
  frames: result.screenshots.length
})).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
