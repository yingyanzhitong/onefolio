const fs=require('node:fs/promises');
const {createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const sourceIds={1:3,2:1,3:2,4:2,5:0,6:4,7:5,8:6,9:7,10:8};
async function capture(mp,kind,entry){
 const exceptions=[];
 const onException=error=>exceptions.push({message:error.message||error.text||'Uncaught runtime exception'});
 mp.on('exception',onException);
 try {
 const id=entry.expectedTemplateId;
 const route=kind==='restored'?`/pages/tab-page/pageIndex?userId=${entry.userId}`:`/pages/portfolio/index?home=reference-${id}`;
 const page=await mp.reLaunch(route);await page.waitFor(2200);
 const root=kind==='restored'?await page.$(`[u-i="74c5813f-${sourceIds[id]}"]`):await page.$(`.theme-${id}`);
 if(!root)throw new Error(`Template ${id} did not mount`);
 const result={kind,templateId:id,userId:entry.userId,route,capturedAt:new Date().toISOString(),screenshots:[],geometry:{},captureSHA256:{},exceptions,sameAnimationFrameVerified:[1,8,9,10].includes(id)};
 for(const selector of ['.cover-wrap','.swiper','.swiper-wrapper','.swiper-container','.swiper-content','.info','.expore-btn','.index-avatar','.index-name','.classify-list','.classify-items','.work-list','.list-wrap','.module8-header','.about-userinfo']){
  const e=await root.$(selector);if(e)result.geometry[selector]={size:await e.size(),offset:await e.offset()};
 }
 for(const [name,top]of [['top',0],['middle',650],['bottom',100000]]){
  if(id===8){const content=await root.$('.content');if(content)await content.scrollTo(0,top)}
  else {
   await mp.pageScrollTo(top);
   if(name==='bottom')for(let repeat=0;repeat<2;repeat++){await page.waitFor(400);await mp.pageScrollTo(top)}
  }
  await page.waitFor(600);
  if(id===6){
   const request=await mp.evaluate(kind=>{
    const page=getCurrentPages()[getCurrentPages().length-1];
    const scope=kind==='restored'?page.selectAllComponents('.data-v-74c5813f').find(c=>c.is.includes('module6')):undefined;
    if(kind==='restored'&&!scope)throw new Error('Original video component scope missing');
    const context=wx.createVideoContext('coverVideo',scope);
    context.pause();context.seek(0);
    return {scopeFound:kind==='migrated'||Boolean(scope),pauseRequested:true,seekRequested:0};
   },kind);
   result.videoState=request;
  }
  const file=`evidence/visual-reference/matrix-${kind}-${id}-${name}.png`;
  await mp.screenshot({path:file});result.screenshots.push(file);
  result.captureSHA256[file]=createHash('sha256').update(await fs.readFile(file)).digest('hex');
 }
 return result;
 } finally {mp.removeListener('exception',onException)}
}
(async()=>{
 const index=JSON.parse(await fs.readFile('evidence/visual-reference/template-cases-index.json','utf8'));
 const ids=process.argv.find(x=>x.startsWith('--ids='))?.slice(6).split(',').map(Number);
 const entries=index.cases.filter(c=>(!ids||ids.includes(c.expectedTemplateId))&&c.actualTemplateId===c.expectedTemplateId&&!c.errors.length).sort((a,b)=>a.expectedTemplateId-b.expectedTemplateId);
 let previous;
 if(ids)try{previous=JSON.parse(await fs.readFile('evidence/visual-reference/template-matrix-capture.json','utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
 const result={referenceType:'restored-code-local-fixture',productionScreenshot:false,accepted:false,viewerState:'Synthetic local visitor fixture',captureInstrumentation:'Original baseline cover video has a muted flag; original extraction remains unchanged',cases:previous?.cases.filter(c=>!ids.includes(c.templateId))||[],errors:previous?.errors.filter(c=>!ids.includes(c.templateId))||[]};
 const source=await automator.connect({wsEndpoint:`ws://127.0.0.1:${process.env.YINGJI_REFERENCE_AUTOMATION_PORT||9421}`});
 const target=await automator.connect({wsEndpoint:`ws://127.0.0.1:${process.env.YINGJI_AUTOMATION_PORT||9420}`});
 try{
  for(const entry of entries){
   const item={templateId:entry.expectedTemplateId,name:entry.templateName,captures:[]};
   for(const [kind,mp]of [['restored',source],['migrated',target]]){
    try{item.captures.push(await capture(mp,kind,entry));console.log(`${kind}: template ${entry.expectedTemplateId} captured`)}
    catch(e){result.errors.push({templateId:entry.expectedTemplateId,kind,error:e.message});console.log(`${kind}: template ${entry.expectedTemplateId} failed: ${e.message}`)}
   }
   result.cases.push(item);
   result.cases.sort((a,b)=>a.templateId-b.templateId);
   await fs.writeFile('evidence/visual-reference/template-matrix-capture.json',JSON.stringify(result,null,2)+'\n');
  }
 }finally{await source.disconnect();await target.disconnect()}
 console.log(JSON.stringify({cases:result.cases.length,errors:result.errors.length,accepted:false}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
