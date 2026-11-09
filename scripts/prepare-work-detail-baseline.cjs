const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const directory = 'evidence/visual-reference/2026-11-05';
const hash = value => createHash('sha256').update(value).digest('hex');

(async () => {
  const sessions = JSON.parse(await fs.readFile('backend/.tmp/work-detail-qa-sessions.json'));
  const homes = {}, snapshots = {}, works = {};
  const cases = JSON.parse(await fs.readFile('backend/.tmp/template-cases.json'));
  for (const session of Object.values(sessions)) {
    const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${session.token}`}});
    if (response.status !== 200) throw Error('QA账号不可用');
    const {home} = await response.json(); homes[home.id] = home;
    const original = Object.values(cases).find(item => item.expectedTemplateId === home.templateId);
    const snapshot = JSON.parse(JSON.stringify(original.responses['/user/showByUserId']));
    snapshot.homeInfo = {...snapshot.homeInfo, userId: home.id, logoUrl: home.logo, name: home.name, contactMobile: home.phone, wechatNumber: home.wechat};
    snapshot.visitorSetUp = {isPhone: 1, isLogin: 1}; snapshots[home.id] = snapshot;
    for (const work of home.works) {
      works[work.id] = {id: work.id, userId: home.id, name: work.name, describe: work.description,
        opusClassifyInfo: (work.categoryNames || []).map((name, index) => ({id: index, opusClassifyName: name})),
        showCreateTime: work.date, isShowCreateTime: work.detail.showCreatedAt ? 0 : 1,
        visitorsNumber: work.detail.viewCount, isAllowSave: work.detail.imageSavingAllowed ? 0 : 1,
        picLayout: work.detail.layout, showHeader: work.detail.showHeader ? '0' : '1', openAccessPassword: 1,
        videoCoverUrl: work.detail.videoCover || '', manner: 2,
        opusDetailsInfos: work.detail.media.map(item => ({id: item.id, type: item.type, url: item.url, aspectRatio: item.aspectRatio, isCover: item.isCover ? 1 : 0, picZipUrl: item.poster || '', spId: item.feedId || ''}))};
    }
  }
  const fixture = `const fixture=${JSON.stringify({homes, snapshots, works})};
exports.firstHome=${JSON.stringify(sessions.light.homeId)};
exports.snapshot=id=>fixture.snapshots[id];
exports.respond=(key,body,active)=>{
 if(!wx.getStorageSync('work-detail.fixture.enabled'))return {matched:false};
 const work=fixture.works[String(body.id)];
 if(key==='/opus/getById'&&work)return {matched:true,data:{...work,manner:wx.getStorageSync('work-detail.fixture.liked')?1:2}};
 if(key.startsWith('/opusWatermarkSet/'))return {matched:true,data:''};
 const id=body.userId||body.param?.userId||active,home=fixture.homes[id];
 if(key==='/user/showByUserId'&&home)return {matched:true,data:fixture.snapshots[id]};
 if(key==='/opusGeneralSet/getByUserId'&&home){const detail=home.works[0].detail;return {matched:true,data:{isShowPageView:detail.showViewCount?0:1,isShowMore:detail.shareHomeVisible?0:1}};}
 if(key==='/visitorWechat/getCurrentLogin')return {matched:true,data:{uuid:'work-detail-local-viewer',mobile:'18800001105'}};
 return {matched:false};
};\n`;
  await fs.writeFile('.reference-weapp/fixtures/work-detail.js', fixture, {mode: 0o600});
  let adapter = await fs.readFile('.reference-weapp/service/request.js', 'utf8');
  if (!adapter.includes("const workDetail = require('../fixtures/work-detail.js');")) {
    adapter = "const workDetail = require('../fixtures/work-detail.js');\n" + adapter;
    adapter = adapter.replace(' let data=accountSnapshot.matched?', ' const workDetailSnapshot=workDetail.respond(key,body,activeId);\n let data=workDetailSnapshot.matched?workDetailSnapshot.data:accountSnapshot.matched?');
    await fs.writeFile('.reference-weapp/service/request.js', adapter);
  }
  const files = [];
  for (const relative of ['pages/common/detail', 'components/m-waterfall', 'components/load-img', 'components/lib-comp/composition-img', 'components/lib-comp/play-spvideo', 'components/video-player-with-cover']) {
    await fs.cp(path.join(source, relative), path.join('.reference-weapp', relative), {recursive: true});
    async function record(directoryPath, prefix) {
      for (const entry of await fs.readdir(directoryPath, {withFileTypes: true})) {
        const relativeFile = `${prefix}/${entry.name}`, file = path.join(directoryPath, entry.name);
        if (entry.isDirectory()) await record(file, relativeFile);
        else if (/\.(js|json|wxml|wxss)$/.test(entry.name)) {
          files.push({file: relativeFile, sha256: hash(await fs.readFile(file))});
          if (entry.name.endsWith('.json')) {
            const target = path.join('.reference-weapp', relativeFile), config = JSON.parse(await fs.readFile(target));
            if (config.usingComponents?.['sg-image']) config.usingComponents['sg-image'] = '/components/sg-image/index';
            await fs.writeFile(target, JSON.stringify(config, null, 2) + '\n');
          }
        }
      }
    }
    await record(path.join(source, relative), relative);
  }
  let app = await fs.readFile('.reference-weapp/app.js', 'utf8');
  const marker = '// WORK_DETAIL_FIXTURE_START', end = '// WORK_DETAIL_FIXTURE_END';
  if (app.includes(marker)) app = app.slice(0, app.indexOf(marker)) + app.slice(app.indexOf(end) + end.length + 1);
  const injection = `${marker}\nif(wx.getStorageSync('work-detail.fixture.enabled')){const fixture=require('./fixtures/work-detail.js');s.store.commit('setUserId',fixture.firstHome);s.store.commit('setShowInfo',fixture.snapshot(fixture.firstHome));s.store.commit('setShowUserInfo',{uuid:'work-detail-local-viewer',mobile:'18800001105'});
const nativeInfo=e.index.getImageInfo.bind(e.index);
e.index.getImageInfo=options=>{
 const original=options.src;
 if(typeof original!=='string'||!original.includes('/format/webp'))return nativeInfo(options);
 const mapped={...options,src:original.replace('/format/webp','/format/jpg')};
 for(const callback of ['success','complete'])if(typeof options[callback]==='function')mapped[callback]=value=>options[callback]({...value,path:original});
 const result=nativeInfo(mapped);
 return !options.success&&result&&typeof result.then==='function'?result.then(value=>({...value,path:original})):result;
};}\n${end}\n`;
  app = app.replace('m().app.mount("#app")', injection + 'm().app.mount("#app")');
  await fs.writeFile('.reference-weapp/app.js', app);
  await fs.writeFile(`${directory}/work-detail-baseline-provenance.json`, JSON.stringify({preparedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, referenceType: 'restored-code-local-fixture', files, fixtureSHA256: hash(fixture), contentSHA256: hash(JSON.stringify(homes)),
    cases: Object.values(homes).map(home => ({homeId: home.id, templateId: home.templateId, works: home.works.map(work => ({id: work.id, layout: work.detail.layout, media: work.detail.media.length}))})),
    adapters: ['真实详情页和图片组件业务JS/WXML/WXSS保留，组件sg-image绝对路径修正', '只读公开案例详情映射到隔离QA账号，访问密码未进入新版数据', '瀑布流、组合、单图与24图分页为合成状态', '原版写入、授权、访问密码和水印业务未执行，水印响应使用显式空值', '原始公开响应只在私有.tmp保留，报告导出哈希和必要字段', '开发工具getImageInfo不解码WebP，基准仅以同尺寸JPEG读取元数据，返回原WebP地址用于显示；原始灰色失败截图和诊断保留']}, null, 2) + '\n');
  console.log({sourceFiles: files.length, qaHomes: Object.keys(homes).length, cases: Object.keys(works).length});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
