const fs = require("node:fs/promises");
const path = require("node:path");
const {createHash} = require("node:crypto");
const assert = require("node:assert/strict");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";

async function capture(kind, port) {
  const mp = await automator.connect({wsEndpoint: `ws://127.0.0.1:${port}`});
  const result = {kind, referenceType: kind === "restored" ? "restored-code-local-fixture" : "replica-local-runtime", screenshots: [], steps: [], errors: []};
  mp.on("exception", error => result.errors.push(String(error.message || error)));
  async function shot(name) {
    const file = path.join(directory, `search-${kind}-${name}.png`);
    await mp.screenshot({path: file});
    result.screenshots.push({file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
  }
  try {
    if (kind === "restored") {
      const home = await mp.reLaunch("/pages/tab-page/pageIndex?userId=20");
      await home.waitFor(900);
      await mp.navigateTo("/pages/tab-page/page-work?userId=20");
    } else await mp.reLaunch("/pages/works/index?home=reference-3");
    let page = await mp.currentPage();
    await page.waitFor(900);
    const root = kind === "restored" ? await page.$('[u-i="e56389c0-0"]') : page;
    await (await root.$(".header-search-btn")).tap();
    const searchRoute = kind === "restored" ? "pages/common/search/index" : "pages/search/index";
    for (let attempt = 0; attempt < 30; attempt++) {
      page = await mp.currentPage();
      if (page.path === searchRoute) break;
      await page.waitFor(300);
    }
    await page.waitFor(700);
    assert.equal(page.path, kind === "restored" ? "pages/common/search/index" : "pages/search/index");
    result.entryRoute = page.path;
    result.initialResultItems = (await page.$$(".list-item")).length;
    assert.equal(result.initialResultItems, 0);
    await shot("initial");
    const input = await page.$(".m-input");
    await input.input("婚礼");
    await input.trigger("confirm", {value: "婚礼"});
    await page.waitFor(700);
    const names = await Promise.all((await page.$$(".work-name")).map(item => item.text()));
    assert(names.length > 0 && names.every(name => name.includes("婚礼")));
    result.steps.push({action: "search-keyword", keyword: "婚礼", count: names.length, names});
    result.geometry = {};
    for (const selector of [".m-search__wrap", ".m-search", ".list", ".list-item", ".work-image", ".work-name"]) {
      const item = await page.$(selector);
      if (item) result.geometry[selector] = {size: await item.size(), offset: await item.offset()};
    }
    await shot("keyword");
    await input.input("");
    await input.trigger("confirm", {value: ""});
    await page.waitFor(500);
    assert.equal((await page.$$(".list-item")).length, 20);
    await mp.pageScrollTo(100000);
    await page.waitFor(800);
    const allCount = (await page.$$(".list-item")).length;
    assert.equal(allCount, 21);
    result.steps.push({action: "clear-and-load-more", firstPage: 20, loaded: allCount});
    await shot("all-bottom");
    // The extracted original dereferences items[0].total on empty work results.
    // Keep that failure in the baseline, and check the new empty state separately.
    if (kind === "migrated") {
      await input.input("__onefolio_no_matching_work__");
      await input.trigger("confirm", {value: "__onefolio_no_matching_work__"});
      await page.waitFor(400);
      assert.equal((await page.$$(".list-item")).length, 0);
      assert.equal(await (await page.$(".empty-txt")).text(), "暂无相关作品");
      result.steps.push({action: "no-results", passed: true});
      await shot("empty");
    }
    const header = kind === "restored" ? await page.$('[u-i="f5e81874-0"]') : page;
    await (await header.$(kind === "restored" ? ".back-icon" : ".brand-back")).tap();
    await page.waitFor(500);
    result.returnRoute = (await mp.currentPage()).path;
    assert.equal(result.returnRoute, kind === "restored" ? "pages/tab-page/page-work" : "pages/works/index");
    return result;
  } finally {
    await mp.disconnect();
  }
}

(async () => {
  await fs.mkdir(directory, {recursive: true});
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, accepted: false, captures: []};
  for (const [kind, port] of [["restored", 9423], ["migrated", 9422]]) {
    result.captures.push(await capture(kind, port));
    await fs.writeFile(path.join(directory, "search-capture.json"), JSON.stringify(result, null, 2) + "\n");
  }
  console.log(JSON.stringify({captures: result.captures.map(item => ({kind: item.kind, screenshots: item.screenshots.length, steps: item.steps, errors: item.errors})), accepted: false}));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
