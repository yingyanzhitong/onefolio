const fs=require('node:fs/promises'),{createHash}=require('node:crypto');
const source='../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored/pages/sub-index/combo-detail';
const directory='evidence/visual-reference/2026-11-04';
(async()=>{
  const session=JSON.parse(await fs.readFile('backend/.tmp/service-detail-qa-session.json'));
  const response=await fetch('http://127.0.0.1:8787/v1/me',{headers:{Authorization:`Bearer ${session.token}`}});
  if(response.status!==200)throw new Error('QA账号不可用');const {home}=await response.json();
  const snapshot=JSON.parse(JSON.stringify(require('../.reference-weapp/fixtures/template-cases.js')['16']['/user/showByUserId']));
  snapshot.homeInfo={...snapshot.homeInfo,userId:home.id,name:home.name,contactMobile:home.phone,wechatNumber:home.wechat};
  snapshot.onlineBooking=Number(home.bookingEnabled);
  const packages=home.services.map(item=>({id:item.id,name:item.name,amount:item.amount,deposit:item.deposit??null,
    serviceDetails:item.description||'',tips:item.tips||'',isOpen:item.published===false?1:0,isAllowSave:item.imageSavingAllowed?0:1,manner:2,
    serviceParam:JSON.stringify(item.serviceParameters||{type:0}),servicePackagePics:(item.images||[item.cover]).map((url,index)=>({url,isCover:index===0?1:0}))}));
  const fixture={homeId:home.id,snapshot,packages};
  const code=`const fixture=${JSON.stringify(fixture)};
exports.respond=(key,body,active)=>{
 if(key==='/servicePackage/getById'){
  const item=fixture.packages.find(item=>String(item.id)===String(body.id));
  if(item)return {matched:true,data:{...item,manner:wx.getStorageSync('service-detail.fixture.liked')?1:2}};
 }
 const id=body.userId||body.param?.userId||active;
 if(String(id)!==fixture.homeId)return {matched:false};
 if(key==='/user/showByUserId')return {matched:true,data:fixture.snapshot};
 if(key==='/visitorWechat/getCurrentLogin')return {matched:true,data:{uuid:fixture.homeId}};
 return {matched:false};
};\n`;
  await fs.writeFile('.reference-weapp/fixtures/service-detail.js',code,{mode:0o600});
  let adapter=await fs.readFile('.reference-weapp/service/request.js','utf8');
  if(!adapter.includes("const serviceDetail = require('../fixtures/service-detail.js');")){
    adapter="const serviceDetail = require('../fixtures/service-detail.js');\n"+adapter;
    adapter=adapter.replace(' let data=personalSnapshot.matched?', ' const detailSnapshot=serviceDetail.respond(key,body,activeId);\n let data=detailSnapshot.matched?detailSnapshot.data:personalSnapshot.matched?');
    await fs.writeFile('.reference-weapp/service/request.js',adapter);
  }
  await fs.mkdir('.reference-weapp/pages/sub-index/combo-detail',{recursive:true});
  const files=[];
  for(const name of ['index.js','index.json','index.wxml','index.wxss']){const bytes=await fs.readFile(`${source}/${name}`);await fs.writeFile(`.reference-weapp/pages/sub-index/combo-detail/${name}`,bytes);files.push({file:name,sha256:createHash('sha256').update(bytes).digest('hex')});}
  const configPath='.reference-weapp/pages/sub-index/combo-detail/index.json',config=JSON.parse(await fs.readFile(configPath));
  config.usingComponents['sg-image']='/components/sg-image/index';await fs.writeFile(configPath,JSON.stringify(config,null,2)+'\n');
  let app=await fs.readFile('.reference-weapp/app.js','utf8');const marker='// SERVICE_DETAIL_FIXTURE_START',end='// SERVICE_DETAIL_FIXTURE_END';
  if(app.includes(marker))app=app.slice(0,app.indexOf(marker))+app.slice(app.indexOf(end)+end.length+1);
  const injection=`${marker}\ns.store.commit('setUserId',${JSON.stringify(home.id)});\ns.store.commit('setUserInfo',{uuid:${JSON.stringify(home.id)}});\ns.store.commit('setShowUserInfo',{uuid:${JSON.stringify(home.id)}});\n${end}\n`;
  app=app.replace('m().app.mount("#app")',injection+'m().app.mount("#app")');await fs.writeFile('.reference-weapp/app.js',app);
  const canonical={homeId:home.id,bookingEnabled:home.bookingEnabled,services:home.services.map(item=>({id:item.id,name:item.name,amount:item.amount,deposit:item.deposit??null,description:item.description||'',tips:item.tips||'',cover:item.cover,images:item.images||[item.cover],serviceParameters:item.serviceParameters||{type:0},imageSavingAllowed:item.imageSavingAllowed===true,published:item.published!==false}))};
  await fs.writeFile(`${directory}/service-detail-baseline-provenance.json`,JSON.stringify({referenceType:'restored-code-local-fixture',productionCompared:false,wholeFeatureAccepted:false,
    files,canonical,fixtureSHA256:createHash('sha256').update(code).digest('hex'),contentSHA256:createHash('sha256').update(JSON.stringify(canonical)).digest('hex'),
    adapters:['修复sg-image注册相对路径','从本机QA快照映射完整图片、定金、说明、参数和公开状态','显式QA会话注入，手机号授权场景未迁移','摄影、摄像、礼服参数为合成验证状态，原站写请求未执行']},null,2)+'\n');
  console.log({pages:1,serviceCases:packages.length,homeId:home.id});
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
