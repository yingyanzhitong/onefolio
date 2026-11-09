const fs = require("node:fs/promises");
const {createHash} = require("node:crypto");
const assert = require("node:assert/strict");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";

async function capture(kind) {
  const restored = kind === "restored";
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const result = {kind, productionCompared: false, wholeFeatureAccepted: false, screenshots: [], geometry: {}};
  let previous;
  let expectedFinder;
  async function shot(name, page, selectors) {
    const file = `${directory}/social-paired-${kind}-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
    result.geometry[name] = {};
    for (const selector of selectors) {
      const element = await page.$(selector);
      if (element) result.geometry[name][selector] = {size: await element.size(), offset: await element.offset()};
    }
  }
  async function open(route) {
    const page = await mp.reLaunch(restored ? `/pages/sub-index/social/${route}` : `/pages/social/${route}`);
    await page.waitFor(700);
    return page;
  }
  try {
    if (!restored) {
      previous = await mp.evaluate(() => wx.getStorageSync("yingji.session") || null);
      const qa = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-session.json", "utf8"));
      await mp.evaluate(value => {wx.setStorageSync("yingji.session", value); return true;}, qa);
      const response = await fetch("http://127.0.0.1:8787/v1/me", {headers: {Authorization: `Bearer ${qa.token}`}});
      assert.equal(response.status, 200);
      const {home} = await response.json();
      expectedFinder = home.finderUserName || "";
      result.profileContentSHA256 = createHash("sha256").update(JSON.stringify([home.name, home.phone, home.wechat, home.synopsis, home.district || "", home.address, expectedFinder])).digest("hex");
    } else {
      const profile = JSON.parse((await fs.readFile(".reference-weapp/fixtures/profile-owner.js", "utf8")).replace(/^module.exports=/, "").replace(/;\s*$/, ""));
      expectedFinder = profile.sphId;
      result.profileContentSHA256 = createHash("sha256").update(JSON.stringify([profile.indexName, profile.mobile, profile.wx, profile.intro, profile.area.join(","), profile.address, expectedFinder])).digest("hex");
    }
    let page = await open("index"); await page.waitFor(".social-item");
    await shot("list", page, [".social-item", ".social-txt"]);
    await (await page.$$(".social-item"))[2].tap(); await page.waitFor(".social-popup"); await page.waitFor(500);
    const finderInput = await page.$(restored ? ".social-popup input" : ".finder-input");
    assert.equal(await finderInput.value(), expectedFinder);
    result.finderContentVerified = true;
    await shot("finder-popup", page, [".social-popup", ".social-popup__title", ".social-popup__content", ".copy-txt"]);
    await (await page.$(".social-popup__title .left")).tap(); await page.waitFor(400);
    for (const platform of ["xhs", "douyin"]) {
      page = await open(platform); await page.waitFor(".preview-area"); await page.waitFor(700);
      await shot(`${platform}-saved`, page, [".p-social-upload", ".preview-area", ".code-img", ".btn-wrap", ".global-btn"]);
      await (await page.$(".del-icon")).tap(); await page.waitFor(".upload-card"); await page.waitFor(300);
      await shot(`${platform}-empty`, page, [".upload-card", ".upload-area", ".upload-box", ".upload-text", ".global-btn"]);
    }
    page = await mp.reLaunch(restored ? "/pages/tab-page/pageIndex?userId=9000000001&isShare=1" : "/pages/portfolio/index?home=qa-profile-20261104&isShare=1");
    if (restored) {
      await mp.evaluate(() => {
        const app = getApp();
        if (typeof app.onShow !== "function") throw new Error("Original App.onShow unavailable");
        app.onShow({path: "pages/tab-page/pageIndex", scene: 1007, query: {userId: "9000000001", isShare: "1"}, referrerInfo: {}, shareTicket: ""});
        return true;
      });
      result.syntheticShareLifecycleInvoked = true;
    }
    await page.waitFor(2200);
    for (let attempt = 0; attempt < 3; attempt++) {await mp.pageScrollTo(100000); await page.waitFor(500);}
    let contact;
    if (restored) {
      const module = await page.$('[u-i="74c5813f-2"]');
      if (!module) {
        await mp.screenshot({path: `${directory}/social-restored-public-missing.png`});
        const data = await page.data();
        console.log(JSON.stringify({path: page.path, mounted: Boolean(data.c), template3: Boolean(data.i), loading: Boolean(data.b), keys: Object.keys(data)}));
        throw new Error("Original template-3 component did not mount");
      }
      contact = await module.$('[u-i="27dc16ca-5"]');
      if (!contact) throw new Error("Original contact component not found");
    }
    for (const [platform, index] of [["xhs", 2], ["douyin", 3]]) {
      const controls = restored ? await contact.$$(".social-item") : await page.$$(".socials .social-item");
      await controls[index].tap(); await page.waitFor(600);
      await shot(`${platform}-visitor`, page, []);
      const popup = restored ? await contact.$(`[u-i="249074c3-${platform === "xhs" ? 2 : 1}"]`) : await page.$(".original-social-popup");
      if (!popup) throw new Error("Social QR popup did not mount");
      if (restored && !(await popup.data("f"))) throw new Error("Original social QR popup not visible");
      for (const selector of [".qr-popup-image", ".qr-popup-close"]) {
        const element = await popup.$(selector);
        result.geometry[`${platform}-visitor`][selector] = {size: await element.size(), offset: await element.offset()};
      }
      if (restored) {
        await (await popup.$(".qr-popup-close")).tap();
      } else await (await page.$(".qr-popup-close")).tap();
      await page.waitFor(400);
      if (restored && await popup.data("f")) throw new Error("Original social QR popup failed to close");
    }
    console.log(JSON.stringify({kind, screenshots: result.screenshots.length, productionCompared: false}));
  } catch (failure) {result.failure = failure.message; throw failure;}
  finally {
    if (!restored && previous !== undefined) await mp.evaluate(value => {if (value) wx.setStorageSync("yingji.session", value); else wx.removeStorageSync("yingji.session"); return true;}, previous);
    const file = result.failure ? `${directory}/social-paired-${kind}-failed-${Date.now()}.json` : `${directory}/social-paired-${kind}-capture.json`;
    await fs.writeFile(file, JSON.stringify(result, null, 2) + "\n");
    await mp.disconnect();
  }
}
if (require.main === module) capture(process.argv[2] || "migrated").catch(error => {console.error(error.stack); process.exitCode = 1;});
module.exports = {capture};
