const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";
const qaHomeId = "qa-profile-20261104";

(async () => {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const previous = await mp.evaluate(() => wx.getStorageSync("yingji.session") || null);
  const qa = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-session.json", "utf8"));
  assert.equal(qa.homeId, qaHomeId);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, qrRecognitionTested: false, formalChannelsProfileOpened: false,
    homeId: qaHomeId, steps: [], screenshots: [], media: {}, passed: false};
  async function route(path) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === path) return page;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Route did not open: ${path}`);
  }
  async function owner() {
    const data = await mp.evaluate(() => new Promise(resolve => {
      const session = wx.getStorageSync("yingji.session");
      wx.request({url: "http://127.0.0.1:8787/v1/me", header: {Authorization: `Bearer ${session?.token}`},
        success: response => resolve(response.data), fail: () => resolve(null)});
    }));
    assert.equal(data?.home?.id, qaHomeId);
    return data;
  }
  async function patch(fields) {
    const status = await mp.evaluate(data => new Promise(resolve => {
      const session = wx.getStorageSync("yingji.session");
      wx.request({url: "http://127.0.0.1:8787/v1/me/home", method: "PATCH", data,
        header: {Authorization: `Bearer ${session?.token}`, "content-type": "application/json"}, success: response => resolve(response.statusCode), fail: () => resolve(0)});
    }), fields);
    assert.equal(status, 200);
  }
  function mediaId(url) {
    if (!url) return null;
    const match = new URL(url).pathname.match(/^\/yingji\/published\/qa-profile-20261104\/([a-f0-9-]{36})\./);
    assert(match, "Existing social image is not restorable QA media");
    return match[1];
  }
  async function shot(name) {
    const file = `${directory}/social-runtime-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
  }
  async function socialEntry() {
    let page = await mp.reLaunch("/pages/home-manage/index");
    await page.waitFor(".horitical-item"); await (await page.$$(".horitical-item"))[0].tap();
    page = await route("pages/brand-info/index"); await page.waitFor(".horitical-item");
    await (await page.$$(".horitical-item"))[3].tap();
    page = await route("pages/social/index"); await page.waitFor(".social-item");
    return page;
  }
  async function waitHome(predicate) {
    for (let attempt = 0; attempt < 80; attempt++) {
      const account = await owner();
      if (predicate(account.home)) return account;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error("Saved profile did not become visible");
  }
  async function finder(page, value) {
    await (await page.$$(".social-item"))[2].tap();
    await page.waitFor(".finder-input"); await page.waitFor(350);
    await (await page.$(".finder-input")).input(value);
    await (await page.$(".social-popup__title .right")).tap();
    await waitHome(home => home.finderUserName === value);
    await page.waitFor(700);
  }
  try {
    await fs.writeFile("backend/.tmp/social-original-session.json", JSON.stringify(previous), {mode: 0o600});
    await fs.chmod("backend/.tmp/social-original-session.json", 0o600);
    await mp.evaluate(value => {wx.setStorageSync("yingji.session", value); return true;}, qa);
    const initial = await owner();
    const beforeFile = "backend/.tmp/social-original-fields.json";
    try {
      const existing = JSON.parse(await fs.readFile(beforeFile, "utf8"));
      assert.equal(existing.homeId, qaHomeId);
    } catch (failure) {
      if (failure.code !== "ENOENT") throw failure;
      const fields = {homeId: qaHomeId, patch: {wechat: initial.home.wechat, synopsis: initial.home.synopsis, finderUserName: initial.home.finderUserName || "",
        redbookQrMediaId: mediaId(initial.home.redbookQr), douyinQrMediaId: mediaId(initial.home.douyinQr)}};
      await fs.writeFile(beforeFile, JSON.stringify(fields), {mode: 0o600}); await fs.chmod(beforeFile, 0o600);
    }
    await patch({redbookQrMediaId: null, douyinQrMediaId: null, finderUserName: ""});
    let page = await socialEntry();
    await shot("empty-list");
    assert.equal((await page.$$(".social-item")).length, 3);
    result.steps.push({action: "management-brand-social-entry", rows: 3, passed: true});
    const initialVersion = (await owner()).version;
    await (await page.$$(".social-item"))[2].tap(); await page.waitFor(".finder-input"); await page.waitFor(350);
    const input = await page.$(".finder-input");
    assert.equal(String(await input.attribute("maxlength")), "140");
    await input.input("invalid-id"); await (await page.$(".social-popup__title .right")).tap(); await page.waitFor(200);
    assert.equal((await owner()).version, initialVersion); await shot("finder-invalid");
    await input.input("sph_discard"); await (await page.$(".social-popup__title .left")).tap(); await page.waitFor(400);
    assert.equal((await owner()).version, initialVersion);
    result.steps.push({action: "finder-invalid-and-cancel", invalidRejected: true, cancelledWithoutSave: true});
    await mp.navigateBack(); page = await route("pages/brand-info/index"); await page.waitFor(".horitical-item");
    await (await page.$$(".horitical-item"))[2].tap(); page = await route("pages/profile-wechat/index"); await page.waitFor(".wx-input");
    const oldWechat = (await owner()).home.wechat, nextWechat = oldWechat === "social_draft_contact" ? "social_draft_contact2" : "social_draft_contact";
    await (await page.$(".wx-input")).input(nextWechat);
    await mp.navigateBack(); page = await route("pages/brand-info/index"); await page.waitFor(".horitical-item");
    assert.equal((await owner()).home.wechat, oldWechat);
    await (await page.$$(".horitical-item"))[3].tap(); page = await route("pages/social/index"); await page.waitFor(".social-item");
    await finder(page, "sph_onefolio_qa");
    assert.equal((await owner()).home.wechat, nextWechat);
    result.steps.push({action: "finder-save-flushes-brand-draft", wechatDraftPersisted: true, passed: true});
    await finder(page, "");
    assert.equal((await owner()).home.finderUserName, "");
    await finder(page, "sph_onefolio_qa");
    await shot("finder-saved");
    result.steps.push({action: "finder-clear-and-reenter", passed: true});
    for (const [kind, index, field] of [["xhs", 0, "redbookQr"], ["douyin", 1, "douyinQr"]]) {
      const before = await owner();
      await (await page.$$(".social-item"))[index].tap(); page = await route(`pages/social/${kind}`); await page.waitFor(".upload-area");
      await shot(`${kind}-empty`);
      await (await page.$(".upload-area")).tap();
      console.log(JSON.stringify({pickerRequested: kind, file: "backend/.tmp/ui-cos-image.png"}));
      let selected = false;
      for (let attempt = 0; attempt < 360; attempt++) {
        if (await page.$(".code-img")) {selected = true; break;}
        await page.waitFor(500);
      }
      assert(selected, `Native file selection did not finish: ${kind}`);
      const picked = await owner();
      assert.equal(picked.quota.usedBytes, before.quota.usedBytes); assert.equal(picked.version, before.version);
      await shot(`${kind}-local-preview`);
      await (await page.$(".global-btn")).tap();
      page = await route("pages/social/index"); await page.waitFor(".social-item"); await page.waitFor(400);
      const saved = await owner(); assert(saved.home[field]); assert(saved.quota.usedBytes > before.quota.usedBytes);
      const response = await fetch(saved.home[field]); assert.equal(response.status, 200);
      const bytes = Buffer.from(await response.arrayBuffer()), expected = await fs.readFile("backend/.tmp/ui-cos-image.png");
      assert.equal(createHash("sha256").update(bytes).digest("hex"), createHash("sha256").update(expected).digest("hex"));
      result.media[kind] = {id: mediaId(saved.home[field]), bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex")};
      await shot(`${kind}-saved`);
      result.steps.push({action: `${kind}-choose-save-real-cos`, chooseOnlyDoesNotUpload: true, downloadedBytes: bytes.length, persisted: true});
    }
    await mp.navigateBack(); page = await route("pages/brand-info/index"); await page.waitFor(".social-icon-item");
    assert.equal((await page.$$(".social-icon-item")).length, 3);
    await shot("brand-icons");
    const account = await owner();
    page = await mp.navigateTo(`/pages/portfolio/index?home=${qaHomeId}&isShare=1`); await page.waitFor(".source-contact");
    for (let attempt = 0; attempt < 3; attempt++) {await mp.pageScrollTo(100000); await page.waitFor(500);}
    for (const [kind, index, field] of [["xhs", 2, "redbookQr"], ["douyin", 3, "douyinQr"]]) {
      await (await page.$$(".socials .social-item"))[index].tap(); await page.waitFor(".original-social-popup .qr-popup-image"); await page.waitFor(500);
      const image = await page.$(".original-social-popup .qr-popup-image");
      const imageUrl = await image.attribute("src"); assert.equal(new URL(imageUrl).pathname, new URL(account.home[field]).pathname);
      await shot(`${kind}-visitor-popup`);
      await (await page.$(".qr-popup-close")).tap(); await page.waitFor(300);
      result.steps.push({action: `${kind}-visitor-qr-open-close`, correctImageVisible: true, passed: true});
    }
    page = await socialEntry(); await (await page.$$(".social-item"))[0].tap(); page = await route("pages/social/xhs"); await page.waitFor(".del-icon");
    const beforeDelete = await owner();
    await (await page.$(".del-icon")).tap(); await page.waitFor(".upload-area");
    assert.equal((await owner()).version, beforeDelete.version);
    await (await page.$(".global-btn")).tap(); page = await route("pages/social/index"); await page.waitFor(".social-item");
    const cleared = await owner(); assert.equal(cleared.home.redbookQr, ""); assert.equal(cleared.quota.usedBytes, beforeDelete.quota.usedBytes);
    await shot("xhs-cleared");
    result.steps.push({action: "xhs-remove-save", deletionLocalUntilSave: true, quotaPreserved: true, passed: true});
    await patch({redbookQrMediaId: result.media.xhs.id});
    page = await socialEntry(); await (await page.$$(".social-item"))[1].tap(); page = await route("pages/social/douyin"); await page.waitFor(".del-icon");
    const beforeDiscard = await owner();
    await (await page.$(".del-icon")).tap(); await page.waitFor(".upload-area");
    await mp.navigateBack(); page = await route("pages/social/index"); await page.waitFor(".social-item");
    assert.equal((await owner()).version, beforeDiscard.version); assert((await owner()).home.douyinQr);
    result.steps.push({action: "douyin-remove-discard", originalImagePreserved: true, passed: true});
    result.fixtureRestoredViaAPI = true;
    result.qaFieldsKeptForPairedCapture = true;
    result.passed = true;
  } catch (failure) {result.failure = failure.message; process.exitCode = 1;}
  finally {
    await mp.evaluate(value => {if (value) wx.setStorageSync("yingji.session", value); else wx.removeStorageSync("yingji.session"); return true;}, previous);
    await fs.writeFile(`${directory}/social-runtime.json`, JSON.stringify(result, null, 2) + "\n");
    await mp.disconnect();
  }
  console.log(JSON.stringify({passed: result.passed, steps: result.steps.length, screenshots: result.screenshots.length, failure: result.failure || null}));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
