const fs = require("node:fs/promises");
const path = require("node:path");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const source = "../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored";
const target = ".reference-weapp";
const referenceUserId = "9000000001";

(async () => {
  const session = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-session.json", "utf8"));
  assert.equal(session.homeId, "qa-profile-20261104");
  const response = await fetch("http://127.0.0.1:8787/v1/me", {headers: {Authorization: `Bearer ${session.token}`}});
  assert.equal(response.status, 200);
  const account = await response.json(), home = account.home;
  assert(home.redbookQr && home.douyinQr);
  const profile = {indexName: home.name, mobile: home.phone, logoUrl: home.logo, area: (home.district || "").split(",").filter(Boolean),
    address: home.address, baseInfoId: home.id, lat: home.latitude, lon: home.longitude, intro: home.synopsis, wx: home.wechat,
    wxCodeUrl: home.qrCode, redBookPicUrl: home.redbookQr, dyUrl: home.douyinQr, sphId: home.finderUserName || "", covers: home.covers.map(url => ({url}))};
  await fs.writeFile(`${target}/fixtures/profile-owner.js`, "module.exports=" + JSON.stringify(profile) + ";\n", {mode: 0o600});
  await fs.chmod(`${target}/fixtures/profile-owner.js`, 0o600);
  const responses = require(path.resolve(`${target}/fixtures/responses.js`));
  const show = JSON.parse(JSON.stringify(responses["/user/showByUserId"]));
  show.homeInfo = {...show.homeInfo, userId: Number(referenceUserId), name: home.name, contactMobile: home.phone, synopsis: home.synopsis,
    logoUrl: home.logo, wechatNumber: home.wechat, wechatQrCodeUrl: home.qrCode, redBookPicUrl: home.redbookQr, dyUrl: home.douyinQr,
    sphId: home.finderUserName || "", address: home.address, regionName: home.district || "", lat: home.latitude, lon: home.longitude};
  const types = {home: 1, works: 2, about: 3, services: 4};
  show.navigationMenuList = home.menus.filter(menu => menu.enabled !== false).map((menu, index) => ({
    id: menu.id, name: menu.name, menuType: types[menu.kind], isFixed: menu.fixed ? 0 : 1, isEnabled: 0,
    orderNumber: index + 1, isJump: menu.jump ? 1 : 0, collectionId: menu.collectionId,
  }));
  show.memberStatus = home.memberStatus;
  const fixture = `// 合成访客ID仅用于本机基准，原版业务请求由本地快照处理。\nconst show = ${JSON.stringify(show)};\n` + `
exports.respond = function(key, body, activeId) {
  const id = body.userId || body.param?.userId || activeId;
  if (String(id) !== '${referenceUserId}') return {matched: false};
  if (key === '/user/showByUserId') return {matched: true, data: show};
  if (key === '/navigationMenu/getEnabledMenuList') return {matched: true, data: show.navigationMenuList};
  return {matched: false};
};\n`;
  await fs.writeFile(`${target}/fixtures/social-public.js`, fixture, {mode: 0o600});
  await fs.chmod(`${target}/fixtures/social-public.js`, 0o600);
  const requestFile = `${target}/service/request.js`;
  let request = await fs.readFile(requestFile, "utf8");
  if (!request.includes("social-public.js")) {
    request = "const socialPublic = require('../fixtures/social-public.js');\n" + request;
    request = request.replace("const management = navigationManagement.respond(key, body);", "const social = socialPublic.respond(key, body, activeId);\n const management = navigationManagement.respond(key, body);");
    request = request.replace("let data=management.matched?", "let data=social.matched?social.data:management.matched?");
    await fs.writeFile(requestFile, request);
  }
  const manifest = {preparedAt: new Date().toISOString(), referenceType: "restored-code-local-owner-and-visitor-fixture", productionCompared: false,
    homeId: home.id, syntheticPublicUserId: referenceUserId, qrRecognitionTested: false, files: [],
    adapters: ["仅修复sg-image注册路径", "原版Vuex初始化为本机QA账号快照", "访客合成ID读取本机QA资料与既有user-20展示快照", "官方SDK调用App.onShow模拟scene1007与isShare=1，复现分享启动状态", "业务请求使用本地适配器，图片读真实COS签名地址"],
    hiddenCode: "微博弹层缺少可达入口"};
  for (const relative of ["pages/sub-index/social", "hook/useSocialUpload.js"]) {
    await fs.cp(path.join(source, relative), path.join(target, relative), {recursive: true});
    const names = relative.endsWith(".js") ? [relative] : (await fs.readdir(path.join(source, relative))).filter(file => /\.(js|json|wxml|wxss)$/.test(file)).map(file => `${relative}/${file}`);
    for (const name of names) {
      const bytes = await fs.readFile(path.join(source, name));
      manifest.files.push({file: name, originalSHA256: createHash("sha256").update(bytes).digest("hex")});
      if (name.endsWith(".json")) {
        const config = JSON.parse(bytes);
        if (config.usingComponents?.["sg-image"]) {
          config.usingComponents["sg-image"] = "/components/sg-image/index";
          await fs.writeFile(path.join(target, name), JSON.stringify(config, null, 2) + "\n");
        }
      }
    }
  }
  await fs.writeFile("evidence/visual-reference/2026-11-04/social-baseline-provenance.json", JSON.stringify(manifest, null, 2) + "\n");
  console.log(JSON.stringify({sourcePages: 3, productionCompared: false, syntheticVisitorId: referenceUserId, credentialsExported: false}));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
