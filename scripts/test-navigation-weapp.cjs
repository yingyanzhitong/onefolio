const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";

(async () => {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const previous = await mp.evaluate(() => wx.getStorageSync("yingji.session") || null);
  const qa = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-session.json", "utf8"));
  assert.equal(qa.homeId, "qa-profile-20261104");
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, sourceVisualAccepted: false, steps: [], screenshots: [], passed: false};
  let initial;
  async function route(path) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === path) return page;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Route did not open: ${path}`);
  }
  async function menus() {
    return mp.evaluate(() => new Promise(resolve => {
      const current = wx.getStorageSync("yingji.session");
      wx.request({url: "http://127.0.0.1:8787/v1/me/navigation", header: {Authorization: `Bearer ${current?.token}`},
        success: response => resolve(response.data), fail: () => resolve(null)});
    }));
  }
  async function shot(name) {
    const file = `${directory}/navigation-runtime-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
  }
  async function item(page, kind) {
    const data = await menus(), menu = data.items.find(entry => entry.kind === kind);
    return page.$(`#navigation-menu-${menu.id}`);
  }
  async function waitMenu(kind, predicate) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const current = (await menus()).items.find(entry => entry.kind === kind);
      if (predicate(current)) return current;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Menu did not update: ${kind}`);
  }
  try {
    await fs.writeFile("backend/.tmp/navigation-original-session.json", JSON.stringify(previous), {mode: 0o600});
    await fs.chmod("backend/.tmp/navigation-original-session.json", 0o600);
    await mp.evaluate(value => {wx.setStorageSync("yingji.session", value); return true;}, qa);
    initial = await menus();
    assert(Array.isArray(initial.items));
    let page = await mp.reLaunch("/pages/home/index");
    await page.waitFor(".action-manage"); await page.waitFor(400);
    const actions = await page.$$(".action-manage .action-item");
    for (const action of actions) if ((await action.text()).includes("主页管理")) {await action.tap(); break;}
    page = await route("pages/home-manage/index"); await page.waitFor(".horitical-item");
    await (await page.$$(".horitical-item"))[2].tap();
    page = await route("pages/navigation/index"); await page.waitFor(".navigator-item");
    await shot("initial");
    result.steps.push({action: "workbench-management-navigation", rows: (await page.$$(".navigator-item")).length, passed: true});
    const fixedVersion = (await menus()).version;
    await (await (await item(page, "home")).$(".navigator-item-icon")).tap();
    assert.equal((await menus()).version, fixedVersion);
    result.steps.push({action: "fixed-home-cannot-disable", passed: true});
    await (await (await item(page, "works")).$(".navigator-eidt-icon")).tap();
    await page.waitFor(".menu-name-input");
    assert.equal(String(await (await page.$(".menu-name-input")).attribute("maxlength")), "5");
    await shot("name-popup");
    await (await page.$(".menu-name-input")).input("");
    await (await page.$(".save")).tap(); await page.waitFor(200);
    assert.equal((await menus()).version, fixedVersion);
    await (await page.$(".menu-name-input")).input("摄影作品");
    await (await page.$(".save")).tap();
    await waitMenu("works", menu => menu.name === "摄影作品");
    result.steps.push({action: "rename-work-menu", emptyRejected: true, maximum: 5, persisted: true});
    await (await (await item(page, "about")).$(".navigator-item-icon")).tap();
    await waitMenu("about", menu => !menu.enabled);
    await shot("about-disabled");
    const publicHome = await (await fetch(`http://127.0.0.1:8787/v1/public/homes/${qa.homeId}`)).json();
    assert(!publicHome.menus.some(menu => menu.kind === "about"));
    assert.equal(publicHome.workTitle, "摄影作品");
    result.steps.push({action: "disable-about", hiddenFromPublicResponse: true, passed: true});
    await mp.navigateBack(); await route("pages/home-manage/index");
    page = await mp.navigateTo("/pages/portfolio/index?home=" + qa.homeId + "&isShare=1");
    await page.waitFor(".home-template"); await page.waitFor(500);
    const navText = await (await page.$(".site-nav")).text();
    assert(navText.includes("摄影作品")); assert(!navText.includes("关于"));
    await shot("public-sync");
    result.steps.push({action: "visitor-navigation-sync", renamedVisible: true, disabledHidden: true, passed: true});
    await mp.navigateBack(); await route("pages/home-manage/index");
    page = await mp.navigateTo("/pages/navigation/index"); await page.waitFor(".navigator-item");
    await (await (await item(page, "about")).$(".navigator-item-icon")).tap();
    await waitMenu("about", menu => menu.enabled);
    await (await (await item(page, "services")).$(".navigator-item-icon")).tap();
    await waitMenu("services", menu => menu.enabled);
    await shot("services-enabled");
    result.steps.push({action: "enable-about-and-services", advancedAccount: true, passed: true});
    await (await page.$(".navigation-extra .horitical-item")).tap();
    page = await route("pages/multiple-work-menus/index"); await page.waitFor(".add-btn");
    await shot("multiple-menus");
    await (await page.$(".link")).tap();
    page = await route("pages/multiple-work-menus/intro"); await page.waitFor(".multiple-work-guide .image"); await page.waitFor(800);
    await shot("multiple-guide");
    await (await page.$(".btn")).tap();
    page = await route("pages/multiple-work-menus/index"); await page.waitFor(".add-btn");
    result.steps.push({action: "multiple-menus-help-return", passed: true, appDownloadNotTriggered: true});
    result.passed = true;
  } catch (failure) {result.failure = failure.message; process.exitCode = 1;}
  finally {
    if (initial) {
      const statuses = await mp.evaluate(items => new Promise(async resolve => {
        const session = wx.getStorageSync("yingji.session"), statuses = [];
        for (const menu of items) {
          const status = await new Promise(done => wx.request({url: `http://127.0.0.1:8787/v1/me/navigation/${menu.id}`, method: "PATCH",
            header: {Authorization: `Bearer ${session?.token}`, "content-type": "application/json"}, data: {name: menu.name, enabled: menu.enabled},
            success: response => done(response.statusCode), fail: () => done(0)}));
          statuses.push(status);
        }
        resolve(statuses);
      }), initial.items);
      result.qaMenuFieldsRestored = statuses.every(status => status === 200);
      if (!result.qaMenuFieldsRestored) {result.passed = false; process.exitCode = 1;}
    }
    await mp.evaluate(value => {if (value) wx.setStorageSync("yingji.session", value); else wx.removeStorageSync("yingji.session"); return true;}, previous);
    result.previousSessionRestored = true;
    await fs.writeFile(`${directory}/navigation-runtime.json`, JSON.stringify(result, null, 2) + "\n");
    await mp.disconnect();
  }
  console.log(JSON.stringify({passed: result.passed, steps: result.steps.length, screenshots: result.screenshots.length, failure: result.failure || null}));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
