const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory='evidence/visual-reference/2026-11-05';
const themeMatrix=process.env.WORK_LIST_THEME_MATRIX==='1';
const suite=themeMatrix?'work-theme':'work-list';
const cases=themeMatrix?Array.from({length:10},(_,index)=>{const template=index+1;return[
 {name:`template-${template}-grid`,mode:'active',tab:true,template},
 {name:`template-${template}-waterfall`,mode:'active',tab:true,template,layout:3},
 {name:`template-${template}-vertical-child`,mode:'active',tab:true,template,vertical:true,child:true},
 {name:`template-${template}-end`,mode:'active',tab:true,template,end:true},
];}).flat():[
 {name:'standalone-active',mode:'active'}, {name:'expanded',mode:'active',expanded:true},
 {name:'child',mode:'active',child:true}, {name:'services',mode:'active',services:true},
 {name:'unopened',mode:'unopened'}, {name:'expired',mode:'expired'}, {name:'tab-active',mode:'active',tab:true},
 ...[0,2,3,4].map(layout=>({name:`layout-${layout}`,mode:'active',layout})),
 {name:'title-overlay',mode:'active',layout:0,position:1}, {name:'title-hidden',mode:'active',layout:0,position:2},
 {name:'vertical',mode:'active',vertical:true}, {name:'hide-all',mode:'active',hideAll:true},
 {name:'empty-category',mode:'active',category:'9999'}, {name:'end',mode:'active',end:true},
];
const wait=async(check,message)=>{for(let i=0;i<100;i++){if(await check())return;await new Promise(resolve=>setTimeout(resolve,100));}throw Error(message);};
async function capture(kind){
 const restored=kind==='restored',owners=JSON.parse(await fs.readFile('backend/.tmp/work-list-qa-sessions.json'));
 const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
 let original;
 try{original=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);}
 catch(error){await mp.disconnect();throw error;}
 const result={capturedAt:new Date().toISOString(),referenceType:restored?'restored-code-local-qa-snapshots':'migrated-taro-local-worker',productionCompared:false,wholeFeatureAccepted:false,nativeMocksUsed:false,screenshots:[],geometry:{},observations:[],exceptions:[],passed:false};
 const failure=error=>result.exceptions.push({message:String(error.message||error.text||'运行异常').replace(/https?:\/\/\S+/g,'[url]')});mp.on('exception',failure);
 const request=async(mode,path,data)=>{
   const r=await fetch('http://127.0.0.1:8787'+path,{method:data?'PATCH':'GET',headers:{Authorization:`Bearer ${owners[mode].token}`,'content-type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});assert.equal(r.status,200);return r.json();
 };
 let before,fixtures;
 try{
   if(!restored){
     before={};for(const mode of Object.keys(owners))before[mode]=await request(mode,'/v1/me');
     await fs.writeFile(`backend/.tmp/${suite}-before-capture.json`,JSON.stringify(before),{mode:0o600});await fs.chmod(`backend/.tmp/${suite}-before-capture.json`,0o600);fixtures=[];
     await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},owners.active);
   }else fixtures=JSON.parse(await fs.readFile(`backend/.tmp/${suite}-paired-fixtures.json`));
   for(const item of cases){
     const owner=owners[item.mode];
     if(!restored){
       const config={...before[item.mode].home.workDisplay,layoutType:item.layout??1,opusShowPosition:item.position??0,classifyStyle:item.vertical?1:0,hideAll:Boolean(item.hideAll)};
       if(themeMatrix)await request(item.mode,'/v1/me/home',{templateId:item.template});
       await request(item.mode,'/v1/me/work-display',config);
       const home=await(await fetch(`http://127.0.0.1:8787/v1/public/homes/${owner.homeId}`)).json();
       fixtures.push({name:item.name,home});
     }else await mp.evaluate(name=>{wx.setStorageSync('work-list.fixture.case',name);return true;},item.name);
     let page;
     if(restored){
       if(themeMatrix){
         const dataPage=await mp.reLaunch(`/pages/module-1/work-list?userId=${owner.homeId}&isShare=1`);await dataPage.waitFor('.r');await dataPage.waitFor(400);
       }
       // 独立旧页依赖普通作品页已加载的展示配置；按真实页面生命周期预热，不直接修改store。
       const workUrl=`/pages/tab-page/page-work?userId=${owner.homeId}&isShare=1`;
       if(themeMatrix)await mp.navigateTo(workUrl);else await mp.reLaunch(workUrl);
       let warm=await mp.currentPage();await warm.waitFor('.r');await warm.waitFor(700);
       if(item.tab)page=warm;
       else page=await mp.navigateTo(`/pages/module-1/work-list?userId=${owner.homeId}&isShare=1${item.category?'&tabId='+item.category:''}`);
     }else page=await mp.reLaunch(`/${item.tab?'pages/works/index':'packages/works/list'}?home=${owner.homeId}&isShare=1${item.category?'&tabId='+item.category:''}`);
     // SDK Element queries do not support >>>; query inside the actual custom component.
     const root=restored?await page.$('.r'):page;
     assert(root,'作品列表宿主未找到');
     const prefix=restored?'.r >>> ':'';
     const all=selector=>root.$$(selector),one=selector=>root.$(selector);
     const boxes=selector=>mp.evaluate(selector=>new Promise(resolve=>wx.createSelectorQuery().selectAll(selector).boundingClientRect(resolve).exec()),prefix+selector);
     const count=async selector=>(await boxes(selector)).length;
     if(themeMatrix){
       const theme=[4,5,7,9].includes(item.template)?3:[6,8,10].includes(item.template)?1:item.template;
       const wrapper=restored?`.work-list__tmp-${theme}`:`.works-page.work-list__tmp-${theme}`;
       const found=await mp.evaluate(selector=>new Promise(resolve=>wx.createSelectorQuery().select(selector).boundingClientRect(resolve).exec()),wrapper);
       assert(found,`模板${item.template}主题未加载`);
     }
     await wait(async()=>await count(item.category?'.work-empty':'.list-item')>0||await count('.waterfall-item')>0,'列表未就绪 '+item.name);
     await page.waitFor(800);
     if(item.expanded){await(await one('.classify-expand-trigger')).tap();await wait(async()=>Boolean(await one('.classify-expanded-panel')),'分类未展开');}
     if(item.child){await(await all('.sort-item'))[1].tap();await wait(async()=>(await all('.child-item')).length>1,'子分类未加载');await(await all('.child-item'))[1].tap();await page.waitFor(700);}
     if(item.services){await(await all('.m-tab'))[1].tap();await wait(async()=>await count('.combo-item')>0,'套餐未切换');await page.waitFor(700);assert.equal(await count('.combo-item'),3);assert.equal(await count('.list'),0);}
     if(item.end){for(let i=0;i<3;i++){const list=await one('.list');assert.equal(typeof list?.scrollTo,'function');await list.scrollTo(0,0);await page.waitFor(150);await list.scrollTo(0,100000);await page.waitFor(700);}assert(await count('.toshow')>0);}
     if(['unopened','expired'].includes(item.name))assert.equal((await all('.list-item')).length,3);
     if(item.child)assert.equal((await all('.list-item')).length,7);
     if(item.expanded)assert(await one('.classify-expanded-panel'));
     const name=item.name,file=`${directory}/${suite}-paired-${kind}-${name}.png`;
     await mp.screenshot({path:file});result.screenshots.push({name,file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});
     const selectors=['.header-search-btn','.m-tabs','.sort-module','.childlist','.list','.list-item','.work-image','.work-name','.fix-bottom','.like-icon','.classify-expanded-panel','.combo-content','.combo-item','.work-empty','.waterfall-container','.waterfall-item',...(themeMatrix?['.m-header','.m-tabbar']:[])];
     const measurements=await mp.evaluate(selectors=>new Promise(resolve=>{const query=wx.createSelectorQuery();for(const selector of selectors)query.selectAll(selector).boundingClientRect();query.exec(resolve);}),selectors.map(selector=>restored?prefix+selector:selector==='.m-header'?'.brand-header':selector==='.m-tabbar'?'.site-nav':selector));
     result.geometry[name]={};
     for(const [index,selector]of selectors.entries()){
       const rows=measurements[index];
       if(rows.length){const box=rows[0];result.geometry[name][selector]={size:{width:box.width,height:box.height},offset:{left:box.left,top:box.top}};}
     }
     result.observations.push({name,items:measurements[selectors.indexOf('.list-item')].length,waterfallItems:measurements[selectors.indexOf('.waterfall-item')].length,services:measurements[selectors.indexOf('.combo-item')].length,sourceConfigurationWarmup:restored&&(!item.tab||themeMatrix),template:item.template,route:page.path});
     console.log(kind,item.name);
   }
   assert.equal(result.exceptions.length,0);result.passed=true;
 }catch(error){result.failure=error.message;throw error;}
 finally{
   if(!restored&&before){for(const mode of Object.keys(owners)){if(themeMatrix&&mode==='active')await request(mode,'/v1/me/home',{templateId:before[mode].home.templateId});await request(mode,'/v1/me/work-display',before[mode].home.workDisplay);}result.qaConfigurationRestored=true;await fs.writeFile(`backend/.tmp/${suite}-paired-fixtures.json`,JSON.stringify(fixtures),{mode:0o600});await fs.chmod(`backend/.tmp/${suite}-paired-fixtures.json`,0o600);}
   await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},original);result.originalSessionRestored=true;
   mp.removeListener('exception',failure);await fs.writeFile(`${directory}/${suite}-paired-${kind}-capture.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();
 }
 console.log({kind,frames:result.screenshots.length,passed:result.passed});
}
if(require.main===module)capture(process.argv[2]||'migrated').catch(error=>{console.error(error.stack);process.exitCode=1;});
module.exports={capture};
