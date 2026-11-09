const fs = require("node:fs/promises");
const path = require("node:path");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const source = "../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored";
const target = ".reference-weapp";

(async () => {
  const session = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-session.json", "utf8"));
  assert.equal(session.homeId, "qa-profile-20261104");
  const response = await fetch("http://127.0.0.1:8787/v1/me/navigation", {headers: {Authorization: `Bearer ${session.token}`}});
  assert.equal(response.status, 200);
  const current = await response.json();
  const types = {home: 1, works: 2, about: 3, services: 4};
  const menus = current.items.map(menu => ({id: menu.id, name: menu.name, menuType: types[menu.kind], isEnabled: menu.enabled ? 0 : 1,
    isFixed: menu.fixed ? 0 : 1, orderNumber: menu.orderNumber, collectionId: menu.collectionId, isJump: menu.jump ? 1 : 0}));
  const fixture = `// 本机独立验收账号的导航快照，所有变更只在当前JS进程内生效。\nconst menus = ${JSON.stringify(menus, null, 2)};\n` + `
exports.respond = function(key, body) {
  if (key === '/navigationMenu/getCurrentLogin') return {matched: true, data: menus};
  if (key === '/navigationMenu/list' && body.menuType === 2 && body.isFixed === 1)
    return {matched: true, data: menus.filter(menu => menu.menuType === 2 && menu.isFixed === 1)};
  if (key === '/navigationMenu/toggleEnabled' || key === '/navigationMenu/edit') {
    const menu = menus.find(item => item.id === body.id);
    if (!menu) throw new Error('Local navigation fixture menu missing');
    if (key === '/navigationMenu/toggleEnabled') menu.isEnabled = body.isEnabled;
    else menu.name = body.name;
    return {matched: true, data: {}};
  }
  const page = getCurrentPages().slice(-1)[0];
  if (key === '/navigationMenu/getEnabledMenuList' && page?.route.startsWith('pages/sub-index/'))
    return {matched: true, data: menus.filter(menu => menu.isEnabled === 0)};
  return {matched: false};
};\n`;
  await fs.writeFile(`${target}/fixtures/navigation-management.js`, fixture);
  const requestFile = `${target}/service/request.js`;
  let request = await fs.readFile(requestFile, "utf8");
  if (!request.includes("navigation-management.js")) {
    request = "const navigationManagement = require('../fixtures/navigation-management.js');\n" + request;
    request = request.replace("let data=picker[key]===undefined?", "const management = navigationManagement.respond(key, body);\n let data=management.matched?management.data:picker[key]===undefined?");
    await fs.writeFile(requestFile, request);
  }
  const manifest = {preparedAt: new Date().toISOString(), productionCompared: false, referenceType: "restored-code-local-owner-navigation-fixture",
    homeId: session.homeId, source: path.resolve(source), files: [], adapters: ["导航API读取独立本机账号快照，编辑只改内存", "原版Vuex会员等级设为高级版，与本机账号一致", "sg-image注册路径修复"]};
  for (const relative of ["pages/sub-index/navigator-name", "pages/sub-index/mul-menu", "components/m-input"]) {
    await fs.cp(path.join(source, relative), path.join(target, relative), {recursive: true});
    for (const file of await fs.readdir(path.join(target, relative))) {
      if (!/\.(js|json|wxml|wxss)$/.test(file)) continue;
      const original = await fs.readFile(path.join(source, relative, file));
      manifest.files.push({file: `${relative}/${file}`, originalSHA256: createHash("sha256").update(original).digest("hex")});
      if (file.endsWith(".json")) {
        const config = JSON.parse(original);
        if (config.usingComponents?.["sg-image"]) {
          config.usingComponents["sg-image"] = "/components/sg-image/index";
          await fs.writeFile(path.join(target, relative, file), JSON.stringify(config, null, 2) + "\n");
        }
      }
    }
  }
  for (const file of ["disable-edit.png", "delete-icon.png", "add-icon.png"])
    await fs.copyFile(`${source}/static/navigator/${file}`, `${target}/static/navigator/${file}`);
  const appFile = `${target}/app.js`;
  let app = await fs.readFile(appFile, "utf8");
  if (!app.includes("// NAVIGATION_LOCAL_OWNER")) {
    app = app.replace('m().app.mount("#app")', '// NAVIGATION_LOCAL_OWNER\ns.store.commit("setVipInfo", 2);\nm().app.mount("#app")');
    await fs.writeFile(appFile, app);
  }
  await fs.writeFile("evidence/visual-reference/2026-11-04/navigation-baseline-provenance.json", JSON.stringify(manifest, null, 2) + "\n");
  console.log(JSON.stringify({menus: menus.length, originalBusinessWrites: false, originalLayoutModified: false}));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
