const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),a=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const dir='evidence/hunyu-schedule/2026-11-11',delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 const {nativeContext}=await import('../backend/test/native-context.mjs');
 const s=await nativeContext(),report={checkedAt:new Date().toISOString(),screenshots:[],checks:[],apiMocked:false,originalOnlineCompared:false,nativeBoundaries:[],passed:false};let m,before;
 const req=async(p='',method='GET',data)=>{const r=await s.request('/v1/me/schedules'+p,{method,data});assert.equal(r.status,200,await r.clone().text());return r.json();};
 async function ready(p,selector){for(let i=0;i<80;i++){const el=await p.$(selector);if(el)return el;await delay(150);}throw Error('未就绪 '+selector);}
 async function current(route){for(let i=0;i<80;i++){m.pageMap.clear();const p=await m.currentPage();if(p?.path===route)return p;await delay(150);}throw Error('页面未切换 '+route);}
 async function tapText(p,selector,text){for(let attempt=0;attempt<80;attempt++){for(const el of await p.$$(selector))if((await el.text()).includes(text)){await el.tap();return;}await delay(150);}throw Error('未找到 '+text);}
 async function input(p,selector,text){await(await ready(p,selector)).input(text);}
 async function shot(name){await delay(500);const file=dir+'/'+name+'.png';await m.screenshot({path:file});report.screenshots.push({name,file,sha256:createHash('sha256').update(await fs.readFile(file)).digest('hex')});}
 function pass(name){report.checks.push(name);require('node:fs').writeFileSync(dir+'/ui-runtime.json',JSON.stringify(report,null,2)+'\n');console.log(name);}
 async function waitForState(check,label){
  console.log('等待原生操作 '+label);
  const deadline=Date.now()+180000;
  while(Date.now()<deadline){if(await check())return;await delay(300);}
  throw Error('等待超时 '+label);
 }
 async function waitForReview(){
  console.log('等待原生图片分享菜单检查');
  const flag='backend/.tmp/hunyu-schedule/share-menu-reviewed';
  await waitForState(async()=>{try{await fs.access(flag);return true;}catch{return false;}},'图片菜单关闭');
 }

 try{
  await s.server.listen({port:8789,host:'127.0.0.1'});
  const day=new Date(),year=day.getFullYear(),month=String(day.getMonth()+1).padStart(2,'0'),prefix=`${year}-${month}`;
  const fixture=(i,extra={})=>({customerName:['幸福婚庆','崔鑫','金曼','高高','艾欣',''][i-1],phone:i===6?'':'13800000000',typeId:'',typeName:'',servicePackageId:'',servicePackageName:'',servicePlace:['西湖楼酒楼百乐宫','千禧嘉福七号厅','天峰国宴厅','康年酒店','临平万丽酒店',''][i-1],lat:'',lon:'',startTime:`${prefix}-${String([3,6,12,18,24,28][i-1]).padStart(2,'0')} 12:00:00`,isPending:0,amount:i===6?0:1000,paidAmount:i===1?300:0,isSettle:0,remark:'隔离验收数据',remarkPic:'',status:i===6?'blocked':i===4?'reserved':'confirmed',timeSlot:['morning','noon','evening','all-day','specific','all-day'][i-1],company:['盛世良缘','锦瑟婚礼','婚品居婚庆','世纪佳缘·多字公司名称测试','依艾阁婚礼',''][i-1],contacts:i===1?[{role:'新娘',name:'验收联系人',phone:'13900000000'}]:[],reservedDays:7,...extra});
  for(let i=1;i<=6;i++)await req('','POST',fixture(i));
  await req('','POST',fixture(1,{customerName:'日期待定客户',isPending:1,startTime:''}));
  const past=new Date(year,day.getMonth()-1,15);await req('','POST',fixture(1,{customerName:'历史客户',startTime:`${past.getFullYear()}-${String(past.getMonth()+1).padStart(2,'0')}-15 09:00:00`}));
  let connectionTimer;try{m=await Promise.race([a.connect({wsEndpoint:process.env.ONEFOLIO_QA_WS_ENDPOINT||'ws://127.0.0.1:9434'}),new Promise((_,reject)=>connectionTimer=setTimeout(()=>reject(Error('开发者工具自动化连接超时')),20000))]);}finally{clearTimeout(connectionTimer);}
  const send=m.connection.send.bind(m.connection);m.connection.send=async(method,args)=>{let timer;try{return await Promise.race([send(method,args),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('自动化超时 '+method)),18000))]);}finally{clearTimeout(timer);}};
  const nativeApis=await m.evaluate(()=>({modal:typeof wx.showModal,share:typeof wx.showShareImageMenu,canvas:typeof wx.canvasToTempFilePath}));
  assert(Object.values(nativeApis).every(value=>value==='function'),'原生API状态异常，请重新打开隔离工程');report.nativeApis=nativeApis;
  before=await m.evaluate(()=>Object.fromEntries(wx.getStorageInfoSync().keys.map(key=>[key,wx.getStorageSync(key)])));
  await m.evaluate(value=>{wx.setStorageSync('yingji.session',value);wx.setStorageSync('yingji.first-enter',1);return true;},{token:s.token,homeId:'a',expiresAt:Math.floor(Date.now()/1000)+3600});
  let p=await m.reLaunch('/pages/home/index?tab=schedule');p=await current('pages/home/index');await ready(p,'.agenda-row');await shot('monthly-list');assert.equal((await p.$$('.agenda-row')).length,7);pass('工作台档期入口展示日期待定和按月列表，六条档期含不接单');
  const rows=await p.$$('.agenda-row'),boxes=[];for(const el of rows.slice(1,3))boxes.push({offset:await el.offset(),size:await el.size()});report.rowGeometry=boxes;
  await tapText(p,'.agenda-tabs button','历史档期');await delay(400);assert.equal((await p.$$('.agenda-row')).length,1);await shot('history-list');pass('历史档期筛选只展示上月记录');await tapText(p,'.agenda-tabs button','本月起');
  await(await p.$('.agenda-create')).tap();p=await current('packages/schedule/edit');await ready(p,'.schedule-customerName');await shot('create-form');
  await input(p,'.schedule-company','蓝色摄影工作室');await input(p,'.schedule-place','湖畔酒店·金色宴会厅');await input(p,'.schedule-customerName','新建档期客户');await input(p,'.schedule-phone','13800001111');await input(p,'.schedule-amount','1234.56');await input(p,'.schedule-paid','234.50');
  await tapText(p,'.manage-status button','预留');await tapText(p,'.manage-slots button','晚上');await(await p.$('.manage-add-contact')).tap();await input(p,'.schedule-contact-name','助理小林');await input(p,'.schedule-contact-phone','13900002222');await shot('reserved-form-filled');
  await(await p.$('.schedule-save')).tap();p=await current('pages/home/index');await ready(p,'.agenda-row');const created=(await req()).items.find(row=>row.customerName==='新建档期客户');assert(created);assert.equal(created.amount,1234.56);assert.equal(created.paidAmount,234.5);assert.equal(created.unpaidAmount,1000.06);assert.equal(created.status,'reserved');assert.equal(created.timeSlot,'evening');assert.equal(created.contacts[0].name,'助理小林');pass('通过表单真实保存预留档期、小数金额、公司地点与额外联系人');
  await tapText(p,'.agenda-row','蓝色摄影工作室');p=await current('packages/schedule/detail');await ready(p,'.manage-confirm');await shot('reserved-detail');
  report.nativeBoundaries.push('原生订单确认、结清及删除确认框实际点击');
  await(await p.$('.manage-confirm')).tap();await waitForState(async()=>(await req('/'+created.id)).status==='confirmed','确定订单');await shot('order-confirmed');pass('详情确定订单真实更新为已定');
  await(await p.$('.manage-settle')).tap();await waitForState(async()=>(await req('/'+created.id)).isSettle===1,'确认结清');assert.equal((await req('/'+created.id)).unpaidAmount,0);pass('详情结清操作真实更新尾款状态');
  await(await p.$('.schedule-edit')).tap();p=await current('packages/schedule/edit');await ready(p,'.schedule-company');assert.equal(await(await p.$('.schedule-company')).value(),'蓝色摄影工作室');assert.equal(await(await p.$('.schedule-amount')).value(),'1234.56');assert.equal(await(await p.$('.schedule-contact-name')).value(),'助理小林');pass('编辑回填公司、金额和多联系人');
  await input(p,'.schedule-company','蓝色摄影工作室·已编辑');
  await input(p,'.schedule-place','湖畔酒店·二号宴会厅');
  await(await p.$('.manage-remark')).tap();p=await current('packages/schedule/remark');
  await input(p,'.schedule-remark-text','婚礼流程已确认，记录图文备注返回编辑表单。');
  await(await p.$('.global-btn')).tap();p=await current('packages/schedule/edit');
  await ready(p,'.schedule-save');await(await p.$('.schedule-save')).tap();p=await current('packages/schedule/detail');
  await waitForState(async()=>(await req('/'+created.id)).company==='蓝色摄影工作室·已编辑','编辑保存');
  const edited=await req('/'+created.id);assert.equal(edited.servicePlace,'湖畔酒店·二号宴会厅');assert(edited.remark.includes('记录图文备注'));
  pass('编辑地点、公司及备注通过正常表单保存并回读');
  await m.callWxMethod('navigateBack',{delta:1});p=await current('pages/home/index');

  await ready(p,'.agenda-icon');await(await p.$$('.agenda-icon'))[1].tap();p=await current('packages/schedule/statistics');await ready(p,'.statistics-row');assert.equal((await p.$$('.statistics-row')).length,12);await shot('annual-count');await tapText(p,'.statistics-tabs button','收入');await shot('annual-income');pass('年度统计切换单量和收入，展示12个月');
  await m.callWxMethod('navigateBack',{delta:1});p=await current('pages/home/index');await(await p.$$('.agenda-icon'))[0].tap();p=await current('packages/schedule/search');await ready(p,'.schedule-search');await input(p,'.schedule-search','蓝色摄影');await ready(p,'.search-result');assert.equal((await p.$$('.search-result')).length,1);await shot('search-company');pass('按公司名称搜索实际后端档期');
  await m.callWxMethod('navigateBack',{delta:1});p=await current('pages/home/index');await(await p.$('.agenda-card-button')).tap();p=await current('packages/schedule/card');await ready(p,'.card-preview-row');const text=await(await p.$('.card-preview')).text();assert(!text.includes('1380000'));assert(!text.includes('蓝色摄影'));await shot('card-private-default');
  await fs.rm('backend/.tmp/hunyu-schedule/share-menu-reviewed',{force:true});
  await(await p.$('.card-generate')).tap();
  await waitForReview();
  report.nativeBoundaries.push('原生图片分享菜单打开并取消');
  const canvas=await p.$('.card-canvas'),canvasSize=await canvas.size();
  const exported=await m.callWxMethod('canvasToTempFilePath',{canvasId:'scheduleCardCanvas',x:0,y:0,width:750,height:Number(canvasSize.height),destWidth:750,destHeight:Number(canvasSize.height),fileType:'png'});
  const generated=exported.tempFilePath;assert(generated);
  const image=await m.evaluate(file=>new Promise((resolve,reject)=>wx.getImageInfo({src:file,success:info=>resolve({width:info.width,height:info.height}),fail:reject})),generated);
  assert.equal(image.width,750);report.cardImage=image;report.generatedCardPath=generated;
  report.cardExportObservation='实际生成打开原生菜单后，使用官方SDK再次导出同一Canvas以检查文件尺寸和像素';
  const b64=await m.evaluate(file=>wx.getFileSystemManager().readFileSync(file,'base64'),generated);
  await fs.writeFile(dir+'/generated-card.png',Buffer.from(b64,'base64'));
  pass('档期卡默认隐藏联系人、公司地点及金额，实际生成和原生图片菜单通过');
  await m.callWxMethod('navigateBack',{delta:1});p=await current('pages/home/index');
  await tapText(p,'.agenda-row','蓝色摄影工作室');p=await current('packages/schedule/detail');
  await ready(p,'.schedule-delete');await(await p.$('.schedule-delete')).tap();
  await waitForState(async()=>!(await req()).items.some(row=>row.id===created.id),'删除测试档期');
  p=await current('pages/home/index');await shot('after-delete');
  pass('原生删除确认后记录消失，返回工作台正常刷新');
  report.passed=true;
 }catch(error){report.failure=error.message;try{await shot('failure');}catch{}console.error(error.stack);process.exitCode=1;}
 finally{
  if(m){if(before)try{await m.evaluate(value=>{delete wx.__hunyuGeneratedPath;for(const key of wx.getStorageInfoSync().keys)if(!(key in value))wx.removeStorageSync(key);for(const [key,item]of Object.entries(value))wx.setStorageSync(key,item);return true;},before);report.userStorageRestored=JSON.stringify(await m.evaluate(()=>Object.fromEntries(wx.getStorageInfoSync().keys.map(key=>[key,wx.getStorageSync(key)]))))===JSON.stringify(before);}catch(error){report.restoreFailure=error.message;}await m.disconnect();}
  try{await s.dispose();report.isolatedDataDisposed=true;}catch(error){report.disposeFailure=error.message;}await fs.writeFile(dir+'/ui-runtime.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,screenshots:report.screenshots.length,failure:report.failure,restored:report.userStorageRestored}));
 }
})().catch(error=>{console.error(error.stack);process.exitCode=1;}).finally(()=>process.exit(process.exitCode||0));
