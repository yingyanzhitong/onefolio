const fs=require('node:fs/promises');
const {createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
async function homeRoot(page,kind){
 if(kind==='migrated')return page;
 for(const c of await page.$$('.data-v-74c5813f'))if(c.tagName==='component'&&await c.$('.cover-wrap'))return c;
 throw new Error('Original home component not found');
}
async function waitRoute(mp,path){
 for(let i=0;i<50;i++){
  const p=await mp.currentPage();if(p?.path===path)return p;
  if(p)await p.waitFor(400);
 }
 throw new Error(`Navigation failed: ${path}`);
}
async function capture(kind,port){
 const mp=await automator.connect({wsEndpoint:`ws://127.0.0.1:${port}`});
 console.log(`${kind}: connected`);
 try{
  const home=await mp.reLaunch(kind==='restored'?'/pages/tab-page/pageIndex?userId=20':'/pages/portfolio/index?home=reference-3');
  await home.waitFor(1600);
  let root=await homeRoot(home,kind);
  const nav=kind==='restored'?await root.$('[u-i="27dc16ca-6"]'):root;
  const tabs=await nav.$$(kind==='restored'?'.m-tabbar__item':'.nav-item');await tabs[1].tap();
  let page=await waitRoute(mp,kind==='restored'?'pages/tab-page/page-work':'pages/works/index');
  await page.waitFor(1800);
  const work=kind==='restored'?await page.$('[u-i="e56389c0-0"]'):page;
  const list=await work.$('.list');if(!list)throw new Error('Original list layout did not mount');
  const result={kind,route:page.path,viewerState:kind==='restored'?'synthetic local visitor fixture':'local replica access; production login not verified',tabStackDepth:(await mp.pageStack()).length,initialItems:(await work.$$('.list-item')).length,screenshots:[],geometry:{}};
  for(const selector of ['.sort-module','.list','.list-item','.work-image','.work-name']){
   const e=await work.$(selector);if(e)result.geometry[selector]={size:await e.size(),offset:await e.offset()};
  }
  for(const [name,top] of [['all-top',0],['all-middle',500]]){
   await list.scrollTo(0,top);await page.waitFor(600);
   const file=`evidence/visual-reference/works-${kind}-${name}.png`;await mp.screenshot({path:file});result.screenshots.push(file);
  }
  await list.scrollTo(0,100000);await page.waitFor(1200);
  result.loadedItems=(await work.$$('.list-item')).length;
  result.expectedTotal=JSON.parse(await fs.readFile('.reference-weapp/fixtures/work-responses.json','utf8'))['/opus/pageList'].items.length;
  if(result.loadedItems!==result.expectedTotal)throw new Error('Load-more did not reach the complete reference list');
  const categories=await work.$$('.sort-item');await categories[1].tap();await page.waitFor(1000);
  result.filteredItems=(await work.$$('.list-item')).length;
  result.categoryFilterApplied=(await categories[1].attribute('class')).includes('active');
  if(!result.categoryFilterApplied)throw new Error('Category selection did not apply; do not count a login prompt as a filter');
  for(const [name,top] of [['category-top',0],['category-bottom',100000]]){
   await list.scrollTo(0,top);await page.waitFor(700);
   const file=`evidence/visual-reference/works-${kind}-${name}.png`;await mp.screenshot({path:file});result.screenshots.push(file);
  }
  const menu=kind==='restored'?await work.$('[u-i="09c2ca92-4"]'):work;
  const menuItems=await menu.$$(kind==='restored'?'.m-tabbar__item':'.nav-item');await menuItems[0].tap();
  page=await waitRoute(mp,kind==='restored'?'pages/tab-page/pageIndex':'pages/portfolio/index');await page.waitFor(1000);
  root=await homeRoot(page,kind);const galleries=await root.$$('.classify-item');await galleries[0].tap();
  page=await waitRoute(mp,kind==='restored'?'pages/tab-page/page-work':'pages/works/index');await page.waitFor(1200);
  const filteredRoot=kind==='restored'?await page.$('[u-i="e56389c0-0"]'):page;
  result.galleryEntryItems=(await filteredRoot.$$('.list-item')).length;
  result.galleryStackDepth=(await mp.pageStack()).length;
  result.galleryEntryMatchesCategory=result.galleryEntryItems===result.filteredItems;
  if(!result.galleryEntryMatchesCategory)throw new Error('Home category entry and category filter differ');
  result.screenshotSHA256={};
  for(const file of result.screenshots)result.screenshotSHA256[file]=createHash('sha256').update(await fs.readFile(file)).digest('hex');
  console.log(`${kind}: captured`);return result;
 }finally{await mp.disconnect()}
}
(async()=>{
 const result={referenceType:'restored-code-local-fixture',productionScreenshot:false,accepted:false,captures:[]};
 result.captures.push(await capture('restored',9421));
 result.captures.push(await capture('migrated',9420));
 await fs.writeFile('evidence/visual-reference/works-capture.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({screenshots:8,accepted:false}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
