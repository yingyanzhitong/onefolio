const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const test = require('node:test');
const assert = require('node:assert/strict');

function navigate(params, services) {
  let url;
  const taro = {getCurrentInstance: () => ({router: {params}}), navigateTo: input => {url = input.url;}};
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync('src/components/home/actions.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText;
  vm.runInNewContext(code, {exports, require: () => ({__esModule: true, default: taro})});
  exports.openWorks('category & one', services, 'qa-home');
  return new URLSearchParams(url.split('?')[1]);
}

test('分享主页的分类和探索更多保留访客身份与预览模板', () => {
  for (const services of [false, true]) {
    const query = navigate({isShare: '1', template: '9'}, services);
    assert.equal(query.get('home'), 'qa-home');
    assert.equal(query.get('category'), 'category & one');
    assert.equal(query.get('kind'), services ? 'services' : 'works');
    assert.equal(query.get('isShare'), '1');
    assert.equal(query.get('template'), '9');
  }
});

test('普通商家入口保持正常身份和原有路由参数', () => {
  const query = navigate({}, false);
  assert.equal(query.has('isShare'), false);
  assert.equal(query.has('template'), false);
  assert.equal(query.get('home'), 'qa-home');
});
