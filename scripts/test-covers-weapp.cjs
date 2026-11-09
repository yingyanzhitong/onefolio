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
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, steps: [], screenshots: [], nativeCropVerified: false, passed: false};
  const headers = {Authorization: `Bearer ${qa.token}`, "Content-Type": "application/json"};
  async function owner() {const response = await fetch("http://127.0.0.1:8787/v1/me", {headers}); assert.equal(response.status, 200); return response.json();}
  async function route(path) {
    for (let index = 0; index < 100; index++) {const page = await mp.currentPage(); if (page?.path === path) return page; await new Promise(resolve => setTimeout(resolve, 200));}
    throw new Error(`Route unavailable: ${path}`);
  }
  async function record(step) {result.steps.push(step); await fs.writeFile(`${directory}/cover-runtime.json`, JSON.stringify(result, null, 2) + "\n");}
  async function shot(name) {
    const file = `${directory}/cover-runtime-${name}.png`; await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
  }
  async function open() {
    let page = await mp.reLaunch("/pages/home-manage/index"); await page.waitFor(".horitical-item"); await page.waitFor(600);
    await (await page.$$(".horitical-item"))[3].tap(); page = await route("pages/home-cover/index"); await page.waitFor("#carousel-cover-grid"); await page.waitFor(2000); return page;
  }
  async function waitCount(page, selector, count) {
    for (let attempt = 0; attempt < 600; attempt++) {if ((await page.$$(selector)).length === count) return; await page.waitFor(500);}
    throw new Error(`Native selection did not reach ${count} items`);
  }
  try {
    await fs.writeFile("backend/.tmp/cover-original-session.json", JSON.stringify(previous), {mode: 0o600}); await fs.chmod("backend/.tmp/cover-original-session.json", 0o600);
    await mp.evaluate(value => {wx.setStorageSync("yingji.session", value); return true;}, qa);
    const initial = await owner();
    const backup = "backend/.tmp/cover-original-fields.json";
    try {assert.equal(JSON.parse(await fs.readFile(backup, "utf8")).homeId, qa.homeId);}
    catch (failure) {if (failure.code !== "ENOENT") throw failure; await fs.writeFile(backup, JSON.stringify({homeId: qa.homeId, covers: initial.home.covers, shareCover: initial.home.shareCover || ""}), {mode: 0o600}); await fs.chmod(backup, 0o600);}
    let page = await open(); await shot("normal-entry");
    assert.equal((await page.$$("#carousel-cover-grid .drag-item")).length, initial.home.covers.length);
    await record({action: "management-home-cover-entry", covers: initial.home.covers.length, passed: true});
    await (await page.$("#carousel-cover-grid .add-img")).tap(); console.log(JSON.stringify({pickerRequested: "carousel", file: "backend/.tmp/ui-cos-image.png"}));
    await waitCount(page, "#carousel-cover-grid .drag-item", initial.home.covers.length + 1);
    const selected = await owner(); assert.equal(selected.version, initial.version); assert.deepEqual(selected.home.covers, initial.home.covers);
    assert.equal(selected.quota.usedBytes - initial.quota.usedBytes, 284);
    const items = await page.$$("#carousel-cover-grid .drag-item"), picked = items.at(-1);
    const pickedSource = await (await picked.$(".media-image")).attribute("src");
    const response = await fetch(pickedSource); assert.equal(response.status, 200);
    const bytes = Buffer.from(await response.arrayBuffer()), expected = await fs.readFile("backend/.tmp/ui-cos-image.png");
    assert.equal(createHash("sha256").update(bytes).digest("hex"), createHash("sha256").update(expected).digest("hex"));
    await shot("uploaded-draft");
    await record({action: "choose-uploads-real-cos-before-save", bytes: bytes.length, quotaAdded: 284, homeUnchangedUntilSave: true, passed: true});
    const grid = await page.$("#carousel-cover-grid"), offset = await grid.offset();
    await picked.longpress(); await page.waitFor(400);
    await picked.touchmove({touches: [{identifier: 0, pageX: offset.left + 40, pageY: offset.top + 40}]}); await page.waitFor(250);
    await picked.touchend(); await page.waitFor(400);
    const firstSource = await (await (await page.$$("#carousel-cover-grid .drag-item"))[0].$(".media-image")).attribute("src");
    assert.equal(new URL(firstSource).pathname, new URL(pickedSource).pathname);
    await shot("dragged-to-first"); await (await page.$(".global-btn")).tap(); await route("pages/home-manage/index");
    const saved = await owner(); assert.equal(new URL(saved.home.covers[0]).pathname, new URL(pickedSource).pathname);
    result.uploadedMediaId = new URL(pickedSource).pathname.match(/\/([a-f0-9-]{36})\.[a-z]+$/)?.[1]; assert(result.uploadedMediaId);
    await record({action: "longpress-drag-save-and-persist", covers: saved.home.covers.length, passed: true});
    page = await open(); await (await page.$$("#carousel-cover-grid .del-image"))[0].tap(); await mp.navigateBack(); await route("pages/home-manage/index");
    assert.equal((await owner()).home.covers.length, saved.home.covers.length);
    await record({action: "remove-discard-keeps-server-order", passed: true});
    page = await open();
    while ((await page.$$("#carousel-cover-grid .del-image")).length) await (await page.$$("#carousel-cover-grid .del-image")).at(-1).tap();
    const version = (await owner()).version; await (await page.$(".global-btn")).tap(); await page.waitFor(500);
    assert.equal((await owner()).version, version); assert.equal((await mp.currentPage()).path, "pages/home-cover/index"); await shot("empty-save-rejected");
    await record({action: "empty-carousel-save-rejected", passed: true});
    await mp.navigateBack(); await route("pages/home-manage/index"); page = await open();
    await (await page.$("#share-cover-grid .add-img")).tap(); console.log(JSON.stringify({pickerRequested: "share-cover", cropScale: "5:4", file: "backend/.tmp/ui-cos-image.png"}));
    let cropOutcome;
    for (let attempt = 0; attempt < 1200; attempt++) {
      if ((await page.$$("#share-cover-grid .drag-item")).length) {result.nativeCropVerified = true; break;}
      try {cropOutcome = JSON.parse(await fs.readFile("backend/.tmp/cover-crop-outcome.json", "utf8")); if (cropOutcome.terminal) break;}
      catch (failure) {if (failure.code !== "ENOENT") throw failure;}
      await page.waitFor(500);
    }
    if (result.nativeCropVerified) {
      await shot("share-cropped-draft"); await (await page.$(".global-btn")).tap(); await route("pages/home-manage/index");
      assert((await owner()).home.shareCover); await record({action: "native-share-crop-and-save", passed: true});
    } else {
      result.cropLimitation = cropOutcome || {message: "Native crop did not finish"}; await shot("share-crop-unverified");
      await record({action: "native-share-crop-and-save", passed: false, limitation: result.cropLimitation.message});
    }
    result.carouselFlowPassed = result.steps.filter(step => step.action !== "native-share-crop-and-save").every(step => step.passed);
    result.passed = result.steps.every(step => step.passed);
    result.wholeFeatureAccepted = false; result.qaFieldsKeptForPairedCapture = true;
  } catch (failure) {result.failure = failure.message; process.exitCode = 1;}
  finally {
    await mp.evaluate(value => {if (value) wx.setStorageSync("yingji.session", value); else wx.removeStorageSync("yingji.session"); return true;}, previous);
    await fs.writeFile(`${directory}/cover-runtime.json`, JSON.stringify(result, null, 2) + "\n"); await mp.disconnect();
  }
  console.log(JSON.stringify({passed: result.passed, steps: result.steps.length, cropVerified: result.nativeCropVerified, failure: result.failure || null}));
  if (!result.passed) process.exitCode = 1;
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
