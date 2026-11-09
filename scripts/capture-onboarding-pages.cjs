const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';
const wait = async (check, message) => {for(let i=0;i<80;i++){if(await check())return;await new Promise(resolve=>setTimeout(resolve,100));}throw Error(message);};

async function capture(kind) {
  const restored = kind === 'restored';
  const mp = await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
  const result = {capturedAt:new Date().toISOString(),referenceType:restored?'restored-code-local-public-snapshot':'migrated-taro-local-worker',productionCompared:false,wholeFeatureAccepted:false,nativeMocksUsed:false,steps:[],screenshots:[],geometry:{},exceptions:[]};
  const failure = error=>result.exceptions.push({message:String(error.message||error.text||'运行异常').replace(/https?:\/\/\S+/g,'[url]')});
  mp.on('exception',failure);
  const key = restored?'IS_FIRST_ENTER':'yingji.first-enter';
  let before, sourceToken;
  try {
    before = await mp.evaluate(key=>({keyPresent:wx.getStorageInfoSync().keys.includes(key),value:wx.getStorageSync(key)}),key);
    if(restored){
      sourceToken=await mp.evaluate(()=>({keyPresent:wx.getStorageInfoSync().keys.includes('TOKEN_STR'),value:wx.getStorageSync('TOKEN_STR')}));
      await mp.evaluate(()=>{wx.removeStorageSync('TOKEN_STR');return true;});
      result.sourceTokenTemporarilyRemoved=true;
    }
    await mp.evaluate(key=>{wx.removeStorageSync(key);return true;},key);
    await mp.reLaunch(restored?'/pages/index/index':'/pages/home/index');
    const route = restored?'pages/common/introduce/index':'packages/onboarding/index';
    await wait(async()=> (await mp.currentPage())?.path === route,'首次启动未进入介绍页');
    const page = await mp.currentPage();
    await page.waitFor('.indicator-dot');
    assert.equal((await page.$$('.indicator-dot')).length,4);
    const flag=await mp.evaluate(key=>wx.getStorageSync(key),key);
    assert.equal(restored?JSON.parse(flag).value:flag,1);
    result.steps.push({action:'正常工作台首次启动重定向介绍页并记录标记',passed:true});
    const swiper = await page.$('.m-swiper');
    result.computedContentFont=await (await page.$('.p-introduce')).style('font-family');
    const rectangles = selector => mp.evaluate(selector=>new Promise(resolve=>wx.createSelectorQuery().selectAll(selector).boundingClientRect(resolve).exec()),
      restored&&selector==='.render-image'?'.p-introduce >>> .render-image':restored&&selector==='.m-header'?'.onboarding-header-reference >>> .m-header':selector);
    result.geometryMethod='official SDK evaluate invokes unmodified native SelectorQuery.boundingClientRect; source custom component descendants use >>>';
    await wait(async()=> (await rectangles('.render-image')).length===4,'介绍图片组件未渲染或未能定位');
    for(let index=0;index<4;index++){
      if(index>0){await swiper.swipeTo(index);await page.waitFor(800);}
      const dots = await page.$$('.indicator-dot'), selected=[];
      for(let i=0;i<dots.length;i++)if((await dots[i].attribute('class')).includes('active-dot'))selected.push(i);
      assert.deepEqual(selected,[index]);
      // 等待当前原生图片加载完成；无原生API替换。
      const images = await rectangles('.render-image');assert.equal(images.length,4);
      await page.waitFor(900);
      const name=`slide-${index+1}`,file=`${directory}/onboarding-paired-${kind}-${name}.png`;
      await mp.screenshot({path:file});
      result.screenshots.push({name,file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});
      const selectors=['.p-introduce','.m-header','.m-swiper','.swiper-item .title','.render-image','.sub-title','.indicator-dots','.global-btn'];
      result.geometry[name]={};
      for(const selector of selectors){
        const nodes=await rectangles(selector),node=nodes.length===4?nodes[index]:nodes[0];assert(node,selector);
        result.geometry[name][selector]={size:{width:node.width,height:node.height},offset:{left:node.left,top:node.top}};
      }
      result.steps.push({action:`实际滑动及指示点第${index+1}页`,passed:true});
    }
    await (await page.$('.global-btn')).tap();
    const homePath=restored?'pages/index/index':'pages/home/index';
    await wait(async()=> (await mp.currentPage())?.path === homePath,'开始按钮未打开工作台');
    await (await mp.currentPage()).waitFor('.action-item');
    result.steps.push({action:'开启我的主页按钮进入工作台',passed:true});
    await mp.reLaunch('/'+homePath);await (await mp.currentPage()).waitFor('.action-item');
    assert.equal((await mp.currentPage()).path,homePath);
    result.steps.push({action:'再次启动跳过介绍页',passed:true});
    assert.equal(result.exceptions.length,0);result.passed=true;
  } catch(error){result.passed=false;result.failure=error.message;try{
    const current=await mp.currentPage();result.observedFailureRoute=current?.path;
    if(current?.path==='pages/common/introduce/index'){
      await mp.screenshot({path:`${directory}/onboarding-source-failure.png`});
      const content=await current.$('.p-introduce');
      if(content)await fs.writeFile(`${directory}/onboarding-source-failure.wxml`,await content.outerWxml());
    }
  }catch{}throw error;}
  finally {
    if(sourceToken)await mp.evaluate(before=>{if(before.keyPresent)wx.setStorageSync('TOKEN_STR',before.value);else wx.removeStorageSync('TOKEN_STR');return true;},sourceToken);
    if(before) await mp.evaluate(({key,before})=>{if(before.keyPresent)wx.setStorageSync(key,before.value);else wx.removeStorageSync(key);return true;},{key,before});
    result.firstEnterStorageRestored=true;
    mp.removeListener('exception',failure);
    await fs.writeFile(`${directory}/onboarding-paired-${kind}-capture.json`,JSON.stringify(result,null,2)+'\n');
    await mp.disconnect();
  }
  console.log({kind,frames:result.screenshots.length,steps:result.steps.length,passed:result.passed});
}
if(require.main===module)capture(process.argv[2]||'migrated').catch(error=>{console.error(error.stack);process.exitCode=1;});
module.exports={capture};
