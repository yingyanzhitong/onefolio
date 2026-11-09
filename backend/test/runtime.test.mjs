import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {HttpDatabase} from '../.tmp/node/d1-http.mjs';
import {createApiServer} from '../.tmp/node/server.mjs';
import {signMediaResponse} from '../.tmp/node/node-media.mjs';

const secret='runtime-test-token-'.repeat(4), hash=value=>createHash('sha256').update(value).digest('hex');
async function setup(t){
  const mf=new Miniflare(convertV4MiniflareOptions({modules:true,scriptPath:'.tmp/node/db-gateway.mjs',compatibilityDate:'2026-11-05',d1Databases:['DB'],bindings:{D1_GATEWAY_TOKEN:secret}}));
  t.after(()=>mf.dispose());
  const native=await mf.getD1Database('DB');
  const transport=(url,init)=>mf.dispatchFetch(url,init);
  const db=new HttpDatabase('https://db.test/query',secret,transport);
  return {mf,native,db,transport};
}
test('D1网关拒绝未授权、DDL、非法参数及超大请求',async t=>{
  const s=await setup(t);
  assert.equal((await s.mf.dispatchFetch('https://db.test/query',{method:'POST'})).status,401);
  const post=body=>s.mf.dispatchFetch('https://db.test/query',{method:'POST',headers:{authorization:'Bearer '+secret,'content-type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await post({statements:[{sql:'DROP TABLE tenants',params:[]}]})).status,400);
  assert.equal((await post({statements:[{sql:'SELECT ?',params:[{}]}]})).status,400);
  assert.equal((await post({statements:[]})).status,400);
  assert.equal((await post({padding:'x'.repeat(262145)})).status,413);
});
test('D1 HTTP适配保持参数绑定、查询元信息和批次失败回滚',async t=>{
  const s=await setup(t);
  await s.native.prepare('CREATE TABLE items(id TEXT PRIMARY KEY,value TEXT NOT NULL)').run();
  const written=await s.db.prepare('INSERT INTO items VALUES(?,?)').bind('one',"值';DELETE FROM items;--").run();
  assert.equal(written.meta.changes,1);
  assert.equal(await s.db.prepare('SELECT value FROM items WHERE id=?').bind('one').first('value'),"值';DELETE FROM items;--");
  assert.equal(await s.db.prepare('SELECT * FROM items WHERE id=?').bind('missing').first(),null);
  await assert.rejects(s.db.batch([
    s.db.prepare('INSERT INTO items VALUES(?,?)').bind('two','second'),
    s.db.prepare('INSERT INTO items VALUES(?,?)').bind('one','duplicate'),
  ]));
  assert.equal(await s.db.prepare('SELECT count(*) AS total FROM items').first('total'),1);
  const other=new HttpDatabase('https://db.test/query',secret,s.transport);
  await assert.rejects(s.db.batch([other.prepare('SELECT 1')]),/FOREIGN_STATEMENT/);
});
test('两个Node实例通过同一D1网关并发兑换口令，仅一次成功且会话跨实例可用',async t=>{
  const s=await setup(t);
  for(const file of (await readdir('migrations')).filter(x=>x.endsWith('.sql')).sort()){
    for(const sql of (await readFile('migrations/'+file,'utf8')).split(/;\n(?=CREATE|PRAGMA)/))if(sql.trim())await s.native.prepare(sql).run();
  }
  const home={id:'runtime',name:'runtime',synopsis:'',logo:'',covers:[],coverVideo:'',videoUrl:'',phone:'',wechat:'',qrCode:'',address:'',latitude:null,longitude:null,templateId:2,categories:[],works:[],services:[],showWorkNames:true};
  await s.native.prepare('INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,?,?,?,?)').bind('runtime','advanced',JSON.stringify(home),1,100000).run();
  const code='c'.repeat(64);
  await s.native.prepare('INSERT INTO access_codes VALUES(?,?,?,NULL)').bind(hash(code),'runtime',Math.floor(Date.now()/1000)+600).run();
  const env={DB:s.db,APP_ENV:'test',API_VERSION:'0.3.0',DEFAULT_HOME_ID:'runtime',COS_BUCKET:'onefolio-test-1234567890',COS_REGION:'ap-shanghai',CDN_BASE_URL:'https://media.test'};
  const nodes=[];
  for(const id of ['api-1','api-2']){
    const server=createApiServer({...env,DB:new HttpDatabase('https://db.test/query',secret,s.transport)},{instanceId:id,cdnConfigured:true});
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

test("PC接口经Fastify和D1网关跨实例保存，版本冲突不产生半写入", async (t) => {
  const s = await setup(t);
  for (const file of (await readdir("migrations"))
    .filter((file) => file.endsWith(".sql"))
    .sort())
    for (const sql of (await readFile("migrations/" + file, "utf8")).split(
      /;\n(?=CREATE|PRAGMA)/,
    ))
      if (sql.trim()) await s.native.prepare(sql).run();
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
  await s.native
    .prepare(
      "INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,?,?,?,?)",
    )
    .bind("desktop", "advanced", JSON.stringify(home), 1, 100000)
    .run();
  const token = "e".repeat(64);
  await s.native
    .prepare("INSERT INTO sessions VALUES(?,?,?)")
    .bind(hash(token), "desktop", Math.floor(Date.now() / 1000) + 3600)
    .run();
  const nodes = [];
  for (const id of ["pc-api-1", "pc-api-2"]) {
    const server = createApiServer(
      {
        DB: new HttpDatabase("https://db.test/query", secret, s.transport),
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
  const env={COS_BUCKET:'onefolio-test-1234567890',COS_REGION:'ap-shanghai',COS_SECRET_ID:'test',COS_SECRET_KEY:'test',DB:{prepare:()=>({bind:()=>({first:async()=>({tenant_id:'owner'})})})}};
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
