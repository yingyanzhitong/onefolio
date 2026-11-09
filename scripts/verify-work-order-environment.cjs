const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');

(async () => {
  const tmp = 'backend/.tmp/work-order-long';
  const gold = JSON.parse(await fs.readFile(`${tmp}/gold-storage.json`));
  const device = JSON.parse(await fs.readFile(`${tmp}/gold-device.json`));
  const result = {checkedAt: new Date().toISOString(), files: []};
  for (const file of ['project.config.json', 'project.private.config.json']) {
    const same = (await fs.readFile(file)).equals(await fs.readFile(`${tmp}/gold-${file}`));
    result.files.push({file, restoredExactly: same});
    assert(same, `${file}与本轮开始前不一致`);
  }
  const m = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9425'});
  try {
    const storage = await m.evaluate(() => Object.fromEntries(wx.getStorageInfoSync().keys.map(k => [k, wx.getStorageSync(k)])));
    result.changedStorageKeys = [...new Set([...Object.keys(gold), ...Object.keys(storage)])].filter(k => JSON.stringify(gold[k]) !== JSON.stringify(storage[k]));
    result.storageKeyCount = Object.keys(storage).length;
    assert.deepEqual(result.changedStorageKeys, []);
    const info = await m.evaluate(() => wx.getSystemInfoSync());
    result.changedDeviceFields = ['model', 'windowWidth', 'windowHeight', 'pixelRatio', 'statusBarHeight'].filter(k => info[k] !== device[k]);
    assert.deepEqual(result.changedDeviceFields, []);
    result.currentPath = (await m.currentPage()).path;
    assert.equal(result.currentPath.replace(/^\//, ''), 'pages/home/index');
  } finally {
    await m.disconnect();
  }
  result.buildFiles = [];
  for (const file of ['package.json', 'src/packages/works/order.tsx', 'src/packages/works/order.scss', 'src/packages/works/useWorkOrderDrag.ts', 'src/packages/works/components/drag-scroll/index.wxml', 'dist/packages/works/order.js', 'dist/packages/works/order.json', 'dist/packages/works/components/drag-scroll/index.js', 'dist/packages/works/components/drag-scroll/index.wxml']) {
    result.buildFiles.push({file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex')});
  }
  result.passed = true;
  await fs.writeFile('evidence/work-order-long/2026-11-06/environment-restored.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({passed: true, storageKeyCount: result.storageKeyCount, changedStorageKeys: result.changedStorageKeys, changedDeviceFields: result.changedDeviceFields}));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
