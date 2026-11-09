const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";

(async () => {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const before = await mp.evaluate(() => wx.getStorageSync("yingji.session") || null);
  await fs.writeFile("backend/.tmp/share-session-before.json", JSON.stringify(before), {mode: 0o600});
  await fs.chmod("backend/.tmp/share-session-before.json", 0o600);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, formalWechatCardSent: false,
    leafVisionContentCompared: false, callbacksInvokedThroughOfficialSDK: true, sessionRestored: false, cases: [], exceptions: [], passed: false};
  const onException = failure => result.exceptions.push({message: String(failure.message || failure.text || "Uncaught runtime exception").replace(/https?:\/\/\S+/g, "[url]"), recordedAt: new Date().toISOString()});
  mp.on("exception", onException);
  async function route(path) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === path) return page;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Route did not open: ${path}`);
  }
  async function shot(name) {
    const file = `${directory}/shared-home-${name}.png`;
    await mp.screenshot({path: file});
    return {file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")};
  }
  async function callbacks() {
    return mp.evaluate(() => {
      const page = getCurrentPages().slice(-1)[0];
      return {share: page.onShareAppMessage({from: "menu"}), timeline: page.onShareTimeline(), favorite: page.onAddToFavorites()};
    });
  }
  async function open(id) {
    const page = await mp.reLaunch(`/pages/portfolio/index?home=reference-${id}&template=${id}&isShare=1`);
    await page.waitFor(`.home-template.theme-${id}`);
    await page.waitFor(600);
    return page;
  }
  try {
    await open(3);
    assert((await callbacks()).share.path.includes("home=reference-3&isShare=1"));
    result.cases.push({action: "shared-home-overrides-owner-home", loggedIn: Boolean(before), passed: true});
    await mp.evaluate(() => {wx.removeStorageSync("yingji.session"); return true;});
    for (let id = 1; id <= 10; id++) {
      const expected = await (await fetch(`http://127.0.0.1:8787/v1/public/homes/reference-${id}`)).json();
      await open(id);
      assert.equal(await mp.evaluate(() => Boolean(wx.getStorageSync("yingji.session"))), false);
      const value = await callbacks();
      for (const [kind, item] of Object.entries(value)) {
        assert.equal(item.title, expected.name);
        assert(item.imageUrl);
        const params = new URLSearchParams((item.path || item.query).split("?").pop());
        assert.equal(params.get("home"), `reference-${id}`);
        assert.equal(params.has("template"), false);
        assert.equal(params.has("isShare"), kind !== "favorite");
        if (kind === "favorite") assert.equal(item.imageUrl, expected.covers[0] || "/static/reference/default-home-share.jpg");
      }
      result.cases.push({action: "cold-open-shared-home", template: id, homeId: expected.id, title: expected.name,
        shareCoverPresent: true, timelineAndFavoriteParameters: true, screenshot: await shot(`template-${id}`), passed: true});
    }
    let page = await open(3);
    let items = await page.$$(".site-nav .nav-item");
    await items[1].tap();
    page = await route("pages/works/index");
    await page.waitFor(".works-page");
    assert.equal(page.query.home, "reference-3");
    assert.equal(page.query.isShare, "1");
    await page.waitFor(500);
    result.cases.push({action: "shared-home-to-works", screenshot: await shot("works"), passed: true});
    const work = await page.$(".list-item .img-wrap") || await page.$(".waterfall-item");
    assert(work);
    await work.tap();
    page = await route("packages/works/detail");
    await page.waitFor(".work-detail-page");
    // 等待入场动画和页面初始化完成，再执行自动化返回。
    await page.waitFor(2000);
    assert.equal(page.query.home, "reference-3");
    result.cases.push({action: "works-to-detail", homePreserved: true, visualAccepted: false, screenshot: await shot("detail"), passed: true});
    await mp.navigateBack();
    page = await route("pages/works/index");
    await page.waitFor(".site-nav");
    await page.waitFor(500);
    items = await page.$$(".site-nav .nav-item");
    await items[2].tap();
    page = await route("pages/about/index");
    await page.waitFor(".profile-name");
    assert.equal(page.query.home, "reference-3");
    assert.equal(page.query.isShare, "1");
    assert.equal(await (await page.$(".profile-name")).text(), "DIO美妆");
    result.cases.push({action: "works-to-about", screenshot: await shot("about"), passed: true});
    await page.waitFor(2000);
    assert.equal(result.exceptions.length, 0, "分享回归产生未处理异常");
    result.passed = true;
  } catch (failure) {result.failure = failure.message; process.exitCode = 1;}
  finally {
    await mp.evaluate(value => {if (value) wx.setStorageSync("yingji.session", value); else wx.removeStorageSync("yingji.session"); return true;}, before);
    result.sessionRestored = true;
    mp.removeListener("exception", onException);
    await fs.writeFile(`${directory}/shared-home-runtime.json`, JSON.stringify(result, null, 2) + "\n");
    await mp.disconnect();
  }
  console.log(JSON.stringify({passed: result.passed, cases: result.cases.length, sessionRestored: result.sessionRestored,
    formalWechatCardSent: false, failure: result.failure || null}));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
