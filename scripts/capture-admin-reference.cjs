// Connect only. The target capture is deferred while its native file picker is pending.
const fs = require("node:fs/promises");
const {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const manifest = "evidence/visual-reference/admin-entry-capture.json";
async function capture(kind, port) {
  const mp = await automator.connect({wsEndpoint: `ws://127.0.0.1:${port}`});
  const original = kind === "restored";
  const row = {kind, viewerState: "guest", route: original ? "pages/msg/index" : "pages/messages/index", screenshots: [], captureSHA256: {}, geometry: {}, actions: []};
  try {
    if (!original) {
      const state = await mp.evaluate(() => ({authenticated: Boolean(wx.getStorageSync("yingji.session")?.token), messageRouteBuilt: __wxConfig.pages.includes("pages/messages/index")}));
      if (state.authenticated || !state.messageRouteBuilt) throw new Error("Target capture deferred: complete the active upload, build and sign out first");
    }
    let page = await mp.reLaunch(`/${row.route}`);
    await page.waitFor(1200);
    const loggedIn = original ? Boolean(await page.$(".msg-list")) : await mp.evaluate(() => Boolean(wx.getStorageSync("yingji.session")?.token));
    if (loggedIn) throw new Error("Guest comparison requires signed-out state; existing account was left unchanged");
    row.membership = await (await page.$(".vip-info .name")).text();
    row.customerService = await (await page.$(".contact-us")).text();
    for (const selector of [".p-msg", ".m-header", ".vip-info", ".contact-us"]) {
      const root = original && selector === ".m-header" ? await page.$('[u-i="315f897b-0"]') : page;
      const element = await root.$(selector);
      if (!element) throw new Error(`Missing ${selector}`);
      row.geometry[selector] = {size: await element.size(), offset: await element.offset()};
    }
    async function screenshot(state) {
      const file = `evidence/visual-reference/admin-${kind}-${state}.png`;
      await mp.screenshot({path: file});
      row.screenshots.push(file);
      row.captureSHA256[file] = createHash("sha256").update(await fs.readFile(file)).digest("hex");
    }
    await screenshot("guest-messages");
    await (await page.$(".custom-icon")).tap();
    await page.waitFor(500);
    let drawer = page;
    if (original) {
      drawer = null;
      for (const component of await page.$$('[u-i]')) {
        if (await component.attribute("u-i") === "315f897b-3,315f897b-2") {drawer = component; break;}
      }
      if (!drawer) throw new Error("Original slotted drawer component missing");
    }
    const panel = await drawer.$(".m-left-content");
    if (!panel) throw new Error("Drawer content missing after open");
    row.drawerUser = await (await drawer.$(".user-baseinfo .name")).text();
    row.geometry.drawer = {size: await panel.size(), offset: await panel.offset()};
    row.actions.push({action: "open-drawer", contentFound: true});
    await screenshot("guest-message-drawer");
    const popup = original ? await page.$('[u-i="315f897b-2"]') : page;
    await (await popup.$(".popup-mask")).tap();
    await page.waitFor(500);
    const closed = original ? !await popup.data("a") : !await page.$(".workbench-drawer");
    if (!closed) throw new Error("Drawer did not close");
    row.actions.push({action: "close-drawer", closed});
    await screenshot("guest-messages-closed");
    if (!process.argv.includes("--tabs")) return row;
    const tabs = original ? await page.$('[u-i="315f897b-1"]') : page;
    await (await tabs.$$(".tabbar-item"))[0].tap();
    await page.waitFor(900);
    page = await mp.currentPage();
    const homeRoute = original ? "pages/index/index" : "pages/home/index";
    if (page.path !== homeRoute) throw new Error("Messages to workbench tab did not redirect");
    row.actions.push({action: "messages-to-workbench", route: page.path, stackDepth: (await mp.pageStack()).length});
    await screenshot("guest-workbench-from-messages");
    let homeTabs = page;
    if (original) {
      homeTabs = null;
      for (const component of await page.$$('[u-i]')) {
        if (await component.$(".tabbar")) {homeTabs = component; break;}
      }
      if (!homeTabs) throw new Error("Workbench tabbar component missing");
    }
    await (await homeTabs.$$(".tabbar-item"))[2].tap();
    await page.waitFor(900);
    page = await mp.currentPage();
    if (page.path !== row.route) throw new Error("Workbench to messages tab did not redirect");
    row.actions.push({action: "workbench-to-messages", route: page.path, stackDepth: (await mp.pageStack()).length});
    return row;
  } catch (error) {error.partialCapture = row; throw error;}
  finally {await mp.disconnect();}
}
(async () => {
  const kind = process.argv.includes("--target") ? "migrated" : "restored";
  let result = {referenceType: "restored-code-local-fixture", productionScreenshot: false, wholeFeatureAccepted: false, captures: [], errors: []};
  try {result = JSON.parse(await fs.readFile(manifest, "utf8"));} catch (error) {if (error.code !== "ENOENT") throw error;}
  result.errors = result.errors.filter(c => c.kind !== kind);
  try {
    const row = await capture(kind, kind === "restored" ? process.env.YINGJI_REFERENCE_AUTOMATION_PORT || 9423 : process.env.YINGJI_AUTOMATION_PORT || 9422);
    result.captures = result.captures.filter(c => c.kind !== kind);
    result.captures.push(row);
  } catch (error) {
    result.errors.push({kind, error: error.message, partialCapture: error.partialCapture});
    process.exitCode = 1;
  }
  await fs.writeFile(manifest, JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify({captures: result.captures.map(c => ({kind: c.kind, screenshots: c.screenshots.length})), errors: result.errors}));
})();
