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

function workbenchShare(home, options = {}) {
  let callback;
  const hooks = {useDidHide() {}, useLoad() {}, usePageScroll() {}, useDidShow() {}, useShareAppMessage: fn => {callback = fn;}};
  const taro = {
    getWindowInfo: () => ({statusBarHeight: 47}),
    getMenuButtonBoundingClientRect: () => ({top: 55, height: 32, width: 87}),
    navigateTo: async value => {options.onNavigate?.(value.url);},
    setClipboardData: async value => options.onCopy?.(value.data),
    showToast: async value => options.onToast?.(value.title),
    showModal: async value => options.onModal?.(value) || {confirm: false},
  };
  const urls = {exports: {}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/domain/image-url.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, urls);
  const sharing = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/domain/sharing.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, {exports: sharing, require: () => urls.exports});
  const imports = {
    '@tarojs/taro': {__esModule: true, default: taro, ...hooks},
    '@tarojs/components': {},
    react: {useEffect: effect => effect(), useRef: value => ({current: value}), useState: value => [typeof value === 'function' ? value() : value, () => {}]},
    'react/jsx-runtime': {jsx: (type, props) => ({type, props}), jsxs: (type, props) => ({type, props})},
    './WorkbenchHeader': {workbenchContentTop: () => 93},
    '../domain/sharing': sharing,
    '../domain/image-url': urls.exports,
    '../config/brand': {APP_NAME: '片刻留光'},
    '../config/features': {features: {onlineBooking: false, desktopClient: false}},
    '../services/use-account': {useAccount: () => [home ? {home, plan: 'basic'} : null, () => {}]},
    '../services/api': {session: () => home ? {token: 'fixture'} : null, api: path => options.onRequest?.(path)},
    '../services/profile': {profileFailure: failure => options.onFailure?.(failure)},
    '../services/examples': {getExamples: async () => {options.onExamples?.(); return {items: []};}},
  };
  const exports = {};
  const compiled = ts.transpileModule(fs.readFileSync('src/components/Workbench.tsx', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(compiled, {exports, require: name => imports[name] || {}});
  const tree = exports.default();
  options.onRender?.(tree);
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

test('已登录及未登录工作台均隐藏用户案例，并停止加载案例列表', () => {
  for (const home of [null, {id: 'fixture', covers: []}]) {
    let tree, requests = 0;
    workbenchShare(home, {
      onRender: value => {tree = value;},
      onExamples: () => {requests++;},
    });
    const rendered = JSON.stringify(tree);
    assert.equal(rendered.includes('m-recomm'), false);
    assert.equal(rendered.includes('用户案例'), false);
    assert.equal(rendered.includes('/packages/examples/index'), false);
    assert.equal(requests, 0);
  }
});

function tools(options = {}) {
  let tree;
  workbenchShare({id: 'fixture', covers: []}, {...options, onRender: value => {tree = value;}});
  function nodes(node) {
    if (Array.isArray(node)) return node.flatMap(nodes);
    if (!node?.props) return [];
    return [node, ...nodes(node.props.children)];
  }
  const items = nodes(tree).filter(node => node.props.className === 'action-item');
  const entry = label => items.find(node => nodes(node).some(child => child.props.children === label));
  return {entry};
}

test('Web端弹窗展示配置链接，点击复制后才写入剪贴板并提示成功', async () => {
  const routes = [], requests = [], copied = [], toasts = [], modals = [];
  let resolve, confirm;
  const page = tools({
    onNavigate: url => routes.push(url),
    onRequest: path => {requests.push(path); return new Promise(done => {resolve = done;});},
    onCopy: url => copied.push(url),
    onToast: title => toasts.push(title),
    onModal: options => {modals.push(options); return new Promise(done => {confirm = done;});},
  });
  assert.equal(page.entry('电脑端'), undefined);
  page.entry('Web端').props.onClick();
  page.entry('Web端').props.onClick();
  assert.deepEqual(requests, ['/v1/me/web-client']);
  assert.deepEqual(copied, []);
  resolve({url: 'https://configured-web.example.com/'});
  await new Promise(setImmediate);
  assert.equal(modals.length, 1);
  assert.equal(modals[0].content, 'https://configured-web.example.com/');
  assert.equal(modals[0].confirmText, '复制');
  assert.equal(modals[0].cancelText, '关闭');
  assert.deepEqual(copied, []);
  assert.deepEqual(toasts, []);
  confirm({confirm: true});
  await new Promise(setImmediate);
  assert.deepEqual(copied, ['https://configured-web.example.com/']);
  assert.deepEqual(toasts, ['复制成功']);
  assert.deepEqual(routes, []);
});

test('Web端接口或复制失败时显示错误，之后可重新点击复制', async () => {
  for (const stage of ['request', 'clipboard']) {
    const errors = [], toasts = [], routes = [];
    let failed = true;
    const page = tools({
      onRequest: async () => {if (stage === 'request' && failed) throw Error('读取失败'); return {url: 'https://configured-web.example.com/'};},
      onCopy: async () => {if (stage === 'clipboard' && failed) throw Error('复制失败');},
      onFailure: failure => errors.push(failure.message),
      onToast: title => toasts.push(title),
      onNavigate: url => routes.push(url),
      onModal: async () => ({confirm: true}),
    });
    page.entry('Web端').props.onClick();
    await new Promise(setImmediate);
    assert.equal(errors.length, 1);
    assert.deepEqual(toasts, []);
    failed = false;
    page.entry('Web端').props.onClick();
    await new Promise(setImmediate);
    assert.deepEqual(toasts, ['复制成功']);
    assert.deepEqual(routes, []);
  }
});

test('关闭Web端弹窗后可再次打开，关闭操作保持剪贴板内容', async () => {
  const copied = [], toasts = [];
  let confirm = false, modals = 0;
  const page = tools({
    onRequest: async () => ({url: 'https://configured-web.example.com/'}),
    onModal: async () => {modals++; return {confirm};},
    onCopy: value => copied.push(value),
    onToast: title => toasts.push(title),
  });
  page.entry('Web端').props.onClick();
  await new Promise(setImmediate);
  assert.deepEqual(copied, []);
  assert.deepEqual(toasts, []);
  confirm = true;
  page.entry('Web端').props.onClick();
  await new Promise(setImmediate);
  assert.equal(modals, 2);
  assert.deepEqual(copied, ['https://configured-web.example.com/']);
  assert.deepEqual(toasts, ['复制成功']);
});
