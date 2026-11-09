const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";
const qaHomeId = "qa-profile-20261104";

(async () => {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const result = {checkedAt: new Date().toISOString(), referenceType: "replica-only-functional-integration", originalNativeCompared: false, homeId: qaHomeId, sourceVisualAccepted: false, steps: [], screenshots: []};
  let originalFields;
  async function route(expected) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === expected) return page;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Route did not open: ${expected}`);
  }
  async function shot(name) {
    const file = `${directory}/profile-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
  }
  async function owner() {
    const data = await mp.evaluate(() => new Promise(resolve => {
      const current = wx.getStorageSync("yingji.session");
      wx.request({url: "http://127.0.0.1:8787/v1/me", header: {Authorization: `Bearer ${current?.token}`},
        success: response => {
          const home = response.data.home;
          resolve({status: response.statusCode, version: response.data.version, homeId: home?.id, name: home?.name, phone: home?.phone,
            synopsis: home?.synopsis, wechat: home?.wechat, logoPresent: Boolean(home?.logo), qrPresent: Boolean(home?.qrCode), quota: response.data.quota});
        }, fail: () => resolve({status: 0}),
      });
    }));
    assert.equal(data.status, 200);
    assert.equal(data.homeId, qaHomeId);
    return data;
  }
  async function record(step) {
    result.steps.push(step);
    await fs.writeFile(`${directory}/profile-runtime.json`, JSON.stringify(result, null, 2) + "\n");
  }
  try {
    const current = await mp.evaluate(() => wx.getStorageSync("yingji.session") || null);
    if (current?.homeId !== qaHomeId) {
      if (current) {
        await fs.writeFile("backend/.tmp/profile-original-session.json", JSON.stringify(current) + "\n", {mode: 0o600});
        await fs.chmod("backend/.tmp/profile-original-session.json", 0o600);
      }
      await mp.evaluate(() => {wx.removeStorageSync("yingji.session"); return true;});
      const credentials = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-owner.json", "utf8"));
      const login = await mp.reLaunch("/packages/account/debug");
      await login.waitFor(".workspace-input");
      await (await login.$(".workspace-input")).input(credentials.code);
      await (await login.$(".nut-button")).tap();
      await login.waitFor(".logout-link");
      await record({action: "login-isolated-local-owner", passed: (await owner()).homeId === qaHomeId});
    }
    const qaSession = await mp.evaluate(() => wx.getStorageSync("yingji.session"));
    assert.equal(qaSession.homeId, qaHomeId);
    await fs.writeFile("backend/.tmp/profile-qa-session.json", JSON.stringify(qaSession), {mode: 0o600});
    await fs.chmod("backend/.tmp/profile-qa-session.json", 0o600);
    let page = await mp.reLaunch("/pages/home/index");
    await page.waitFor(".action-manage");
    await page.waitFor(500);
    const entries = await page.$$(".action-manage .action-item");
    const entry = await Promise.all(entries.map(async item => ({item, text: await item.text()})));
    await entry.find(item => item.text.includes("主页管理")).item.tap();
    page = await route("pages/home-manage/index");
    await page.waitFor(".m-section");
    await shot("manager");
    assert.equal((await page.$$(".horitical-item")).length, 7);
    await record({action: "workbench-home-management", rows: 7, completion: "source server formula unverified"});
    await (await page.$$(".horitical-item"))[1].tap();
    page = await route("pages/templates/index");
    await page.waitFor(".module-item");
    assert.equal((await page.$$(".module-item")).length, 10);
    await record({action: "management-template-entry", templates: 10});
    await mp.navigateBack();
    page = await route("pages/home-manage/index");
    await (await page.$$(".horitical-item"))[0].tap();
    page = await route("pages/brand-info/index");
    await page.waitFor(".p-indexinfo .horitical-item");
    await shot("brand-before");
    const initial = await owner();
    originalFields = {name: initial.name, phone: initial.phone, synopsis: initial.synopsis, wechat: initial.wechat};
    const nextName = initial.name === "片刻留光联调名称" ? "片刻留光联调名称2" : "片刻留光联调名称";
    await (await page.$$(".horitical-item"))[0].tap();
    page = await route("pages/profile-name/index");
    await page.waitFor(".name-input");
    await page.waitFor(300);
    const nameInput = await page.$(".name-input");
    assert.equal(String(await nameInput.attribute("maxlength")), "12");
    await nameInput.input("");
    await (await page.$(".global-btn")).tap();
    await page.waitFor(300);
    assert.equal((await mp.currentPage()).path, "pages/profile-name/index");
    assert.equal((await owner()).version, initial.version);
    await shot("name-empty");
    await nameInput.input(nextName);
    await (await page.$(".global-btn")).tap();
    page = await route("pages/brand-info/index");
    await page.waitFor(".horitical-item");
    assert.equal((await owner()).name, nextName);
    await record({action: "edit-name", emptyRejected: true, maximum: 12, persisted: true});
    await (await page.$$(".horitical-item"))[1].tap();
    page = await route("pages/profile-phones/index");
    await page.waitFor(".add-row");
    while ((await page.$$(".phone-input")).length < 3) {
      await (await page.$(".add-row")).tap(); await page.waitFor(100);
    }
    await (await page.$(".add-row")).tap(); await page.waitFor(100);
    assert.equal((await page.$$(".phone-input")).length, 3);
    let inputs = await page.$$(".phone-input");
    for (let index = 0; index < 3; index++) await inputs[index].input("13800138000");
    const phoneVersion = (await owner()).version;
    await (await page.$(".global-btn")).tap(); await page.waitFor(200);
    assert.equal((await owner()).version, phoneVersion);
    await shot("phones-duplicate");
    const nextPhones = initial.phone.startsWith("13800138000") ? ["13600136000", "13500135000", "15900159000"] : ["13800138000", "13900139000", "13700137000"];
    for (const [index, phone] of nextPhones.entries()) await inputs[index].input(phone);
    await shot("phones-valid");
    await (await page.$(".global-btn")).tap();
    page = await route("pages/brand-info/index");
    assert.equal((await owner()).phone, nextPhones.join(","));
    await record({action: "edit-phones", maximum: 3, duplicateRejected: true, persisted: true});
    await page.waitFor(".horitical-item");
    await (await page.$$(".horitical-item"))[6].tap();
    page = await route("pages/profile-intro/index");
    await page.waitFor(".textarea"); await page.waitFor(250);
    const intro = initial.synopsis === "片刻留光品牌简介\n用于本机联调" ? "片刻留光品牌简介\n用于本机回归" : "片刻留光品牌简介\n用于本机联调";
    await (await page.$(".textarea")).input(intro);
    await shot("intro-edit");
    await (await page.$(".global-btn")).tap();
    page = await route("pages/brand-info/index");
    assert.equal((await owner()).synopsis, intro);
    await record({action: "edit-intro", multilinePersisted: true, maximum: 800});
    await page.waitFor(".horitical-item");
    await (await page.$$(".horitical-item"))[2].tap();
    page = await route("pages/profile-wechat/index");
    await page.waitFor(".wx-input"); await page.waitFor(200);
    const beforeWechat = (await owner()).wechat;
    const nextWechat = beforeWechat === "onefolio_qa" ? "onefolio_qa2" : "onefolio_qa";
    await (await page.$(".wx-input")).input(nextWechat);
    await shot("wechat-draft");
    await mp.navigateBack();
    page = await route("pages/brand-info/index");
    await page.waitFor(".horitical-item");
    assert.equal((await owner()).wechat, beforeWechat);
    const values = await page.$$(".original-field-row .input");
    assert.equal(await values[2].value(), nextWechat);
    await (await page.$(".brand-back")).tap();
    page = await route("pages/home-manage/index");
    assert.equal((await owner()).wechat, nextWechat);
    await record({action: "edit-wechat", childBackKeepsDraft: true, parentBackPersists: true});
    await mp.reLaunch("/pages/home/index");
    await mp.navigateTo("/pages/home-manage/index");
    page = await route("pages/home-manage/index"); await page.waitFor(".horitical-item");
    await (await page.$$(".horitical-item"))[0].tap();
    page = await route("pages/brand-info/index"); await page.waitFor(".horitical-item"); await page.waitFor(300);
    const persisted = await page.$$(".original-field-row .input");
    assert.equal(await persisted[0].value(), nextName);
    assert.equal(await persisted[2].value(), nextWechat);
    await shot("brand-persisted");
    await record({action: "reload-and-reopen", nameAndWechatPersisted: true, demoAccountModified: false});
    console.log(JSON.stringify({steps: result.steps.length, screenshots: result.screenshots.length, originalNativeCompared: false, passed: true}));
  } catch (failure) {
    result.failure = failure.message;
    await fs.writeFile(`${directory}/profile-runtime.json`, JSON.stringify(result, null, 2) + "\n");
    console.error(failure.stack); process.exitCode = 1;
  } finally {
    if (originalFields) {
      const status = await mp.evaluate(fields => new Promise(resolve => {
        const current = wx.getStorageSync("yingji.session");
        if (current?.homeId !== "qa-profile-20261104") return resolve(0);
        wx.request({url: "http://127.0.0.1:8787/v1/me/home", method: "PATCH", data: fields,
          header: {Authorization: `Bearer ${current.token}`, "content-type": "application/json"}, success: response => resolve(response.statusCode), fail: () => resolve(0)});
      }), originalFields);
      result.qaFieldsRestored = status === 200;
      if (!result.qaFieldsRestored) process.exitCode = 1;
    }
    await fs.writeFile(`${directory}/profile-runtime.json`, JSON.stringify(result, null, 2) + "\n");
    await mp.disconnect();
  }
})().catch(error => {console.error(error.message); process.exitCode = 1;});
