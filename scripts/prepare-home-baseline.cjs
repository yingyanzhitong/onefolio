const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
const source='../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const root='.reference-home-weapp',directory='evidence/visual-reference/2026-11-05';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
(async()=>{
 if(await fs.stat(root).catch(()=>null))throw Error('独立还原副本已存在；保留现有文件，不覆盖');
 await fs.cp(source,root,{recursive:true});
 const files=[];
 const walk=async dir=>{for(const item of await fs.readdir(path.join(root,dir),{withFileTypes:true})){const file=path.join(dir,item.name);if(item.isDirectory())await walk(file);else files.push({file,sha256:hash(await fs.readFile(path.join(root,file)))});}};
 await walk('');
 const adapters=[];
 const write=async(file,text,reason)=>{const dest=path.join(root,file),before=await fs.readFile(dest);await fs.writeFile(dest,text);adapters.push({file,beforeSha256:hash(before),afterSha256:hash(text),reason});};
 // Keep the original application lifecycle; only provide a declared local viewer identity.
 let app=await fs.readFile(path.join(root,'app.js'),'utf8');
 app=app.replace('m().app.mount("#app")',`s.store.commit('setShowUserInfo',{uuid:'home-baseline-viewer',mobile:''});\nm().app.mount("#app")`);
 await write('app.js',app,'保留App生命周期，仅在挂载前初始化合成本机访客身份；不设置主页、模板、菜单或展示配置');
 const config=JSON.parse(await fs.readFile(path.join(root,'app.json')));
 config.entryPagePath='pages/tab-page/pageIndex';config.pages=['pages/tab-page/pageIndex','pages/tab-page/page-work','pages/tab-page/page-about','pages/tab-page/page-combo'];delete config.plugins;
 await write('app.json',JSON.stringify(config,null,2)+'\n','捕获入口设置为原始访客首页；限制主页面清单并移除未使用插件登记，保留原始窗口和分包配置');
 for(const file of files.filter(x=>x.file.endsWith('.json'))){
  if(file.file==='app.json')continue;const dest=path.join(root,file.file);let json;try{json=JSON.parse(await fs.readFile(dest));}catch{continue;}
  if(json.usingComponents?.['sg-image']&&json.usingComponents['sg-image']!=='/components/sg-image/index'){json.usingComponents['sg-image']='/components/sg-image/index';await write(file.file,JSON.stringify(json,null,2)+'\n','修复已存在sg-image真实组件的登记路径');}
 }
 await fs.mkdir(path.join(root,'fixtures'),{recursive:true});
 const cases=require('../.reference-weapp/fixtures/template-cases.js'),fallback=require('../.reference-weapp/fixtures/responses.js');
 const full=JSON.parse(await fs.readFile('backend/.tmp/template-cases.json'));
 cases['20']=full['20'].responses;
 await fs.writeFile(path.join(root,'fixtures/home-cases.js'),'module.exports='+JSON.stringify(cases)+';\n');
 const adapter=`const cases=require('../fixtures/home-cases.js');
let activeId='20';
const viewer={id:'home-baseline-viewer',uuid:'home-baseline-viewer',nickName:'本机对照访客',phone:''};
function request(options){
 const url=options.url.split('?')[0],key=url.slice(url.indexOf('/vhome')+6),body=options.data||options.params||{},param=body.param||{},uid=body.userId||param.userId;
 if(key==='/user/showByUserId'&&uid)activeId=String(uid);
 const snapshot=cases[String(uid||activeId)];
 if(!snapshot)throw Error('未登记本机快照主页 '+String(uid||activeId));
 let data=snapshot[key],type='captured-public-response';
 if(key.includes('navigationMenu')){data=snapshot['/user/showByUserId'].navigationMenuList.filter(item=>key.includes('getEnabled')?item.isEnabled===0:true);type='captured-navigation';}
 if(['/visitorWechat/login','/visitorWechat/getCurrentLogin','/visitorWechat/checkVisitorLogin'].includes(key)){data=key.endsWith('/login')?{token:'home-baseline-local',visitorWechatInfo:viewer}:viewer;type='synthetic-viewer';}
 if(['/visitorCount/add','/visitorRecord/add','/errorLog/add'].includes(key)){data={};type='local-only-analytics-ack';}
 if(data===undefined&&activeId==='20'&&key==='/servicePackage/pageList'){data={items:[],total:0};type='explicit-empty-service-fixture-no-original-response';}
 wx.__homeBaselineRequests=wx.__homeBaselineRequests||[];wx.__homeBaselineRequests.push({key,activeId,matched:data!==undefined,type,pageIndex:body.pageIndex,pageSize:body.pageSize});
 if(data===undefined){console.warn('[HOME BASELINE MISSING]',key);return Promise.reject(Error('首页基准缺少接口快照 '+key));}
 if(['/opus/pageList','/servicePackage/pageList','/opusClassify/pageList'].includes(key)&&data){const id=param.opusClassifyId,items=data.items.filter(item=>!id||(item.opusClassifyInfo||[]).some(c=>String(c.classifyId)===String(id)));const size=body.pageSize||15,start=((body.pageIndex||1)-1)*size;data={...data,items:items.slice(start,start+size),total:items.length};}
 if(options.format)data=options.format(data);return Promise.resolve({code:200,data});
}
request.get=(url,options={})=>request({...options,url});request.post=(url,data={},options={})=>request({...options,url,data});request.cancel=()=>{};exports.request=request;
`;
 await write('service/request.js',adapter,'独立的公开响应快照适配，不加载旧管理页fixture；未知接口拒绝，访客身份和分析回执单独标记；不访问原版业务服务');
 await fs.writeFile(`${directory}/home-baseline-provenance.json`,JSON.stringify({preparedAt:new Date().toISOString(),sourceRoot:source,referenceRoot:root,files,adapters,sourceJsRestored:true,viewer:'synthetic-home-baseline-viewer',sourceHomeAndConfigurationMutatedDirectly:false,apiAdapter:'captured public response snapshots; strict missing API failure',case3ServiceResponseMissing:false,productionCompared:false,wholeAppAccepted:false},null,2)+'\n');
 console.log({copiedFiles:files.length,adapters:adapters.length,independentBaseline:root});
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
