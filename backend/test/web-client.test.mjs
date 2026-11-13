import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeContext} from './native-context.mjs';

test('Web端配置接口读取后端配置，未配置时返回当前CloudBase入口',async t=>{
 const s=await nativeContext();t.after(()=>s.dispose());
 for(const url of [undefined,'https://configured-web.example.com/console/']){
  s.env.WEB_APP_URL=url;
  const response=await s.request('/v1/me/web-client');assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{url:url||'https://live-raven-d3g1uj3v29f48b29d-1319909213.ap-shanghai.app.tcloudbase.com/'});
  assert.equal(response.headers.get('cache-control'),'no-store');
 }
});
test('Web端配置接口沿用登录鉴权，匿名或过期会话返回401',async t=>{
 const s=await nativeContext();t.after(()=>s.dispose());
 await s.db.query('UPDATE sessions SET expires_at=1 WHERE tenant_id=$1',['a']);
 for(const token of ['',s.tokens.a]){
  const response=await s.request('/v1/me/web-client',{token});assert.equal(response.status,401);
  assert.equal((await response.json()).error.code,'UNAUTHORIZED');
 }
});
