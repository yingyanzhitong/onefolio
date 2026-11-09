const fs = require("node:fs/promises");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";
const routes = [
  ["brand", "pages/sub-index/index-info/index", "pages/brand-info/index", ".logo-wrap"],
  ["name", "pages/sub-index/index-name/index", "pages/profile-name/index", ".input-card"],
  ["phones", "pages/sub-index/contact-mobile/index", "pages/profile-phones/index", ".phone-input"],
  ["intro", "pages/sub-index/index-intro/index", "pages/profile-intro/index", ".textarea"],
  ["wechat", "pages/sub-index/wx/index", "pages/profile-wechat/index", ".wx-title"],
];

async function capture(kind) {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  const result = {kind, productionCompared: false, sourceVisualAccepted: false, screenshots: [], geometry: {}};
  try {
    for (const [name, source, target] of routes) {
      const page = await mp.reLaunch(`/${kind === "restored" ? source : target}`);
      await page.waitFor(1400);
      const file = `${directory}/profile-paired-${kind}-${name}.png`;
      await mp.screenshot({path: file});
      result.screenshots.push({name, file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")});
      result.geometry[name] = {};
      const selectors = name === "brand" ? [".logo-wrap", ".horitical-item", ".split-space"] : name === "wechat" ? [".wx-title", ".wx-code"] : name === "intro" ? [".textarea", ".global-btn"] : [".input-card", ".global-btn", ".tips"];
      for (const selector of selectors) {
        const element = await page.$(selector);
        if (element) result.geometry[name][selector] = {size: await element.size(), offset: await element.offset()};
      }
    }
    console.log(JSON.stringify({kind, screenshots: result.screenshots.length}));
  } catch (error) {result.failure = error.message; throw error;}
  finally {
    await fs.writeFile(`${directory}/profile-paired-${kind}-capture.json`, JSON.stringify(result, null, 2) + "\n");
    await mp.disconnect();
  }
}

if (require.main === module) capture(process.argv[2] || "migrated").catch(error => {console.error(error.stack); process.exitCode = 1;});
module.exports = {capture};
