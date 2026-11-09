const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{buildSync}=require('../backend/node_modules/esbuild');
const code=buildSync({entryPoints:['src/services/work-editor-preferences.ts'],bundle:true,write:false,format:'cjs',platform:'node',external:['@tarojs/taro']}).outputFiles[0].text;
const savedKey='onefolio.workEditorPreferences:v1',layoutKey='onefolio.workImageLayout:v1';
function boot(storage,{failRead=false,failWrite=false}={}) {
 const module={exports:{}};vm.runInNewContext(code,{module,exports:module.exports,require:()=>({__esModule:true,default:{getStorageSync:key=>{if(failRead)throw Error('storage unavailable');return storage.get(key);},setStorageSync:(key,value)=>{if(failWrite)throw Error('storage full');storage.set(key,JSON.parse(JSON.stringify(value)));}}})});return module.exports;
}
const plain=value=>JSON.parse(JSON.stringify(value));
test('无保存缓存时使用通用开关及启动布局快照，取消后的菜单选择只影响下次启动',()=>{
 const storage=new Map([[layoutKey,1]]),app=boot(storage),defaults={imageSavingAllowed:false,showCreatedAt:false};
 assert.deepEqual(plain(app.newWorkPreferences(defaults)),{imageSavingAllowed:false,showCreatedAt:false,layout:1});
 app.rememberChosenWorkLayout(2);assert.equal(storage.get(layoutKey),2);assert.equal(storage.has(savedKey),false);
 assert.equal(app.newWorkPreferences(defaults).layout,1);assert.equal(boot(storage).newWorkPreferences(defaults).layout,2);
});
test('成功保存的偏好跨新建和启动覆盖通用设置，且不保存作品的其他内容',()=>{
 const storage=new Map([[layoutKey,1]]),app=boot(storage),saved={imageSavingAllowed:true,showCreatedAt:false,layout:2};
 app.rememberSavedWorkPreferences({...saved,name:'private title',accessPassword:'private password',published:false});
 assert.deepEqual(storage.get(savedKey),saved);app.rememberChosenWorkLayout(0);
 for(const instance of [app,boot(storage)])assert.deepEqual(plain(instance.newWorkPreferences({imageSavingAllowed:false,showCreatedAt:true})),saved);
});
test('编辑成功可替换已有设备偏好，包括false开关及单图布局0',()=>{
 const storage=new Map([[savedKey,{imageSavingAllowed:true,showCreatedAt:true,layout:2}]]),app=boot(storage),edited={imageSavingAllowed:false,showCreatedAt:false,layout:0};
 app.rememberSavedWorkPreferences(edited);assert.deepEqual(plain(app.newWorkPreferences()),edited);
});
test('损坏或不可读的设备缓存回退默认值，写入失败不会将已保存作品标为失败',()=>{
 for(const value of [null,'broken',{imageSavingAllowed:1,showCreatedAt:true,layout:1},{imageSavingAllowed:true,showCreatedAt:true,layout:9}])assert.deepEqual(plain(boot(new Map([[savedKey,value]])).newWorkPreferences()),{imageSavingAllowed:true,showCreatedAt:true,layout:0});
 const app=boot(new Map(),{failRead:true,failWrite:true});assert.deepEqual(plain(app.newWorkPreferences({imageSavingAllowed:false})),{imageSavingAllowed:false,showCreatedAt:true,layout:0});
 assert.doesNotThrow(()=>app.rememberSavedWorkPreferences({imageSavingAllowed:false,showCreatedAt:false,layout:2}));assert.doesNotThrow(()=>app.rememberChosenWorkLayout(2));
});
