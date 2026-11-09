const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const test = require('node:test');
const assert = require('node:assert/strict');

function originalShare(home, loggedIn) {
  const file = '.reference-home-weapp/pages/index/index.js';
  const parsed = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  let callback;
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'onShareAppMessage') callback = node.arguments[0].getText(parsed);
    ts.forEachChild(node, visit);
  }
  visit(parsed);
  assert(callback);
  const context = {a: {store: {state: {userInfo: {uuid: loggedIn ? home.id : ''}}}}, c: {value: {homeName: home.name, homeCoverVideoVo: {homeCoverInfos: home.covers.map(url => ({url}))}}}, y: {value: ''}, u: {defaultIndexShare: '/source/default-share.jpg'}};
  return vm.runInNewContext(`(${callback})({from:'button'})`, context);
}

function workbenchShare(home) {
  let callback;
  const hooks = {useDidHide() {}, useLoad() {}, usePageScroll() {}, useDidShow() {}, useShareAppMessage: fn => {callback = fn;}};
  const taro = {getWindowInfo: () => ({statusBarHeight: 47}), getMenuButtonBoundingClientRect: () => ({top: 55, height: 32, width: 87})};
  const urls = {exports: {}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/domain/image-url.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, urls);
  const sharing = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/domain/sharing.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, {exports: sharing, require: () => urls.exports});
  const imports = {
    '@tarojs/taro': {__esModule: true, default: taro, ...hooks},
    '@tarojs/components': {},
    react: {useEffect() {}, useRef: value => ({current: value}), useState: value => [typeof value === 'function' ? value() : value, () => {}]},
    'react/jsx-runtime': {jsx: (type, props) => ({type, props}), jsxs: (type, props) => ({type, props})},
    './WorkbenchHeader': {workbenchContentTop: () => 93},
    '../domain/sharing': sharing,
    '../domain/image-url': urls.exports,
    '../config/brand': {APP_NAME: '片刻留光'},
    '../services/use-account': {useAccount: () => [home ? {home, plan: 'basic'} : null, () => {}]},
    '../services/api': {session: () => home ? {token: 'fixture'} : null},
  };
  const exports = {};
  const compiled = ts.transpileModule(fs.readFileSync('src/components/Workbench.tsx', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(compiled, {exports, require: name => imports[name] || {}});
  exports.default();
  assert.equal(typeof callback, 'function');
  return callback();
}

test('工作台分享携带原版访客入口标记及首张封面', () => {
  const home = {id: 'qa-flow-owner', name: '主流程验证', covers: ['https://image.toshow.cc/qa-cover.jpg']};
  const source = originalShare(home, true), target = workbenchShare(home);
  const a = new URLSearchParams(source.path.split('?')[1]), b = new URLSearchParams(target.path.split('?')[1]);
  assert.equal(b.get('home'), a.get('userId'));
  assert.equal(b.get('isShare'), a.get('isShare'));
  assert.equal(b.get('isShare'), '1');
  assert.equal(b.has('template'), false);
  assert.equal(target.title, source.title);
  assert.equal(target.imageUrl, source.imageUrl);
});

test('未登录工作台分享打开工作台入口', () => {
  const source = originalShare({id: '', name: '', covers: []}, false);
  assert.equal(source.path, '/pages/index/index');
  assert.equal(workbenchShare(null).path, '/pages/home/index');
});

test('正常工作台页面配置启用分享生命周期', () => {
  const exports = {};
  const compiled = ts.transpileModule(fs.readFileSync('src/pages/home/index.config.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText;
  vm.runInNewContext(compiled, {exports, definePageConfig: config => config});
  assert.equal(exports.default.enableShareAppMessage, true);
});
