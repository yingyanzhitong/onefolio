const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const test = require("node:test");
const assert = require("node:assert/strict");
const flush = () => new Promise(setImmediate);

function refreshHook() {
  let cursor = 0, token = "account-a", now = Date.now(), shown;
  const slots = [], dependencies = [], effects = [], cleanups = [];
  const revisions = new Map();
  const react = {
    useRef(initial) {
      const index = cursor++;
      return slots[index] ||= {current: initial};
    },
    useEffect(effect, next) {
      const index = cursor++;
      if (!dependencies[index] || next.some((value, i) => value !== dependencies[index][i])) {
        dependencies[index] = next;
        effects.push(() => {cleanups[index]?.(); cleanups[index] = effect();});
      }
    },
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/services/use-refresh-on-show.ts", "utf8"), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020},
  }).outputText, {
    exports,
    Date: class extends Date {static now() {return now;}},
    require(name) {
      if (name === "react") return react;
      if (name === "@tarojs/taro") return {useDidShow: callback => {shown = callback;}};
      if (name === "./api") return {
        session: () => token ? {token} : null,
        dataRevision: (...resources) => resources.map(resource => revisions.get(resource) || 0).join(","),
      };
      throw Error(name);
    },
  });
  return {
    render(resources, load, enabled = true, key = "") {
      cursor = 0;
      exports.useRefreshOnShow(resources, load, enabled, key);
      effects.splice(0).forEach(effect => effect());
    },
    show: () => shown(),
    mutate: resource => revisions.set(resource, (revisions.get(resource) || 0) + 1),
    switchAccount: value => {token = value;},
    advance: milliseconds => {now += milliseconds;},
    unmount: () => cleanups.forEach(cleanup => cleanup?.()),
  };
}

test("首次挂载和onShow只加载一次，普通返回不重复加载", async () => {
  const page = refreshHook();
  let loads = 0, resolve;
  const load = () => {loads++; return new Promise(done => {resolve = done;});};
  page.render(["works"], load); page.show(); await flush();
  assert.equal(loads, 1);
  page.show(); await flush(); assert.equal(loads, 1);
  resolve(); await flush();
  page.render(["works"], load); page.show(); await flush();
  assert.equal(loads, 1);
});

test("仅相关数据变化后刷新，账号切换和校验到期也重新加载", async () => {
  const page = refreshHook(); let loads = 0;
  const load = async () => {loads++;};
  page.render(["works", "categories"], load); page.show(); await flush();
  page.mutate("likes"); page.show(); await flush(); assert.equal(loads, 1);
  page.mutate("works"); page.show(); await flush(); assert.equal(loads, 2);
  page.mutate("categories"); page.show(); await flush(); assert.equal(loads, 3);
  page.switchAccount("account-b"); page.show(); await flush(); assert.equal(loads, 4);
  page.advance(59999); page.show(); await flush(); assert.equal(loads, 4);
  page.advance(1); page.show(); await flush(); assert.equal(loads, 5);
});

test("未激活的档期页不请求，切换到档期页或更换主页时加载一次", async () => {
  const page = refreshHook(); let loads = 0;
  const load = async () => {loads++;};
  page.render(["schedules"], load, false, "a"); page.show(); await flush();
  assert.equal(loads, 0);
  page.render(["schedules"], load, true, "a"); page.show(); await flush();
  assert.equal(loads, 1);
  page.render(["schedules"], load, false, "a");
  page.render(["schedules"], load, true, "a"); await flush(); assert.equal(loads, 1);
  page.render(["schedules"], load, true, "b"); await flush(); assert.equal(loads, 2);
});

test("失败后可再次进入重试，卸载前排队的请求不再发送", async () => {
  const page = refreshHook(); let loads = 0;
  const load = async () => {loads++; throw Error("暂时不可用");};
  page.render(["works"], load); await flush(); assert.equal(loads, 1);
  page.show(); await flush(); assert.equal(loads, 2);
  page.mutate("works"); page.show(); page.unmount(); await flush();
  assert.equal(loads, 2);
});

test("加载前资源变化时丢弃旧任务，使用最新页面参数", async () => {
  const page = refreshHook(), loaded = [];
  page.render(["likes"], async () => loaded.push("old"), true, "old");
  page.render(["likes"], async () => loaded.push("new"), true, "new");
  await flush(); assert.deepEqual(loaded, ["new"]);
});

test("套餐列表进入详情再返回保留已加载的第二页，保存后才重读第一页", async () => {
  let cursor = 0, shown, reachBottom, revision = 0;
  const slots = [], dependencies = [], effects = [], requests = [];
  const react = {
    createElement: (type, props, ...children) => ({type, props: {...props, children}}),
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === "function" ? initial() : initial;
      return [slots[index], value => {slots[index] = typeof value === "function" ? value(slots[index]) : value;}];
    },
    useRef(initial) {const index = cursor++; return slots[index] ||= {current: initial};},
    useEffect(effect, next) {
      const index = cursor++;
      if (!dependencies[index] || next.some((value, i) => value !== dependencies[index][i])) {
        dependencies[index] = next; effects.push(effect);
      }
    },
  };
  const navigation = {
    default: {},
    useDidShow: callback => {shown = callback;},
    useReachBottom: callback => {reachBottom = callback;},
    useShareAppMessage() {},
  };
  const api = {session: () => ({token: "account-a"}), dataRevision: () => String(revision)};
  const compile = file => ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React},
  }).outputText;
  const hook = {};
  vm.runInNewContext(compile("src/services/use-refresh-on-show.ts"), {
    exports: hook, require: name => name === "react" ? react : name === "./api" ? api : navigation,
  });
  const page = {};
  vm.runInNewContext(compile("src/packages/services/index.tsx"), {
    exports: page, React: react,
    require(name) {
      if (name === "react") return react;
      if (name === "@tarojs/taro") return navigation;
      if (name.endsWith("/api")) return api;
      if (name.endsWith("/use-refresh-on-show")) return hook;
      if (name.endsWith("/profile")) return {useAccount: () => ({account: {home: {id: "a"}}, retry() {}})};
      if (name.endsWith("/navigation")) return {navigationMenus: () => []};
      if (name.endsWith("/service-packages")) return {
        getServices: async number => {
          requests.push(number);
          return {items: [{id: `service-${number}`}], total: 3, sort: 0};
        },
      };
      if (name === "@tarojs/components") return Object.fromEntries(["View", "ScrollView", "Image", "Input", "Label"].map(value => [value, value]));
      if (name === "./ServiceRows") return {default: "ServiceRows"};
      return {default: "PageState"};
    },
  });
  function render() {cursor = 0; const tree = page.default(); effects.splice(0).forEach(effect => effect()); return tree;}
  function rows(node) {
    if (Array.isArray(node)) return node.flatMap(rows);
    if (!node?.props) return [];
    return node.type === "ServiceRows" ? Array.from(node.props.items, item => item.id) : rows(node.props.children);
  }
  render(); shown(); await flush();
  render(); reachBottom(); await flush();
  assert.deepEqual(rows(render()), ["service-1", "service-2"]);
  shown(); await flush();
  assert.deepEqual(requests, [1, 2]);
  assert.deepEqual(rows(render()), ["service-1", "service-2"]);
  revision++; shown(); await flush();
  assert.deepEqual(requests, [1, 2, 1]);
  assert.deepEqual(rows(render()), ["service-1"]);
});
