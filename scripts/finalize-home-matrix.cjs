const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),a=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const dir='evidence/home-matrix/2026-11-06',tmp='backend/.tmp/home-matrix';
(async()=>{
  const m=await a.connect({wsEndpoint:'ws://127.0.0.1:9425'}),system=await m.systemInfo();
  assert.equal(system.windowWidth,390);
  const original=JSON.parse(await fs.readFile(tmp+'/storage-before-390.json'));
  const current=await m.evaluate(()=>Object.fromEntries(wx.getStorageInfoSync().keys.map(key=>[key,wx.getStorageSync(key)])));
  const same=key=>JSON.stringify(original[key])===JSON.stringify(current[key]);
  assert(same('yingji.session'),'用户会话尚未恢复');
  const templatePreferenceRepaired=!same('yingji.templateId');
  if(templatePreferenceRepaired){await m.evaluate(value=>{wx.setStorageSync('yingji.templateId',value);return true;},original['yingji.templateId']);current['yingji.templateId']=await m.evaluate(()=>wx.getStorageSync('yingji.templateId'));}
  assert(same('yingji.templateId'),'用户模板偏好尚未恢复');
  assert(same('onefolio.anonymousVisitorId'),'匿名访客标识尚未恢复');
  const bytes=await fs.readFile(tmp+'/private-config.before.json'),before=JSON.parse(bytes),now=JSON.parse(await fs.readFile('project.private.config.json'));
  now.setting.compileHotReLoad=before.setting.compileHotReLoad;
  assert.deepEqual(now,before,'临时热重载之外的配置有变化，需核对后再恢复');
  const owner=JSON.parse(await fs.readFile(tmp+'/session.json')),initial=JSON.parse(await fs.readFile(tmp+'/flow-initial-template.json'));
  const r=await fetch('http://127.0.0.1:8788/v1/me',{headers:{authorization:'Bearer '+owner.token}});assert(r.ok);
  assert.equal((await r.json()).home.templateId,initial.templateId);
  const provenance=JSON.parse(await fs.readFile(dir+'/source-provenance.json'));
  for(const item of provenance.files){for(const base of ['.reference-home-weapp',tmp+'/reference'])assert.equal(createHash('sha256').update(await fs.readFile(base+'/'+item.file)).digest('hex'),item.sha256,item.file);}
  await m.reLaunch('/pages/home/index');await m.disconnect();
  await fs.writeFile('project.private.config.json',bytes);
  assert((await fs.readFile('project.private.config.json')).equals(bytes));
  const changedStorageKeys=[...new Set([...Object.keys(original),...Object.keys(current)])].filter(key=>!same(key));
  const result={checkedAt:new Date().toISOString(),deviceWidth:system.windowWidth,deviceModel:system.model,privateConfigRestored:true,userSessionRestored:true,templatePreferenceRestored:true,templatePreferenceRepaired,anonymousVisitorIdRestored:true,changedStorageKeys,qaTemplateRestored:true,qaTemplateId:initial.templateId,sourceFilesHashVerified:provenance.files.length,developerToolsRaised:false};
  await fs.writeFile(dir+'/final-restoration.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
})().catch(e=>{console.error(e.message);process.exitCode=1});
