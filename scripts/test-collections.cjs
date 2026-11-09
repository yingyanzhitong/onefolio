const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const context = {exports: {}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/domain/collections.ts", "utf8"), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, context);
const {homeCollection} = context.exports;
const plain = value => JSON.parse(JSON.stringify(value));

test("默认与额外作品菜单按作品集筛选作品和分类", () => {
  const home = {menus: [{kind: "works", fixed: true, collectionId: "default"}],
    works: [{id: "legacy"}, {id: "main", collectionId: "default"}, {id: "extra", collectionId: "extra"}],
    categories: [{id: "legacy-category"}, {id: "extra-category", collectionId: "extra"}]};
  assert.deepEqual(plain(homeCollection(home).works.map(item => item.id)), ["legacy", "main"]);
  assert.deepEqual(plain(homeCollection(home, "extra").works.map(item => item.id)), ["extra"]);
  assert.deepEqual(plain(homeCollection(home, "extra").categories.map(item => item.id)), ["extra-category"]);
  assert.equal(home.works.length, 3);
});
test("没有作品集元数据的旧主页保留全部内容，无效作品集返回空列表", () => {
  const home = {works: [{id: "legacy"}], categories: [{id: "legacy-category"}]};
  assert.equal(homeCollection(home), home);
  assert.deepEqual(plain(homeCollection(home, "missing").works), []);
});
