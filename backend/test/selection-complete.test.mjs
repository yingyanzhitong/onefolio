import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {nativeContext} from './native-context.mjs';
import {seedDesktop} from './native-model.mjs';

async function setup(t, config = {}) {
  const s = await nativeContext(); t.after(() => s.dispose());
  s.env.WEB_APP_URL = 'https://folio.example.test/';
  const call = async (path, data, status = 200, token) => {
    const response = await s.request(path, {method: data ? 'POST' : 'GET', data, ...(token !== undefined ? {token} : {})});
    assert.equal(response.status, status, await response.clone().text()); return response.json();
  };
  const {id} = await call('/v1/me/selections', {name: '完整选片验收', ...config}, 201);
  for (const [photo, type] of [['p1',0], ['p2',0], ['r1',2]])
    await seedDesktop(s.db, 'a', 'selectPhotoDetail', photo, {id:photo, selectPhotoId:id, type, name:photo+'.jpg', picUrl:'https://media.example.test/'+photo+'.jpg', createTime:'2026-11-13T00:00:00Z'});
  await call('/v1/desktop/selectPhoto/updateStatus', {id, status:2});
  const share = await call('/v1/me/selections/'+id+'/share', {});
  const publicCall = async (suffix = '', data, status = 200, access = '') => {
    const response = await s.runtime.dispatchFetch('https://api.example.test/v1/public/selections/'+share.shareKey+suffix,
      {method:data ? 'POST':'GET', headers:{...(data ? {'content-type':'application/json'}:{}),...(access ? {'x-selection-access':access}:{})}, ...(data ? {body:JSON.stringify(data)}:{})});
    assert.equal(response.status,status,await response.clone().text()); return response.json();
  };
  return {...s, id, share, call, publicCall};
}
test('网页分享独立于微信服务，稳定复用分享键，密码与租户隔离', async t => {
  const s = await setup(t, {passwordAccessSwitch:0,password:'1234'});
  assert.equal(s.share.shareUrl,'https://folio.example.test/#/selection/'+s.share.shareKey);
  assert.equal(s.share.imageUrl,''); assert(s.share.imageError);
  assert.equal((await s.call('/v1/me/selections/'+s.id+'/share',{})).shareKey,s.share.shareKey);
  await s.publicCall('',undefined,403);
  await s.publicCall('/unlock',{password:'wrong'},403);
  const unlocked=await s.publicCall('/unlock',{password:'1234'});
  const view=await s.publicCall('',undefined,200,unlocked.accessToken);
  assert.equal(view.items.length,2); assert.equal(view.password,undefined); assert.equal(view.contact,undefined);
  await s.call('/v1/desktop/selectPhoto/edit',{id:s.id,name:'新名称',password:'5678'});
  await s.publicCall('',undefined,403,unlocked.accessToken);
  assert.equal((await s.request('/v1/me/selections/'+s.id,{tenant:'b'})).status,404);
});
test('备注标记、金额确认、提交幂等、PC结果与重新选片完整闭环，清记录不删底片',async t=>{
  const s=await setup(t,{optionalTotal:1,addPhotoAmount:25,noteSwitch:1,labelSwitch:1,labelContent:'调亮;入册'});
  const config=await s.publicCall();
  const data={requestKey:'complete-selection-0001',revision:config.revision,selectedIds:['p1','p2'],notes:{p1:'请调亮'},labels:{p2:['入册']}};
  await s.publicCall('/submit',data,400);
  const result=await s.publicCall('/submit',{...data,acknowledgeExtra:true});assert.equal(result.extraAmount,25);
  assert.deepEqual(await s.publicCall('/submit',{...data,acknowledgeExtra:true}),result);
  const read=await s.call('/v1/desktop/selectPhoto/getByIdPage',{id:s.id,type:1,pageSize:200});
  assert.equal(read.data.items.length,2);assert.equal(read.data.items.find(p=>p.id==='p1').selectNote,'请调亮');
  assert.equal(read.data.items.find(p=>p.id==='p2').labelContent,'入册');
  await s.call('/v1/desktop/selectPhoto/edit',{id:s.id,name:'编辑名称',status:2,selectedTotal:0,addPhotoAmountTotal:0});
  assert.equal((await s.call('/v1/me/selections/'+s.id)).status,3,'普通设置保存不能把状态覆盖回待选片');
  await s.call('/v1/desktop/selectPhoto/reopen',{id:s.id,preserveSelected:true});
  assert.equal((await s.publicCall()).selectedIds.length,2);
  await s.call('/v1/desktop/selectPhoto/reopen',{id:s.id,preserveSelected:false});
  const reopened=await s.publicCall();assert.equal(reopened.status,2);assert.equal(reopened.items.length,2);assert.deepEqual(reopened.selectedIds,[]);
  assert(reopened.items.every(p=>p.note===''&&p.labels.length===0));
  assert.equal(await s.db.prepare('SELECT count(*) n FROM selection_photos').first('n'),3);
  const stale={...data,requestKey:'complete-selection-0002',acknowledgeExtra:true};
  await s.publicCall('/submit',stale,409);
  await s.publicCall('/submit',{...stale,revision:reopened.revision});
});
test('下载权限、精修交付、草稿筛选与设置验证符合原版字段',async t=>{
  const s=await setup(t,{allowDownloadDp:2,allowDownloadJx:1,watermarkSwitch:1,watermarkType:1,watermarkContent:'测试水印',fontsize:30,transparency:40,screenshotSwitch:0});
  const view=await s.publicCall();assert.equal(view.watermark.content,'测试水印');assert.equal(view.watermark.opacity,.4);assert.equal(view.screenshotAllowed,false);
  await s.publicCall('/download',{id:'p1'},403);await s.publicCall('/download',{id:'r1'},403);
  const draft=await s.publicCall('/photos',{ids:['p2','foreign'],page:1});assert.deepEqual(draft.items.map(p=>p.id),['p2']);
  assert.equal((await s.publicCall()).selectedIds.length,0,'草稿查询不能写入正式选择');
  await s.publicCall('/submit',{requestKey:'downloads-select-0001',selectedIds:['p1']});
  assert.equal((await s.publicCall('/download',{id:'p1'})).name,'p1.jpg');
  await s.publicCall('/download',{id:'p2'},403);
  await s.call('/v1/desktop/selectPhoto/updateStatus',{id:s.id,status:4});
  assert.equal((await s.publicCall('?type=2')).items.length,1);
  assert.equal((await s.publicCall('/download',{id:'r1'})).name,'r1.jpg');
  await s.call('/v1/desktop/selectPhoto/edit',{id:s.id,name:'网盘交付',allowDownloadDp:1,netDiskUrl:'https://pan.example.test/album',extractedCode:'abcd'});
  assert.equal((await s.publicCall()).downloadUrl,'https://pan.example.test/album');
  for(const data of [{optionalTotal:-1},{addPhotoAmount:.001},{allowDownloadDp:3},{labelContent:'a;a'},{transparency:101}])
    await s.call('/v1/desktop/selectPhoto/edit',{id:s.id,name:'非法设置',...data},400);
});
test('两个客户并发提交不混合结果，同一编号并发重试只产生一份提交',async t=>{
  const s=await setup(t,{noteSwitch:1});
  const send=data=>s.request('/v1/public/selections/'+s.share.shareKey+'/submit',{method:'POST',token:'',data});
  const answers=await Promise.all([
    send({requestKey:'concurrent-customer-a',selectedIds:['p1'],notes:{p1:'客户A'}}),
    send({requestKey:'concurrent-customer-b',selectedIds:['p2'],notes:{p2:'客户B'}}),
  ]);
  assert.deepEqual(answers.map(r=>r.status).sort(),[200,409]);
  assert.equal(await s.db.prepare('SELECT count(*) n FROM selection_submissions').first('n'),1);
  assert.equal(await s.db.prepare('SELECT count(*) n FROM selection_photos WHERE selected=1').first('n'),1);
  await s.call('/v1/desktop/selectPhoto/reopen',{id:s.id,preserveSelected:false});
  const retry={requestKey:'concurrent-identical-retry',selectedIds:['p1','p2'],notes:{p1:'同一份结果'}};
  const identical=await Promise.all([send(retry),send(retry)]);
  assert(identical.every(r=>r.status===200));
  assert.equal(await s.db.prepare('SELECT count(*) n FROM selection_submissions').first('n'),2);
  assert.equal(await s.db.prepare('SELECT count(*) n FROM selection_photos WHERE selected=1').first('n'),2);
});
test('原版默认预设和项目排序，UUID照片按上传时间与文件名稳定排序',async t=>{
  const s=await setup(t);
  const first=await s.call('/v1/desktop/selectPhotoPreset/add',{name:'预设一',optionalTotal:10,noteSwitch:1});
  const second=await s.call('/v1/desktop/selectPhotoPreset/add',{name:'预设二',optionalTotal:20});
  await s.call('/v1/desktop/selectPhotoPreset/setDefault',{id:first.data.id});
  await s.call('/v1/desktop/selectPhotoPreset/setDefault',{id:second.data.id});
  const presets=await s.call('/v1/desktop/selectPhotoPreset/list',{});assert.equal(presets.data.filter(p=>p.isDefault===0).length,1);
  await s.call('/v1/desktop/selectPhotoPreset/edit',{id:first.data.id,name:'编辑预设',optionalTotal:15});
  assert.equal((await s.call('/v1/desktop/selectPhotoPreset/list',{})).data.find(p=>p.id===first.data.id).optionalTotal,15);
  await s.call('/v1/desktop/selectPhotoPreset/remove',{id:first.data.id});
  assert.equal((await s.call('/v1/desktop/selectPhotoPreset/list',{})).data.length,1);
  await seedDesktop(s.db,'a','selectPhotoDetail','a-uuid',{id:'a-uuid',selectPhotoId:s.id,type:0,name:'10.jpg',picUrl:'https://media.example.test/10.jpg',createTime:'2026-11-13T12:00:00Z'});
  await seedDesktop(s.db,'a','selectPhotoDetail','z-uuid',{id:'z-uuid',selectPhotoId:s.id,type:0,name:'02.jpg',picUrl:'https://media.example.test/02.jpg',createTime:'2026-11-13T10:00:00Z'});
  let rows=(await s.publicCall()).items;assert(rows.findIndex(p=>p.id==='z-uuid')<rows.findIndex(p=>p.id==='a-uuid'));
  await s.call('/v1/desktop/selectPhoto/updateSortSetting',{id:s.id,sortSetting:1,sortType:0});
  rows=(await s.publicCall()).items;assert.equal(rows[0].name,'02.jpg');
  const pc=await s.call('/v1/desktop/selectPhoto/getByIdPage',{id:s.id,type:0,pageSize:200});assert.deepEqual(pc.data.items.map(p=>p.id),rows.map(p=>p.id));
  await s.db.query("UPDATE selection_photos SET labels='[]'::jsonb WHERE id='p1'");
  await s.db.query("UPDATE selection_photos SET labels='[\"入册\",\"调亮\"]'::jsonb WHERE id='p2'");
  const legacy=await s.call('/v1/desktop/selectPhoto/getByIdPage',{id:s.id,type:0,pageSize:200});
  assert.equal(legacy.data.items.find(p=>p.id==='p1').labelContent,'');
  assert.equal(legacy.data.items.find(p=>p.id==='p2').labelContent,'入册;调亮');
  assert.deepEqual((await s.publicCall()).items.find(p=>p.id==='p2').labels,['入册','调亮']);
});
test('5000张项目提交和并发分页压力验证，结果与备注原子保存',async t=>{
  const s=await setup(t,{optionalTotal:5000});
  await s.db.query(`INSERT INTO selection_photos(tenant_id,project_id,id,type,metadata)
    SELECT 'a',$1::text,'bulk-'||n,0,jsonb_build_object('legacy',jsonb_build_object('id','bulk-'||n,'selectPhotoId',$1::text,'name',n||'.jpg','createTime','2026-11-13T00:00:00Z'),'fields',jsonb_build_array('id','selectPhotoId','name','createTime')) FROM generate_series(1,5000) n`,[s.id]);
  const durations=[], memoryBefore=process.memoryUsage();let peakHeap=memoryBefore.heapUsed,peakRss=memoryBefore.rss;
  const sample=setInterval(()=>{const usage=process.memoryUsage();peakHeap=Math.max(peakHeap,usage.heapUsed);peakRss=Math.max(peakRss,usage.rss);},10);t.after(()=>clearInterval(sample));
  for(let wave=0;wave<4;wave++)await Promise.all(Array.from({length:5},async(_,index)=>{const start=performance.now();const view=await s.publicCall('?page='+(index+1));assert.equal(view.items.length,60);durations.push(performance.now()-start);}));
  const ids=Array.from({length:5000},(_,n)=>'bulk-'+(n+1)),start=performance.now();
  const result=await s.publicCall('/submit',{requestKey:'stress-selection-5000',selectedIds:ids});assert.equal(result.selectedTotal,5000);
  const submittedMs=performance.now()-start;
  assert.equal(await s.db.prepare("SELECT count(*) n FROM selection_photos WHERE selected=1").first('n'),5000);
  const soakSeconds=Number(process.env.FOLIO_SELECTION_SOAK_SECONDS||0),soak=[];
  const soakStart=performance.now(),cpuStart=process.cpuUsage();
  if(soakSeconds>0)await Promise.all(Array.from({length:5},async(_,client)=>{
    while(performance.now()-soakStart<soakSeconds*1000){const start=performance.now();const view=await s.publicCall('?page='+(client+1));assert.equal(view.items.length,60);assert.equal(view.selectedIds.length,5000);soak.push(performance.now()-start);}
  }));
  const elapsedMs=performance.now()-soakStart,cpu=process.cpuUsage(cpuStart);
  const percentile=(rows,p)=>rows.slice().sort((a,b)=>a-b)[Math.ceil(rows.length*p)-1];
  if(process.env.FOLIO_SELECTION_REPORT)await writeFile(process.env.FOLIO_SELECTION_REPORT,JSON.stringify({photos:5000,concurrency:5,requests:20,p95Ms:percentile(durations,.95),submittedMs,
    memory:{sampleIntervalMs:10,heapBeforeBytes:memoryBefore.heapUsed,heapPeakBytes:peakHeap,rssPeakBytes:peakRss},
    ...(soakSeconds>0?{soak:{elapsedMs,requests:soak.length,failures:0,p95Ms:percentile(soak,.95),requestsPerSecond:soak.length/(elapsedMs/1000),nodeCpuMs:(cpu.user+cpu.system)/1000}}:{})},null,2));
});
