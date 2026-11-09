const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const directory = 'evidence/visual-reference/2026-11-05';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

(async () => {
  const files = [];
  for (const relative of ['pages/common/user-guide', 'pages/sub-index/classify-manage', 'components/horitical-item', 'components/evan-switch']) {
    await fs.cp(path.join(source, relative), path.join('.reference-weapp', relative), {recursive: true});
    for (const name of await fs.readdir(path.join(source, relative))) {
      if (/\.(js|json|wxml|wxss)$/.test(name)) files.push({file: `${relative}/${name}`, sha256: hash(await fs.readFile(path.join(source, relative, name)))});
    }
    const configFile = path.join('.reference-weapp', relative, relative.endsWith('evan-switch') ? 'evan-switch.json' : 'index.json');
    const config = JSON.parse(await fs.readFile(configFile));
    if (config.usingComponents?.['sg-image']) config.usingComponents['sg-image'] = '/components/sg-image/index';
    await fs.writeFile(configFile, JSON.stringify(config, null, 2) + '\n');
  }
  files.push({file: 'utils/constant.js', sha256: hash(await fs.readFile(path.join(source, 'utils/constant.js')))});
  const fixture = `exports.respond=(key)=>{
 if(!wx.getStorageSync('guide.fixture.enabled'))return {matched:false};
 const config=wx.getStorageSync('guide.fixture.config')||{classifyStyle:0,hideAll:false};
 const values={'/config/queryUserClassifyStyle':{id:'qa-guide-style',configValue:String(config.classifyStyle)},'/config/queryOpusClassifyShowAll':{id:'qa-guide-all',configValue:config.hideAll?'1':'0'},'/config/edit':{},'/home/homeChild1':{homePageCompletion:50},'/user/getCurrentLogin':{id:'qa-guide-20261105',phone:'18800001105'},'/homeBasic/getCurrentLogin':{id:'qa-guide-20261105',logoUrl:'https://image.toshow.cc/config/static/default-avatar.png',name:'引导联调',regionName:''}};
 return key in values?{matched:true,data:values[key]}:{matched:false};
};\n`;
  await fs.writeFile('.reference-weapp/fixtures/guide.js', fixture, {mode: 0o600});
  let adapter = await fs.readFile('.reference-weapp/service/request.js', 'utf8');
  if (!adapter.includes("const guide = require('../fixtures/guide.js');")) {
    adapter = "const guide = require('../fixtures/guide.js');\n" + adapter;
    adapter = adapter.replace(' let data=workDetailSnapshot.matched?', ' const guideSnapshot=guide.respond(key);\n let data=guideSnapshot.matched?guideSnapshot.data:workDetailSnapshot.matched?');
    if (!adapter.includes('guideSnapshot.matched?')) throw Error('基准请求适配位置不匹配');
    await fs.writeFile('.reference-weapp/service/request.js', adapter);
  }
  let app = await fs.readFile('.reference-weapp/app.js', 'utf8');
  const start = '// GUIDE_FIXTURE_START', end = '// GUIDE_FIXTURE_END';
  if (app.includes(start)) app = app.slice(0, app.indexOf(start)) + app.slice(app.indexOf(end) + end.length + 1);
  app = app.replace('m().app.mount("#app")', `${start}\nif(wx.getStorageSync('guide.fixture.enabled')){s.store.commit('setUserInfo',{uuid:'qa-guide-20261105',mobile:'18800001105'});wx.setStorageSync('USER_GUIDE',true);}\n${end}\nm().app.mount("#app")`);
  await fs.writeFile('.reference-weapp/app.js', app);
  await fs.writeFile(`${directory}/guide-baseline-provenance.json`, JSON.stringify({preparedAt: new Date().toISOString(), referenceType: 'restored-code-local-fixture', productionCompared: false, wholeFeatureAccepted: false, files, fixtureSHA256: hash(fixture), adapters: ['原始业务JS/WXML/WXSS和教程素材地址保留，sg-image组件JSON使用绝对路径', '仅显式guide.fixture.enabled时返回分类设置QA状态，未向原版写入', '正常入口取证使用合成登录用户及完成度50，仅设置测试前置条件', 'GIF及Swiper继续原生播放，未冻结或遮罩动画业务内容']}, null, 2) + '\n');
  console.log({sourceFiles: files.length, pages: 2});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
