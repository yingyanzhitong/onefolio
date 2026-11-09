const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
const flush = () => new Promise(resolve => setImmediate(resolve));
function harness() {
  const states = [],
    refs = [],
    calls = [],
    effects = [],
    failures = [];
  let stateIndex = 0,
    refIndex = 0,
    cleanup,
    started = false;
  const react = {
    useState(initial) {
      const index = stateIndex++;
      if (!(index in states)) states[index] = initial;
      return [states[index], value => {
        states[index] = typeof value === 'function' ? value(states[index]) : value;
      }];
    },
    useRef(initial) {
      const index = refIndex++;
      return refs[index] ||= {
        current: initial
      };
    },
    useEffect(effect) {
      if (!started) effects.push(effect);
    }
  };
  const requests = {
    getExampleCategories: async () => [{
      id: 'a',
      name: 'A'
    }, {
      id: 'b',
      name: 'B'
    }],
    getExamples(category, page) {
      return new Promise((resolve, reject) => calls.push({
        category,
        page,
        resolve,
        reject
      }));
    },
    exampleImage: value => value
  };
  const taro = {
    useShareAppMessage() {},
    useShareTimeline() {},
    default: {
      showLoading: async () => {},
      hideLoading: async () => {},
      navigateTo: async () => {}
    }
  };
  const jsx = {
    jsx: (type, props) => ({
      type,
      props
    }),
    jsxs: (type, props) => ({
      type,
      props
    })
  };
  const module = {
    exports: {}
  };
  const source = ts.transpileModule(fs.readFileSync('src/packages/examples/index.tsx', 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: false
    }
  }).outputText;
  vm.runInNewContext(source, {
    module,
    exports: module.exports,
    Infinity,
    require(name) {
      if (name === 'react') return react;
      if (name === 'react/jsx-runtime') return jsx;
      if (name === '@tarojs/components') return {
        Image: 'image',
        ScrollView: 'scroll-view',
        View: 'view'
      };
      if (name === '@tarojs/taro') return taro;
      if (name.endsWith('services/examples')) return requests;
      if (name.endsWith('config/brand')) return {APP_NAME: '片刻留光'};
      if (name.endsWith('services/profile')) return {
        profileFailure: error => failures.push(error.message)
      };
      if (name.endsWith('.scss')) return {};
      throw Error(name);
    }
  });
  function render() {
    stateIndex = 0;
    refIndex = 0;
    const tree = module.exports.default();
    if (!started) {
      started = true;
      for (const effect of effects) cleanup = effect();
    }
    return tree;
  }
  function find(tree, className) {
    if (!tree || typeof tree !== 'object') return null;
    if (tree.props?.className?.split(' ').includes(className)) return tree;
    const children = tree.props?.children;
    for (const child of [children].flat(Infinity)) {
      const value = find(child, className);
      if (value) return value;
    }
    return null;
  }
  return {
    states,
    calls,
    failures,
    render,
    find,
    unmount: () => cleanup?.()
  };
}
const item = id => ({
  id,
  homeId: id,
  homeName: id,
  imageUrl: '',
  synopsis: ''
});
test('较早分类响应迟到时，保留最新分类及结果', async () => {
  const h = harness();
  h.render();
  h.calls[0].resolve({
    items: [item('first')],
    total: 1
  });
  await flush();
  let tree = h.render(),
    left = h.find(tree, 'left-c');
  left.props.children[1][0].props.onClick();
  tree = h.render();
  h.find(tree, 'left-c').props.children[1][1].props.onClick();
  h.calls[2].resolve({
    items: [item('b')],
    total: 1
  });
  await flush();
  h.calls[1].resolve({
    items: [item('a')],
    total: 1
  });
  await flush();
  assert.equal(h.states[1], 'b');
  assert.equal(h.states[2][0].id, 'b');
});
test('分类失败后触底从第一页替换，重复触底只发一个请求', async () => {
  const h = harness();
  h.render();
  h.calls[0].resolve({
    items: [item('old')],
    total: 1
  });
  await flush();
  h.find(h.render(), 'left-c').props.children[1][0].props.onClick();
  h.calls[1].reject(Error('预期网络失败'));
  await flush();
  let content = h.find(h.render(), 'content');
  content.props.onScrollToLower();
  content.props.onScrollToLower();
  assert.equal(h.calls.length, 3);
  assert.equal(h.calls[2].page, 1);
  assert.equal(h.calls[2].category, 'a');
  h.calls[2].resolve({
    items: [item('new')],
    total: 1
  });
  await flush();
  assert.equal(h.states[2].length, 1);
  assert.equal(h.states[2][0].id, 'new');
  assert.equal(h.failures.length, 1);
});
test('离开页面后迟到列表响应不再修改页面状态', async () => {
  const h = harness();
  h.render();
  h.unmount();
  h.calls[0].resolve({
    items: [item('late')],
    total: 1
  });
  await flush();
  assert.equal(h.states[2].length, 0);
});
