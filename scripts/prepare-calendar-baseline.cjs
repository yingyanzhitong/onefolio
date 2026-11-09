const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const fixtures = JSON.parse(await fs.readFile('backend/.tmp/calendar-paired-fixtures.json'));
  const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const files = [];
  const paths = ['pages/common/photo-date/lunar-alendar.js', 'common/vendor.js'];
  for (const prefix of ['pages/common/photo-date/index', 'components/tui-ui/poster/index']) for (const extension of ['js', 'json', 'wxml', 'wxss']) paths.push(`${prefix}.${extension}`);
  for (const file of paths) {
    const bytes = await fs.readFile(path.join(source, file));
    files.push({file, sha256: createHash('sha256').update(bytes).digest('hex')});
    if (file === 'common/vendor.js') continue;
    await fs.mkdir(path.dirname(path.join('.reference-weapp', file)), {recursive: true});
    await fs.writeFile(path.join('.reference-weapp', file), bytes);
  }
  for (const file of ['.reference-weapp/pages/common/photo-date/index.json', '.reference-weapp/components/tui-ui/poster/index.json']) {
    const config = JSON.parse(await fs.readFile(file));
    config.usingComponents['sg-image'] = '/components/sg-image/index';
    await fs.writeFile(file, JSON.stringify(config, null, 2) + '\n');
  }
  await fs.writeFile('.reference-weapp/fixtures/calendar.js', `const initial=${JSON.stringify(fixtures[0])};
exports.owner={id:${JSON.stringify(owner.homeId)},name:initial.ownerName};
exports.respond=key=>{
 if(!wx.getStorageSync('calendar.fixture.enabled'))return {matched:false};
 const fixture=wx.getStorageSync('calendar.fixture.current')||initial;
 const values={
  '/config/queryShareText':fixture.quote,
  '/config/queryShareLinkCover':{configValue:fixture.cover},
  '/card/getCardInfo':{homeName:fixture.ownerName,homePageShareUrl:'',exclusiveShareUrl:'',homeCoverPicUrl:fixture.cover},
  '/homeBasic/getCurrentLogin':{id:exports.owner.id,name:fixture.ownerName,logoUrl:'https://image.toshow.cc/config/static/default-avatar.png',regionName:''},
  '/user/getCurrentLogin':{id:exports.owner.id,uuid:exports.owner.id,phone:'18800001105'}
 };
 return key in values?{matched:true,data:values[key]}:{matched:false};
};\n`);
  let request = await fs.readFile('.reference-weapp/service/request.js', 'utf8');
  if (!request.includes("require('../fixtures/calendar.js')")) {
    request = "const calendar = require('../fixtures/calendar.js');\n" + request;
    request = request.replace(' let data=', ' const calendarSnapshot=calendar.respond(key);\n let data=calendarSnapshot.matched?calendarSnapshot.data:');
    await fs.writeFile('.reference-weapp/service/request.js', request);
  }
  let app = await fs.readFile('.reference-weapp/app.js', 'utf8');
  const start = '// CALENDAR_FIXTURE_START', end = '// CALENDAR_FIXTURE_END';
  if (app.includes(start)) app = app.slice(0, app.indexOf(start)) + app.slice(app.indexOf(end) + end.length + 1);
  app = app.replace('m().app.mount("#app")', `${start}\nif(wx.getStorageSync('calendar.fixture.enabled')){const owner=require('./fixtures/calendar.js').owner;s.store.commit('setUserInfo',{uuid:owner.id,mobile:'18800001105'});s.store.commit('setIndexInfo',{indexName:owner.name});s.store.commit('setVipInfo',2);wx.setStorageSync('USER_GUIDE',true);}\n${end}\nm().app.mount("#app")`);
  await fs.writeFile('.reference-weapp/app.js', app);
  const first = JSON.parse(await fs.readFile('backend/.tmp/calendar-quote-source.json'));
  const matrix = JSON.parse(await fs.readFile('backend/.tmp/calendar-quote-matrix.json'));
  await fs.writeFile(`${directory}/calendar-quote-source.json`, JSON.stringify({url: 'https://www.toshow.cc/vhome/config/queryShareText', observations: [first, ...matrix.values], catalogueComplete: false, backendUsesObservedQuotes: true, originalWrites: false}, null, 2) + '\n');
  await fs.writeFile(`${directory}/calendar-baseline-provenance.json`, JSON.stringify({preparedAt: new Date().toISOString(), referenceType: 'restored-code-local-fixture', files, originalWrites: false, originalNativeCompared: false, wholeFeatureAccepted: false, adapters: ['还原副本的页面和海报组件JSON修正sg-image登记路径', '显式calendar.fixture.enabled设置同一个本机QA名称及原版公开采样文案', '正式小程序码未配置，原版及新版均使用空码状态', '原页面、农历模块及海报组件保留原始代码'], lunarModuleCopiedWithoutChanges: true}, null, 2) + '\n');
  console.log({sourceFiles: files.length, fixtures: fixtures.length});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
