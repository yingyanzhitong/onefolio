const fs=require('node:fs/promises'),assert=require('node:assert/strict');
const a=require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
(async()=>{
  const dir='backend/.tmp/guide-routing';
  for(const file of ['project.config.json','project.private.config.json']){
    const bytes=await fs.readFile(file),backup=`${dir}/gold-${file}`;
    try{await fs.writeFile(backup,bytes,{flag:'wx',mode:0o600});}
    catch(error){if(error.code!=='EEXIST')throw error;assert((await fs.readFile(backup)).equals(bytes),'已存在的配置备份与当前文件不一致');}
  }
  const m=await a.connect({wsEndpoint:'ws://127.0.0.1:9425'});
  try{
    const storage=await m.evaluate(()=>Object.fromEntries(wx.getStorageInfoSync().keys.map(k=>[k,wx.getStorageSync(k)])));
    assert(storage['yingji.session']);
    await fs.writeFile(dir+'/gold-storage.json',JSON.stringify(storage),{flag:'wx',mode:0o600});
    await fs.writeFile(dir+'/gold-device.json',JSON.stringify(await m.evaluate(()=>wx.getSystemInfoSync())),{flag:'wx',mode:0o600});
    console.log(JSON.stringify({savedKeys:Object.keys(storage).length}));
  }finally{await m.disconnect();}
})().catch(e=>{console.error(e.message);process.exitCode=1});
