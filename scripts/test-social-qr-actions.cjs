const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";

(async () => {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  try {
    if (process.argv.includes("--verify-cancel")) {
      const page = await mp.currentPage();
      assert.equal(page.path, "pages/portfolio/index");
      assert(await page.$(".qr-popup-image"));
      await (await page.$(".qr-popup-close")).tap(); await page.waitFor(450);
      assert.equal(await page.$(".qr-popup-image"), null);
      const file = `${directory}/social-longpress-cancelled.png`; await mp.screenshot({path: file});
      await fs.writeFile(`${directory}/social-longpress-runtime.json`, JSON.stringify({checkedAt: new Date().toISOString(), productionCompared: false,
        realNativeMenuOpened: true, cancellation: "后台computer-use点击实际取消项", popupRetainedAfterMenuCancel: true, closeButtonPassed: true,
        savePhotoResultTested: false, shareSent: false, favouritePersistedTested: false, passed: true, screenshot: {file, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex")}}, null, 2) + "\n");
      await mp.reLaunch("/pages/home/index");
      console.log(JSON.stringify({cancelAndClosePassed: true}));
      return;
    }
    const page = await mp.reLaunch("/pages/portfolio/index?home=qa-profile-20261104&isShare=1");
    await page.waitFor(2000);
    for (let repeat = 0; repeat < 3; repeat++) {await mp.pageScrollTo(100000); await page.waitFor(400);}
    await (await page.$$(".socials .social-item"))[2].tap(); await page.waitFor(".qr-popup-image"); await page.waitFor(400);
    await (await page.$(".qr-popup-image")).longpress(); await page.waitFor(500);
    await mp.screenshot({path: `${directory}/social-longpress-native-menu.png`});
    console.log(JSON.stringify({longpressDispatched: true, nativeCancellationPending: true}));
  } finally {await mp.disconnect();}
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
