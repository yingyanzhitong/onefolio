const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";
const kind = process.argv[2];
assert(["avatar", "qr"].includes(kind), "Choose avatar or qr");

(async () => {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const result = {kind, checkedAt: new Date().toISOString(), originalNativeCompared: false, passed: false};
  async function route(path) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === path) return page;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Route did not open: ${path}`);
  }
  async function owner() {
    return mp.evaluate(() => new Promise(resolve => {
      const current = wx.getStorageSync("yingji.session");
      wx.request({url: "http://127.0.0.1:8787/v1/me", header: {Authorization: `Bearer ${current?.token}`},
        success: response => resolve(response.data), fail: () => resolve(null)});
    }));
  }
  try {
    const before = await owner();
    assert.equal(before?.home?.id, "qa-profile-20261104");
    let page = await mp.reLaunch("/pages/home-manage/index");
    await page.waitFor(".horitical-item");
    await (await page.$$(".horitical-item"))[0].tap();
    page = await route("pages/brand-info/index");
    await page.waitFor(".logo-wrap");
    await page.waitFor(400);
    if (kind === "qr") {
      await (await page.$$(".horitical-item"))[2].tap();
      page = await route("pages/profile-wechat/index");
      await page.waitFor(".wx-input");
      await page.waitFor(300);
      assert(await page.$(".upload-code"), "QR must be empty before upload test");
    }
    await (await page.$(kind === "avatar" ? ".logo-wrap" : ".upload-code")).tap();
    console.log(JSON.stringify({kind, pickerRequested: true}));
    let after;
    for (let attempt = 0; attempt < 360; attempt++) {
      await page.waitFor(500);
      after = await owner();
      if (after.quota.usedBytes > before.quota.usedBytes) break;
    }
    assert(after.quota.usedBytes > before.quota.usedBytes, "Native picker upload did not finish");
    if (kind === "qr") {
      await page.waitFor(".code-img");
      assert.equal(after.home.qrCode, before.home.qrCode, "Child must retain QR as draft");
      await mp.navigateBack();
      page = await route("pages/brand-info/index");
      await page.waitFor(".brand-back");
      await (await page.$(".brand-back")).tap();
      for (let attempt = 0; attempt < 40; attempt++) {
        after = await owner();
        if (after.home.qrCode && after.home.qrCode !== before.home.qrCode) break;
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      result.childDraftPreserved = true;
    }
    const url = kind === "avatar" ? after.home.logo : after.home.qrCode;
    assert(url && url !== (kind === "avatar" ? before.home.logo : before.home.qrCode));
    const response = await fetch(url);
    assert.equal(response.status, 200);
    const bytes = Buffer.from(await response.arrayBuffer());
    result.uploadedBytes = after.quota.usedBytes - before.quota.usedBytes;
    result.downloadedBytes = bytes.length;
    result.downloadSHA256 = createHash("sha256").update(bytes).digest("hex");
    result.responseType = response.headers.get("content-type");
    await mp.reLaunch("/pages/brand-info/index");
    page = await route("pages/brand-info/index"); await page.waitFor(".logo-wrap"); await page.waitFor(600);
    if (kind === "qr") {
      await (await page.$$(".horitical-item"))[2].tap();
      page = await route("pages/profile-wechat/index"); await page.waitFor(".code-img"); await page.waitFor(600);
    }
    const file = `${directory}/profile-${kind}-real-cos.png`;
    await mp.screenshot({path: file});
    result.screenshot = {file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")};
    result.passed = true;
    console.log(JSON.stringify(result));
  } catch (failure) {
    result.failure = failure.message;
    process.exitCode = 1;
    console.error(failure.message);
  } finally {
    await fs.writeFile(`${directory}/profile-${kind}-media-runtime.json`, JSON.stringify(result, null, 2) + "\n");
    await mp.disconnect();
  }
})().catch(error => {console.error(error.message); process.exitCode = 1;});
