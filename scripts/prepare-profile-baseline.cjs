// 只读本机基准。使用独立验收账号快照，不连接原版业务接口。
const fs = require("node:fs/promises");
const path = require("node:path");
const {createHash} = require("node:crypto");
const assert = require("node:assert/strict");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const source = "../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored";
const destination = ".reference-weapp";
const pages = ["edit-index", "index-info", "index-name", "contact-mobile", "index-intro", "wx"];

(async () => {
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  let account;
  try {
    account = await mp.evaluate(() => new Promise(resolve => {
      const session = wx.getStorageSync("yingji.session");
      wx.request({url: "http://127.0.0.1:8787/v1/me", header: {Authorization: `Bearer ${session?.token}`},
        success: response => resolve(response.data), fail: () => resolve(null)});
    }));
  } finally {await mp.disconnect();}
  assert.equal(account?.home?.id, "qa-profile-20261104");
  const home = account.home;
  const indexInfo = {indexName: home.name, mobile: home.phone, logoUrl: home.logo, area: (home.district || "").split(",").filter(Boolean),
    address: home.address, baseInfoId: home.id, lat: home.latitude, lon: home.longitude, intro: home.synopsis, wx: home.wechat,
    wxCodeUrl: home.qrCode, redBookPicUrl: home.redbookQr || "", dyUrl: home.douyinQr || "", sphId: home.finderUserName || "", covers: home.covers.map(url => ({url}))};
  await fs.writeFile(`${destination}/fixtures/profile-owner.js`, `module.exports=${JSON.stringify(indexInfo)};\n`, {mode: 0o600});
  await fs.chmod(`${destination}/fixtures/profile-owner.js`, 0o600);
  const manifest = {preparedAt: new Date().toISOString(), referenceType: "restored-code-local-owner-fixture", productionCompared: false, homeId: home.id,
    requestMode: "existing local read-only fixture adapter", files: [], adapters: [
      "将sg-image的相对注册路径修复为主包组件路径",
      "chooseLocation替换为只返回null的本地空适配器，地图功能未运行也未验收",
      "签名COS图片保留完整URL，跳过原版专用图片处理后缀，其他图片处理不变",
      "启动时将独立本机验收账号快照注入原版Vuex，页面不向原版服务发送写请求"
    ]};
  for (const name of pages) {
    const relative = `pages/sub-index/${name}`;
    await fs.cp(path.join(source, relative), path.join(destination, relative), {recursive: true});
    for (const extension of ["js", "json", "wxml", "wxss"]) {
      const file = `${relative}/index.${extension}`;
      const bytes = await fs.readFile(path.join(source, file));
      manifest.files.push({file, originalSHA256: createHash("sha256").update(bytes).digest("hex")});
    }
    const configFile = `${destination}/${relative}/index.json`;
    const config = JSON.parse(await fs.readFile(configFile, "utf8"));
    config.usingComponents["sg-image"] = "/components/sg-image/index";
    await fs.writeFile(configFile, JSON.stringify(config, null, 2) + "\n");
  }
  await fs.cp(`${source}/components/m-textarea`, `${destination}/components/m-textarea`, {recursive: true});
  const textareaConfig = `${destination}/components/m-textarea/index.json`;
  const textarea = JSON.parse(await fs.readFile(textareaConfig, "utf8"));
  textarea.usingComponents["sg-image"] = "/components/sg-image/index";
  await fs.writeFile(textareaConfig, JSON.stringify(textarea, null, 2) + "\n");
  const brand = `${destination}/pages/sub-index/index-info/index.js`;
  let code = await fs.readFile(brand, "utf8");
  assert(code.includes('requirePlugin("chooseLocation")'));
  code = code.replace('requirePlugin("chooseLocation")', '({getLocation: () => null})');
  code = code.replace('f.value.logoUrl + "?imageView2/1/w/200/q/75"', 'f.value.logoUrl + (f.value.logoUrl.includes("q-signature=") ? "" : "?imageView2/1/w/200/q/75")');
  await fs.writeFile(brand, code);
  const appFile = `${destination}/app.js`;
  const marker = "// PROFILE_LOCAL_FIXTURE_START";
  const endMarker = "// PROFILE_LOCAL_FIXTURE_END";
  let app = await fs.readFile(appFile, "utf8");
  if (app.includes(marker)) app = app.slice(0, app.indexOf(marker)) + app.slice(app.indexOf(endMarker) + endMarker.length + 1);
  const injection = `${marker}\nconst profileOwner = require('./fixtures/profile-owner.js');\ns.store.commit('setIndexInfo', profileOwner);\ns.store.commit('setTmpBaseInfo', profileOwner);\ns.store.commit('setUserInfo', {uuid: profileOwner.baseInfoId, mobile: profileOwner.mobile});\n${endMarker}\n`;
  assert(app.includes('m().app.mount("#app")'));
  app = app.replace('m().app.mount("#app")', injection + 'm().app.mount("#app")');
  await fs.writeFile(appFile, app);
  await fs.writeFile("evidence/visual-reference/2026-11-04/profile-baseline-provenance.json", JSON.stringify(manifest, null, 2) + "\n");
  console.log(JSON.stringify({pages: pages.length, productionCompared: false, mapVerified: false, credentialExported: false}));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
