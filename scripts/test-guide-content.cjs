const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
function load(file) {
  const result = {exports: {}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, {exports: result.exports});
  return JSON.parse(JSON.stringify(result.exports));
}
const assets = load('backend/src/guide.ts').guideAssets;
const steps = load('src/packages/guide/content.ts').steps;

test('教程三步与完成页保留原始全部素材，GIF继续为动态图', () => {
  const constants = fs.readFileSync(`${source}/utils/constant.js`, 'utf8');
  const match = constants.match(/exports\.stepImage = (\{[\s\S]*?\}), exports\.vip_levelid_map/); assert(match);
  const original = JSON.parse(JSON.stringify(vm.runInNewContext(`(${match[1]})`)));
  assert.deepEqual(assets.steps, [original.one, original.two, original.three]);
  assert.deepEqual(assets.finishedImages, original.four);
  const wxml = fs.readFileSync(`${source}/pages/common/user-guide/index.wxml`, 'utf8');
  assert(wxml.includes(assets.finishedIcon));
  assert.equal(assets.steps.flat().filter(url => url.endsWith('.gif')).length, 3);
});

test('引导标题说明及真实页面路由对应原版三步入口', () => {
  const wxml = fs.readFileSync(`${source}/pages/common/user-guide/index.wxml`, 'utf8');
  assert.equal(steps.length, 3);
  for (const step of steps) {assert(wxml.includes(step.title)); assert(wxml.includes(step.description));}
  assert.deepEqual(steps.map(step => step.route), ['/pages/brand-info/index', '/packages/guide/categories', '/pages/work-display/index']);
});

test('分类设置保留原版两项值、名称与预览图', () => {
  const js = fs.readFileSync(`${source}/pages/sub-index/classify-manage/index.js`, 'utf8');
  const wxml = fs.readFileSync(`${source}/pages/sub-index/classify-manage/index.wxml`, 'utf8');
  assert.deepEqual(assets.classifications.map(item => item.value), [0, 1]);
  for (const item of assets.classifications) {assert(js.includes(item.image)); assert(wxml.includes(item.name));}
});
