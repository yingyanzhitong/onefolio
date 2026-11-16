const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const tick = () => new Promise((resolve) => setImmediate(resolve));
function component(file, api, taro, query = {}) {
  const slots = [];
  let cursor = 0,
    load,
    show;
  const react = {
    useEffect: () => {},
    createElement: (type, props, ...children) => ({
      type,
      props: { ...props, children },
    }),
    useState: (initial) => {
      const id = cursor++;
      if (!(id in slots)) slots[id] = initial;
      return [
        slots[id],
        (value) => {
          slots[id] = typeof value === "function" ? value(slots[id]) : value;
        },
      ];
    },
    useRef: (initial) => {
      const id = cursor++;
      return (slots[id] ||= { current: initial });
    },
  };
  const navigation = {
    default: taro,
    useLoad: (fn) => {
      load = fn;
    },
    useDidShow: (fn) => {
      show = fn;
    },
    useReachBottom: () => {},
    useShareAppMessage: () => {},
  };
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.React,
      esModuleInterop: true,
    },
  }).outputText;
  vm.runInNewContext(source, {
    exports,
    React: react,
    Date,
    Math,
    Promise,
    Object,
    setTimeout,
    require: (name) => {
      if (name === "react")
        return { ...react, default: react, __esModule: true };
      if (name === "@tarojs/taro") return { ...navigation, __esModule: true };
      if (name === "@tarojs/components")
        return Object.fromEntries(
          [
            "Button",
            "Image",
            "Input",
            "Text",
            "Textarea",
            "View",
            "Picker",
            "Switch",
          ].map((key) => [key, key]),
        );
      if (name.endsWith("domain/image-url")) return {imageUrl: value => value};
      if (name.endsWith("services/api")) return {session: () => ({token: "account-a"}), ...api};
      if (name.endsWith("services/use-refresh-on-show"))
        return {useRefreshOnShow: (_resources, callback) => {show = callback;}};
      if (name.endsWith("services/profile"))
        return {
          profileFailure: (failure) => taro.errors.push(failure.message),
        };
      if (name === "./model")
        return {
          statusNames: ["", "待上传", "待选片", "待精修", "待下载", "已完成"],
        };
      return {};
    },
  });
  const render = () => {
    cursor = 0;
    return exports.default();
  };
  render();
  return {
    render,
    start: async () => {
      load?.(query);
      show?.();
      await tick();
    },
  };
}
function nodes(tree, predicate) {
  if (!tree || typeof tree !== "object") return [];
  if (Array.isArray(tree))
    return tree.flatMap((item) => nodes(item, predicate));
  return [
    ...(predicate(tree) ? [tree] : []),
    ...nodes(tree.props?.children, predicate),
  ];
}
function button(tree, label) {
  return nodes(
    tree,
    (node) =>
      node.type === "Button" &&
      node.props.children.flat(Infinity).includes(label),
  )[0];
}
function runtime() {
  const storage = new Map();
  return {
    errors: [],
    getStorageSync: (key) => storage.get(key),
    setStorageSync: (key, value) => storage.set(key, structuredClone(value)),
    removeStorageSync: (key) => storage.delete(key),
    showToast: async () => {},
    showModal: async () => ({ confirm: true }),
  };
}
test("电脑端页面保留安装包接口和原下载链接复制功能", async () => {
  const taro = runtime(), requests = [], copied = [];
  taro.setClipboardData = async value => {copied.push(value.data);};
  const installer = "https://downloads.example.com/desktop.dmg";
  const page = component("src/packages/tools/desktop.tsx", {
    api: async path => {requests.push(path); return {version: "0.1.4", items: [{platform: "darwin-aarch64", name: "macOS", url: installer}]};},
  }, taro);
  await page.start();
  assert.deepEqual(requests, ["/v1/me/desktop-downloads"]);
  const download = nodes(page.render(), node => node.type === "Button" && node.props.children.flat(Infinity).join("").includes("复制下载链接"))[0];
  assert(download);
  await download.props.onClick();
  assert.deepEqual(copied, [installer]);
});
test("微信订阅由点击直接触发，接受后才验证微信身份，拒绝不记额度", async () => {
  const taro = runtime(),
    order = [];
  const kind = {
    id: "selection",
    title: "客户选片完成",
    description: "客户完成",
    enabled: false,
    templateId: "actual-template-id",
    credits: 0,
  };
  taro.requestSubscribeMessage = async () => {
    order.push("native");
    return { "actual-template-id": "accept" };
  };
  taro.login = async () => {
    order.push("login");
    return { code: "wechat-code" };
  };
  const api = {
    api: async (path, method, data) => {
      if (path.endsWith("/history")) return { items: [] };
      if (path.endsWith("/authorize")) {
        order.push("authorize");
        assert.equal(data.code, "wechat-code");
        return { accepted: true };
      }
      return { leadMinutes: 1440, items: [kind] };
    },
  };
  const page = component("src/packages/tools/reminders.tsx", api, taro);
  await page.start();
  const promise = button(page.render(), "订阅一次").props.onClick();
  assert.equal(order[0], "native");
  await tick();
  await tick();
  assert.deepEqual(order, ["native", "login", "authorize"]);
  order.length = 0;
  taro.requestSubscribeMessage = async () => {
    order.push("native");
    return { "actual-template-id": "reject" };
  };
  button(page.render(), "订阅一次").props.onClick();
  await tick();
  assert.deepEqual(order, ["native"]);
});
test("客户选片网络重试复用提交编号，正式提交前确认加片金额", async () => {
  const taro = runtime(),
    submits = [];
  const project = {
    id: "1",
    name: "选片项目",
    status: 2,
    originalTotal: 2,
    optionalTotal: 1,
    addPhotoAmount: 25,
    selectedIds: [],
    items: [
      {
        id: "p1",
        name: "01.jpg",
        url: "https://example.com/1.jpg",
        labels: [],
      },
      {
        id: "p2",
        name: "02.jpg",
        url: "https://example.com/2.jpg",
        labels: [],
      },
    ],
    hasMore: false,
    page: 1,
  };
  let confirmations = 0;
  taro.showModal = async (input) => {
    confirmations++;
    assert(input.content.includes("加片金额¥25"));
    return { confirm: true };
  };
  const api = {
    api: async (path, method, data) => {
      if (path.endsWith("/submit")) {
        submits.push(structuredClone(data));
        throw Error("network");
      }
      return project;
    },
    ApiRequestError: class extends Error {},
  };
  const page = component("src/packages/selection/customer.tsx", api, taro, {
    scene: "a".repeat(32),
  });
  await page.start();
  const select = () =>
    nodes(
      page.render(),
      (node) =>
        node.type === "Button" && node.props.children.includes("选择这张"),
    );
  select()[0].props.onClick();
  select()[0].props.onClick();
  button(page.render(), "提交选片结果").props.onClick();
  await tick();
  button(page.render(), "提交选片结果").props.onClick();
  await tick();
  assert.equal(confirmations, 2);
  assert.equal(submits.length, 2);
  assert.equal(submits[0].requestKey, submits[1].requestKey);
  assert.deepEqual(submits[0].selectedIds, ["p1", "p2"]);
  assert.equal(submits[0].acknowledgeExtra, true);
});
test("账号管理只改配额保留会员状态，网络重试复用编号，主动分配套餐才传套餐字段", async () => {
  const taro = runtime(), writes = [];
  const account = {id:"b",name:"测试账号",role:"user",status:"active",plan:"advanced",memberStatus:0,membershipActive:false,expiresAt:null,quotaBytes:40*1024**3,usedBytes:1024,reservedBytes:0,version:8,createdAt:1700000000};
  const page = component("src/packages/tools/accounts.tsx", {
    session: () => ({token:"current"}),
    ApiRequestError: class extends Error {},
    api: async (path, method, data) => {
      if (method === "PATCH") {writes.push(structuredClone(data));throw Error("网络暂时不可用");}
      assert.equal(path,"/v1/admin/accounts?page=1");
      return {items:[account],total:1,page:1,pageSize:20};
    },
  }, taro);
  await page.start();
  button(page.render(),"调整套餐与配额").props.onClick();
  nodes(page.render(), node=>node.type==="Input" && node.props.className==="account-control")[0].props.onInput({detail:{value:"50"}});
  button(page.render(),"保存权益").props.onClick();
  await tick();
  assert.equal(writes[0].quotaBytes,50*1024**3);
  assert.equal(writes[0].expectedVersion,8);
  assert(!("plan" in writes[0]));
  assert(!("expiresAt" in writes[0]));
  button(page.render(),"保存权益").props.onClick();
  await tick();
  assert.equal(writes[0].requestKey,writes[1].requestKey);
  nodes(page.render(),node=>node.type==="Picker")[0].props.onChange({detail:{value:"3"}});
  button(page.render(),"保存权益").props.onClick();
  await tick();
  assert.equal(writes[2].plan,"professional");
  assert.notEqual(writes[2].requestKey,writes[1].requestKey);
});

test("账号搜索从第一页查询，翻页和保存后保留条件，清空恢复全部账号", async () => {
  const taro = runtime(), requests = [];
  const account = {id:"b",name:"摄影账号",role:"user",status:"active",plan:"advanced",memberStatus:2,membershipActive:true,expiresAt:null,quotaBytes:40*1024**3,usedBytes:0,reservedBytes:0,version:1,createdAt:1700000000};
  const page = component("src/packages/tools/accounts.tsx", {
    api: async (path, method) => {
      requests.push({path, method});
      if (method === "PATCH") return {};
      const url = new URL(path, "https://api.example.com");
      return {items:[account], total:41, page:Number(url.searchParams.get("page")), pageSize:20};
    },
  }, taro);
  await page.start();
  nodes(page.render(), node=>node.props.className==="accounts-search-input")[0].props.onInput({detail:{value:"  摄影 A%_  "}});
  button(page.render(), "搜索").props.onClick(); await tick();
  assert.equal(new URL(requests.at(-1).path, "https://api.example.com").searchParams.get("keyword"), "摄影 A%_");
  assert(requests.at(-1).path.includes("page=1"));
  button(page.render(), "下一页").props.onClick(); await tick();
  assert(requests.at(-1).path.includes("page=2"));
  button(page.render(), "调整套餐与配额").props.onClick();
  nodes(page.render(), node=>node.type==="Input" && node.props.className==="account-control")[0].props.onInput({detail:{value:"50"}});
  button(page.render(), "保存权益").props.onClick(); await tick();
  const afterSave = new URL(requests.at(-1).path, "https://api.example.com");
  assert.equal(afterSave.searchParams.get("page"), "2");
  assert.equal(afterSave.searchParams.get("keyword"), "摄影 A%_");
  button(page.render(), "清空").props.onClick(); await tick();
  assert.equal(requests.at(-1).path, "/v1/admin/accounts?page=1");
  assert.equal(nodes(page.render(), node=>node.props.className==="accounts-search-input")[0].props.value, "");
});

test("账号搜索迟到响应不覆盖新结果，切换账号后清除搜索条件", async () => {
  const taro = runtime(), pending = new Map(), paths = [];
  let owner = "a";
  const page = component("src/packages/tools/accounts.tsx", {
    session: () => ({token:owner}),
    api: path => {
      paths.push(path);
      const url = new URL(path, "https://api.example.com"), keyword = url.searchParams.get("keyword");
      if (!keyword) return Promise.resolve({items:[],total:0,page:1,pageSize:20});
      return new Promise(resolve => pending.set(keyword, resolve));
    },
  }, taro);
  await page.start();
  for (const value of ["旧", "新"]) {
    nodes(page.render(), node=>node.props.className==="accounts-search-input")[0].props.onInput({detail:{value}});
    button(page.render(), "搜索").props.onClick();
  }
  pending.get("新")({items:[],total:2,page:1,pageSize:20}); await tick();
  pending.get("旧")({items:[],total:99,page:1,pageSize:20}); await tick();
  const summaries = nodes(page.render(), node=>node.props.className==="accounts-summary").flatMap(node=>node.props.children).join("");
  assert(summaries.includes("匹配 2 个注册账号")); assert(!summaries.includes("99"));
  owner = "b"; await page.start();
  assert.equal(paths.at(-1), "/v1/admin/accounts?page=1");
  assert.equal(nodes(page.render(), node=>node.props.className==="accounts-search-input")[0].props.value, "");
});

test("账号搜索空结果可显示，读取失败重试使用已提交条件", async () => {
  const taro = runtime(), paths = [];
  let fail = true;
  const page = component("src/packages/tools/accounts.tsx", {
    api: async path => {
      paths.push(path);
      if (path.includes("keyword=") && fail) throw Error("读取失败");
      return {items:[],total:0,page:1,pageSize:20};
    },
  }, taro);
  await page.start();
  const input = () => nodes(page.render(), node=>node.props.className==="accounts-search-input")[0];
  input().props.onInput({detail:{value:"已提交"}});
  input().props.onConfirm({detail:{value:"已提交"}}); await tick();
  input().props.onInput({detail:{value:"未提交"}});
  fail = false; button(page.render(), "重新加载").props.onClick(); await tick();
  assert.equal(new URL(paths.at(-1), "https://api.example.com").searchParams.get("keyword"), "已提交");
  assert(nodes(page.render(), node=>node.props.className==="accounts-state" && node.props.children.includes("没有找到匹配的账号")).length);
});
