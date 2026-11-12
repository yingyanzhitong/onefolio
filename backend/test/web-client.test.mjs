import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import vm from "node:vm";
import ts from "typescript";

const types = {};
vm.runInNewContext(ts.transpileModule(await readFile(new URL("../src/types.ts", import.meta.url), "utf8"), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
}).outputText, {exports: types});
const {ApiError} = types;

const token = "a".repeat(64);
const sha = async value => createHash("sha256").update(value).digest("hex");
const tokenHash = await sha(token);
const exports = {};
vm.runInNewContext(ts.transpileModule(await readFile(new URL("../src/index.ts", import.meta.url), "utf8"), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
}).outputText, {
  exports, Response, URL, Headers, console,
  require(name) {
    if (name === "./types") return {ApiError};
    if (name === "./crypto") return {sha};
    if (name === "./auth-store") return {authenticateSession: async (_db, hash) => hash === tokenHash ? {id: "fixture"} : null};
    if (name === "./portfolio-store") return {loadPortfolio: async () => ({id: "fixture", home_json: "{}"})};
    if (name === "./membership") return {membershipHome: () => ({id: "fixture"})};
    if (name === "./payment-entitlements") return {refreshPaymentEntitlements: async () => undefined};
    if (name === "./observation") return {observe() {}};
    return {};
  },
});
const env = {
  APP_ENV: "test",
  DB: {transaction: async (callback, options) => {
    assert.equal(options.readOnly, true);
    return callback({});
  }},
};
const request = (configuration, authorization = `Bearer ${token}`) => exports.default.fetch(
  new Request("https://api.example.com/v1/me/web-client", {headers: {authorization}}),
  {...env, ...configuration},
);

test("Web端配置接口读取后端配置，未配置时返回当前CloudBase入口", async () => {
  for (const url of [undefined, "https://configured-web.example.com/console/"]) {
    const response = await request({WEB_APP_URL: url});
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {url: url || "https://live-raven-d3g1uj3v29f48b29d-1319909213.ap-shanghai.app.tcloudbase.com/"});
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
});

test("Web端配置接口沿用登录鉴权，匿名或过期会话返回401", async () => {
  for (const authorization of ["", `Bearer ${"b".repeat(64)}`]) {
    const response = await request({}, authorization);
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.code, "UNAUTHORIZED");
  }
});
