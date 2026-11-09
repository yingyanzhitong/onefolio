const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory='evidence/visual-reference/2026-11-04';
const acknowledgement='backend/.tmp/service-detail-contact-ack.json';

(async()=>{
  const owner=JSON.parse(await fs.readFile('backend/.tmp/service-detail-qa-session.json'));
  const homeId=owner.homeId;
  async function request(path,data){const response=await fetch('http://127.0.0.1:8787'+path,{headers:{Authorization:`Bearer ${owner.token}`,'Content-Type':'application/json'},...(data?{method:'PATCH',body:JSON.stringify(data)}:{})});assert.equal(response.status,200);return response.json();}
  const before=await request('/v1/me'),home=before.home,service=home.services[0];
  const initialLikes=await request(`/v1/me/likes/${homeId}/states`);assert.equal(initialLikes.services.length,0);
  const result={checkedAt:new Date().toISOString(),productionCompared:false,wholeFeatureAccepted:false,formalLoginVerified:false,formalCardSent:false,
    bookingImplemented:false,parameterCases:'摄影、摄像、礼服参数为显式本机合成数据',steps:[],screenshots:[],exceptions:[],passed:false,sessionRestored:false,likesRestored:false};
  const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
  const previous=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);
  const onException=error=>result.exceptions.push({message:String(error.message||error.text||'Runtime exception').replace(/https?:\/\/\S+/g,'[url]')});mp.on('exception',onException);
  async function route(path){for(let attempt=0;attempt<80;attempt++){const page=await mp.currentPage();if(page?.path===path){await page.waitFor(700);return page;}await new Promise(resolve=>setTimeout(resolve,150));}throw new Error(`Route did not open: ${path}`);}
  async function poll(check,message){for(let attempt=0;attempt<80;attempt++){if(await check())return;await new Promise(resolve=>setTimeout(resolve,150));}throw new Error(message);}
  async function step(action,data={}){result.steps.push({action,passed:true,...data});await fs.writeFile(`${directory}/service-detail-runtime.json`,JSON.stringify(result,null,2)+'\n');}
  async function shot(name,page){await page.waitFor(1200);const file=`${directory}/service-detail-runtime-${name}.png`;await mp.screenshot({path:file});result.screenshots.push({name,file,pagePath:page.path,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});}
  async function open(id,query=''){const page=await mp.reLaunch(`/packages/services/detail?home=${homeId}&id=${id}${query}`);await page.waitFor('.combo-detail');await page.waitFor(900);return page;}
  try{
    await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},owner);
    let page=await mp.reLaunch('/packages/services/index');await page.waitFor('.combo-item');await page.waitFor(700);
    await(await page.$('.combo-item')).tap();page=await route('packages/services/detail');await page.waitFor('.combo-name');
    assert.equal(await(await page.$('.combo-name')).text(),service.name);assert((await(await page.$('.deposit')).text()).includes('99'));
    assert.equal((await page.$$('.img-item')).length,4);await shot('normal-entry',page);
    await step('manager-card-opens-specialized-detail-with-deposit-and-four-body-images');
    await(await page.$('.fix-bottom .border')).tap();await poll(async()=>(await request(`/v1/me/likes/${homeId}/states`)).services.includes(service.id),'套餐喜欢未保存');
    assert((await(await page.$('.fix-bottom .border')).text()).includes('已喜欢'));await step('service-like-button-persists');
    page=await mp.reLaunch(`/packages/visitor/likes?home=${homeId}&tab=1`);await page.waitFor('.combo-item');await page.waitFor(700);
    await(await page.$('.combo-item')).tap();page=await route('packages/services/detail');await page.waitFor('.combo-name');
    assert((await(await page.$('.fix-bottom .border')).text()).includes('已喜欢'));await shot('from-liked-list',page);await step('liked-service-card-opens-detail-and-retains-liked-state');
    await(await page.$('.fix-bottom .border')).tap();await poll(async()=>!(await request(`/v1/me/likes/${homeId}/states`)).services.includes(service.id),'套餐取消喜欢未保存');await step('service-unlike-button-persists');
    const shares=await mp.evaluate(()=>{const page=getCurrentPages().slice(-1)[0];return{message:page.onShareAppMessage({from:'button'}),timeline:page.onShareTimeline()};});
    assert(shares.message.path.includes('/packages/services/detail?')&&shares.message.path.includes(`home=${homeId}`)&&shares.message.path.includes(`id=${service.id}`)&&shares.message.path.includes('isShare=1'));
    assert(!shares.message.path.includes('ownerPreview'));assert(shares.timeline.query.includes(`id=${service.id}`));await step('detail-share-and-timeline-parameters',{formalCardSent:false});
    page=await mp.reLaunch(`/pages/detail/index?kind=service&home=${homeId}&id=${service.id}&isShare=1`);page=await route('packages/services/detail');await page.waitFor('.combo-name');
    assert.equal(page.query.isShare,'1');await step('legacy-service-link-redirects-with-share-context');
    for(const [id,count]of [['photo',6],['video',4],['clothes',5]]){page=await open(id);assert.equal((await page.$$('.list .item')).length,count);await shot(`parameters-${id}`,page);await step(`service-parameters-${id}`,{rows:count,synthetic:true});}
    page=await open('hidden','&ownerPreview=1');assert.equal(await(await page.$('.combo-name')).text(),'隐藏套餐验收');await step('owner-can-preview-hidden-service');
    await mp.evaluate(()=>{wx.removeStorageSync('yingji.session');return true;});
    page=await mp.reLaunch(`/packages/services/detail?home=${homeId}&id=hidden&ownerPreview=1`);await page.waitFor('.loading-page');
    assert((await(await page.$('.loading-page')).text()).includes('不存在或已下架'));await step('anonymous-cannot-use-owner-preview-for-hidden-service');
    await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},owner);
    page=await open(service.id);await mp.pageScrollTo(100000);await page.waitFor(1500);await shot('body-bottom',page);assert.equal((await page.$$('.img-item')).length,4);await step('body-images-render-after-scroll');
    await fs.rm(acknowledgement,{force:true});
    await(await page.$('.fix-bottom .rounded-btn')).tap();
    result.contactMenuRequested=true;await fs.writeFile(`${directory}/service-detail-runtime.json`,JSON.stringify(result,null,2)+'\n');
    for(let attempt=0;attempt<300;attempt++){
      let acknowledgementData;try{acknowledgementData=JSON.parse(await fs.readFile(acknowledgement));}catch(error){if(error.code!=='ENOENT')throw error;}
      if(acknowledgementData?.observedAndCancelled){result.contactMenuObserved=acknowledgementData;break;}
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
    assert(result.contactMenuObserved,'联系菜单尚未由Computer Use观察并取消');await step('native-contact-menu-observed-and-cancelled',{clipboardModified:false,phoneCallMade:false});
    assert.equal(result.exceptions.length,0);result.passed=true;
  }catch(error){result.failure=error.message;process.exitCode=1;}
  finally{
    try{
      await request(`/v1/me/likes/${homeId}/service/${service.id}`,{liked:false});assert.equal((await request(`/v1/me/likes/${homeId}/states`)).services.length,0);result.likesRestored=true;
      assert.deepEqual(await request('/v1/me'),before);
      await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},previous);result.sessionRestored=true;await mp.reLaunch('/pages/home/index');
    }catch(error){result.cleanupFailure=error.message;result.passed=false;process.exitCode=1;}
    finally{mp.removeListener('exception',onException);await fs.writeFile(`${directory}/service-detail-runtime.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();}
  }
  console.log({passed:result.passed,steps:result.steps.length,sessionRestored:result.sessionRestored,likesRestored:result.likesRestored,failure:result.failure,cleanupFailure:result.cleanupFailure});
})().catch(error=>{console.error(error.message);process.exitCode=1;});
