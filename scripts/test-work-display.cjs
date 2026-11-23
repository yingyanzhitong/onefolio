const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const options = {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX};
const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions: options}).outputText;
const display = {exports: {}};
vm.runInNewContext(compile('src/domain/work-display.ts'), {exports: display.exports});
function elements(node, className) {
  if (Array.isArray(node)) return node.flatMap(child => elements(child, className));
  if (!node || typeof node !== 'object' || !node.props) return [];
  return [...(node.props.className === className ? [node] : []), ...elements(node.props.children, className)];
}
function redirected(params) {
  let url;
  const legacy = {exports: {}};
  vm.runInNewContext(compile('src/pages/detail/index.tsx'), {exports: legacy.exports, require(name) {
    if (name === 'react/jsx-runtime') return require(name);
    if (name === 'react') return {useState: () => ['', () => {}]};
    if (name === '@tarojs/taro') return {__esModule: true, default: {redirectTo(value) {url = value.url; return Promise.resolve();}}, useRouter: () => ({params}), useLoad: callback => callback()};
    if (name === '../../components/PageState') return {__esModule: true, default: 'PageState'};
    throw Error('Unexpected dependency ' + name);
  }});
  legacy.exports.default(); return url;
}
test('作品旧入口转到专用详情并保留访问参数', () => {
  const url = redirected({id: 'work 1', home: 'owner', isShare: '1', ownerPreview: '1'});
  assert(url.startsWith('/packages/works/detail?'));
  const query = new URLSearchParams(url.split('?')[1]);
  assert.equal(query.get('id'), 'work 1'); assert.equal(query.get('home'), 'owner');
  assert.equal(query.get('isShare'), '1'); assert.equal(query.get('ownerPreview'), '1');
});
test('套餐旧入口继续转到专用套餐详情', () => {
  const url = redirected({kind: 'service', id: 'service', home: 'owner'});
  assert(url.startsWith('/packages/services/detail?')); assert(url.includes('id=service'));
});
test('作品旧二维码参数保留原始编码内容', () => {
  const scene = 'u%3Downer%26i%3Dwork';
  const url = redirected({scene}); assert.equal(new URLSearchParams(url.split('?')[1]).get('scene'), scene);
});

const urls = {exports: {}};
vm.runInNewContext(compile('src/domain/image-url.ts'), urls);
const homeSource = ts.createSourceFile('index.tsx', fs.readFileSync('src/components/home/index.tsx', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const mediaFunction = homeSource.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === 'MediaImage');
const media = {exports: {}};
vm.runInNewContext(ts.transpileModule(mediaFunction.getText(homeSource), {compilerOptions: options}).outputText, {
  exports: media.exports,
  require: name => {assert.equal(name, 'react/jsx-runtime'); return require(name);},
  imageUrl: urls.exports.imageUrl, Image: 'Image', View: 'View', useState: () => [false, () => {}], useEffect() {},
});
test('原版和产品COS图片统一处理后缀，保留签名参数', () => {
  const suffix = '?imageView2/1/w/800/q/75';
  for (const domain of ['image.toshow.cc', 'imageqr.toshow.cc']) {
    const src = `https://${domain}/reference.jpg`;
    assert.equal(media.exports.MediaImage({src, imageTransform: suffix}).props.src, src + suffix);
  }
  const signed = 'https://private-product.cos.ap-shanghai.myqcloud.com/a.jpg?q-signature=example';
  assert.equal(media.exports.MediaImage({src: signed, imageTransform: suffix}).props.src, signed + "&" + suffix.slice(1));
});
const workItemsFunction = homeSource.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === 'WorkItems');
assert(workItemsFunction, '真实WorkItems实现必须存在');
const workItems = {exports: {}};
vm.runInNewContext(ts.transpileModule(workItemsFunction.getText(homeSource), {compilerOptions: options}).outputText, {
  exports: workItems.exports,
  require: name => {assert.equal(name, 'react/jsx-runtime'); return require(name);},
  View: 'View', ScrollView: 'ScrollView', MediaImage: 'MediaImage', EmptyWorks: 'EmptyWorks',
  DEFAULT_WORK_COVER: 'default.jpg', openDetail() {}, workDisplay: display.exports.workDisplay,
});
for (const position of [0, 1, 2]) {
  test(`首页作品名称位置${position}保留原版叠加、隐藏及横向间距差异`, () => {
    for (const horizontal of [false, true]) {
      const home = {id: 'test', showWorkNames: true, workDisplay: {opusShowPosition: position}, works: [{id: 'work', name: '作品', cover: 'cover.jpg'}]};
      const tree = workItems.exports.WorkItems({home, horizontal});
      const expectedOverlay = position === 1 || (position === 2 && !horizontal);
      assert.equal(elements(tree, `work-item${expectedOverlay ? ' top-title' : ''}`).length, 1);
      assert.equal(elements(tree, 'name').length, position === 2 ? 0 : 1);
    }
  });
}
test('旧主页名称开关继续决定默认显示和隐藏', () => {
  for (const showWorkNames of [true, false]) {
    const home = {id: 'old', showWorkNames, works: [{id: 'work', name: '作品', cover: 'cover.jpg'}]};
    assert.equal(elements(workItems.exports.WorkItems({home}), 'name').length, showWorkNames ? 1 : 0);
  }
});
test('初见横向列表沿用原版十字符截断，其余列表保留完整名称', () => {
  const name = '一二三四五六七八九十十一';
  const home = {id: 'test', showWorkNames: true, works: [{id: 'work', name, cover: 'cover.jpg'}]};
  for (const horizontal of [true, false]) {
    const tree = workItems.exports.WorkItems({home, horizontal});
    assert.equal(elements(tree, 'name')[0].props.children, horizontal ? '一二三四五六七八九十...' : name);
  }
});

test('作品管理长按与三点打开同一菜单，复用分享、编辑、置顶和删除行为', async () => {
  const state = [], requests = [], routes = [];
  let cursor = 0, share, confirm = false, refreshed = 0;
  const work = {id: 'work-1', name: '作品', cover: 'work.jpg', accessPasswordEnabled: true};
  const account = {published: true, home: {id: 'owner', name: '主页', works: [work], categories: [], covers: []}};
  const taro = {
    getWindowInfo: () => ({windowWidth: 375}), getStorageSync: () => true,
    navigateTo: async ({url}) => {routes.push(url);}, showModal: async () => ({confirm}), showToast: async () => {},
  };
  const imports = {
    'react': {useEffect() {}, useRef: value => ({current: value}), useState: initial => {
      const index = cursor++;
      if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial;
      return [state[index], value => {state[index] = value;}];
    }},
    'react/jsx-runtime': require('react/jsx-runtime'),
    '@tarojs/components': {Button: 'Button', Image: 'Image', Input: 'Input', ScrollView: 'ScrollView', View: 'View'},
    '@tarojs/taro': {__esModule: true, default: taro, usePullDownRefresh() {}, useShareAppMessage: fn => {share = fn;}},
    '../services/api': {api: async (...args) => {requests.push(args);}, session: () => ({token: 'token', homeId: 'owner'})},
    '../services/profile': {profileFailure: error => {throw error;}},
    '../../services/profile': {useAccount: () => ({account, retry: () => {refreshed++;}})},
    '../../components/home': {MediaImage: 'MediaImage'},
    '../../domain/work-order': {orderedWorks: values => values},
    './WorkHeader': {default: 'WorkHeader', workHeaderMetrics: () => ({status: 20, menu: {top: 24, height: 32}})},
  };
  function run(file) {
    const exports = {};
    vm.runInNewContext(compile(file), {exports, require: name => imports[name] || {}});
    return exports;
  }
  const actions = imports['../../components/WorkActions'] = run('src/components/WorkActions.tsx');
  const Management = run('src/packages/works/manage.tsx').default;
  function render() {cursor = 0; return Management();}
  function menu() {
    const overlay = elements(render(), 'work-do')[0];
    const component = overlay.props.children[1];
    return {overlay, items: elements(actions.default(component.props), 'do-item')};
  }
  elements(render(), 'dots')[0].props.onClick();
  const first = menu();
  first.overlay.props.children[0].props.onClick();
  elements(render(), 'work-item')[0].props.onLongPress();
  const {items} = menu();
  assert.deepEqual(items.map(item => item.props.children), first.items.map(item => item.props.children));
  assert.deepEqual(items.map(item => item.props.children), ['分享作品', '编辑作品', '置顶作品', '删除作品']);
  assert.equal(items[0].props.openType, 'share');
  const shared = share({target: {dataset: {id: work.id}}});
  assert.equal(shared.path, '/packages/works/detail?home=owner&id=work-1&isShare=1');
  assert.equal(shared.imageUrl, undefined);
  items[1].props.onClick();
  assert.deepEqual(routes, ['/packages/works/create?id=work-1']);
  items[2].props.onClick();
  await new Promise(setImmediate);
  assert.equal(JSON.stringify(requests[0]), JSON.stringify(['/v1/me/works/work-1', 'PATCH', {pinned: true}]));
  elements(render(), 'work-item')[0].props.onLongPress();
  menu().items[3].props.onClick();
  await new Promise(setImmediate);
  assert.equal(requests.length, 1);
  confirm = true;
  elements(render(), 'work-item')[0].props.onLongPress();
  menu().items[3].props.onClick();
  await new Promise(setImmediate);
  assert.deepEqual(requests[1], ['/v1/me/works/work-1', 'DELETE']);
  assert.equal(refreshed, 2);
});
