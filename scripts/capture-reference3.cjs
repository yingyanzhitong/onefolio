const fs=require('node:fs/promises');
const automator=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
(async()=>{
  const mp=await automator.connect({wsEndpoint:'ws://127.0.0.1:9420'});
  const result={case:'reference-3',client:'official-wechat-simulator',sameContentBaselineCaptured:false,screenshots:[]};
  try {
    const page=await mp.reLaunch('/pages/portfolio/index?home=reference-3');
    await page.waitFor('.classify-items');
    await page.waitFor(2000);
    const swiper=await page.$('.swiper');
    if(swiper) await swiper.swipeTo(0);
    for(const [name,top] of [['top',0],['middle',650],['bottom',100000]]){
      await mp.pageScrollTo(top);
      await page.waitFor(500);
      const file=`evidence/visual-reference/new-template3-${name}.png`;
      await mp.screenshot({path:file});
      result.screenshots.push(file);
    }
    result.status='captured';
  } finally {
    await mp.disconnect();
    await fs.writeFile('evidence/visual-reference/template3-capture.json',JSON.stringify(result,null,2)+'\n');
  }
  console.log(JSON.stringify(result));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
