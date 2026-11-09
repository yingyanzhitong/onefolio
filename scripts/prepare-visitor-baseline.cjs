const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-personal-2026-11-04/restored';
const destination = '.reference-weapp';
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const sessions = JSON.parse(await fs.readFile('backend/.tmp/visitor-qa-sessions.json'));
  const home = await (await fetch(`http://127.0.0.1:8787/v1/public/homes/${sessions.owner.homeId}`)).json();
  const cases = require('../.reference-weapp/fixtures/template-cases.js');
  const snapshot = JSON.parse(JSON.stringify(cases['16']['/user/showByUserId']));
  snapshot.homeInfo = {...snapshot.homeInfo, userId:home.id, name:home.name, logoUrl:home.logo,
    contactMobile:home.phone, wechatNumber:home.wechat, wechatQrCodeUrl:home.qrCode, address:home.address, lat:home.latitude, lon:home.longitude};
  snapshot.memberStatus = home.memberStatus;
  const originalWorks = cases['16']['/opus/pageList'].items;
  const originalServices = cases['16']['/servicePackage/pageList'].items;
  const selected = home.works.slice(0,2).map(item=>item.id);
  const works = selected.slice().reverse().map(id=>({status:1,obj:originalWorks.find(item=>String(item.id)===id)}));
  const services = home.services.map(item=>({status:1,obj:originalServices.find(value=>String(value.id)===item.id)}));
  if (works.some(item=>!item.obj) || services.some(item=>!item.obj)) throw new Error('原版与新版资源ID不能对应');
  const fixture = {homeId:home.id,snapshot,works,services};
  const code = `const fixture=${JSON.stringify(fixture)};
exports.respond=(key,body,active)=>{
 const id=body.userId||body.param?.userId||active;
 if(String(id)!==fixture.homeId)return {matched:false};
 if(key==='/user/showByUserId')return {matched:true,data:fixture.snapshot};
 if(key==='/visitorWechat/getCurrentLogin')return {matched:true,data:{uuid:fixture.homeId}};
 if(key==='/visitorLike/getCurrentLogin'){
  const list=wx.getStorageSync('visitor.fixture.mode')==='positive'?(Number(body.param?.type)===2?fixture.services:fixture.works):[];
  const page=body.pageIndex||1,size=body.pageSize||10;
  return {matched:true,data:{items:list.slice((page-1)*size,page*size),total:list.length}};
 }
 return {matched:false};
};\n`;
  await fs.writeFile(`${destination}/fixtures/visitor-personal.js`,code,{mode:0o600});
  let adapter = await fs.readFile(`${destination}/service/request.js`,'utf8');
  if (!adapter.includes("const visitorPersonal = require('../fixtures/visitor-personal.js');")) {
    adapter = "const visitorPersonal = require('../fixtures/visitor-personal.js');\n"+adapter;
    adapter = adapter.replace(' let data=serviceSnapshot.matched?', ' const personalSnapshot=visitorPersonal.respond(key,body,activeId);\n let data=personalSnapshot.matched?personalSnapshot.data:serviceSnapshot.matched?');
    await fs.writeFile(`${destination}/service/request.js`,adapter);
  }
  const files = [];
  for (const relative of ['pages/module-1/about','pages/module-1/work-list']) {
    for (const extension of ['js','json','wxml','wxss']) {
      const file=`${relative}.${extension}`;
      try {const bytes=await fs.readFile(`${source}/${file}`);await fs.writeFile(`${destination}/${file}`,bytes);files.push({file,sha256:createHash('sha256').update(bytes).digest('hex')});}
      catch(error){if(error.code!=='ENOENT')throw error;}
    }
  }
  for (const relative of ['components/about','pages/common/like']) {
    await fs.cp(`${source}/${relative}`,`${destination}/${relative}`,{recursive:true});
    for (const name of await fs.readdir(`${source}/${relative}`)) {
      if (!/\.(js|json|wxss|wxml)$/.test(name)) continue;
      const file=`${relative}/${name}`,bytes=await fs.readFile(`${source}/${file}`);
      files.push({file,sha256:createHash('sha256').update(bytes).digest('hex')});
    }
  }
  for (const relative of ['pages/module-1/about.json','pages/module-1/work-list.json','pages/common/like/index.json','components/about/index.json']) {
    const file=`${destination}/${relative}`,config=JSON.parse(await fs.readFile(file));
    config.usingComponents['sg-image']='/components/sg-image/index';await fs.writeFile(file,JSON.stringify(config,null,2)+'\n');
  }
  let app=await fs.readFile(`${destination}/app.js`,'utf8');
  const marker='// VISITOR_PERSONAL_FIXTURE_START',end='// VISITOR_PERSONAL_FIXTURE_END';
  if(app.includes(marker))app=app.slice(0,app.indexOf(marker))+app.slice(app.indexOf(end)+end.length+1);
  const injection=`${marker}\ns.store.commit('setUserId',${JSON.stringify(home.id)});\ns.store.commit('setUserInfo',{uuid:${JSON.stringify(home.id)}});\ns.store.commit('setShowUserInfo',{uuid:${JSON.stringify(home.id)}});\n${end}\n`;
  app=app.replace('m().app.mount("#app")',injection+'m().app.mount("#app")');await fs.writeFile(`${destination}/app.js`,app);
  const canonical={homeId:home.id,name:home.name,logo:home.logo,phone:home.phone,wechat:home.wechat,qrCode:home.qrCode,
    memberStatus:home.memberStatus,positiveWorks:selected.slice().reverse(),positiveServices:home.services.map(item=>item.id)};
  await fs.writeFile(`${directory}/visitor-personal-baseline-provenance.json`,JSON.stringify({referenceType:'restored-code-local-fixture',productionCompared:false,wholeFeatureAccepted:false,homeId:home.id,files,canonical,
    contentSHA256:createHash('sha256').update(JSON.stringify(canonical)).digest('hex'),fixtureSHA256:createHash('sha256').update(code).digest('hex'),
    adapters:['补回已恢复module-1包装页与真实组件注册','相同公开模板数据作为本机QA内容','登录状态用独立本机账号UUID注入；正式微信登录未验收','空喜欢和两作品、一套餐的喜欢记录为显式本机快照模式；原站写请求未执行','官方SDK调用原版App.onShow，显式设置scene和isShare，模拟分享启动或普通启动']},null,2)+'\n');
  console.log({sourceFiles:files.length,homeId:home.id,positiveWorks:works.length,positiveServices:services.length});
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
