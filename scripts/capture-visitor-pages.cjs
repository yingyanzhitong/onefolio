const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory='evidence/visual-reference/2026-11-04';
async function capture(kind) {
  const restored=kind==='restored';
  const baseline=JSON.parse(await fs.readFile(`${directory}/visitor-personal-baseline-provenance.json`));
  const sessions=JSON.parse(await fs.readFile('backend/.tmp/visitor-qa-sessions.json'));
  const session=sessions.owner,homeId=session.homeId;
  const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
  const result={kind,capturedAt:new Date().toISOString(),productionCompared:false,wholeFeatureAccepted:false,contentSHA256:baseline.contentSHA256,screenshots:[],geometry:{},values:{}};
  let previous;
  async function like(id,resource,liked){const response=await fetch(`http://127.0.0.1:8787/v1/me/likes/${homeId}/${resource}/${id}`,{method:'PATCH',headers:{Authorization:`Bearer ${session.token}`,'Content-Type':'application/json'},body:JSON.stringify({liked})});assert.equal(response.status,200);}
  async function mode(value){
    if(restored){await mp.evaluate(value=>{wx.setStorageSync('visitor.fixture.mode',value);return true;},value);return;}
    for(const id of baseline.canonical.positiveWorks.slice().reverse())await like(id,'work',value==='positive');
    for(const id of baseline.canonical.positiveServices)await like(id,'service',value==='positive');
  }
  async function root(page,personal){return restored&&personal?await page.$('[u-i="1b4e4ca7-0"]'):page;}
  async function waitNode(parent,selector){for(let attempt=0;attempt<80;attempt++){const node=await parent.$(selector);if(node)return node;await new Promise(resolve=>setTimeout(resolve,150));}throw new Error(`Missing node: ${selector}`);}
  async function shot(name,page,selectors,personal=false){
    await page.waitFor(1500);
    const file=`${directory}/visitor-paired-${kind}-${name}.png`;await mp.screenshot({path:file});
    result.screenshots.push({name,file,pagePath:page.path,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    result.geometry[name]={};const scope=await root(page,personal);
    for(const selector of selectors){
      const node=await waitNode(scope,selector);
      const properties=['width','height','margin-top','margin-left','padding-top','padding-bottom','font-size','font-family','line-height','box-sizing','display','vertical-align'];
      const values=await Promise.all(properties.map(property=>node.style(property)));
      result.geometry[name][selector]={size:await node.size(),offset:await node.offset(),computedStyle:Object.fromEntries(properties.map((property,index)=>[property,values[index]]))};
    }
  }
  const personalRoute=restored?`/pages/module-1/about?userId=${homeId}`:`/packages/visitor/index?home=${homeId}`;
  const likesRoute=restored?`/pages/common/like/index?userId=${homeId}`:`/packages/visitor/likes?home=${homeId}`;
  async function personal(shared) {
    const page = await mp.reLaunch(`${personalRoute}${shared ? '&isShare=1' : ''}`);
    if (restored) await mp.evaluate(value => {
      const app = getApp();
      app.onShow({path:'pages/module-1/about',scene:value.shared?1007:1001,query:{userId:value.homeId,isShare:value.shared?'1':'0'},referrerInfo:{},shareTicket:''});
      return true;
    }, {homeId, shared});
    await page.waitFor(1200);
    const scope = await root(page, true);
    await waitNode(scope, shared ? '.home-icon-wrap' : '.back-wrap');
    return page;
  }
  try{
    result.viewport=await mp.evaluate(()=>{
      const value=wx.getWindowInfo();
      return {windowWidth:value.windowWidth,windowHeight:value.windowHeight,screenWidth:value.screenWidth,screenHeight:value.screenHeight,
        statusBarHeight:value.statusBarHeight,pixelRatio:value.pixelRatio,safeArea:value.safeArea};
    });
    if(restored)assert.equal(createHash('sha256').update(await fs.readFile('.reference-weapp/fixtures/visitor-personal.js')).digest('hex'),baseline.fixtureSHA256);
    else{previous=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},session);}
    await mode('empty');
    let page=await personal(true);
    let scope=await root(page,true);assert(scope);await waitNode(scope,'.username');
    result.values.personalName=await(await scope.$('.username')).text();assert.equal(result.values.personalName,baseline.canonical.name);
    await shot('personal-shared',page,['.avatar-wrap','.username','.action-items','.content'],true);
    await(await scope.$$('.action-item'))[1].tap();await page.waitFor(500);
    await shot('wechat-popup',page,['.code-title','.wx-image','.wx-code'],true);
    await(await scope.$('.close-icon')).tap();
    page=await personal(false);
    await shot('personal-back',page,['.avatar-wrap','.username','.content','.back-wrap'],true);
    page=await mp.reLaunch(likesRoute);await waitNode(page,'.work-empty');
    await shot('empty-works',page,['.m-tabs','.work-empty','.empty-txt']);
    await(await page.$$('.m-tab'))[1].tap();await page.waitFor(400);
    await shot('empty-services',page,['.m-tabs','.work-empty','.empty-txt']);
    await mode('positive');
    page=await mp.reLaunch(likesRoute);await waitNode(page,'.list-item');
    assert.equal((await page.$$('.list-item')).length,2);
    await shot('liked-works',page,['.m-tabs','.list-item','.work-name']);
    await(await page.$$('.m-tab'))[1].tap();await waitNode(page,'.combo-item');
    await shot('liked-services',page,['.m-tabs','.combo-item','.combo-name']);
    console.log({kind,frames:result.screenshots.length,productionCompared:false});
  }catch(error){result.failure=error.message;throw error;}
  finally{
    try{await mode('empty');if(previous!==undefined){await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},previous);await mp.reLaunch('/pages/home/index');}}
    catch(error){result.restoreFailure=error.message;process.exitCode=1;}
    finally{await fs.writeFile(`${directory}/visitor-paired-${kind}-${result.failure||result.restoreFailure?'failed-'+Date.now():'capture'}.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();}
  }
}
module.exports={capture};
if(require.main===module)capture(process.argv[2]||'migrated').catch(error=>{console.error(error.stack);process.exitCode=1;});
