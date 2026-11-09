const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const destination = '.reference-weapp';
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const session = JSON.parse(await fs.readFile('backend/.tmp/services-qa-session.json'));
  const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${session.token}`}});
  assert.equal(response.status, 200);
  const {home, plan} = await response.json();
  await fs.writeFile(`${destination}/fixtures/service-owner.js`, 'module.exports=' + JSON.stringify({homeId: home.id}) + ';\n', {mode: 0o600});
  let app = await fs.readFile(`${destination}/app.js`, 'utf8');
  if (!app.includes('SERVICES_LOCAL_OWNER')) {
    app = app.replace('m().app.mount("#app"), exports.createApp = m;', `// SERVICES_LOCAL_OWNER\nconst serviceOwner = require('./fixtures/service-owner.js');\ns.store.commit('setUserId', serviceOwner.homeId);\ns.store.commit('setUserInfo', {uuid: serviceOwner.homeId});\nm().app.mount("#app"), exports.createApp = m;`);
    await fs.writeFile(`${destination}/app.js`, app);
  }
  const packages = home.services.map(item => ({id: item.id, name: item.name, amount: item.amount, deposit: item.deposit ?? '',
    isOpen: item.published === false ? 1 : 0, serviceDetails: item.description || '', tips: item.tips || '',
    servicePackagePics: (item.images || [item.cover]).map((url, index) => ({id: `image-${index}`, url, isCover: index === 0 ? 1 : 0}))}));
  const menus = (home.menus || []).map((menu, index) => ({id: menu.id, name: menu.name, menuType: {home: 1, works: 2, about: 3, services: 4}[menu.kind], isEnabled: menu.enabled === false ? 1 : 0, isFixed: menu.fixed ? 0 : 1, orderNumber: index + 1}));
  const fixture = {packages, menus, sort: home.serviceSort || 0};
  const code = `const fixture=${JSON.stringify(fixture)};
exports.respond=(key,body)=>{
 if(key==='/servicePackage/pageList')return {matched:true,data:{items:fixture.packages,total:fixture.packages.length}};
 if(key==='/servicePackage/getById')return {matched:true,data:fixture.packages.find(item=>item.id===body.id)};
 if(key==='/config/queryUserPackageSort')return {matched:true,data:{id:'qa-service-sort',configValue:String(fixture.sort)}};
 if(key.includes('/navigationMenu/'))return {matched:true,data:fixture.menus.filter(item=>!key.includes('getEnabled')||item.isEnabled===0)};
 return {matched:false};
};\n`;
  await fs.writeFile(`${destination}/fixtures/service-management.js`, code, {mode: 0o600});
  let request = await fs.readFile(`${destination}/service/request.js`, 'utf8');
  if (!request.includes('service-management.js')) {
    request = "const serviceManagement = require('../fixtures/service-management.js');\n" + request;
    request = request.replace('let data=workDisplayEditor[key]', 'const serviceSnapshot=serviceManagement.respond(key,body);\n let data=serviceSnapshot.matched?serviceSnapshot.data:workDisplayEditor[key]');
    await fs.writeFile(`${destination}/service/request.js`, request);
  }
  const manifest = JSON.parse(await fs.readFile(`${directory}/service-management-source.json`));
  manifest.localFixtureSHA256 = createHash('sha256').update(code).digest('hex');
  manifest.preparedAt = new Date().toISOString(); manifest.referenceType = 'restored-code-local-owner-fixture';
  manifest.adapters = ['当前独立套餐QA账号快照，所有原版基准请求走本机快照，未调用原版生产写接口', '菜单及套餐协议按恢复源码字段映射，名称、金额、定金、说明、图片与公开状态保持相同', '补齐sg-image注册，保留已有真实COS签名图片参数适配', '按独立账号快照初始化源基准userId与userInfo，避免菜单请求等待空查看用户而错误显示未启用提示'];
  manifest.plan = plan; manifest.homeId = home.id; manifest.serviceId = packages[0]?.id;
  const canonical = {sort: home.serviceSort || 0, services: home.services.map(item => ({id: item.id, name: item.name, amount: item.amount, deposit: item.deposit ?? '', published: item.published !== false,
    description: item.description || '', tips: item.tips || '', images: (item.images || [item.cover]).map(url => url.split(/[?#]/)[0])}))};
  manifest.contentSHA256 = createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
  const folders = ['pages/sub-index/service-combo', 'pages/sub-index/create-combo', 'pages/sub-index/combo-desc', 'pages/sub-index/combo-sort',
    'components/combo', 'components/sort', 'components/m-input', 'components/m-textarea', 'components/horitical-item', 'components/popover', 'components/tui-ui/drag'];
  for (const folder of folders) {
    await fs.cp(path.join(source, folder), path.join(destination, folder), {recursive: true});
    async function record(relative) {
      for (const entry of await fs.readdir(path.join(source, relative), {withFileTypes: true})) {
        const filename = path.join(relative, entry.name);
        if (entry.isDirectory()) await record(filename);
        else if (/\.(?:js|json|wxss|wxml|wxs)$/.test(filename)) {
          manifest.files.push({file: filename, sha256: createHash('sha256').update(await fs.readFile(path.join(source, filename))).digest('hex')});
          if (entry.name.endsWith('.json')) {
            const file = path.join(destination, filename), config = JSON.parse(await fs.readFile(file));
            if (config.usingComponents?.['sg-image']) {config.usingComponents['sg-image'] = '/components/sg-image/index'; await fs.writeFile(file, JSON.stringify(config, null, 2) + '\n');}
          }
        }
      }
    }
    await record(folder);
  }
  await fs.writeFile(`${directory}/service-management-baseline-provenance.json`, JSON.stringify(manifest, null, 2) + '\n');
  console.log({services: packages.length, plan, copiedFolders: folders.length, productionCompared: false});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
