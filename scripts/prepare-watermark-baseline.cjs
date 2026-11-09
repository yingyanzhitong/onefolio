const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/watermark-qa-session.json'));
  const files = [];
  for (const extension of ['js', 'json', 'wxml', 'wxss']) {
    const file = `pages/sub-index/wartermark/index.${extension}`;
    const bytes = await fs.readFile(path.join(source, file));
    await fs.mkdir(path.dirname(path.join('.reference-weapp', file)), {recursive: true});
    await fs.writeFile(path.join('.reference-weapp', file), bytes);
    files.push({file, sha256: createHash('sha256').update(bytes).digest('hex')});
  }
  const configPath = '.reference-weapp/pages/sub-index/wartermark/index.json';
  const config = JSON.parse(await fs.readFile(configPath));
  config.usingComponents['sg-image'] = '/components/sg-image/index';
  await fs.writeFile(configPath, JSON.stringify(config, null, 2) + '\n');
  const first = JSON.parse(await fs.readFile('backend/.tmp/watermark-preview-original.json'));
  const matrix = JSON.parse(await fs.readFile('backend/.tmp/watermark-preview-matrix.json'));
  const empty = JSON.parse(await fs.readFile('backend/.tmp/watermark-empty-on-original.json'));
  const observations = [{input: {content: '图秀主页', onOff: 1, spreadType: 0}, response: first},
    ...matrix.map(item => item.value), {input: {content: '', onOff: 1, spreadType: 0}, response: empty}];
  await fs.writeFile('.reference-weapp/fixtures/watermark.js', `const observations=${JSON.stringify(observations)};
exports.respond=(key,body)=>{
 if(!wx.getStorageSync('watermark.fixture.enabled'))return {matched:false};
 if(key==='/opusWatermarkSet/getSplitJointStr')return {matched:true,data:''};
 if(key==='/opusWatermarkSet/getCurrentLogin')return {matched:true,data:{onOff:0,content:'图秀主页',spreadType:0,transparency:25,userId:${JSON.stringify(owner.homeId)},id:'qa-watermark'}};
 if(key==='/config/queryWatemarkTemPic'){
  const match=observations.find(item=>item.input.content===body.content&&item.input.onOff===body.onOff&&item.input.spreadType===body.spreadType);
  if(!match)throw Error('Unrecorded watermark oracle input');
  return {matched:true,data:match.response.data};
 }
 return {matched:false};
};\n`);
  let request = await fs.readFile('.reference-weapp/service/request.js', 'utf8');
  if (!request.includes("require('../fixtures/watermark.js')")) {
    request = "const watermark = require('../fixtures/watermark.js');\n" + request;
    request = request.replace(' let data=', ' const watermarkSnapshot=watermark.respond(key,body);\n let data=watermarkSnapshot.matched?watermarkSnapshot.data:');
    await fs.writeFile('.reference-weapp/service/request.js', request);
  }
  let app = await fs.readFile('.reference-weapp/app.js', 'utf8');
  const start = '// WATERMARK_FIXTURE_START', end = '// WATERMARK_FIXTURE_END';
  if (app.includes(start)) app = app.slice(0, app.indexOf(start)) + app.slice(app.indexOf(end) + end.length + 1);
  app = app.replace('m().app.mount("#app")', `${start}\nif(wx.getStorageSync('watermark.fixture.enabled')){s.store.commit('setUserInfo',{uuid:${JSON.stringify(owner.homeId)},mobile:'18800001105'});s.store.commit('setVipInfo',2);wx.setStorageSync('USER_GUIDE',true);}\n${end}\nm().app.mount("#app")`);
  await fs.writeFile('.reference-weapp/app.js', app);
  await fs.writeFile(`${directory}/watermark-baseline-provenance.json`, JSON.stringify({
    preparedAt: new Date().toISOString(), referenceType: 'restored-code-local-fixture', files,
    adapters: ['仅还原副本修正sg-image登记路径', '显式watermark.fixture.enabled隔离QA会员及只读接口快照', '预览响应来自原版公开接口实际采样，不由新后端生成', '不调用原版保存接口'],
    productionCompared: false, wholeFeatureAccepted: false
  }, null, 2) + '\n');
  console.log({sourceFiles: files.length, previewObservations: observations.length});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
