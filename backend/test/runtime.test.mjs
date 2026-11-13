import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {nativeContext,nativeHome} from './native-context.mjs';
import {seedHome} from './native-model.mjs';

import {createApiServer} from '../.tmp/node/server.mjs';
import {signMediaResponse} from '../.tmp/node/node-media.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
async function setup(t){const context=await nativeContext({seed:false});t.after(()=>context.dispose());return {...context,native:context.db};}
test('原生数据库参数绑定、查询元信息和批次回滚',async t=>{
 const s=await setup(t);await seedHome(s.db,'one',nativeHome('one'));
 const value="值';DELETE FROM tenants;--";
 const written=await s.db.prepare('UPDATE tenants SET phone=? WHERE id=?').bind(value,'one').run();assert.equal(written.meta.changes,1);
 assert.equal(await s.db.prepare('SELECT phone FROM tenants WHERE id=?').bind('one').first('phone'),value);
 assert.equal(await s.db.prepare('SELECT * FROM tenants WHERE id=?').bind('missing').first(),null);
 await assert.rejects(s.db.batch([s.db.prepare("UPDATE tenants SET phone='second' WHERE id='one'"),s.db.prepare("INSERT INTO tenants(id,plan,quota_bytes) VALUES('one','basic',1)")]));
 assert.equal(await s.db.prepare("SELECT phone FROM tenants WHERE id='one'").first('phone'),value);
});
test('两个Node实例通过同一PostgreSQL和Redis并发兑换口令，仅一次成功且会话跨实例可用',async t=>{
  const s=await setup(t);
  const home={id:'runtime',name:'runtime',synopsis:'',logo:'',covers:[],coverVideo:'',videoUrl:'',phone:'',wechat:'',qrCode:'',address:'',latitude:null,longitude:null,templateId:2,categories:[],works:[],services:[],showWorkNames:true};
  await seedHome(s.db,'runtime',home,{plan:'advanced',published:1,quota_bytes:100000});
  const code='c'.repeat(64);
  await s.state.put('access-code',hash(code),{tenant_id:'runtime',auth_version:1,expires_at:Math.floor(Date.now()/1000)+600},600);
  const env={...s.env,DB:s.db,APP_ENV:'test',API_VERSION:'0.3.0',DEFAULT_HOME_ID:'runtime',COS_BUCKET:'onefolio-test-1234567890',COS_REGION:'ap-shanghai',CDN_BASE_URL:'https://media.test'};
  const nodes=[];
  for(const id of ['api-1','api-2']){
    const server=createApiServer({...env,DB:s.db},{instanceId:id,cdnConfigured:true});
    await server.listen({port:0,host:'127.0.0.1'});t.after(()=>server.close());
    nodes.push('http://127.0.0.1:'+server.server.address().port);
  }
  const login=await Promise.all(nodes.map(url=>fetch(url+'/v1/auth/access-code',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code})})));
  assert.deepEqual(login.map(x=>x.status).sort(),[200,401]);
  const token=(await login.find(x=>x.status===200).json()).token;
  for(let i=0;i<nodes.length;i++){
    const me=await fetch(nodes[i]+'/v1/me',{headers:{authorization:'Bearer '+token}});assert.equal(me.status,200);assert.equal(me.headers.get('x-onefolio-instance'),'api-'+(i+1));
    assert.equal((await me.json()).home.id,'runtime');
  }
  const overflow=await fetch(nodes[0]+'/v1/auth/access-code',{method:'POST',headers:{'content-type':'application/json'},body:'x'.repeat(32769)});
  assert.equal(overflow.status,413);
});
test('私有COS只签发当前主页发布区，保留其他租户与暂存对象边界',async()=>{
  const origin='https://onefolio-test-1234567890.cos.ap-shanghai.myqcloud.com';
  const env={COS_BUCKET:'onefolio-test-1234567890',COS_REGION:'ap-shanghai',COS_SECRET_ID:'test',COS_SECRET_KEY:'test'};
  const data={home:{id:'a'},own:origin+'/yingji/published/a/file.jpg?imageView2/2/w/600',other:origin+'/yingji/published/b/file.jpg',staging:origin+'/yingji/staging/a/file.jpg'};
  const signed=await signMediaResponse(data,'/v1/me','',env,false);
  assert(new URL(signed.own).searchParams.has('q-signature'));assert(new URL(signed.own).searchParams.has('imageView2/2/w/600'));assert.equal(signed.other,data.other);assert.equal(signed.staging,data.staging);
  assert.deepEqual(await signMediaResponse(data,'/v1/me','',env,true),data);
});

test("PC接口经Fastify和PostgreSQL跨实例保存，版本冲突不产生半写入", async (t) => {
  const s = await setup(t);
  const home = {
    id: "desktop",
    name: "PC运行时",
    synopsis: "",
    logo: "",
    covers: [],
    coverVideo: "",
    videoUrl: "",
    phone: "",
    wechat: "",
    qrCode: "",
    address: "",
    latitude: null,
    longitude: null,
    templateId: 2,
    categories: [],
    works: [],
    services: [],
    showWorkNames: true,
  };
  await seedHome(s.db,'desktop',home,{plan:'advanced',published:1,quota_bytes:100000});
  const token='e'.repeat(64);
  await s.db.query('INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES($1,$2,$3)',[hash(token),'desktop',Math.floor(Date.now()/1000)+3600]);
  const nodes = [];
  for (const id of ["pc-api-1", "pc-api-2"]) {
    const server = createApiServer(
      {
        ...s.env,DB:s.db,
        APP_ENV: "test",
        DEFAULT_HOME_ID: "desktop",
        COS_BUCKET: "",
        COS_REGION: "",
        CDN_BASE_URL: "",
      },
      { instanceId: id, cdnConfigured: true },
    );
    await server.listen({ port: 0, host: "127.0.0.1" });
    t.after(() => server.close());
    nodes.push("http://127.0.0.1:" + server.server.address().port);
  }
  const responses = await Promise.all(
    Array.from({ length: 6 }, (_, index) =>
      fetch(nodes[index % 2] + "/v1/desktop/userCustomer/add", {
        method: "POST",
        headers: {
          authorization: "Bearer " + token,
          "content-type": "application/json",
          origin: "tauri://localhost",
        },
        body: JSON.stringify({
          name: "跨实例客户" + index,
          phone: "13800000000",
        }),
      }),
    ),
  );
  for (const response of responses) {
    assert([200, 409].includes(response.status), await response.clone().text());
    assert.equal(
      response.headers.get("access-control-allow-origin"),
      "tauri://localhost",
    );
  }
  const success = responses.filter(
    (response) => response.status === 200,
  ).length;
  assert(success > 0);
  const response = await fetch(
    nodes[1] + "/v1/desktop/userCustomer/getCurrentLogin",
    { headers: { authorization: "Bearer " + token } },
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.total, success);
});

test('Fastify保留OPTIONS预检的204和CORS头，无正文响应跳过JSON解析', async (t) => {
  const server = createApiServer({
    DB: {prepare() {throw new Error('预检不应访问数据库');}},
    APP_ENV: 'production', API_VERSION: '0.4.15', COS_BUCKET: '', COS_REGION: '', CDN_BASE_URL: '',
  }, {instanceId: 'preflight-test', cdnConfigured: false});
  t.after(() => server.close());
  for (const origin of ['tauri://localhost', 'http://tauri.localhost', 'https://tauri.localhost', 'https://unknown.test']) {
    const response = await server.inject({
      method: 'OPTIONS', url: '/v1/auth/desktop-wechat',
      headers: {origin, 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type'},
    });
    assert.equal(response.statusCode, 204);
    assert.equal(response.body, '');
    assert.equal(response.headers['access-control-allow-origin'], origin === 'https://unknown.test' ? undefined : origin);
  }
  const invalidAgreement = await server.inject({
    method: 'POST', url: '/v1/auth/desktop-wechat',
    headers: {origin: 'tauri://localhost', 'content-type': 'application/json'},
    payload: {agreementAccepted: false},
  });
  assert.equal(invalidAgreement.statusCode, 400);
  assert.equal(invalidAgreement.headers['access-control-allow-origin'], 'tauri://localhost');
  assert(invalidAgreement.json().error.code);
});

test('访客记忆访问只签目标主页COS路径，不把当前登录账号当作资源所有者',async()=>{
  const env={COS_BUCKET:'example-123',COS_REGION:'ap-shanghai',COS_SECRET_ID:'test-id',COS_SECRET_KEY:'test-secret',DB:{prepare(){throw Error('不应回退到登录账号')}}};
  const prefix='https://example-123.cos.ap-shanghai.myqcloud.com/yingji/published/';
  const value={granted:true,work:{images:[prefix+'owner/a.png',prefix+'visitor/b.png']}};
  const output=await signMediaResponse(value,'/v1/me/work-access/owner/work-id','Bearer '+'b'.repeat(64),env,false);
  assert(new URL(output.work.images[0]).searchParams.has('q-signature'));assert.equal(output.work.images[1],value.work.images[1]);
});

test('访客记录与黑名单签发关联访客的发布区头像，其他字段和暂存图保持权限边界', async () => {
  const origin='https://onefolio-test-1234567890.cos.ap-shanghai.myqcloud.com';
  const env={COS_BUCKET:'onefolio-test-1234567890',COS_REGION:'ap-shanghai',COS_SECRET_ID:'test',COS_SECRET_KEY:'test',DB:{query:async()=>({results:[{id:'owner'}]})}};
  const avatar=origin+'/yingji/published/visitor/logo.jpg';
  const data={items:[{avatarUrl:avatar,other:avatar},{avatarUrl:origin+'/yingji/staging/visitor/logo.jpg'}]};
  for (const path of ['/v1/me/visitors?page=1','/v1/me/visitor-blocks']) {
    const signed=await signMediaResponse(data,path,'Bearer '+'a'.repeat(64),env,false);
    assert(new URL(signed.items[0].avatarUrl).searchParams.has('q-signature'));
    assert.equal(signed.items[0].other,avatar);
    assert.equal(signed.items[1].avatarUrl,data.items[1].avatarUrl);
  }
  assert.deepEqual(await signMediaResponse(data,'/v1/me','Bearer '+'a'.repeat(64),env,false),data);
});

test('教程只签自有演示目录，匿名教程响应不会签其他账号或暂存文件',async()=>{
  const origin='https://onefolio-test-1234567890.cos.ap-shanghai.myqcloud.com';
  const env={COS_BUCKET:'onefolio-test-1234567890',COS_REGION:'ap-shanghai',COS_SECRET_ID:'test',COS_SECRET_KEY:'test'};
  const data={sample:origin+'/yingji/published/_guide/20261110/brand.jpg',other:origin+'/yingji/published/private/photo.jpg',staging:origin+'/yingji/staging/_guide/photo.jpg'};
  const output=await signMediaResponse(data,'/v1/public/guide','',env,false);
  assert(new URL(output.sample).searchParams.has('q-signature'));
  assert.equal(output.other,data.other);
  assert.equal(output.staging,data.staging);
  assert(new URL((await signMediaResponse(data,'/v1/public/guide','',env,true)).sample).searchParams.has('q-signature'));
  assert.deepEqual(await signMediaResponse(data,'/v1/public/other','',env,false),data);
});


test('管理员账号头像按各账号目录签发，其他字段与跨账号路径保持权限边界',async()=>{
  const origin='https://onefolio-test-1234567890.cos.ap-shanghai.myqcloud.com';
  const env={COS_BUCKET:'onefolio-test-1234567890',COS_REGION:'ap-shanghai',COS_SECRET_ID:'test',COS_SECRET_KEY:'test'};
  const own=origin+'/yingji/published/a/avatar.jpg';
  const data={items:[
    {id:'a',avatarUrl:own,name:own},
    {id:'b',avatarUrl:origin+'/yingji/published/b/avatar.jpg'},
    {id:'c',avatarUrl:own},
    {id:'d',avatarUrl:origin+'/yingji/staging/d/avatar.jpg'},
    {id:'e',avatarUrl:origin+'/yingji/published/e/../a/avatar.jpg'},
    {id:'f',avatarUrl:origin+'/yingji/published/f/%2e%2e/a/avatar.jpg'},
    {id:'g',avatarUrl:''},
    {id:'h',avatarUrl:'https://avatars.example/h.jpg'},
  ]};
  for(const cdnConfigured of [false,true]) {
    const output=await signMediaResponse(data,'/v1/admin/accounts?page=1','',env,cdnConfigured);
    assert(new URL(output.items[0].avatarUrl).searchParams.has('q-signature'));
    assert(new URL(output.items[1].avatarUrl).searchParams.has('q-signature'));
    assert.equal(output.items[0].name,own);
    for(let i=2;i<data.items.length;i++)assert.deepEqual(output.items[i],data.items[i]);
  }
  const updated=await signMediaResponse({account:data.items[1]},'/v1/admin/accounts/b','',env,false);
  assert(new URL(updated.account.avatarUrl).searchParams.has('q-signature'));
  assert.deepEqual(await signMediaResponse(data,'/v1/public/admin/accounts','',env,false),data);
});

test('协作接口只签已返回账号的头像，工作台业务图片按所选主账号签发',async()=>{
  const origin='https://example-123.cos.ap-shanghai.myqcloud.com/yingji/published/';
  const env={COS_BUCKET:'example-123',COS_REGION:'ap-shanghai',COS_SECRET_ID:'test',COS_SECRET_KEY:'test',DB:{query:async()=>({results:[{id:'member',selected_workspace_id:'owner'}]})}};
  const data={items:[{id:'owner',logo:origin+'owner/avatar.jpg',other:origin+'owner/photo.jpg'},{id:'member',logo:origin+'owner/avatar.jpg'},{id:'owner',logo:origin+'owner/../member/avatar.jpg'}]};
  for(const path of ['/v1/me/collaboration','/v1/me/collaboration/workspaces']) {
    const output=await signMediaResponse(data,path,'',env,true);
    assert(new URL(output.items[0].logo).searchParams.has('q-signature'));
    assert.equal(output.items[0].other,data.items[0].other);
    assert.deepEqual(output.items.slice(1),data.items.slice(1));
  }
  const invite=await signMediaResponse({ownerId:'owner',logo:origin+'owner/avatar.jpg'},'/v1/collaboration/invitations/'+'a'.repeat(64),'',env,true);
  assert(new URL(invite.logo).searchParams.has('q-signature'));
  const work=await signMediaResponse({images:[origin+'owner/photo.jpg',origin+'member/photo.jpg']},'/v1/me/works','Bearer '+'b'.repeat(64),env,false);
  assert(new URL(work.images[0]).searchParams.has('q-signature'));assert.equal(work.images[1],origin+'member/photo.jpg');
});
