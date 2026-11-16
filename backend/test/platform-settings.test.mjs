import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeContext} from './native-context.mjs';

async function admin(t) {
  const s=await nativeContext();t.after(()=>s.dispose());
  await s.db.query("UPDATE tenants SET role='admin' WHERE id='a'");return s;
}
test('平台设置仅管理员可读取和保存，普通账号及未登录请求被拒绝',async t=>{
  const s=await admin(t);
  for(const method of ['GET','PATCH']) for(const auth of [{token:''},{tenant:'b'}]) {
    const response=await s.request('/v1/admin/settings',{...auth,method,...(method==='PATCH'?{data:{webAppUrl:'https://web.example.com/',expectedVersion:0}}:{})});
    assert.equal(response.status,auth.token===''?401:403);
  }
  assert.equal((await s.request('/v1/admin/settings')).status,200);
  await s.db.query("UPDATE tenants SET role='user' WHERE id='a'");
  assert.equal((await s.request('/v1/admin/settings')).status,403);
});
test('Web地址持久保存、跨账号即时生效且优先于环境配置，冲突不覆盖已保存值',async t=>{
  const s=await admin(t);s.env.WEB_APP_URL='https://old.example.com/';
  const initial=await(await s.request('/v1/admin/settings')).json();
  assert.deepEqual(initial,{webAppUrl:'https://old.example.com/',version:0,updatedAt:null});
  const before=await(await s.request('/v1/me')).json();
  const first=await s.request('/v1/admin/settings',{method:'PATCH',data:{webAppUrl:'  https://new.example.com/console/#/login  ',expectedVersion:0}});
  assert.equal(first.status,200,await first.clone().text());const saved=await first.json();
  assert.equal(saved.webAppUrl,'https://new.example.com/console/#/login');assert.equal(saved.version,1);assert(saved.updatedAt>0);
  s.env.WEB_APP_URL='https://different-environment.example.com/';
  assert.deepEqual(await(await s.request('/v1/me/web-client',{tenant:'b'})).json(),{url:saved.webAppUrl});
  assert.equal((await s.request('/v1/admin/settings',{method:'PATCH',data:{webAppUrl:'https://stale.example.com/',expectedVersion:0}})).status,409);
  const next=await s.request('/v1/admin/settings',{method:'PATCH',data:{webAppUrl:'https://final.example.com',expectedVersion:1}});
  assert.equal(next.status,200);assert.equal((await next.json()).version,2);
  assert.deepEqual(await(await s.request('/v1/me/web-client')).json(),{url:'https://final.example.com/'});
  assert.deepEqual(await(await s.request('/v1/me')).json(),before);
  assert.equal((await s.db.query('SELECT updated_by FROM platform_settings')).results[0].updated_by,'a');
});
test('平台地址拒绝脚本、明文、凭据、非法字段与版本，失败不写入',async t=>{
  const s=await admin(t);
  for(const url of ['', 'not-a-url','javascript:alert(1)','http://web.example.com/','https://user:secret@web.example.com/'])
    assert.equal((await s.request('/v1/admin/settings',{method:'PATCH',data:{webAppUrl:url,expectedVersion:0}})).status,400);
  for(const data of [{webAppUrl:'https://web.example.com/',expectedVersion:-1},{webAppUrl:'https://web.example.com/',expectedVersion:'0'},{webAppUrl:'https://web.example.com/',expectedVersion:0,tenantId:'b'}])
    assert.equal((await s.request('/v1/admin/settings',{method:'PATCH',data})).status,400);
  assert.equal((await s.db.query('SELECT COUNT(*) total FROM platform_settings')).results[0].total,0);
});
test('同时首次保存只有一个成功，另一个得到明确冲突',async t=>{
  const s=await admin(t);
  const replies=await Promise.all(['one','two'].map(name=>s.request('/v1/admin/settings',{method:'PATCH',data:{webAppUrl:`https://${name}.example.com/`,expectedVersion:0}})));
  assert.deepEqual(replies.map(x=>x.status).sort(),[200,409]);
  assert.equal((await(await s.request('/v1/admin/settings')).json()).version,1);
});
