const fs=require('node:fs/promises');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
async function capture(kind,port,route){
 console.log(`${kind}: connect`);
 const mp=await automator.connect({wsEndpoint:`ws://127.0.0.1:${port}`});
 try{
  const page=await mp.reLaunch(route);await page.waitFor(1400);
  console.log(`${kind}: page mounted`);
  let contact=page;
  if(kind==='restored'){
   contact=null;
   for(const root of await page.$$('.data-v-74c5813f')){
    if(root.tagName!=='component'||!await root.$('.cover-wrap'))continue;
    const component=await root.$('[u-i="27dc16ca-5"]');
    if(component && await component.$('.contact-module'))contact=component;
   }
  }
  if(!contact)throw new Error('Contact component not mounted');
  await mp.pageScrollTo(100000);await page.waitFor(600);
  const contactView=await contact.$('.contact');
  const contactGeometry={size:await contactView.size(),offset:await contactView.offset()};
  const window=await mp.systemInfo();
  const base=`evidence/visual-reference/contact-${kind}`;
  await mp.screenshot({path:`${base}-bottom.png`});
  console.log(`${kind}: bottom captured`);
  const buttons=await contact.$$('.social-item');
  if(buttons.length!==5)throw new Error('Expected five original social actions');
  await buttons[1].tap();await page.waitFor(500);
  let popup;
  if(kind==='migrated')popup=await page.$('.original-contact-popup');
  else{
   popup=await contact.$('[u-i="249074c3-0"]');
  }
  if(!popup)throw new Error('WeChat popup did not open');
  const wrapper=await popup.$(kind==='restored'?'.m-popup__wrapper':'.popup-wrapper');
  const geometry={size:await wrapper.size(),offset:await wrapper.offset()};
  await mp.screenshot({path:`${base}-wechat.png`});
  console.log(`${kind}: popup captured`);
  const close=await (kind==='restored'?contact:popup).$('.close-icon');
  if(!close)throw new Error('Popup close icon missing');
  await close.tap();await page.waitFor(400);
  const closed=kind==='migrated'?!await page.$('.original-contact-popup'):!await popup.data('a');
  if(!closed)throw new Error('Popup failed to close');
  return {kind,route,windowWidth:window.windowWidth,screenshots:[`${base}-bottom.png`,`${base}-wechat.png`],contactGeometry,popupGeometry:geometry,socialActions:buttons.length,popupOpened:true,popupClosed:closed};
 }finally{await mp.disconnect()}
}
(async()=>{
 const result={referenceType:'restored-code-local-fixture',productionScreenshot:false,accepted:false,captures:[]};
 result.captures.push(await capture('restored',9421,'/pages/tab-page/pageIndex?userId=20'));
 result.captures.push(await capture('migrated',9420,'/pages/portfolio/index?home=reference-3'));
 await fs.writeFile('evidence/visual-reference/contact-capture.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({screenshots:4,popupOpenClosePassed:true,accepted:false}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
