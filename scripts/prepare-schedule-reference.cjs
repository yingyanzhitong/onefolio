const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const source='/Users/bigo/Desktop/workplace/wechat-replica/wxc53e069917cafc6a/recovery-schedule-2026-11-06/restored',target='/tmp/onefolio-schedule-reference';
assertAvailable();function assertAvailable(){if(fs.existsSync(target))throw Error('临时还原项目已存在，请先核对后再使用');}
fs.cpSync('.priority-reference-weapp',target,{recursive:true});fs.cpSync(path.join(source,'pages/sub-schedule'),path.join(target,'pages/sub-schedule'),{recursive:true});
const fixtureCode=`
const scheduleFixture={items:[],types:[],settings:{id:1,openSchedule:'1;2;3;4;5;6;7',dailySingleQuantity:10,onlineBooking:0,cusSessions:[]}};
exports.scheduleFixture=scheduleFixture;
const previousRequest=exports.request;
function scheduleRequest(o){const key=o.url.split('?')[0].split('/vhome')[1],body=o.data||{};let data;
if(key==='/schedule/list')data=scheduleFixture.items.filter(v=>(body.isPending!==1||v.isPending===1)&&(!body.startTime||v.startTime>=body.startTime)&&(!body.endTime||v.startTime<=body.endTime)&&(!body.keyword||String(v.customerName).includes(body.keyword)||String(v.phone).includes(body.keyword)));
else if(key==='/schedule/getById')data=scheduleFixture.items.find(v=>String(v.id)===String(body.id))||{};
else if(key==='/schedule/getScheduleTotal'){const d=new Date(),date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');data={pendingTotal:scheduleFixture.items.filter(v=>v.isPending===1).length,todayTotal:scheduleFixture.items.filter(v=>(v.startTime||'').slice(0,10)===date).length};}
else if(key==='/scheduleType/list')data=scheduleFixture.types;
else if(key==='/scheduleSetting/getCurrentLogin')data=scheduleFixture.settings;
else if(key==='/servicePackage/getCurrentLogin'||key==='/servicePackage/list')data=[];
else return previousRequest(o);
if(o.format)data=o.format(data);return Promise.resolve({code:200,data});}
scheduleRequest.get=(url,o={})=>scheduleRequest({...o,url});scheduleRequest.post=(url,data={},o={})=>scheduleRequest({...o,url,data});scheduleRequest.cancel=()=>{};exports.request=scheduleRequest;
`;
fs.appendFileSync(path.join(target,'service/request.js'),fixtureCode);
const app=path.join(target,'app.js');fs.appendFileSync(app,`\nwx.__scheduleReference={set:(value)=>Object.assign(require('./service/request.js').scheduleFixture,value),remark:(value)=>s.store.commit('setRemark',value)};\n`);
const records=[];function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,e.name);if(e.isDirectory())walk(full);else if(/\.(js|json|wxml|wxss)$/.test(e.name)){const relative=path.relative(source,full),copy=path.join(target,relative),original=fs.readFileSync(full);if(!original.equals(fs.readFileSync(copy)))throw Error('原版业务文件不一致 '+relative);records.push({path:relative,sha256:crypto.createHash('sha256').update(original).digest('hex')});}}}walk(path.join(source,'pages/sub-schedule'));
fs.writeFileSync('evidence/schedule-runtime/2026-11-06/reference-provenance.json',JSON.stringify({checkedAt:new Date().toISOString(),source,temporaryProject:target,scope:'独立运行的反编译还原代码；只在请求模块注入QA数据及App暴露测试入口，原业务JS/WXML/WXSS不改',files:records},null,2)+'\n');console.log(JSON.stringify({sourceFiles:records.length,temporaryProject:target}));
