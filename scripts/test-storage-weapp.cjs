const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const Launcher=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator/out/Launcher').default;
const output=path.resolve('evidence/storage/2026-11-08'),G=1024**3;
const home={id:'qa-storage-ui',name:'扩容界面测试',memberStatus:1,membershipExpiresAt:'2027-11-08',covers:[],works:[],categories:[],services:[],templateId:2};
const initial={quota:{totalBytes:20*G,usedBytes:2*G,reservedBytes:G,availableBytes:17*G,baseBytes:20*G,expansionBytes:0},eligible:true,remainingMonths:12,offers:[[20,6],[50,14],[100,25],[500,120]].map(([g,p])=>({id:g+'g',additionalGiB:g,monthlyPrice:p})),paymentAvailable:false,mode:'manual',requests:[]};
let mp,snapshot;const report={checks:[],exceptions:[],passed:false,scope:'官方automator，显式模拟API及取消确认；真实后端事务另有SQLite与HTTP测试，不操作生产用户'};
async function ready(p,s){for(let i=0;i<80;i++){const e=await p.$(s);if(e)return e;await p.waitFor(100);}throw Error('缺少元素 '+s);}
async function until(p,fn){for(let i=0;i<80;i++){if(await fn())return;await p.waitFor(100);}throw Error('等待状态超时');}
function pass(text){report.checks.push(text);console.log(text);}
(async()=>{await fs.mkdir(output,{recursive:true});const watchdog=setTimeout(()=>process.exit(1),180000);
try{
 mp=await new Launcher().connectTool({wsEndpoint:'ws://127.0.0.1:9468'});mp.on('exception',e=>report.exceptions.push(e.message));
 snapshot=await mp.evaluate(()=>wx.getStorageInfoSync().keys.map(key=>[key,wx.getStorageSync(key)]));
 await mp.evaluate(data=>{wx.setStorageSync('yingji.session',{token:'a'.repeat(64),homeId:'qa-storage-ui',expiresAt:Math.floor(Date.now()/1000)+3600});wx.setStorageSync('yingji.first-enter',1);wx.__storageTest={info:data,fail:false,calls:0};},initial);
 await mp.mockWxMethod('request',function(options,values){
 const probe=wx.__storageTest,route=options.url.replace(/^https?:\/\/[^/]+/,'').split('?')[0];
 if(route==='/v1/me')return {statusCode:200,data:values.account};
 if(route==='/v1/me/storage')return probe.fail?{statusCode:503,data:{error:{message:'测试接口暂不可用'}}}:{statusCode:200,data:JSON.parse(JSON.stringify(probe.info))};
 if(route==='/v1/me/storage/requests'){
 probe.calls++;const data=typeof options.data==='string'?JSON.parse(options.data):options.data;const r={id:'a'.repeat(24),additionalGiB:Number(data.offerId.slice(0,-1)),status:'pending',createdAt:Math.floor(Date.now()/1000),resolvedAt:null,quotaAfterBytes:null};probe.info.requests.unshift(r);return {statusCode:200,data:r};}
 if(route.startsWith('/v1/me/storage/requests/')){probe.info.requests[0].status='cancelled';return {statusCode:200,data:probe.info.requests[0]};}
 return {statusCode:200,data:{items:[]}};
 },{account:{home,plan:'basic',published:false,version:1,quota:initial.quota}});
 await mp.mockWxMethod('showModal',function(){return {confirm:true,cancel:false};});
 await mp.callWxMethod('reLaunch',{url:'/packages/membership/storage'});let p=await mp.currentPage();await ready(p,'.storage-offer');
 assert.equal((await p.$$('.storage-offer')).length,4);let text=await(await p.$('.storage-page')).text();for(const label of ['剩余 17G','已用 2G / 共 20G','参考 ¥6/月','参考 ¥120/月'])assert(text.includes(label),label);
 await(await p.$$('.storage-offer'))[1].tap();await until(p,async()=>(await(await p.$('.storage-preview')).text()).includes('70G'));
 assert((await(await p.$('.storage-estimate')).text()).includes('168.00'));await mp.screenshot({path:path.join(output,'ready.png')});pass('四档参考月价、容量明细、50G总量预览及参考费用正确');
 await(await p.$('.storage-primary')).tap();await ready(p,'.storage-pending');assert.equal(await mp.evaluate(()=>wx.__storageTest.calls),1);assert((await(await p.$('.storage-usage')).text()).includes('共 20G'));pass('提交后显示待处理，容量保持20G');
 await(await p.$('.storage-pending button')).tap();await until(p,async()=>(await(await p.$('.storage-record')).text()).includes('已取消'));pass('取消申请并保留历史');
 await(await p.$('.storage-primary')).tap();await ready(p,'.storage-pending');
 await mp.evaluate(()=>{const d=wx.__storageTest.info;d.requests[0].status='applied';d.requests[0].quotaAfterBytes=70*1024**3;d.quota.totalBytes=70*1024**3;d.quota.expansionBytes=50*1024**3;d.quota.availableBytes=67*1024**3;});
 await(await p.$('.storage-refresh')).tap();await until(p,async()=>(await(await p.$('.storage-usage')).text()).includes('共 70G'));await mp.callWxMethod('hideToast');await p.waitFor(300);await mp.screenshot({path:path.join(output,'applied.png')});pass('后台开通后刷新显示70G总量、50G扩容及历史');
 await mp.evaluate(()=>{wx.__storageTest.fail=true;});await(await p.$('.storage-refresh')).tap();await ready(p,'.loading-page');
 await mp.evaluate(()=>{wx.__storageTest.fail=false;});await mp.callWxMethod('reLaunch',{url:'/packages/membership/storage'});p=await mp.currentPage();await ready(p,'.storage-offer');pass('加载失败显示错误，重新进入可恢复');
 await mp.evaluate(()=>{wx.__storageTest.info.eligible=false;});await(await p.$('.storage-refresh')).tap();await until(p,async()=>(await(await p.$('.storage-primary')).text()).includes('先开通'));pass('无有效会员时显示续费入口');
 assert.deepEqual(report.exceptions,[]);report.passed=true;
}catch(error){report.failure=error.stack;if(mp){report.probe=await mp.evaluate(()=>wx.__storageTest);await mp.screenshot({path:path.join(output,'failure.png')});}console.error(error);process.exitCode=1;}
finally{clearTimeout(watchdog);if(mp){try{await mp.restoreWxMethod('request');await mp.restoreWxMethod('showModal');if(snapshot)await mp.evaluate(values=>{wx.clearStorageSync();for(const[key,value]of values)wx.setStorageSync(key,value);delete wx.__storageTest;},snapshot);await mp.callWxMethod('reLaunch',{url:'/pages/home/index'});}catch(e){report.cleanupFailure=e.message;}await mp.disconnect();}await fs.writeFile(path.join(output,'runtime.json'),JSON.stringify(report,null,2));}
})();
