const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {createHash} = require('node:crypto');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
function load(file) {
  const result = {exports: {}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, {exports: result.exports});
  return JSON.parse(JSON.stringify(result.exports));
}
const assets = load('backend/src/guide.ts').guideAssets;
const steps = load('src/packages/guide/content.ts').steps;
const directory = 'backend/assets/guide/20261110';

test('教程三步及完成页均使用自有演示素材，三项操作动图保留', () => {
  assert.deepEqual(assets.steps.map(items => items.length), [2, 2, 1]);
  assert.equal(assets.finishedImages.length, 3);
  const urls = [...assets.steps.flat(), ...assets.finishedImages, assets.finishedIcon, ...assets.classifications.map(item=>item.image)];
  assert.equal(urls.length, 11);
  for(const url of urls) {
    assert(url.startsWith('https://onefolio-dev-1319909213.cos.ap-shanghai.myqcloud.com/yingji/published/_guide/20261110/'));
    assert(fs.statSync(path.join(directory, new URL(url).pathname.split('/').pop())).size > 0);
  }
  assert.equal(assets.steps.flat().filter(url=>url.endsWith('.gif')).length, 3);
});

test('教程图片与动图具有来源及校验记录，摄影样本标明AI生成', () => {
  const provenance = JSON.parse(fs.readFileSync(`${directory}/provenance.json`));
  assert.equal(provenance.photography.provider, '内置 imagegen');
  assert.equal(provenance.screenshots.provider, '微信官方 miniprogram-automator');
  assert.equal(provenance.screenshots.syntheticData, true);
  for(const asset of provenance.assets) {
    assert.equal(createHash('sha256').update(fs.readFileSync(`${directory}/${asset.file}`)).digest('hex'), asset.sha256);
  }
  for(const animation of provenance.animations) assert(animation.frames >= 2 && animation.durationMs > 0);
  assert(fs.readFileSync('src/packages/guide/index.tsx','utf8').includes('示例图片由 AI 生成'));
});

test('教程仍保留三步设置入口及两种分类样式', () => {
  assert.equal(steps.length, 3);
  assert.deepEqual(steps.map(step=>step.route), ['/pages/brand-info/index','/packages/guide/categories','/pages/work-display/index']);
  assert.deepEqual(assets.classifications.map(item=>[item.value,item.name]), [[0,'横向列表'],[1,'左侧菜单']]);
  assert(!fs.readFileSync('backend/src/work-display.ts','utf8').includes('image.toshow.cc'));
});

test('工作台隐藏用户案例及电脑端入口，保留三步引导入口', () => {
  const source = fs.readFileSync('src/components/Workbench.tsx','utf8');
  assert(!source.includes('用户案例'));
  assert(!source.includes('getExamples'));
  assert(!source.includes('/packages/tools/desktop'));
  assert(source.includes('/packages/selection/index'));
  assert(source.includes('/packages/tools/reminders'));
  assert(source.includes('/packages/tools/accounts'));
  assert(source.includes('/packages/guide/index'));
});
