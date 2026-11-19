const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const test = require('node:test');
const assert = require('node:assert/strict');

function originalScroll() {
  const file = '.reference-home-weapp/pages/tab-page/pageIndex.js';
  const parsed = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  let handler;
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === 'q') handler = node.getText(parsed);
    ts.forEachChild(node, visit);
  }
  visit(parsed);
  assert(handler?.includes('scrollTop') === false && handler?.includes('j - e > 10'));
  const context = vm.createContext({});
  vm.runInContext(`let j=0; const x={value:false}; ${handler}; globalThis.scroll=q; globalThis.read=()=>({collapsed:x.value,last:j});`, context);
  return context;
}

function migratedScroll() {
  let handler;
  let collapsed = false;
  const refs = [];
  const imports = {
    '@tarojs/taro': {usePageScroll: callback => {handler = callback;}, useRouter: () => ({params: {}}), useAddToFavorites() {}, useDidShow() {}, useReady() {}, useShareAppMessage() {}, useShareTimeline() {}},
    '@tarojs/components': {},
    react: {useState: initial => [initial, value => {collapsed = value;}], useRef: value => {const ref = {current: value}; refs.push(ref); return ref;}, useEffect() {}},
    'react/jsx-runtime': {jsx: (type, props) => ({type, props}), jsxs: (type, props) => ({type, props})},
    '../../services/home': {useHome: () => ({home: null}), isTemplateId: () => false, readTemplate: () => 9},
    '../../components/home/follow-action': {usePortfolioFollow: () => null},
    '../../domain/visitor-route': {visitorHomeId: () => 'qa-home'},
  };
  const exports = {};
  const current = fs.readFileSync('src/pages/portfolio/Portfolio.tsx', 'utf8');
  const code = process.env.HOME_SCROLL_BEFORE_FIX === '1' ? current.replace('    else return;\n', '') : current;
  const compiled = ts.transpileModule(code, {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(compiled, {exports, require: name => imports[name] || {}});
  exports.default();
  assert.equal(typeof handler, 'function');
  return {scroll: value => handler({scrollTop: value}), read: () => ({collapsed, last: refs[0].current})};
}

for (const [name, values] of [
  ['小幅滚动累计超过阈值再更新基准', [0, 4, 8, 12, 16, 11, 7, 1, 0]],
  ['上下滚动和边界10px与原版一致', [0, 10, 11, 21, 22, 12, 11, 1, 0, -1, 12]],
]) {
  test(name, () => {
    const source = originalScroll(), target = migratedScroll();
    for (const value of values) {
      source.scroll(value);
      target.scroll(value);
      assert.deepEqual(target.read(), JSON.parse(JSON.stringify(source.read())), `scrollTop=${value}`);
    }
  });
}
