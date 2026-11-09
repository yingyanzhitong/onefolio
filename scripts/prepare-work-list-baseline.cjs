const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
const directory='evidence/visual-reference/2026-11-05',source='../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored',personal='../wechat-replica/wxc53e069917cafc6a/recovery-personal-2026-11-04/restored';
const suite=process.env.WORK_LIST_THEME_MATRIX==='1'?'work-theme':'work-list';
(async()=>{
 const fixtures=JSON.parse(await fs.readFile(`backend/.tmp/${suite}-paired-fixtures.json`));
 const snapshots={};
 const category=item=>({id:Number(item.id),name:item.name,isOpen:0,childList:(item.children||[]).map(category)});
 for(const item of fixtures){
  const h=item.home,config=h.workDisplay;
  snapshots[item.name]={home:h,raw:{homeInfo:{id:h.id,userId:h.id,name:h.name,logoUrl:h.logo,contactMobile:h.phone,wechatNumber:h.wechat,wechatQrCodeUrl:h.qrCode,synopsis:h.synopsis,regionName:h.district||'',address:h.address,lat:h.latitude,lon:h.longitude},useTemplateInfo:{templateId:h.templateId},homeCoverVideoVo:{homeCoverInfos:h.covers.map((url,index)=>({id:index+1,url})),homeVideoInfo:null,homeVideoV2:null},navigationNameInfo:{page3Name:'关于',page4Name:'套餐'},haveOpenServicePackages:h.servicePackagesEnabled??h.services.length>0,onlineBooking:0},config:{layoutType:String(config.layoutType),classifyStyle:String(config.classifyStyle),opusShowPosition:String(config.opusShowPosition),opusClassifyShowAll:config.hideAll?'1':'0',showHeaders:config.showHeaders?'0':'1'},categories:h.categories.map(category),works:h.works.map(w=>({id:Number(w.id),name:w.name,userId:h.id,coverUrl:w.cover,cutUrl:w.cutCover||'',coverAspectRatio:w.coverAspectRatio,picTotal:w.picTotal??w.images.length,onlyHaveVideo:Boolean(w.onlyHaveVideo),manner:2,opusClassifyInfo:(w.categoryIds||[w.categoryId]).map((id,index)=>({classifyId:Number(id),opusClassifyName:w.categoryNames?.[index]||''}))})),menus:(h.menus||[]).map((m,index)=>({id:index+1,menuType:{home:1,works:2,about:3,services:4}[m.kind],name:m.name,collectionId:'',isEnabled:0,isFixed:0,isJump:0})),services:h.services.map(s=>({...s,id:Number(s.id),servicePackagePics:[{url:s.cover,isCover:1}]}))};
 }
 const files=[];
 for(const prefix of ['pages/module-1/work-list','pages/tab-page/page-work','components/work-list/index','components/work-list/service-combo','components/m-waterfall/m-waterfall','components/contact/index','components/m-header/index','components/sg-image/index','components/tabbar/index','components/login/index']){
  const root=prefix.startsWith('pages/module-1')?personal:source;
  for(const extension of ['js','json','wxml','wxss']){
    const file=`${prefix}.${extension}`,bytes=await fs.readFile(path.join(root,file));files.push({file,sourceRoot:root,sha256:createHash('sha256').update(bytes).digest('hex')});
    await fs.mkdir(path.dirname(path.join('.reference-weapp',file)),{recursive:true});await fs.writeFile(path.join('.reference-weapp',file),bytes);
  }
 }
 for(const file of files.filter(file=>file.file.endsWith('.json'))){
  const dest=path.join('.reference-weapp',file.file),config=JSON.parse(await fs.readFile(dest));if(config.usingComponents?.['sg-image'])config.usingComponents['sg-image']='/components/sg-image/index';await fs.writeFile(dest,JSON.stringify(config,null,2)+'\n');
 }
 const selectorProof=JSON.parse(await fs.readFile(`${directory}/work-list-selector-roundtrip.json`));
 if(!selectorProof.passed)throw Error('缺少官方编译器选择器往返证据');
 const styleAdapters=[];
 for(const file of ['pages/module-1/work-list.wxss','pages/tab-page/page-work.wxss']){
  const dest=path.join('.reference-weapp',file),before=await fs.readFile(dest,'utf8');
  const after=before.replace(/(^|\})([^{}]+)\{/g,(_match,boundary,selector)=>boundary+selector.replace(/\bbody\b/g,'page')+'{');
  await fs.writeFile(dest,after);styleAdapters.push({file,beforeSha256:createHash('sha256').update(before).digest('hex'),afterSha256:createHash('sha256').update(after).digest('hex'),operation:'selector body → page',proof:`${directory}/work-list-selector-roundtrip.json`});
 }
 await fs.writeFile('.reference-weapp/fixtures/work-list.js',`const snapshots=${JSON.stringify(snapshots)};
exports.first=snapshots[Object.keys(snapshots)[0]].home;
exports.respond=(key,body)=>{
 if(!wx.getStorageSync('work-list.fixture.enabled'))return {matched:false};
 const f=snapshots[wx.getStorageSync('work-list.fixture.case')]||snapshots[Object.keys(snapshots)[0]],h=f.home;
 const values={'/user/showByUserId':f.raw,'/config/queryUserOpusDisplayConfig':f.config,'/opusClassify/list':f.categories,'/opus/pageList':{items:f.works,total:f.works.length},'/member/getUserMember':{memberStatus:h.workListMemberActive?2:h.memberStatus===5?1:0},'/navigationMenu/getEnabledMenuList':f.menus,'/servicePackageClassify/list':h.serviceCategories.map(c=>({...c,id:Number(c.id)})),'/servicePackage/pageList':{items:f.services.filter(s=>!body.param?.classifyId||(s.categoryIds||[s.categoryId]).includes(String(body.param.classifyId))),total:f.services.filter(s=>!body.param?.classifyId||(s.categoryIds||[s.categoryId]).includes(String(body.param.classifyId))).length},'/visitorWechat/getCurrentLogin':{uuid:'work-list-local-visitor',id:'work-list-local-visitor',phone:'18800001105',nickName:'本机对照访客'},'/opus/updateAspectRatio':{},'/visitorWechat/checkVisitorLogin':{}};
 return key in values?{matched:true,data:values[key]}:{matched:false};
};\n`);
 let request=await fs.readFile('.reference-weapp/service/request.js','utf8');
 if(!request.includes("require('../fixtures/work-list.js')")){request="const workList=require('../fixtures/work-list.js');\n"+request;request=request.replace(' let data=',' const workListSnapshot=workList.respond(key,body);\n let data=workListSnapshot.matched?workListSnapshot.data:');await fs.writeFile('.reference-weapp/service/request.js',request);}
 let app=await fs.readFile('.reference-weapp/app.js','utf8');const start='// WORK_LIST_FIXTURE_START',end='// WORK_LIST_FIXTURE_END';if(app.includes(start))app=app.slice(0,app.indexOf(start))+app.slice(app.indexOf(end)+end.length+1);
 app=app.replace('m().app.mount("#app")',`${start}\nif(wx.getStorageSync('work-list.fixture.enabled')){s.store.commit('setShowUserInfo',{uuid:'work-list-local-visitor',mobile:'18800001105',nickName:'本机对照访客'});}\n${end}\nm().app.mount("#app")`);await fs.writeFile('.reference-weapp/app.js',app);
 await fs.writeFile(`${directory}/${suite}-baseline-provenance.json`,JSON.stringify({preparedAt:new Date().toISOString(),files,styleAdapters,referenceType:'restored-code-local-qa-snapshots',productionCompared:false,wholeFeatureAccepted:false,adapters:['原始提取文件未改，页面及组件业务JS/WXML复制原样；JSON修正sg-image登记路径','两份作品页WXSS修正body→page反编译选择器残留，有官方编译器及原始已编译CSS证据；其余样式不改','API只读快照来自独立本机QA，参考端请求不调用原版业务服务','独立旧作品页先访问普通作品页加载原版展示配置，再以SDK压栈进入；不代表已找到可见入口或冷启动已验证','访客身份为显式本机对照身份；真实微信登录与原版线上未验证'],matrixDataWarmup:suite==='work-theme'?'先以原始旧页userId参数重新拉取该模板主页，再SDK进入普通作品页；未直接改store，不代表真实首页可见入口':null,fixtures:fixtures.map(({name,home})=>({name,homeId:home.id,member:home.workListMemberActive,config:home.workDisplay}))},null,2)+'\n');
 console.log({files:files.length,fixtures:fixtures.length});
})().catch(error=>{console.error(error.message);process.exitCode=1;});
