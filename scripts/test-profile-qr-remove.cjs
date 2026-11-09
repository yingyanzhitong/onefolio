const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";

(async () => {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const previous = await mp.evaluate(() => wx.getStorageSync("yingji.session") || null);
  const qaSession = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-session.json", "utf8"));
  assert.equal(qaSession.homeId, "qa-profile-20261104");
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, cloudFilePurged: false, passed: false, screenshots: []};
  async function nativeAction(action) {
    const signal = `backend/.tmp/profile-qr-${action}.done`;
    await fs.rm(signal, {force: true});
    console.log(JSON.stringify({nativeActionRequested: action, signalAfterComputerUse: signal}));
    for (let attempt = 0; attempt < 360; attempt++) {
      try {await fs.access(signal); return;}
      catch (error) {if (error.code !== "ENOENT") throw error;}
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    throw new Error(`Computer-use action did not complete: ${action}`);
  }
  async function route(path) {
    for (let i = 0; i < 60; i++) {
      const page = await mp.currentPage();
      if (page?.path === path) return page;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Route did not open: ${path}`);
  }
  async function owner() {
    return mp.evaluate(() => new Promise(resolve => {
      const current = wx.getStorageSync("yingji.session");
      wx.request({url: "http://127.0.0.1:8787/v1/me", header: {Authorization: `Bearer ${current?.token}`}, success: response => resolve(response.data)});
    }));
  }
  async function shot(name) {
    const file = `${directory}/profile-qr-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
  }
  let qrMediaId;
  try {
    await mp.evaluate(value => {wx.setStorageSync("yingji.session", value); return true;}, qaSession);
    const before = await owner();
    assert.equal(before.home.id, qaSession.homeId);
    qrMediaId = new URL(before.home.qrCode).pathname.split("/").pop().split(".")[0];
    assert(qrMediaId);
    let page = await mp.reLaunch("/pages/home-manage/index");
    await page.waitFor(".horitical-item");
    await (await page.$$(".horitical-item"))[0].tap();
    page = await route("pages/brand-info/index");
    await page.waitFor(".horitical-item");
    await (await page.$$(".horitical-item"))[2].tap();
    page = await route("pages/profile-wechat/index");
    await page.waitFor(".code-img");
    await (await page.$(".del-btn")).tap();
    await page.waitFor(200); await shot("remove-modal");
    await nativeAction("cancel");
    await page.waitFor(200); assert(await page.$(".code-img"));
    assert.equal((await owner()).version, before.version);
    result.cancelPreservesImage = true;
    await (await page.$(".del-btn")).tap(); await page.waitFor(200);
    await nativeAction("confirm");
    await page.waitFor(".upload-code");
    assert.equal((await owner()).version, before.version);
    result.confirmOnlyChangesDraft = true;
    await shot("removed-draft");
    await mp.navigateBack(); page = await route("pages/brand-info/index"); await page.waitFor(".brand-back");
    await (await page.$(".brand-back")).tap();
    await route("pages/home-manage/index");
    const after = await owner();
    assert.equal(after.home.qrCode, "");
    assert.equal(after.quota.usedBytes, before.quota.usedBytes);
    result.parentBackPersistsRemoval = true; result.quotaPreserved = true;
    result.passed = true;
  } catch (failure) {result.failure = failure.message; process.exitCode = 1;}
  finally {
    if (qrMediaId) {
      const restored = await mp.evaluate(id => new Promise(resolve => {
        const current = wx.getStorageSync("yingji.session");
        wx.request({url: "http://127.0.0.1:8787/v1/me/home", method: "PATCH", data: {qrCodeMediaId: id},
          header: {Authorization: `Bearer ${current?.token}`, "content-type": "application/json"}, success: response => resolve(response.statusCode), fail: () => resolve(0)});
      }), qrMediaId);
      result.qaImageReferenceRestored = restored === 200;
      if (!result.qaImageReferenceRestored) {result.passed = false; process.exitCode = 1;}
    }
    await mp.evaluate(value => {if (value) wx.setStorageSync("yingji.session", value); else wx.removeStorageSync("yingji.session"); return true;}, previous);
    await mp.reLaunch("/pages/home/index");
    result.previousSessionRestored = true;
    await fs.writeFile(`${directory}/profile-qr-remove-runtime.json`, JSON.stringify(result, null, 2) + "\n");
    await mp.disconnect();
  }
  console.log(JSON.stringify({passed: result.passed, cancelPreservesImage: result.cancelPreservesImage, parentBackPersistsRemoval: result.parentBackPersistsRemoval,
    quotaPreserved: result.quotaPreserved, previousSessionRestored: result.previousSessionRestored, failure: result.failure || null}));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
