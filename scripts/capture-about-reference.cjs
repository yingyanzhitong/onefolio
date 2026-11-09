const fs=require('node:fs/promises');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
async function capture(kind,port){
 const mp=await automator.connect({wsEndpoint:`ws://127.0.0.1:${port}`});
 console.log(`${kind}: connected`);
 try{
  const home=await mp.reLaunch(kind==='restored'?'/pages/tab-page/pageIndex?userId=20':'/pages/portfolio/index?home=reference-3');
  await home.waitFor(1500);
  let navigation=home;
  if(kind==='restored'){
   for(const component of await home.$$('.data-v-74c5813f')){
    if(component.tagName==='component'&&await component.$('.cover-wrap'))navigation=await component.$('[u-i="27dc16ca-6"]');
   }
  }
  const items=await navigation.$$(kind==='restored'?'.m-tabbar__item':'.nav-item');
  if(items.length!==3)throw new Error('Reference case should have three menu items');
  await items[2].tap();
  let page;
  for(let i=0;i<50;i++){
   page=await mp.currentPage();
   if(page?.path===(kind==='restored'?'pages/tab-page/page-about':'pages/about/index'))break;
   await home.waitFor(400);
  }
  if(page?.path!==(kind==='restored'?'pages/tab-page/page-about':'pages/about/index'))throw new Error('About navigation failed');
  await page.waitFor(1400);
  const profile=kind==='restored'?await page.$('[u-i="e38056e4-0"]'):page;
  if(!profile||!await profile.$('.profile-main'))throw new Error('Original profile layout did not mount');
  const result={kind,entry:'Actual about tab tap from home',route:page.path,stackDepth:(await mp.pageStack()).length,screenshots:[],geometry:{}};
  for(const [name,top] of [['top',0],['middle',400],['bottom',100000]]){
   await mp.pageScrollTo(top);await page.waitFor(500);
   const file=`evidence/visual-reference/about-${kind}-${name}.png`;
   await mp.screenshot({path:file});result.screenshots.push(file);
   if(name==='top')for(const selector of ['.avatar-wrap','.profile-name','.profile-area','.synopsis','.actions','.brand-card','.brand-content','.brand-button']){
    const e=await profile.$(selector);
    if(e)result.geometry[selector]={size:await e.size(),offset:await e.offset()};
   }
  }
  await mp.pageScrollTo(0);await page.waitFor(400);
  const actions=await profile.$$('.action');await actions[1].tap();await page.waitFor(400);
  const popupFile=`evidence/visual-reference/about-${kind}-wechat.png`;
  await mp.screenshot({path:popupFile});result.screenshots.push(popupFile);
  const close=await profile.$('.close-icon');
  if(!close)throw new Error('Profile popup missing close action');
  await close.tap();await page.waitFor(400);
  result.wechatPopupOpenedAndClosed=kind==='restored'?!await (await profile.$('[u-i="57cde5c7-3"]')).data('a'):!await page.$('.original-contact-popup');
  if(!result.wechatPopupOpenedAndClosed)throw new Error('Profile popup did not close');
  console.log(`${kind}: captured`);return result;
 }finally{await mp.disconnect()}
}
(async()=>{
 const result={referenceType:'restored-code-local-fixture',productionScreenshot:false,accepted:false,captures:[]};
 result.captures.push(await capture('restored',9421));
 result.captures.push(await capture('migrated',9420));
 await fs.writeFile('evidence/visual-reference/about-capture.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({screenshots:8,accepted:false}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
