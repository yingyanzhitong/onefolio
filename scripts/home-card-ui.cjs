const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');const dir='evidence/home-card/2026-11-06';
async function run(m,{source=false,scenario}){
const result={steps:[],screenshots:[],originalOnlineCompared:false,sourceType:source?'独立还原index-card业务代码＋离线QA响应与真实微信码字节':'Taro＋腾讯双容器＋线上D1＋真实微信开发版小程序码'};
const route=source?'pages/sub-index/index-card/index':'packages/sharing/card';
const record=name=>{result.steps.push({name,passed:true});console.log(name)};
async function ready(p,selector){for(let i=0;i<100;i++){if(await p.$(selector))return;await p.waitFor(150)}throw Error('页面未就绪 '+selector)}
try{
 await scenario('normal');let p=await m.reLaunch('/'+route);await ready(p,'.p-card__content');await ready(p,'image.code');await ready(p,'.name');await p.waitFor(1800);assert.equal(await(await p.$('.name')).text(),'留光摄影工作室');assert.equal(await(await p.$('.address')).text(),'上海市浦东新区');record('名片展示当前账号名称、地区和真实小程序码');
 for(const name of ['normal','long-name','empty-profile']){
 let codeImageSha256;
 if(name!=='normal'){await scenario(name);p=await m.reLaunch('/'+route);await ready(p,'image.code');await p.waitFor(1500)}
 if(!source){const src=await(await p.$('image.code')).attribute('src');const base64=await m.evaluate(path=>wx.getFileSystemManager().readFileSync(path,'base64'),src);const bytes=Buffer.from(base64,'base64');assert(bytes[0]===255&&bytes[1]===216);await fs.writeFile(`backend/.tmp/home-card/public/code-${name}.jpg`,bytes);codeImageSha256=createHash('sha256').update(bytes).digest('hex');}else codeImageSha256=createHash('sha256').update(await fs.readFile(`backend/.tmp/home-card/public/code-${name}.jpg`)).digest('hex');
 const geometry={};for(const selector of ['.qr-menu','.p-card__content','.p-card__header','.code','.tips','.global-btn']){const rect=await m.evaluate(selector=>new Promise(resolve=>wx.createSelectorQuery().select(selector).boundingClientRect(resolve).exec()),selector);assert(rect,selector);geometry[selector]={offset:{left:rect.left,top:rect.top},size:{width:rect.width,height:rect.height}}}
 const file=`${dir}/${source?'original':'target'}-${name}.png`;await m.screenshot({path:file});result.screenshots.push({name,file,geometry,codeImageSha256,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});record('完整名片同状态截图：'+name);
 }
 if(source){result.passed=true;return result;}
 await scenario('normal');await m.reLaunch('/'+route);p=await m.currentPage();await ready(p,'image.code');const before=await(await p.$('image.code')).attribute('src');await m.navigateBack().catch(()=>{});await m.reLaunch('/'+route);p=await m.currentPage();await ready(p,'image.code');if(!source){const after=await(await p.$('image.code')).attribute('src');assert.notEqual(after,before);const oldExists=await m.evaluate(file=>new Promise(resolve=>wx.getFileSystemManager().access({path:file,success:()=>resolve(true),fail:()=>resolve(false)})),before);assert.equal(oldExists,false);record('离开清理沙箱文件，重入重新生成可读临时图片');}
 if(!source){await m.reLaunch('/pages/home/index');p=await m.currentPage();await ready(p,'.code-icon');await ready(p,'.share-btn');await(await p.$('.code-icon')).tap();for(let i=0;i<100;i++){p=await m.currentPage();if(p.path===route)break;await new Promise(r=>setTimeout(r,100))}assert.equal(p.path,route);await ready(p,'image.code');record('工作台二维码图标真实点击进入主页名片');await m.evaluate(()=>{wx.removeStorageSync('yingji.session');return true});await m.reLaunch('/pages/home/index');p=await m.currentPage();await ready(p,'.global-btn');await ready(p,'.code-icon');await(await p.$('.code-icon')).tap();for(let i=0;i<100;i++){p=await m.currentPage();if(p.path==='packages/account/login-select')break;await new Promise(r=>setTimeout(r,100))}assert.equal(p.path,'packages/account/login-select');record('未登录点击二维码图标进入登录页，不发起取码');}
 result.passed=true;
}catch(e){result.failure=e.message;result.passed=false;throw Object.assign(e,{result});}
return result;
}
module.exports={run};
