const fs=require('node:fs/promises'),a=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const dir='evidence/home-matrix/2026-11-06';
(async()=>{
  const m=await a.connect({wsEndpoint:'ws://127.0.0.1:9425'}),owner=JSON.parse(await fs.readFile('backend/.tmp/home-matrix/session.json'));
  const before=await m.evaluate(()=>wx.getStorageSync('yingji.session')||null),result={checkedAt:new Date().toISOString(),events:[],stages:[]};
  m.on('console',event=>{if(JSON.stringify(event).includes('ONEFOLIO_HOME_QA'))result.events.push(event);});
  const ready=async selector=>{for(let i=0;i<100;i++){const page=await m.currentPage();if((await page.$$(selector)).length)return;await new Promise(r=>setTimeout(r,200));}throw Error('控件未出现 '+selector);};
  const nav=async label=>{const page=await m.currentPage();for(const e of await page.$$('.site-nav .nav-item'))if((await e.text()).trim()===label){await e.tap();return;}throw Error('导航未找到 '+label);};
  try{
    await m.evaluate(()=>{wx.removeStorageSync('yingji.session');return true;});
    await m.reLaunch('/pages/portfolio/index?home='+owner.homeId+'&isShare=1');await ready('.theme-3');result.stages.push('guest-home');
    await nav('作品');await ready('.list-item');let page=await m.currentPage();await(await page.$('.list-item .img-wrap')).tap();await ready('.detail');result.stages.push('work-detail');
    page=await m.currentPage();await(await page.$('.brand-back')).tap();await ready('.list-item');result.stages.push('work-list-return');
    await nav('套餐');await ready('.combo-item');result.servicePageOptions=await m.evaluate(()=>getCurrentPages().slice(-1)[0].options);result.stages.push('service-list');result.passed=true;
  }catch(e){result.failure=e.message;result.passed=false;}
  finally{
    result.page=(await m.currentPage()).path;result.nativePageSnapshot=await m.evaluate(()=>{const page=getCurrentPages().slice(-1)[0],classes=[],texts=[];let count=0;const walk=value=>{if(!value||typeof value!=='object'||++count>20000)return;for(const[key,item]of Object.entries(value)){if(key==='cl'&&typeof item==='string')classes.push(item);if(key==='v'&&typeof item==='string'&&!/^https?:/.test(item))texts.push(item);if(item&&typeof item==='object')walk(item);}};walk(page.data);return{route:page.route,options:page.options,dataKeys:Object.keys(page.data),classes:[...new Set(classes)],texts:texts.slice(0,100)};});await m.screenshot({path:dir+'/loading-reproduction.png'});
    await m.evaluate(value=>{if(value)wx.setStorageSync('yingji.session',value);else wx.removeStorageSync('yingji.session');return true;},before);
    await m.reLaunch('/pages/home/index');await m.disconnect();await fs.writeFile(dir+'/loading-reproduction.json',JSON.stringify(result,null,2)+'\n');
  }
  console.log(JSON.stringify(result));if(!result.passed)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1});
