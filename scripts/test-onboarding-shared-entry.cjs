const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const directory = 'evidence/visual-reference/2026-11-05';
(async()=>{
  const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'});
  const before=await mp.evaluate(()=>({present:wx.getStorageInfoSync().keys.includes('yingji.first-enter'),value:wx.getStorageSync('yingji.first-enter'),session:wx.getStorageSync('yingji.session')||null}));
  const result={checkedAt:new Date().toISOString(),nativeMocksUsed:false,productionCompared:false,wholeFeatureAccepted:false,steps:[],passed:false};
  try{
    await mp.evaluate(()=>{wx.removeStorageSync('yingji.first-enter');return true;});
    const page=await mp.reLaunch('/pages/portfolio/index?home=reference-3&template=3&isShare=1');
    await page.waitFor('.home-template.theme-3');
    assert.equal((await mp.currentPage()).path,'pages/portfolio/index');
    assert.equal(await mp.evaluate(()=>wx.getStorageInfoSync().keys.includes('yingji.first-enter')),false);
    assert.equal(page.query.home,'reference-3');
    result.steps.push({action:'首次从分享路径直接进入指定访客主页，不拦截到介绍页且不消费首次标记',passed:true});
    assert(await mp.evaluate(value=>JSON.stringify(wx.getStorageSync('yingji.session')||null)===JSON.stringify(value),before.session));
    result.steps.push({action:'首次分享访问保留已有登录会话',passed:true});
    result.passed=true;
  }catch(error){result.failure=error.message;process.exitCode=1;}
  finally{
    await mp.evaluate(before=>{if(before.present)wx.setStorageSync('yingji.first-enter',before.value);else wx.removeStorageSync('yingji.first-enter');return true;},before);
    result.firstEnterStorageRestored=true;
    await fs.writeFile(`${directory}/onboarding-share-entry.json`,JSON.stringify(result,null,2)+'\n');
    await mp.disconnect();
  }
  console.log(result);
})().catch(error=>{console.error(error.message);process.exitCode=1;});
