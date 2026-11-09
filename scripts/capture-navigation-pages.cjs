const fs = require("node:fs/promises");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";

async function capture(kind) {
  const restored = kind === "restored";
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const result = {kind, productionCompared: false, referenceType: "restored-code-local-owner-fixture", wholeFeatureAccepted: false, screenshots: [], geometry: {}};
  let previous;
  async function shot(name, page, selectors) {
    const file = `${directory}/navigation-paired-${kind}-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
    result.geometry[name] = {};
    for (const [key, source, target = source] of selectors) {
      const element = await page.$(restored ? source : target);
      if (element) result.geometry[name][key] = {size: await element.size(), offset: await element.offset()};
    }
  }
  try {
    if (!restored) {
      previous = await mp.evaluate(() => wx.getStorageSync("yingji.session") || null);
      const qa = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-session.json", "utf8"));
      if (qa.homeId !== "qa-profile-20261104") throw new Error("Unexpected test owner");
      await mp.evaluate(value => {wx.setStorageSync("yingji.session", value); return true;}, qa);
    }
    let page = await mp.reLaunch(restored ? "/pages/sub-index/navigator-name/index" : "/pages/navigation/index");
    await page.waitFor(".navigator-item"); await page.waitFor(600);
    await shot("list", page, [["list", ".navigator-list"], ["row", ".navigator-item"], ["tips", ".txt-wrap"], ["extra", ".horitical-wrap", ".navigation-extra"]]);
    await (await page.$$(".navigator-eidt-icon"))[1].tap(); await page.waitFor(".popup-wrap"); await page.waitFor(600);
    await shot("name-popup", page, [["popup", ".popup-wrap"], ["header", ".popup-title"], ["input", ".input-wrap"], ["counter", ".len-limit"]]);
    await (await page.$(".popup-title .cancel")).tap(); await page.waitFor(500);
    page = await mp.navigateTo(restored ? "/pages/sub-index/mul-menu/index" : "/pages/multiple-work-menus/index");
    await page.waitFor(".add-btn"); await page.waitFor(500);
    await shot("multiple-menus", page, [["container", ".container"], ["tips", ".txt"], ["link", ".link"]]);
    await (await page.$(".link")).tap();
    for (let attempt = 0; attempt < 60; attempt++) {
      page = await mp.currentPage();
      if (page?.path === (restored ? "pages/sub-index/mul-menu/intro" : "pages/multiple-work-menus/intro")) break;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    await page.waitFor(".image"); await page.waitFor(1400);
    await shot("guide-top", page, [["container", ".container"], ["image", ".image"], ["text", ".txt"], ["button", ".btn"]]);
    await mp.pageScrollTo(100000); await page.waitFor(500);
    await shot("guide-bottom", page, []);
    console.log(JSON.stringify({kind, screenshots: result.screenshots.length, productionCompared: false}));
  } catch (failure) {result.failure = failure.message; throw failure;}
  finally {
    if (!restored && previous !== undefined) await mp.evaluate(value => {if (value) wx.setStorageSync("yingji.session", value); else wx.removeStorageSync("yingji.session"); return true;}, previous);
    await fs.writeFile(`${directory}/navigation-paired-${kind}-capture.json`, JSON.stringify(result, null, 2) + "\n");
    await mp.disconnect();
  }
}

if (require.main === module) capture(process.argv[2] || "migrated").catch(error => {console.error(error.stack); process.exitCode = 1;});
module.exports = {capture};
