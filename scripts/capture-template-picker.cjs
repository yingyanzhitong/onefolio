const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";

async function capture(kind) {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const restored = kind === "restored";
  const result = {kind, productionCompared: false, accepted: false, screenshots: [], geometry: {}, steps: []};
  async function waitRoute(route) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const page = await mp.currentPage();
      if (page?.path === route) return page;
      if (page) await page.waitFor(250);
    }
    throw new Error(`Route did not open: ${route}`);
  }
  async function shot(name) {
    const file = `${directory}/template-picker-${kind}-${name}.png`;
    await mp.screenshot({path: file});
    result.screenshots.push({name, file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
  }
  try {
    await mp.reLaunch(restored ? "/pages/tab-page/pageIndex?userId=20" : "/pages/home/index");
    let page = await mp.navigateTo(restored ? "/pages/sub-index/module-select/index" : "/pages/templates/index");
    await page.waitFor(".module-item");
    await page.waitFor(1200);
    const items = await page.$$(".module-item");
    assert.equal(items.length, 10);
    result.names = await Promise.all((await page.$$(".name")).map(element => element.text()));
    assert.deepEqual(result.names, ["星图", "拾梦", "远山", "初见", "摇曳", "牧野", "归尘", "云浮", "观雪", "迷失"]);
    assert((await items[2].attribute("class")).includes("select"));
    for (const selector of [".p-module", ".module-list", ".module-item", ".swiper-img", ".name", ".action-btns", ".action-btn"]) {
      const element = await page.$(selector);
      const styles = {};
      for (const property of ["font-family", "font-size", "line-height", "vertical-align", "display"])
        styles[property] = await element.style(property);
      result.geometry[selector] = {size: await element.size(), offset: await element.offset(), styles};
    }
    for (const [name, top] of [["top", 0], ["middle", 850], ["bottom", 100000]]) {
      await mp.pageScrollTo(top);
      await page.waitFor(600);
      await shot(name);
    }
    await items[9].tap();
    await page.waitFor(".go-use");
    await shot("selected10");
    result.steps.push({action: "select-template-10", selectedOnly: true});
    if (!restored) {
      await (await page.$(".go-use")).tap();
      await page.waitFor(".used");
      result.steps.push({action: "apply-template-10", currentLabel: await (await page.$(".used")).text()});
      await shot("saved10");
      await items[2].tap();
      await page.waitFor(".go-use");
      await (await page.$(".go-use")).tap();
      await page.waitFor(".used");
      await (await page.$(".view-case")).tap();
      page = await waitRoute("pages/portfolio/index");
      await page.waitFor(".home-template");
      assert.equal(page.path, "pages/portfolio/index");
      assert.equal(page.query.home, "reference-3");
      await page.waitFor(700);
      await shot("case3");
      result.steps.push({action: "view-case", route: page.path, home: page.query.home});
      await mp.navigateBack();
      page = await waitRoute("pages/templates/index");
      await (await page.$(".used")).tap();
      page = await waitRoute("pages/portfolio/index");
      await page.waitFor(".home-template");
      assert.equal(page.path, "pages/portfolio/index");
      assert.equal(page.query.home, "demo");
      assert.equal(page.query.template, "3");
      await shot("own-preview3");
      result.steps.push({action: "preview-own-home", route: page.path, home: page.query.home, template: page.query.template});
      await mp.navigateBack();
      page = await waitRoute("pages/templates/index");
      await page.waitFor(".module-item.select");
      await page.waitFor(500);
      await mp.pageScrollTo(0);
    }
    await fs.writeFile(`${directory}/template-picker-${kind}-capture.json`, JSON.stringify(result, null, 2) + "\n");
    console.log(JSON.stringify({kind, screenshots: result.screenshots.length, steps: result.steps, accepted: false}));
    return result;
  } catch (error) {
    result.failure = error.message;
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    await fs.writeFile(`${directory}/template-picker-${kind}-failed-${stamp}.json`, JSON.stringify(result, null, 2) + "\n");
    throw error;
  } finally {
    await mp.disconnect();
  }
}

if (require.main === module) capture(process.argv[2] || "migrated").catch(error => {console.error(error.stack); process.exitCode = 1;});
module.exports = {capture};
