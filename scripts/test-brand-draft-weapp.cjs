const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");

(async () => {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const qa = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-session.json", "utf8"));
  assert.equal(qa.homeId, "qa-profile-20261104");
  const previous = await mp.evaluate(() => wx.getStorageSync("yingji.session") || null);
  const headers = {Authorization: `Bearer ${qa.token}`, "Content-Type": "application/json"};
  async function owner() {
    const response = await fetch("http://127.0.0.1:8787/v1/me", {headers});
    assert.equal(response.status, 200); return response.json();
  }
  async function patch(body) {
    const response = await fetch("http://127.0.0.1:8787/v1/me/home", {method: "PATCH", headers, body: JSON.stringify(body)});
    assert.equal(response.status, 200);
  }
  async function route(path) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === path) return page;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Route did not open: ${path}`);
  }
  async function brand() {
    const page = await mp.reLaunch("/pages/brand-info/index");
    await page.waitFor(".horitical-item"); await page.waitFor(400); return page;
  }
  async function row(page, index, path, selector) {
    await (await page.$$(".horitical-item"))[index].tap();
    const next = await route(path); await next.waitFor(selector); await next.waitFor(300); return next;
  }
  const before = (await owner()).home;
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, passed: false, steps: []};
  try {
    await mp.evaluate(value => {wx.setStorageSync("yingji.session", value); return true;}, qa);
    let page = await brand();
    await patch({wechat: "draft_remote_contact", synopsis: "其他会话更新的简介"});
    page = await row(page, 3, "pages/social/index", ".social-item");
    await (await page.$$(".social-item"))[2].tap(); await page.waitFor(".finder-input"); await page.waitFor(350);
    await (await page.$(".finder-input")).input("sph_draft_regression");
    await (await page.$(".social-popup__title .right")).tap(); await page.waitFor(700);
    let home = (await owner()).home;
    assert.equal(home.wechat, "draft_remote_contact"); assert.equal(home.synopsis, "其他会话更新的简介");
    assert.equal(home.finderUserName, "sph_draft_regression");
    result.steps.push({action: "clean-stale-brand-draft-preserves-concurrent-fields", passed: true});
    page = await brand();
    page = await row(page, 2, "pages/profile-wechat/index", ".wx-input");
    await (await page.$(".wx-input")).input("draft_local_contact");
    await mp.navigateBack(); page = await route("pages/brand-info/index"); await page.waitFor(".horitical-item");
    assert.equal((await owner()).home.wechat, "draft_remote_contact");
    page = await row(page, 6, "pages/profile-intro/index", ".textarea");
    await (await page.$(".textarea")).input("简介保存同时提交待保存微信号");
    await (await page.$(".global-btn")).tap(); await page.waitFor(1900);
    home = (await owner()).home;
    assert.equal(home.wechat, "draft_local_contact"); assert.equal(home.synopsis, "简介保存同时提交待保存微信号");
    result.steps.push({action: "intro-save-flushes-dirty-wechat-draft", passed: true});
    page = await brand();
    page = await row(page, 2, "pages/profile-wechat/index", ".wx-input");
    await (await page.$(".wx-input")).input("draft_finder_contact");
    await mp.navigateBack(); page = await route("pages/brand-info/index"); await page.waitFor(".horitical-item");
    page = await row(page, 3, "pages/social/index", ".social-item");
    await (await page.$$(".social-item"))[2].tap(); await page.waitFor(".finder-input"); await page.waitFor(350);
    await (await page.$(".finder-input")).input("sph_draft_regression2");
    await (await page.$(".social-popup__title .right")).tap(); await page.waitFor(700);
    assert.equal((await owner()).home.wechat, "draft_finder_contact");
    result.steps.push({action: "finder-save-flushes-dirty-wechat-draft", passed: true});
    await patch({finderUserName: "sph_other_session"});
    page = await mp.reLaunch("/pages/social/index"); await page.waitFor(".social-item"); await page.waitFor(300);
    await (await page.$$(".social-item"))[2].tap(); await page.waitFor(".finder-input"); await page.waitFor(350);
    assert.equal(await (await page.$(".finder-input")).value(), "sph_other_session");
    await (await page.$(".social-popup__title .left")).tap();
    result.steps.push({action: "social-reentry-refreshes-externally-saved-finder", passed: true});
    result.passed = true;
  } catch (failure) {result.failure = failure.message; throw failure;}
  finally {
    try {await patch({wechat: before.wechat, synopsis: before.synopsis, finderUserName: before.finderUserName || ""}); result.originalFieldsRestored = true;}
    finally {
      await mp.evaluate(value => {if (value) wx.setStorageSync("yingji.session", value); else wx.removeStorageSync("yingji.session"); return true;}, previous);
      await mp.reLaunch("/pages/home/index");
      await fs.writeFile("evidence/visual-reference/2026-11-04/social-brand-draft-runtime.json", JSON.stringify(result, null, 2) + "\n");
      await mp.disconnect();
    }
  }
  console.log(JSON.stringify({passed: result.passed, steps: result.steps.length, originalFieldsRestored: result.originalFieldsRestored}));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
