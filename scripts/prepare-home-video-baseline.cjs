const fs=require('node:fs/promises'),path=require('node:path'),{createHash}=require('node:crypto');
const source='../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const directory='evidence/visual-reference/2026-11-04';
const hash=value=>createHash('sha256').update(value).digest('hex');
function canonical(home){return JSON.parse(JSON.stringify(home),(key,value)=>typeof value==='string'&&value.startsWith('https://')?value.split('?')[0]:value);}
module.exports={canonical};
if(require.main===module)(async()=>{
 const session=JSON.parse(await fs.readFile('backend/.tmp/home-video-qa-session.json'));
 const response=await fetch('http://127.0.0.1:8787/v1/me',{headers:{Authorization:`Bearer ${session.token}`}});
 if(response.status!==200)throw Error('QA账号不可用');const {home}=await response.json();
 const intro=home.brandIntroduction||{};
 const owner={indexName:home.name,logoUrl:home.logo,area:home.district?home.district.split(','):[],address:home.address,intro:home.synopsis,mobile:home.phone,wx:home.wechat,redBookPicUrl:home.redbookQr||'',dyUrl:home.douyinQr||'',sphId:home.finderUserName||'',covers:home.covers.map((url,index)=>({id:`cover-${index}`,url})),video:home.videoUrl,videoRecordId:'qa-home-video',title:intro.title,txt:intro.synopsis||'',images:(intro.images||[]).map(url=>({url})),worksort:home.categories,workList:home.works.slice(0,9).map(item=>({id:item.id,img:item.cover,name:item.name,date:item.date||''}))};
 const fixture={owner,home};
 const code=`const fixture=${JSON.stringify(fixture)};exports.owner=fixture.owner;
exports.respond=(key)=>{
 if(!wx.getStorageSync('home-video.fixture.enabled'))return {matched:false};
 const filled=wx.getStorageSync('home-video.fixture.mode')!=='empty',owner=fixture.owner;
 const values={'/homeCoverVideo/getCurrentLogin':{homeCoverInfos:owner.covers,homeVideoInfo:filled?{id:'qa-home-video',url:fixture.home.videoUrl}:null},'/imageText/getCurrentLogin':{title:owner.title,synopsis:owner.txt,imageTextDetailsInfos:owner.images},'/opusClassify/getCurrentLogin':{items:owner.worksort.map(item=>({...item,picUrl:item.cover}))},'/opus/getCurrentLogin':{items:owner.workList.map(item=>({...item,coverUrl:item.img,showCreateTime:item.date})),total:owner.workList.length}};
 return key in values?{matched:true,data:values[key]}:{matched:false};
};\n`;
 await fs.writeFile('.reference-weapp/fixtures/home-video.js',code,{mode:0o600});
 let adapter=await fs.readFile('.reference-weapp/service/request.js','utf8');
 if(!adapter.includes("const homeVideo = require('../fixtures/home-video.js');")){
  adapter="const homeVideo = require('../fixtures/home-video.js');\n"+adapter;
  adapter=adapter.replace(' let data=detailSnapshot.matched?', ' const homeVideoSnapshot=homeVideo.respond(key);\n let data=homeVideoSnapshot.matched?homeVideoSnapshot.data:detailSnapshot.matched?');
  await fs.writeFile('.reference-weapp/service/request.js',adapter);
 }
 const files=[];
 for(const relative of ['pages/sub-index/overview','pages/sub-index/index-video','components/module-info','components/video-player','components/vip-icon','components/popup']){
  await fs.cp(path.join(source,relative),path.join('.reference-weapp',relative),{recursive:true});
  for(const name of await fs.readdir(path.join(source,relative)))if(/\.(js|json|wxml|wxss)$/.test(name))files.push({file:`${relative}/${name}`,sha256:hash(await fs.readFile(path.join(source,relative,name)))});
 }
 const overview={navigationStyle:'custom',navigationBarTitleText:'主页概览',usingComponents:{'m-header':'/components/m-header/index','vip-icon':'/components/vip-icon/index','module-info':'/components/module-info/index','video-player':'/components/video-player/index','sg-image':'/components/sg-image/index'}};
 await fs.writeFile('.reference-weapp/pages/sub-index/overview/index.json',JSON.stringify(overview,null,2)+'\n');
 const configPath='.reference-weapp/pages/sub-index/index-video/index.json',config=JSON.parse(await fs.readFile(configPath));config.usingComponents['sg-image']='/components/sg-image/index';await fs.writeFile(configPath,JSON.stringify(config,null,2)+'\n');
 for(const relative of ['components/module-info','components/video-player','components/vip-icon','components/popup'])await fs.writeFile(`.reference-weapp/${relative}/index.json`,JSON.stringify({component:true,usingComponents:{}})+'\n');
 let app=await fs.readFile('.reference-weapp/app.js','utf8');const marker='// HOME_VIDEO_FIXTURE_START',end='// HOME_VIDEO_FIXTURE_END';
 if(app.includes(marker))app=app.slice(0,app.indexOf(marker))+app.slice(app.indexOf(end)+end.length+1);
 const injection=`${marker}\nif(wx.getStorageSync('home-video.fixture.enabled')) {const owner=require('./fixtures/home-video.js').owner;s.store.commit('setIndexInfo',owner);s.store.commit('setUserInfo',{uuid:${JSON.stringify(home.id)}});s.store.commit('setVipInfo',2);wx.__homeVideoFixtureMode=(mode)=>{wx.setStorageSync('home-video.fixture.mode',mode);s.store.commit('setIndexInfo',{...owner,video:mode==='empty'?'':owner.video,videoRecordId:mode==='empty'?'':'qa-home-video'});};}\n${end}\n`;
 app=app.replace('m().app.mount("#app")',injection+'m().app.mount("#app")');await fs.writeFile('.reference-weapp/app.js',app);
 await fs.writeFile(`${directory}/home-video-baseline-provenance.json`,JSON.stringify({preparedAt:new Date().toISOString(),productionCompared:false,wholeFeatureAccepted:false,referenceType:'restored-code-local-fixture',files,canonicalHomeSHA256:hash(JSON.stringify(canonical(home))),fixtureSHA256:hash(code),adapters:['组件JSON缺失，按WXML补回注册；概览自定义导航按m-header推定','请求快照与QA账号同内容，会员2','响应保留原utils/format.js转换所需items、picUrl、coverUrl等结构','本机模式切换通过显式store初始化，业务JS未修改','基准媒体只读，保存/删除流程在新版验证','带签名媒体地址仅保存在私有fixture，报告只导出内容哈希']},null,2)+'\n');
 console.log({sourcePages:2,sourceFiles:files.length,privateFixturePrepared:true});
})().catch(error=>{console.error(error.message);process.exitCode=1});
