const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
function service() {
  const storage = new Map(), requests = [], exports = {};
  const taro = {getStorageSync: key => storage.get(key), setStorageSync: (key, value) => storage.set(key, value)};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/services/visitors.ts", "utf8"), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, {
    exports,
    require: name => {
      if (name === "@tarojs/taro") return {default: taro};
      if (name === "./api") return {api: (...args) => {requests.push(args); return Promise.resolve({});}};
      throw new Error(`Unexpected dependency ${name}`);
    },
  });
  return {storage, requests, api: exports};
}
test("浏览统计沿用匿名标识，不发送微信个人资料或管理会话", async () => {
  const s = service();
  await s.api.trackHomeVisit("studio-a"); await s.api.trackHomeVisit("studio-a");
  const [first, second] = s.requests;
  assert.equal(first[0], "/v1/public/homes/studio-a/visits"); assert.equal(first[1], "POST"); assert.equal(first[3], false);
  assert.match(first[2].visitorId, /^[a-f0-9]{64}$/);
  assert.equal(first[2].visitorId, second[2].visitorId);
  assert.deepEqual(Object.keys(first[2]).sort(), ["requestKey", "visitorId"]);
  assert.match(first[2].requestKey, /^[a-zA-Z0-9_-]{16,100}$/);
  await s.api.getVisitors(2); assert.equal(s.requests[2][0], "/v1/me/visitors?page=2&pageSize=10");
});
const record = id => ({id});
const plain = value => JSON.parse(JSON.stringify(value));
test("同一天跨页合并日期标题，保留下一天分组，不修改已显示数据", () => {
  const s = service();
  const old = [{dateTime: "2026-11-03", visitorRecordInfos: [record("1"), record("2")]}];
  const next = [{dateTime: "2026-11-03", visitorRecordInfos: [record("3")]}, {dateTime: "2026-11-02", visitorRecordInfos: [record("4")]}];
  const result = plain(s.api.mergeVisitorGroups(old, next));
  assert.equal(result.length, 2); assert.deepEqual(result[0].visitorRecordInfos.map(r => r.id), ["1", "2", "3"]);
  assert.equal(result[1].dateTime, "2026-11-02"); assert.equal(old[0].visitorRecordInfos.length, 2);
});
test("翻页期间新记录导致页边界重复时，列表不重复访客记录", () => {
  const s = service();
  const groups = [{dateTime: "2026-11-03", visitorRecordInfos: [record("1"), record("2")]}];
  const result = plain(s.api.mergeVisitorGroups(groups, [{dateTime: "2026-11-03", visitorRecordInfos: [record("2"), record("3")]}]));
  assert.deepEqual(result[0].visitorRecordInfos.map(r => r.id), ["1", "2", "3"]);
});
