const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const sharp=require('../backend/node_modules/sharp');
const directory='evidence/visual-reference/2026-11-04';
(async()=>{
  const session=JSON.parse(await fs.readFile('backend/.tmp/services-qa-session.json'));
  const record=JSON.parse(await fs.readFile('backend/.tmp/services-created-record.json'));
  const expected=await sharp('backend/.tmp/ui-cos-image.png').metadata();
  const response=await fetch('http://127.0.0.1:8787/v1/me',{headers:{Authorization:`Bearer ${session.token}`}});assert.equal(response.status,200);
  const {home,quota}=await response.json(),service=home.services.find(item=>item.id===record.id);assert(service);
  const result={checkedAt:new Date().toISOString(),productionCompared:false,wholeFeatureAccepted:false,referenceType:'本机API与微信模拟器，真实私有COS图片',newUpload:false,passed:false,sessionRestored:false,screenshots:[]};
  const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9422'}),previous=await mp.evaluate(()=>wx.getStorageSync('yingji.session')||null);
  try{
    await mp.evaluate(value=>{wx.setStorageSync('yingji.session',value);return true;},session);
    const page=await mp.reLaunch(`/packages/services/detail?home=${home.id}&id=${service.id}&ownerPreview=1`);await page.waitFor('.combo-name');await page.waitFor(1200);
    assert.equal(await(await page.$('.combo-name')).text(),service.name);assert.equal((await page.$$('.img-item')).length,1);
    const info=await mp.evaluate(url=>new Promise((resolve,reject)=>wx.getImageInfo({src:url,success:value=>resolve({width:value.width,height:value.height,type:value.type}),fail:reject})),service.cover);
    result.nativeImageInfo=info;
    assert.equal(info.width,expected.width);assert.equal(info.height,expected.height);
    const viewportWidth=await mp.evaluate(()=>wx.getWindowInfo().windowWidth);
    result.expectedBodyImageSize={width:viewportWidth,height:Math.floor(viewportWidth*expected.height/expected.width)};
    for(const [name,scrollTop]of [['cover',0],['body',100000]]){
      await mp.pageScrollTo(scrollTop);await page.waitFor(1500);
      if(name==='body'){const image=await page.$('.img-item image');assert(image);const size=await image.size();assert.deepEqual(size,result.expectedBodyImageSize);result.bodyImageSize=size;}
      const file=`${directory}/service-detail-real-cos-${name}.png`;await mp.screenshot({path:file});result.screenshots.push({name,file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});
    }
    result.passed=true;result.quotaBefore=quota;
  }catch(error){result.failure=error.message;process.exitCode=1;}
  finally{
    try{await mp.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},previous);result.sessionRestored=true;await mp.reLaunch('/pages/home/index');}
    catch(error){result.restoreFailure=error.message;process.exitCode=1;}
    finally{await fs.writeFile(`${directory}/service-detail-real-cos-runtime.json`,JSON.stringify(result,null,2)+'\n');await mp.disconnect();}
  }
  console.log({passed:result.passed,nativeImageInfo:result.nativeImageInfo,bodyImageSize:result.bodyImageSize,sessionRestored:result.sessionRestored,failure:result.failure});
})().catch(error=>{console.error(error.message);process.exitCode=1;});
