const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const directory = 'evidence/visual-reference/2026-11-05';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

(async () => {
  const files = [];
  for (const relative of ['pages/sub-index/people-manage', 'components/popup']) {
    await fs.cp(path.join(source, relative), path.join('.reference-weapp', relative), {recursive: true});
    for (const name of await fs.readdir(path.join(source, relative))) if (/\.(js|json|wxml|wxss)$/.test(name)) files.push({file: `${relative}/${name}`, sha256: hash(await fs.readFile(path.join(source, relative, name)))});
    const configFile = path.join('.reference-weapp', relative, 'index.json'), config = JSON.parse(await fs.readFile(configFile));
    if (config.usingComponents?.['sg-image']) config.usingComponents['sg-image'] = '/components/sg-image/index';
    await fs.writeFile(configFile, JSON.stringify(config, null, 2) + '\n');
  }
  for (const file of ['utils/dialog.js', 'utils/constant.js']) files.push({file, sha256: hash(await fs.readFile(path.join(source, file)))});
  const fixture = `exports.respond=key=>{
 if(!wx.getStorageSync('collaboration.fixture.enabled'))return {matched:false};
 const values={'/user/getCurrentLogin':{id:'qa-collaboration-20261105',phone:'18800001104',passWord:true},'/homeBasic/getCurrentLogin':{id:'qa-collaboration-20261105',logoUrl:'https://image.toshow.cc/config/static/default-avatar.png',name:'多人管理验收',regionName:''},'/member/getCurrentLogin':{memberStatus:2,memberInfo:{memberLevelId:2,memberLevelPriceId:2,htMemberLevelInfo:{name:'高级版'}}}};
 return key in values?{matched:true,data:values[key]}:{matched:false};
};\n`;
  await fs.writeFile('.reference-weapp/fixtures/collaboration.js', fixture, {mode: 0o600});
  let adapter = await fs.readFile('.reference-weapp/service/request.js', 'utf8');
  if (!adapter.includes("const collaboration = require('../fixtures/collaboration.js');")) {
    adapter = "const collaboration = require('../fixtures/collaboration.js');\n" + adapter;
    adapter = adapter.replace(' let data=guideSnapshot.matched?', ' const collaborationSnapshot=collaboration.respond(key);\n let data=collaborationSnapshot.matched?collaborationSnapshot.data:guideSnapshot.matched?');
    if (!adapter.includes('collaborationSnapshot.matched?')) throw Error('基准适配位置不匹配');
    await fs.writeFile('.reference-weapp/service/request.js', adapter);
  }
  let app = await fs.readFile('.reference-weapp/app.js', 'utf8');
  const start = '// COLLABORATION_FIXTURE_START', end = '// COLLABORATION_FIXTURE_END';
  if (app.includes(start)) app = app.slice(0, app.indexOf(start)) + app.slice(app.indexOf(end) + end.length + 1);
  app = app.replace('m().app.mount("#app")', `${start}\nif(wx.getStorageSync('collaboration.fixture.enabled')){s.store.commit('setUserInfo',{uuid:'qa-collaboration-20261105',mobile:'18800001104',hasPwd:true});s.store.commit('setVipInfo',2);wx.setStorageSync('USER_GUIDE',true);}\n${end}\nm().app.mount("#app")`);
  await fs.writeFile('.reference-weapp/app.js', app);
  await fs.writeFile(`${directory}/collaboration-baseline-provenance.json`, JSON.stringify({preparedAt: new Date().toISOString(), referenceType: 'restored-code-local-fixture', productionCompared: false, wholeFeatureAccepted: false, files, fixtureSHA256: hash(fixture), adapters: ['原始业务JS/WXML/WXSS保留，仅sg-image组件JSON路径修正', '显式QA高级会员及合成手机号18800001104，hasPwd为测试布尔值', '工作台首次提示使用已看过状态', '自定义邀请弹层的原生菜单选择通过SDK模拟，原生菜单操作验收保持失败', '实际页面布局和弹层由恢复代码渲染，未向原版写入']}, null, 2) + '\n');
  console.log({sourceFiles: files.length});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
