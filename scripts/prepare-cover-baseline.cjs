const fs = require("node:fs/promises"), path = require("node:path"), assert = require("node:assert/strict"), {createHash} = require("node:crypto");
const source = "../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored", destination = ".reference-weapp", directory = "evidence/visual-reference/2026-11-04";
(async () => {
 const qa = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-session.json", "utf8"));
 const response = await fetch("http://127.0.0.1:8787/v1/me", {headers: {Authorization: `Bearer ${qa.token}`}});assert.equal(response.status, 200);const {home} = await response.json();assert.equal(home.covers.length,20);
 const templates = require(path.resolve(`${destination}/fixtures/template-picker.js`))["/template/pageList"].items;
 const template = templates.find(item => item.id === home.templateId);
 const profileFile = `${destination}/fixtures/profile-owner.js`, profile = JSON.parse((await fs.readFile(profileFile,"utf8")).replace(/^module.exports=/,"").replace(/;\s*$/,""));
 profile.covers = home.covers.map((url,index) => ({url,id:`cover-${index}`}));
 await fs.writeFile(profileFile,"module.exports="+JSON.stringify(profile)+";\n",{mode:0o600});await fs.chmod(profileFile,0o600);
 const fixture = {"/template/currentLogin/use":{...template,templateId:home.templateId},"/config/queryShareLinkCover":{id:"qa-share-cover",configValue:home.shareCover||""},"/homeCoverVideo/getCurrentLogin":{homeCoverInfos:profile.covers}};
 await fs.writeFile(`${destination}/fixtures/cover-editor.js`,"module.exports="+JSON.stringify(fixture)+";\n",{mode:0o600});await fs.chmod(`${destination}/fixtures/cover-editor.js`,0o600);
 let request = await fs.readFile(`${destination}/service/request.js`,"utf8");
 if(!request.includes("cover-editor.js")){request="const coverEditor = require('../fixtures/cover-editor.js');\n"+request;request=request.replace("let data=social.matched?","let data=coverEditor[key]!==undefined?coverEditor[key]:social.matched?");await fs.writeFile(`${destination}/service/request.js`,request);}
 const manifest = {preparedAt:new Date().toISOString(),productionCompared:false,referenceType:"restored-code-local-owner-fixture",files:[],adapters:["独立本机QA账号20张封面快照","业务请求均由本机快照处理，不调用原版写接口","sg-image签名COS地址跳过原站图片处理后缀","仅修复sg-image组件注册路径"],coverCount:20,shareCoverPresent:Boolean(home.shareCover)};
 for(const relative of ["pages/sub-index/index-cover","components/sort","components/uploadPop"]){
  await fs.cp(path.join(source,relative),path.join(destination,relative),{recursive:true});
  for(const file of await fs.readdir(path.join(source,relative))){if(!/\.(js|json|wxss|wxml)$/.test(file))continue;const name=`${relative}/${file}`,bytes=await fs.readFile(path.join(source,name));manifest.files.push({file:name,originalSHA256:createHash("sha256").update(bytes).digest("hex")});if(file.endsWith('.json')){const config=JSON.parse(bytes);config.usingComponents||={};config.usingComponents['sg-image']='/components/sg-image/index';await fs.writeFile(path.join(destination,name),JSON.stringify(config,null,2)+'\n');}}
 }
 const pageConfig=`${destination}/pages/sub-index/index-cover/index.json`;
 await fs.writeFile(pageConfig,JSON.stringify({navigationStyle:"custom",usingComponents:{"m-header":"/components/m-header/index","sort-upload":"/components/sort/index","upload-popv":"/components/uploadPop/index"}},null,2)+'\n');
 const uploadConfig=`${destination}/components/uploadPop/index.json`;await fs.writeFile(uploadConfig,JSON.stringify({component:true,usingComponents:{popup:"/components/popup/index"}},null,2)+'\n');
 manifest.adapters.push("按原版WXML与JS恢复缺失JSON中的m-header、sort-upload、upload-popv及popup组件注册");
 const imageFile=`${destination}/components/sg-image/index.js`;let image=await fs.readFile(imageFile,"utf8");
 if(!image.includes('c.src.includes("q-signature=")')){assert(image.includes('`${c.src}${c.suffix}`'));image=image.replace('`${c.src}${c.suffix}`','c.src && c.src.includes("q-signature=") ? c.src : `${c.src}${c.suffix}`');await fs.writeFile(imageFile,image);}
 const content={templateId:home.templateId,covers:home.covers.map(url=>url.split('?')[0]),shareCover:(home.shareCover||"").split('?')[0]};manifest.contentSHA256=createHash('sha256').update(JSON.stringify(content)).digest('hex');
 await fs.writeFile(`${directory}/cover-baseline-provenance.json`,JSON.stringify(manifest,null,2)+'\n');console.log({sourcePages:1,productionCompared:false,coverCount:20});
})().catch(error=>{console.error(error.stack);process.exitCode=1});
