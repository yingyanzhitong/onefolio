import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import ts from "typescript";

async function compile(file, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(await readFile(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
  }).outputText, {exports, require: name => dependencies[name]});
  return exports;
}
const types = await compile("../src/types.ts");
const {adminAccounts} = await compile("../src/admin-accounts.ts", {"./types": types});
const actor = {id: "admin", role: "admin", status: "active", auth_version: 1};

test("账号搜索采用参数绑定，数量与分页共享过滤条件，返回结果隐藏手机号", async () => {
  const calls = [];
  const row = {...actor, name:"Studio", phone:"13800138000", plan:"basic", member_status:0};
  const db = {query: async (sql, params) => {
    calls.push({sql, params});
    if (sql.includes("WHERE t.id=$1")) return {results: [actor]};
    if (sql.startsWith("SELECT COUNT")) return {results: [{total:42}]};
    return {results: [row]};
  }};
  const keyword = "%_ ' OR 1=1 --";
  const result = await adminAccounts({DB:{transaction: async (callback, options) => {
    assert.equal(options.readOnly, true); assert.equal(options.repeatableRead, true);
    return callback(db);
  }}}, actor, new URL(`https://api.example.com/v1/admin/accounts?page=3&keyword=${encodeURIComponent(keyword)}`));
  assert.equal(calls.length, 3);
  assert.equal(calls[1].params[0], keyword);
  assert.deepEqual(Array.from(calls[2].params), [keyword,20,40]);
  const source = sql => sql.slice(sql.indexOf("FROM tenants")).split("ORDER BY")[0].trim();
  assert.equal(source(calls[1].sql), source(calls[2].sql));
  assert(!calls[2].sql.includes(keyword));
  assert.equal(result.page, 3); assert.equal(result.total, 42);
  assert(!("phone" in result.items[0]));
});

test("搜索继续校验管理员权限及输入长度，非法输入不会查询数据库", async () => {
  const env = {DB:{transaction: async () => {throw Error("不应查询数据库");}}};
  await assert.rejects(adminAccounts(env, {...actor, role:"user"}, new URL("https://api.example.com/?keyword=a")), error => error.status === 403);
  await assert.rejects(adminAccounts(env, actor, new URL(`https://api.example.com/?keyword=${"a".repeat(101)}`)), error => error.status === 400);
});
