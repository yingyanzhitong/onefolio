const fs = require("node:fs/promises"), assert = require("node:assert/strict"), {createHash} = require("node:crypto");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const directory = "evidence/visual-reference/2026-11-04";
async function capture(kind) {
 const restored=kind==='restored',mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
 const result={kind,productionCompared:false,wholeFeatureAccepted:false,screenshots:[],geometry:{}};let previous;
 try {
  if(!restored){previous=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);const qa=JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json','utf8'));await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true},qa);const response=await fetch('http://127.0.0.1:8787/v1/me',{headers:{Authorization:`Bearer ${qa.token}`}});assert.equal(response.status,200);const {home}=await response.json();result.contentSHA256=createHash('sha256').update(JSON.stringify({templateId:home.templateId,covers:home.covers.map(url=>url.split('?')[0]),shareCover:(home.shareCover||'').split('?')[0]})).digest('hex');}
  else result.contentSHA256=JSON.parse(await fs.readFile(`${directory}/cover-baseline-provenance.json`,'utf8')).contentSHA256;
  const manager=await mp.reLaunch(restored?'/pages/sub-index/edit-index/index':'/pages/home-manage/index');await manager.waitFor(1200);
  const page=await mp.navigateTo(restored?'/pages/sub-index/index-cover/index':'/pages/home-cover/index');await page.waitFor(1800);
  assert.equal(page.path,restored?'pages/sub-index/index-cover/index':'pages/home-cover/index');result.entry='正常管理页面后通过官方navigateTo进入封面页';
  const carousel=restored?await page.$('[u-i="688551ec-2"]'):await page.$('#carousel-cover-grid');
  const share=restored?await page.$('[u-i="688551ec-1"]'):await page.$('#share-cover-grid');
  assert(carousel&&share,'Cover components did not mount');assert.equal((await carousel.$$('.drag-item')).length,20);
  if(restored){const header=await page.$('[u-i="688551ec-0"]');result.headerDiagnostic=header?{title:await header.data('n'),text:await header.text()}:null;}
  const scroll=await page.$('.p-indexcover');
  async function shot(name){await page.waitFor(500);
   const header=restored?await page.$('[u-i="688551ec-0"]'):null;const title=restored?await header.$('.title'):await page.$('.brand-title');assert.equal(await title.text(),'封面图');await title.style('color');await title.size();
   for(const grid of [share,carousel]){const add=await grid.$('.add-img');if(add){await add.style('display');await add.size();}}
   await page.waitFor(400);result.paintObservation='截图前读取标题与新增节点的真实样式及边界，等待后台绘制，未改动CSS或数据';const file=`${directory}/cover-paired-${kind}-${name}.png`;await mp.screenshot({path:file});result.screenshots.push({name,file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});result.geometry[name]={};for(const selector of ['.p-indexcover','.cover-txt','.imgs-preview','.m-placeholder','.btn-wrap','.global-btn']){const e=await page.$(selector);if(e)result.geometry[name][selector]={size:await e.size(),offset:await e.offset()};}const container=restored?await carousel.$('.drag-container'):carousel;result.geometry[name]['carousel-grid']={size:await container.size(),offset:await container.offset()};}
  await shot('twenty-top');await scroll.scrollTo(0,100000);await shot('twenty-bottom');await scroll.scrollTo(0,0);
  for(let count=20;count>1;count--){await(await carousel.$$('.del-image')).at(-1).tap();await page.waitFor(100);}
  assert.equal((await carousel.$$('.drag-item')).length,1);await scroll.scrollTo(0,0);await shot('one-with-share');
  await(await share.$('.del-image')).tap();await page.waitFor(200);assert.equal((await share.$$('.drag-item')).length,0);await shot('one-no-share');
  if(restored)result.shareEmptyDiagnostic={showAdd:await share.data('f'),addItems:(await share.$$('.add-img')).length};
  await(await carousel.$('.del-image')).tap();await page.waitFor(200);assert.equal((await carousel.$$('.drag-item')).length,0);await shot('empty');
  console.log(JSON.stringify({kind,frames:result.screenshots.length,productionCompared:false}));
 }catch(error){result.failure=error.message;throw error;}
 finally{if(previous!==undefined)await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true},previous);const file=result.failure?`${directory}/cover-paired-${kind}-failed-${Date.now()}.json`:`${directory}/cover-paired-${kind}-capture.json`;await fs.writeFile(file,JSON.stringify(result,null,2)+'\n');await mp.disconnect();}
}
if(require.main===module)capture(process.argv[2]||'migrated').catch(error=>{console.error(error.stack);process.exitCode=1});
module.exports={capture};
