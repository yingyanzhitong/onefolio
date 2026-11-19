const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");

function fixture(initialIdentity = null) {
  let cursor, identity = initialIdentity, onShow, refresh, following = false, confirm = false;
  const hooks = [], paths = [], writes = [];
  const exports = {};
  const imports = {
    react: {
      createContext() {},
      useState(initial) {
        const i = cursor++;
        if (!(i in hooks)) hooks[i] = typeof initial === "function" ? initial() : initial;
        return [hooks[i], value => {hooks[i] = value;}];
      },
      useRef(value) {
        const i = cursor++;
        return hooks[i] ??= {current: value};
      },
    },
    "@tarojs/taro": {
      useDidShow: callback => {onShow = callback;},
      default: {
        navigateTo: async ({url}) => {paths.push(url);},
        showModal: async () => ({confirm}),
        showToast: async () => {},
      },
    },
    "../../services/api": {API_BASE_URL: "https://test.example", session: () => identity},
    "../../services/follows": {
      getFollowState: async () => ({following}),
      changeFollow: async (homeId, value) => {
        writes.push([homeId, value]);
        following = value;
        return {following};
      },
    },
    "../../services/profile": {profileFailure: error => {throw error;}},
    "../../services/use-refresh-on-show": {useRefreshOnShow: (_resources, callback, enabled) => {refresh = enabled ? callback : undefined;}},
  };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/components/home/follow-action.ts", "utf8"), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020},
  }).outputText, {exports, require: path => imports[path]});
  return {
    paths, writes,
    render(homeId = "photographer", preview = false) {cursor = 0; return exports.usePortfolioFollow(homeId, preview);},
    show: () => onShow(),
    refresh: () => refresh?.(),
    login: value => {identity = value;},
    confirm: () => {confirm = true;},
  };
}

const flush = () => new Promise(setImmediate);

test("访客登录返回后继续关注，取消登录不写入", async () => {
  const f = fixture();
  f.render().toggle();
  assert.deepEqual(f.paths, ["/packages/visitor/login?intent=follow"]);
  f.show();
  assert.deepEqual(f.writes, []);
  f.render().toggle();
  f.login({token: "me", homeId: "me"});
  f.show();
  await flush();
  assert.deepEqual(f.writes, [["photographer", true]]);
  assert.equal(f.render().following, true);
  f.show();
  assert.equal(f.writes.length, 1);
});

test("关注按钮区分本人、预览和已关注，取消关注需确认", async () => {
  const f = fixture({token: "me", homeId: "other-workspace", actorHomeId: "me"});
  assert.equal(f.render("me"), null);
  assert.equal(f.render("photographer", true), null);
  f.render();
  await f.refresh();
  f.render().toggle();
  await flush();
  f.render().toggle();
  await flush();
  assert.deepEqual(f.writes, [["photographer", true]]);
  f.confirm();
  f.render().toggle();
  await flush();
  assert.deepEqual(f.writes, [["photographer", true], ["photographer", false]]);
  assert.equal(f.render().following, false);
});
