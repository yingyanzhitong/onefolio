const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory='evidence/visual-reference/2026-11-04';
async function capture(kind){
  const restored=kind==='restored',baseline=JSON.parse(await fs.readFile(`${directory}/service-detail-baseline-provenance.json`));
  const session=JSON.parse(await fs.readFile('backend/.tmp/service-detail-qa-session.json')),homeId=session.homeId;
  const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
  const result={kind,capturedAt:new Date().toISOString(),productionCompared:false,wholeFeatureAccepted:false,contentSHA256:baseline.contentSHA256,values:{},geometry:{},screenshots:[]};
  let previous;
  async function shot(name,page,selectors){
    await page.waitFor(1500);const file=`${directory}/service-detail-paired-${kind}-${name}.png`;await mp.screenshot({path:file});
    result.screenshots.push({name,file,pagePath:page.path,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});result.geometry[name]={};
    for(const selector of selectors){const node=await page.$(selector);assert(node,`Missing ${selector}`);result.geometry[name][selector]={size:await node.size(),offset:await node.offset()};}
  }
  async function open(id,shared=false){const page=await mp.reLaunch(restored?`/pages/sub-index/combo-detail/index?id=${id}&userId=${homeId}${shared?'&isShare=1':''}`:`/packages/services/detail?id=${id}&home=${homeId}${shared?'&isShare=1':''}`);await page.waitFor('.combo-detail');await page.waitFor(1000);return page;}
  async function loadLongPage(page){
    const root=await page.$('.combo-detail');
    let height=(await root.size()).height;
    for(let index=0;index<20;index++){
      const top=index*650;await mp.pageScrollTo(top);await page.waitFor(500);
      const current=(await root.size()).height;
      if(top>=current && current===height)return current;
      height=current;
    }
    throw new Error('长页图片高度仍未稳定');
  }
  try{
    if(restored){
      assert.equal(createHash('sha256').update(await fs.readFile('.reference-weapp/fixtures/service-detail.js')).digest('hex'),baseline.fixtureSHA256);
      await mp.evaluate(()=>{wx.setStorageSync('service-detail.fixture.liked',false);return true;});
      const context=await mp.reLaunch(`/pages/module-1/about?userId=${homeId}`);await context.waitFor('[u-i="1b4e4ca7-0"]');await context.waitFor(1500);
    }else{
      previous=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);
      await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},session);
      const response=await fetch('http://127.0.0.1:8787/v1/me',{headers:{Authorization:`Bearer ${session.token}`}});assert.equal(response.status,200);
      const {home}=await response.json();
      const canonical={homeId:home.id,bookingEnabled:home.bookingEnabled,services:home.services.map(item=>({id:item.id,name:item.name,amount:item.amount,deposit:item.deposit??null,description:item.description||'',tips:item.tips||'',cover:item.cover,images:item.images||[item.cover],serviceParameters:item.serviceParameters||{type:0},imageSavingAllowed:item.imageSavingAllowed===true,published:item.published!==false}))};
      assert.deepEqual(canonical,baseline.canonical);
    }
    const first=baseline.canonical.services[0];
    let page=await open(first.id);result.values.name=await(await page.$('.combo-name')).text();assert.equal(result.values.name,first.name);
    const height=await loadLongPage(page);result.values.longPageHeight=height;
    const viewportHeight=await mp.evaluate(()=>wx.getWindowInfo().windowHeight);
    await mp.pageScrollTo(0);await shot('regular-top',page,['.combo-detail','.combo-name','.combo-price','.fix-bottom']);
    await mp.pageScrollTo(Math.floor((height-viewportHeight)/2));await shot('regular-middle',page,['.combo-detail','.fix-bottom']);
    await mp.pageScrollTo(100000);await page.waitFor(1500);await mp.pageScrollTo(100000);await shot('regular-bottom',page,['.combo-detail','.fix-bottom']);
    page=await open(first.id,true);await shot('shared-top',page,['.back-wrap','.combo-name','.fix-bottom']);
    for(const id of ['photo','video','clothes']){page=await open(id);await mp.pageScrollTo(350);await shot(`parameters-${id}`,page,['.list','.list .item','.fix-bottom']);}
    console.log({kind,frames:result.screenshots.length});
  }catch(error){result.failure=error.message;throw error;}
  finally{
    try{if(previous!==undefined){await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},previous);await mp.reLaunch('/pages/home/index');}}
    catch(error){result.restoreFailure=error.message;process.exitCode=1;}
    finally{await fs.writeFile(`${directory}/service-detail-paired-${kind}-${result.failure||result.restoreFailure?'failed-'+Date.now():'capture'}.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();}
  }
}
module.exports={capture};
if(require.main===module)capture(process.argv[2]||'migrated').catch(error=>{console.error(error.stack);process.exitCode=1;});
