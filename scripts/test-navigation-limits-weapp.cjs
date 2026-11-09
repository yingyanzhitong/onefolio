const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";

(async () => {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const before = await mp.evaluate(() => wx.getStorageSync("yingji.session") || null);
  const credentials = JSON.parse(await fs.readFile("backend/.tmp/navigation-qa-access.json", "utf8"));
  let sessions = {};
  try {sessions = JSON.parse(await fs.readFile("backend/.tmp/navigation-qa-sessions.json", "utf8"));}
  catch (failure) {if (failure.code !== "ENOENT") throw failure;}
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, formalCardSent: false, steps: [], screenshots: [], passed: false};
  async function route(path, query = {}) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === path && Object.entries(query).every(([key, value]) => page.query[key] === value)) return page;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Route did not open: ${path}`);
  }
  async function login(kind) {
    if (sessions[kind]) await mp.evaluate(value => {wx.setStorageSync("yingji.session", value); return true;}, sessions[kind]);
    else {
      await mp.evaluate(() => {wx.removeStorageSync("yingji.session"); return true;});
      const page = await mp.reLaunch("/packages/account/debug");
      await page.waitFor(".workspace-input");
      await (await page.$(".workspace-input")).input(credentials[kind].code);
      await (await page.$(".nut-button")).tap();
      await page.waitFor(".logout-link");
      sessions[kind] = await mp.evaluate(() => wx.getStorageSync("yingji.session"));
      await fs.writeFile("backend/.tmp/navigation-qa-sessions.json", JSON.stringify(sessions), {mode: 0o600});
      await fs.chmod("backend/.tmp/navigation-qa-sessions.json", 0o600);
      result.steps.push({action: "local-owner-code-login", homeId: sessions[kind].homeId, passed: true});
    }
    assert.equal(sessions[kind].homeId, credentials[kind].homeId);
    let page = await mp.reLaunch("/pages/home-manage/index");
    await page.waitFor(".horitical-item"); await (await page.$$(".horitical-item"))[2].tap();
    page = await route("pages/navigation/index"); await page.waitFor(".navigator-item");
    return page;
  }
  async function menus() {
    return mp.evaluate(() => new Promise(resolve => {
      const current = wx.getStorageSync("yingji.session");
      wx.request({url: "http://127.0.0.1:8787/v1/me/navigation", header: {Authorization: `Bearer ${current?.token}`},
        success: response => resolve(response.data), fail: () => resolve(null)});
    }));
  }
  async function shot(name) {
    const file = `${directory}/navigation-edge-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
  }
  try {
    let page = await login("basic");
    const basic = await menus();
    assert.equal(basic.items.find(item => item.kind === "services").enabled, false);
    await (await page.$("#navigation-menu-services .navigator-item-icon")).tap(); await page.waitFor(200);
    await shot("basic-member-modal");
    const signal = "backend/.tmp/navigation-basic-cancel.done";
    await fs.rm(signal, {force: true});
    console.log(JSON.stringify({nativeActionRequested: "cancel-membership-modal", signalAfterComputerUse: signal}));
    let cancelled = false;
    for (let attempt = 0; attempt < 360; attempt++) {
      try {await fs.access(signal); cancelled = true; break;}
      catch (failure) {if (failure.code !== "ENOENT") throw failure;}
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    assert(cancelled, "Membership modal was not cancelled");
    assert.equal((await menus()).version, basic.version);
    result.steps.push({action: "basic-service-menu-gate", modalCancelled: true, versionUnchanged: true, passed: true});
    page = await login("limit");
    const limit = await menus();
    assert.equal(limit.items.filter(item => item.enabled).length, 5);
    await (await page.$("#navigation-menu-extra-3 .navigator-item-icon")).tap(); await page.waitFor(200);
    await shot("five-menu-limit");
    assert.equal((await menus()).version, limit.version);
    assert.equal((await menus()).items.find(item => item.id === "extra-3").enabled, false);
    result.steps.push({action: "sixth-enabled-menu-rejected", enabledCount: 5, versionUnchanged: true, passed: true});
    await page.waitFor(1800);
    await (await page.$(".navigation-extra .horitical-item")).tap();
    page = await route("pages/multiple-work-menus/index"); await page.waitFor(".add-btn");
    assert.equal((await page.$$(".item.border")).length, 3);
    await shot("three-work-menus");
    result.steps.push({action: "multiple-menus-list", customWorksMenus: 3, passed: true});
    page = await mp.reLaunch(`/pages/portfolio/index?home=${credentials.limit.homeId}&isShare=1`);
    await page.waitFor(".classify-item"); await page.waitFor(500);
    const homeCategories = await Promise.all((await page.$$(".classify-item .name")).map(item => item.text()));
    assert.deepEqual(homeCategories, ["默认分类"]);
    const nav = await page.$$(".site-nav .nav-item");
    let extra;
    for (const item of nav) if ((await item.text()) === "客片") extra = item;
    assert(extra); await extra.tap();
    page = await route("pages/works/index", {cid: "collection-1"}); await page.waitFor(".work-name"); await page.waitFor(500);
    assert.equal(page.query.cid, "collection-1"); assert.equal(page.query.menu, "extra-1");
    assert.deepEqual(await Promise.all((await page.$$(".work-name")).map(item => item.text())), ["客片作品"]);
    const categories = await Promise.all((await page.$$(".sort-item")).map(item => item.text()));
    assert(categories.includes("客片分类")); assert(!categories.includes("默认分类"));
    const shared = await mp.evaluate(() => getCurrentPages().slice(-1)[0].onShareAppMessage({from: "menu"}));
    assert(shared.path.includes("menu=extra-1") && shared.path.includes("cid=collection-1"));
    await shot("extra-collection");
    result.steps.push({action: "extra-work-collection", workCount: 1, categoriesScoped: true, sharingKeepsCollection: true, passed: true});
    const currentNav = await page.$$(".site-nav .nav-item");
    for (const item of currentNav) if ((await item.text()) === "作品") {await item.tap(); break;}
    page = await route("pages/works/index", {cid: "default"}); await page.waitFor(".work-name"); await page.waitFor(500);
    assert.equal(page.query.cid, "default");
    assert.deepEqual(await Promise.all((await page.$$(".work-name")).map(item => item.text())), ["默认作品"]);
    await shot("default-collection");
    result.steps.push({action: "default-work-collection", extraWorkHidden: true, passed: true});
    result.passed = true;
  } catch (failure) {result.failure = failure.message; process.exitCode = 1;}
  finally {
    await mp.evaluate(value => {if (value) wx.setStorageSync("yingji.session", value); else wx.removeStorageSync("yingji.session"); return true;}, before);
    await mp.reLaunch("/pages/home/index");
    result.previousSessionRestored = true;
    await fs.writeFile(`${directory}/navigation-edge-runtime.json`, JSON.stringify(result, null, 2) + "\n");
    await mp.disconnect();
  }
  console.log(JSON.stringify({passed: result.passed, steps: result.steps.length, screenshots: result.screenshots.length, failure: result.failure || null}));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
