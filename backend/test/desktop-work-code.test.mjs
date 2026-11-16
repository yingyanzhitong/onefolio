import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeContext,nativeHome} from './native-context.mjs';
import {seedHome} from './native-model.mjs';
import {createWorkCodeService} from '../.tmp/node/home-code.mjs';
import {loadWork} from '../.tmp/node/portfolio-store.mjs';

const image = new Uint8Array([255,216,255,224,0,16,74,70,73,70]);
test('作品小程序码包含完整路由，按账号、作品和环境隔离缓存',async()=>{
  const paths=[];
  const code=createWorkCodeService(async(url,init)=>{
    if(new URL(url).pathname.endsWith('stable_token'))return Response.json({access_token:'private-provider-token',expires_in:7200});
    assert.equal(new URL(url).pathname,'/wxa/getwxacode');
    paths.push(JSON.parse(init.body));
    return new Response(image);
  });
  const env={WECHAT_APP_ID:'wx-work-code',WECHAT_APP_SECRET:'private-secret',WECHAT_CODE_ENV:'develop'};
  const tenant={id:'wx_'+ 'a'.repeat(64)},id='b'.repeat(100);
  const first=await code(env,tenant,id);
  assert.equal(first.path,`pages/detail/index?home=${tenant.id}&id=${id}&isShare=1`);
  assert(first.path.length>128);
  await code(env,tenant,id);
  await code(env,tenant,'another-work');
  await code({...env,WECHAT_CODE_ENV:'trial'},tenant,id);
  assert.equal(paths.length,3);
  assert.equal(paths[0].env_version,'develop');
  assert.equal(paths[2].env_version,'trial');
  await assert.rejects(code(env,tenant,'../invalid'),error=>error.code==='INVALID_WORK_ID');
  assert(!JSON.stringify(first).includes('private-provider-token'));
});

test('电脑保存后的分享码使用当前账号与已有公开作品，拒绝越权和自定义页面',async t=>{
  const s=await nativeContext();t.after(()=>s.dispose());
  await seedHome(s.db,'a',{...nativeHome('a'),works:[{id:'own-work',name:'作品',cover:'',images:[],published:true,createdAt:1},{id:'hidden-work',name:'私密',cover:'',images:[],published:false,createdAt:1}]});
  Object.assign(s.env,{WECHAT_APP_ID:'wx-work-api',WECHAT_APP_SECRET:'private-test-secret',WECHAT_CODE_ENV:'develop',WECHAT_FETCH:async(url)=>new URL(url).pathname.endsWith('stable_token')?Response.json({access_token:'provider-token',expires_in:7200}):new Response(image)});
  const request=data=>s.request('/v1/desktop/user/genShareQrCode',{method:'POST',data});
  let response=await request({bizType:1,id:'i=own-work&u=a',pagePath:'pages/attacker/index'});
  assert.equal(response.status,200,await response.clone().text());
  const value=await response.json();
  assert.equal(value.path,'pages/detail/index?home=a&id=own-work&isShare=1');
  assert(value.data.startsWith('data:image/jpeg;base64,'));
  assert.equal((await request({bizType:1,id:'i=own-work&u=b'})).status,400);
  assert.equal((await request({bizType:1,id:'i=own-work&i=hidden-work&u=a'})).status,400);
  assert.equal((await request({bizType:1,id:'i=missing&u=a'})).status,404);
  assert.equal((await request({bizType:1,id:'i=hidden-work&u=a'})).status,400);
  assert.equal((await request({bizType:2,id:'i=own-work&u=a'})).status,400);
});

test('作品公开、允许保存和创建时间开关遵循旧页面0开启、1关闭约定，编辑后保持一致',async t=>{
  const s=await nativeContext();t.after(()=>s.dispose());
  const response=await s.request('/v1/desktop/opus/add',{method:'POST',data:{name:'开关验收',isOpen:0,isAllowSave:1,isShowCreateTime:0,opusDetailsInfos:[]}});
  assert.equal(response.status,200,await response.clone().text());
  const id=(await response.json()).data.id;
  let entry=await loadWork(s.env.DB,'a',String(id));
  assert.equal(entry.work.published,true);
  assert.equal(entry.work.detail.imageSavingAllowed,false);
  assert.equal(entry.work.detail.showCreatedAt,true);
  let row=(await (await s.request('/v1/desktop/opus/getById?id='+id)).json()).data;
  assert.deepEqual([row.isOpen,row.isAllowSave,row.isShowCreateTime],[0,1,0]);
  const edited=await s.request('/v1/desktop/opus/edit',{method:'POST',data:{...row,isOpen:1,isAllowSave:0,isShowCreateTime:1}});
  assert.equal(edited.status,200,await edited.clone().text());
  entry=await loadWork(s.env.DB,'a',String(id));
  assert.equal(entry.work.published,false);
  assert.equal(entry.work.detail.imageSavingAllowed,true);
  assert.equal(entry.work.detail.showCreatedAt,false);
  row=(await (await s.request('/v1/desktop/opus/getById?id='+id)).json()).data;
  assert.deepEqual([row.isOpen,row.isAllowSave,row.isShowCreateTime],[1,0,1]);
});
