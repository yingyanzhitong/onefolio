const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');

function page(name) {
  let cursor = 0, token = 'account-a', shown, confirm = true;
  const states = [], requests = [], routes = [], modals = [];
  const react = {
    createElement: (type, props, ...children) => ({type, props: props || {}, children: children.flat()}),
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], value => {states[index] = typeof value === 'function' ? value(states[index]) : value;}];
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = {current: initial};
      return states[index];
    },
    useEffect() {cursor++;},
  };
  const request = (method, input) => new Promise((resolve, reject) => requests.push({method, input, resolve, reject}));
  const services = {
    getVisitorSettings: () => request('settings'),
    saveVisitorSettings: value => request('save', value),
    getVisitorBlocks: () => request('blacklist'),
    unblockVisitor: id => request('remove', id),
  };
  const taro = {
    showToast: () => Promise.resolve(),
    showModal: options => {modals.push(options); return Promise.resolve({confirm});},
    navigateTo: options => {routes.push(options.url); return Promise.resolve();},
    navigateBack: () => {routes.push('back'); return Promise.resolve();},
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(`src/packages/visitor/${name}.tsx`, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020},
  }).outputText, {
    exports,
    React: react,
    require(dependency) {
      if (dependency === 'react') return {...react, default: react};
      if (dependency === '@tarojs/taro') return {default: taro, useRouter: () => ({params: {}}), useDidShow: callback => {shown = callback;}};
      if (dependency === '@tarojs/components') return {Button: 'button', View: 'view', Image: 'image'};
      if (dependency.endsWith('/api')) return {session: () => token ? {token} : null, loginWithWechat: () => request('login')};
      if (dependency.endsWith('/visitors')) return services;
      if (dependency.endsWith('/profile')) return {profileFailure() {}};
      if (dependency.endsWith('/use-refresh-on-show')) return {useRefreshOnShow: (_resources, callback) => {shown = callback;}};
      if (dependency.endsWith('/image-url')) return {imageUrl: value => value};
      return {default: dependency};
    },
  });
  return {
    render: () => {cursor = 0; return exports.default();},
    show: () => shown(),
    switchAccount: value => {token = value;},
    confirm: value => {confirm = value;},
    requests, routes, modals,
  };
}
function find(node, match) {
  if (!node || typeof node !== 'object') return;
  if (match(node)) return node;
  for (const child of [...(node.children || []), node.props?.children]) {const value = find(child, match); if (value) return value;}
}
const button = (tree, text) => find(tree, node => node.type === 'button' && node.props['aria-label']?.includes(text));
const flush = () => new Promise(setImmediate);

test('访客设置按钮触发保存，防重复请求，保存失败保留开关，手机限制与黑名单入口可用', async () => {
  const p = page('settings');
  p.render(); p.show();
  p.requests[0].resolve({loginRequired:false,phoneRequired:false}); await flush();
  let tree = p.render();
  let toggle = button(tree, '访客授权登录');
  const failed = toggle.props.onClick(); toggle.props.onClick();
  assert.equal(p.requests.length, 2); assert.equal(p.requests[1].input, true);
  p.requests[1].reject(Error('保存失败')); await failed; await flush();
  tree = p.render(); toggle = button(tree, '访客授权登录');
  assert.equal(toggle.props.disabled, false); assert.match(toggle.props['aria-label'], /已关闭/);
  const saved = toggle.props.onClick(); p.requests[2].resolve({loginRequired:true,phoneRequired:false}); await saved; await flush();
  tree = p.render(); assert.match(button(tree, '访客授权登录').props['aria-label'], /已开启/);
  await button(tree, '访客手机验证').props.onClick();
  assert.match(p.modals[0].content, /企业身份的专属小程序/); assert.equal(p.requests.length, 3);
  find(tree, node => node.props.title === '黑名单').props.onClick();
  assert.equal(p.routes[0], '/packages/visitor/blacklist');
});

test('设置页账号切换后，旧账号的迟到读取不能覆盖当前开关', async () => {
  const p = page('settings');
  p.render(); p.show();
  p.switchAccount('account-b'); p.show();
  p.requests[1].resolve({loginRequired:false,phoneRequired:false}); await flush();
  p.requests[0].resolve({loginRequired:true,phoneRequired:false}); await flush();
  assert.match(button(p.render(), '访客授权登录').props['aria-label'], /已关闭/);
});

test('黑名单取消移出不写入，确认移出后更新空态且防止重复点击', async () => {
  const p = page('blacklist');
  p.render(); p.show();
  p.requests[0].resolve({items:[{id:'visitor-b',name:'访客',avatarUrl:''}]}); await flush();
  let tree = p.render();
  let remove = find(tree, node => node.props.className === 'blacklist-remove');
  p.confirm(false); await remove.props.onClick(); await flush(); assert.equal(p.requests.length, 1);
  p.confirm(true); remove.props.onClick(); remove.props.onClick(); await flush();
  assert.equal(p.requests.length, 2); assert.equal(p.requests[1].input, 'visitor-b');
  p.requests[1].resolve({blocked:false}); await flush();
  tree = p.render(); assert(find(tree, node => node.props.className === 'blacklist-empty'));
  assert.equal(find(tree, node => node.props.className === 'blacklist-remove'), undefined);
});

test('访客登录先同意协议，登录成功后返回原页面继续浏览', async () => {
  const p = page('login');
  let tree = p.render();
  find(tree, node => node.props.className === 'visitor-login-button').props.onClick();
  assert.equal(p.requests.length, 0);
  tree = p.render();
  const agreement = find(tree, node => node.type === '../account/Agreement');
  assert.equal(agreement.props.tips, true); agreement.props.onChange(true);
  tree = p.render();
  find(tree, node => node.props.className === 'visitor-login-button').props.onClick();
  assert.equal(p.requests[0].method, 'login');
  p.requests[0].resolve({}); await flush();
  assert.equal(p.routes[0], 'back');
});
