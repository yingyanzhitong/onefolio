const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {execFile}=require('node:child_process'),{promisify}=require('node:util');
const a=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator'),{run}=require('./guide-routing-ui.cjs');
const exec=promisify(execFile),tmp='backend/.tmp/guide-routing',dir='evidence/guide-routing/2026-11-06';
const cli='/Applications/wechatwebdevtools.app/Contents/MacOS/cli',hash=v=>createHash('sha256').update(v).digest('hex');
async function compile(){await exec(cli,['reset-fileutils','--project',process.cwd(),'--port','35488'],{timeout:60000});await exec(cli,['auto','--project',process.cwd(),'--auto-port','9425','--port','35488','--trust-project'],{timeout:60000});}
async function connect(){for(let i=0;i<60;i++){try{const m=await a.connect({wsEndpoint:'ws://127.0.0.1:9425'});for(let j=0;j<100;j++){try{if((await m.currentPage())?.path)return m;}catch{}await new Promise(r=>setTimeout(r,150));}await m.disconnect();}catch{}await new Promise(r=>setTimeout(r,200));}throw Error('官方SDK未就绪');}
(async()=>{
  const config=await fs.readFile('project.config.json'),privateConfig=await fs.readFile('project.private.config.json'),gold=JSON.parse(await fs.readFile(tmp+'/gold-storage.json')),fixture=JSON.parse(await fs.readFile(tmp+'/fixture.json'));
  let m,swapped=false,result={steps:[],screenshots:[]};const exceptions=[];
  try{
    await fs.cp('.priority-reference-weapp',tmp+'/reference',{recursive:true});
    const reference=tmp+'/reference',cfg=fixture.settings.config;
    const data={works:fixture.raw,categories:fixture.categories.map(c=>({id:Number(c.id),name:c.name,picUrl:'',isOpen:0})),config:cfg};
    await fs.writeFile(reference+'/qa-route-fixture.js','module.exports='+JSON.stringify(data)+';');
    let script=await fs.readFile(reference+'/service/request.js','utf8');
    script="const qa=require('../qa-route-fixture.js');\n"+script;
    const marker="if(o.format)data=o.format(data);";assert(script.includes(marker));
    const adapter=`
if(key==='/opusClassify/getCurrentLogin')data={items:qa.categories};
if(key==='/opusClassify/add'){data={id:103,name:body.name,picUrl:body.picUrl||'',isOpen:0};qa.categories.unshift(data);}
if(key==='/recommendOpusClassify/list')data=[];
if(key==='/opus/getCurrentLogin'){const cat=body.param&&body.param.opusClassifyId,values=qa.works.filter(w=>!cat||w.opusClassifyInfo.some(c=>c.classifyId===Number(cat)));data={items:values,total:values.length};}
const values={
 '/config/queryUserLayoutType':{id:'qa-layout',configValue:String(qa.config.layoutType)},
 '/config/queryUserShowHeaders':{id:'qa-headers',configValue:qa.config.showHeaders?'0':'1'},
 '/config/queryUserClassifyStyle':{id:'qa-classify',configValue:String(qa.config.classifyStyle)},
 '/config/queryOpusClassifyShowAll':{id:'qa-all',configValue:qa.config.hideAll?'1':'0'},
 '/config/queryOpusShowPosition':{id:'qa-position',configValue:String(qa.config.opusShowPosition)},
 '/config/queryOpusShowPositionOption':[],
 '/home/homeChild1':{homePageCompletion:50,name:'片刻留光·入口联调'},
 '/home/homeChild2':{},'/opus/updateAspectRatio':{},'/config/edit':{}
};if(key in values)data=values[key];
`;
    script=script.replace(marker,()=>adapter+marker);script=script.replace('return Promise.resolve({code:200,data});','return new Promise(resolve=>setTimeout(()=>resolve({code:200,data}),100));');await fs.writeFile(reference+'/service/request.js',script);
    let app=await fs.readFile(reference+'/app.js','utf8');const bridge="const qa=require('./qa-route-fixture.js');const prefs=require('./utils/storage.js').storage;prefs.set('CLOSE_RECOM','true');prefs.remove('WORKLIST_GUIDE');s.store.commit('setUserInfo',{uuid:'qa-guide-routing',mobile:'18800001106'});s.store.commit('setVipInfo',2);s.store.commit('setIndexInfo',{...s.store.state.indexInfo,worksort:qa.categories.map(c=>({id:c.id,name:c.name,cover:''}))});wx.__routeQA={guideCompleted:()=>prefs.get('WORKLIST_GUIDE'),state:()=>({categories:qa.categories.map(c=>({id:String(c.id),name:c.name})),works:qa.works.map(w=>({id:String(w.id),name:w.name})),config:qa.config})};";
    assert(app.includes('m().app.mount("#app")'));app=app.replace('m().app.mount("#app")',()=>bridge+'m().app.mount("#app")');await fs.writeFile(reference+'/app.js',app);
    const wxml=reference+'/pages/sub-work/work-content/index.wxml';let view=await fs.readFile(wxml,'utf8');view=view.replace('<work-show ','<work-show id="qa-route-work-show" ');for(const n of [4,5,6])view=view.replace('https://image.toshow.cc/fore-end/static/new-guide__'+n+(n===6?'_1':'')+'.png','http://127.0.0.1:8768/src/packages/works/assets/manager-guide-'+n+'.png');await fs.writeFile(wxml,view);
    const files=[];for(const page of ['pages/common/user-guide','pages/sub-index/classify-manage','pages/sub-index/index-room','pages/sub-work/work-sort','pages/sub-work/create-work','pages/sub-work/work-content','pages/sub-work/work-show','components/horitical-item'])for(const ext of ['js','wxml','wxss']){const file=page+'/index.'+ext;const original=await fs.readFile('.priority-reference-weapp/'+file),current=await fs.readFile(reference+'/'+file);const same=original.equals(current);assert(same||file==='pages/sub-work/work-content/index.wxml');files.push({file,originalSha256:hash(original),referenceSha256:hash(current),unchanged:same});}
    await fs.writeFile(dir+'/source-provenance.json',JSON.stringify({files,adapters:['业务JS/WXSS原样，work-content WXML增加无样式定位ID并将三张提示PNG映射到字节一致的本机镜像','app明确初始化QA会员、首次管理引导及关闭推荐状态；request为100ms离线响应，新增分类仅改内存','动态作品名称选项仍无原版鉴权目录，使用空目录，不认定该目录或整页全内容已还原'],originalNetworkWrites:false},null,2)+'\n');
    await fs.rename('dist',tmp+'/target-dist');await fs.rename(reference,'dist');swapped=true;const pc=JSON.parse(privateConfig);pc.setting.compileHotReLoad=false;await fs.writeFile('project.private.config.json',JSON.stringify(pc,null,2));await compile();m=await connect();m.on('exception',e=>exceptions.push(e.message));
    result=await run(m,{source:true,state:()=>m.evaluate(()=>wx.__routeQA.state())});result.businessSourceUnchanged=true;
  }catch(error){result=error.result||result;result.passed=false;result.failure=error.message;process.exitCode=1;console.error(error.stack);}
  finally{
    if(m)await m.disconnect();if(swapped){await fs.rename('dist',tmp+'/reference');await fs.rename(tmp+'/target-dist','dist');}
    await fs.writeFile('project.config.json',config);await fs.writeFile('project.private.config.json',privateConfig);await compile();m=await connect();
    try{await m.evaluate(value=>{for(const k of wx.getStorageInfoSync().keys)if(!(k in value))wx.removeStorageSync(k);for(const[k,v]of Object.entries(value))wx.setStorageSync(k,v);return true;},gold);await m.reLaunch('/pages/home/index');const actual=await m.evaluate(()=>Object.fromEntries(wx.getStorageInfoSync().keys.map(k=>[k,wx.getStorageSync(k)])));result.changedStorageKeys=[...new Set([...Object.keys(gold),...Object.keys(actual)])].filter(k=>JSON.stringify(gold[k])!==JSON.stringify(actual[k]));assert.deepEqual(result.changedStorageKeys,[]);result.configRestored=(await fs.readFile('project.config.json')).equals(config)&&(await fs.readFile('project.private.config.json')).equals(privateConfig);}finally{await m.disconnect();}
    result.exceptions=exceptions;result.checkedAt=new Date().toISOString();await fs.writeFile(dir+'/original-capture.json',JSON.stringify(result,null,2)+'\n');
  }
  console.log(JSON.stringify({passed:result.passed,steps:result.steps.length,screenshots:result.screenshots.length,failure:result.failure}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
