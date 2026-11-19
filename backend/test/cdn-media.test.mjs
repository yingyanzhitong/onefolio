import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {signMediaResponse} from '../.tmp/node/node-media.mjs';
import {createApiServer} from '../.tmp/node/server.mjs';
import {Writable} from 'node:stream';

const origin='https://example-123.cos.ap-shanghai.myqcloud.com';
const cdn='https://media.one-folio.cloud';
const env={COS_BUCKET:'example-123',COS_REGION:'ap-shanghai',CDN_BASE_URL:cdn,CDN_AUTH_KEY:'0123456789abcdef0123456789abcdef'};

test('CDN签名覆盖原COS与已迁移链接，尺寸和水印逐字保留，旧临时签名不落入新地址',async()=>{
 const query='imageView2/2/w/320/q/85|watermark/2/text/fixture';
 for(const base of [origin,cdn]){
  const data={home:{id:'owner'},image:base+'/yingji/published/owner/photo.jpg?'+query+'&q-signature=old&q-ak=old&sign=old&t=1#preview'};
  const output=await signMediaResponse(data,'/v1/me','',env,true);
  const url=new URL(output.image);
  assert.equal(url.origin,cdn);assert.equal(url.hash,'#preview');
  assert(output.image.includes('?'+query+'&sign='));
  assert(!url.searchParams.has('q-signature'));assert(!url.searchParams.has('q-ak'));
  const timestamp=url.searchParams.get('t');
  assert(Math.abs(Number(timestamp)-Math.floor(Date.now()/1000))<5);
  assert.equal(url.searchParams.get('sign'),createHash('md5').update(env.CDN_AUTH_KEY+url.pathname+timestamp).digest('hex'));
 }
});

test('CDN不签发跨工作台、暂存区、路径穿越或外部域名，公开选片沿用返回的主页边界',async()=>{
 const data={home:{id:'owner'},own:cdn+'/yingji/published/owner/photo.jpg',
  other:cdn+'/yingji/published/other/photo.jpg',staging:cdn+'/yingji/staging/owner/photo.jpg',
  traversal:cdn+'/yingji/published/owner/../other/photo.jpg',
  external:'https://other.example/yingji/published/owner/photo.jpg'};
 const output=await signMediaResponse(data,'/v1/public/selections/'+'a'.repeat(32),'',env,true);
 assert(new URL(output.own).searchParams.has('sign'));
 for(const key of ['other','staging','traversal','external'])assert.equal(output[key],data[key]);
 assert.deepEqual(await signMediaResponse({image:data.own},'/v1/public/unknown','',env,true),{image:data.own});
});

test('CDN也签发公开教程与经过权限校验返回的协作头像',async()=>{
 const guide=await signMediaResponse({image:origin+'/yingji/published/_guide/20261110/image.jpg'},'/v1/public/guide','',env,true);
 assert.equal(new URL(guide.image).origin,cdn);assert(new URL(guide.image).searchParams.has('sign'));
 const collaboration=await signMediaResponse({items:[{id:'owner',logo:cdn+'/yingji/published/owner/logo.png'}]},'/v1/me/collaboration','',env,true);
 assert(new URL(collaboration.items[0].logo).searchParams.has('sign'));
});

test('旧公有素材迁入共享素材目录后可在公开案例中访问，不连带签发私有作品',async()=>{
 const data={image:cdn+'/yingji/published/_legacy/hash.jpg',private:cdn+'/yingji/published/other/private.jpg',traversal:cdn+'/yingji/published/_legacy/../other/private.jpg'};
 const output=await signMediaResponse(data,'/v1/public/examples','',env,true);
 assert(new URL(output.image).searchParams.has('sign'));
 assert.equal(output.private,data.private);assert.equal(output.traversal,data.traversal);
});

test('系统素材在公开和桌面响应中签发，不能越过版本目录或访问其他租户',async()=>{
 const prefix='/yingji/published/_system/20261116/';
 const data={image:cdn+prefix+'template-1.jpg?imageView2/2/w/400',
  private:cdn+'/yingji/published/other/private.jpg',traversal:cdn+prefix+'../../other/private.jpg'};
 for(const path of ['/v1/public/templates','/v1/public/home-introduction','/v1/public/official-account-guide','/v1/desktop/template/pageList']) {
  const output=await signMediaResponse(data,path,'',env,true);
  assert(output.image.includes('imageView2/2/w/400&sign='));
  assert.equal(output.private,data.private);assert.equal(output.traversal,data.traversal);
 }
});

test('订单和反馈只签发对应账号的头像，不能用订单ID或外部路径获得签名',async()=>{
 const data={items:[{id:'order-id',accountId:'owner',avatarUrl:cdn+'/yingji/published/owner/avatar.png',private:cdn+'/yingji/published/owner/private.jpg'},
  {id:'owner',accountId:'other',avatarUrl:cdn+'/yingji/published/owner/avatar.png'}]};
 for(const path of ['/v1/admin/payments','/v1/admin/feedback']) {
  const output=await signMediaResponse(data,path,'',env,true);
  assert(new URL(output.items[0].avatarUrl).searchParams.has('sign'));
  assert.equal(output.items[0].private,data.items[0].private);assert.equal(output.items[1].avatarUrl,data.items[1].avatarUrl);
 }
});

test('拉新双方头像分别按账号签名，拒绝串用目录和签发私有图片',async()=>{
 const data={items:[{inviterId:'owner',inviteeId:'new-user',
  inviterAvatarUrl:cdn+'/yingji/published/owner/avatar.jpg?imageView2/2/w/80',
  inviteeAvatarUrl:origin+'/yingji/published/new-user/avatar.jpg',private:cdn+'/yingji/published/owner/private.jpg'},
  {inviterId:'owner',inviteeId:'new-user',inviterAvatarUrl:cdn+'/yingji/published/new-user/avatar.jpg',
   inviteeAvatarUrl:cdn+'/yingji/published/new-user/../owner/avatar.jpg'}]};
 const output=await signMediaResponse(data,'/v1/admin/referrals?page=1','',env,true);
 assert(output.items[0].inviterAvatarUrl.includes('imageView2/2/w/80&sign='));
 assert.equal(new URL(output.items[0].inviteeAvatarUrl).origin,cdn);
 assert(new URL(output.items[0].inviteeAvatarUrl).searchParams.has('sign'));
 assert.equal(output.items[0].private,data.items[0].private);
 assert.deepEqual(output.items[1],data.items[1]);
 const account=await signMediaResponse({items:[{id:'owner',avatarUrl:cdn+'/yingji/published/owner/avatar.jpg'}]},'/v1/admin/accounts','',env,true);
 assert(new URL(account.items[0].avatarUrl).searchParams.has('sign'));
});

test('关注与粉丝仅签发名单中对应账号的头像', async () => {
 const data = {items: [
   {id: 'photographer', avatarUrl: cdn + '/yingji/published/photographer/avatar.jpg', image: cdn + '/yingji/published/photographer/other.jpg'},
   {id: 'other', avatarUrl: cdn + '/yingji/published/photographer/avatar.jpg'},
   {id: 'other', avatarUrl: cdn + '/yingji/published/other/../photographer/avatar.jpg'},
 ]};
 const output = await signMediaResponse(data, '/v1/me/follows?kind=following', 'Bearer ' + 'a'.repeat(64), env, true);
 assert(new URL(output.items[0].avatarUrl).searchParams.has('sign'));
 assert.equal(output.items[0].image, data.items[0].image);
 assert.deepEqual(output.items.slice(1), data.items.slice(1));
});

test('默认水印入口只重定向预设素材，签名不缓存且不接受任意对象地址',async()=>{
 const server=createApiServer({...env,DB:{},DESKTOP_ORIGINS:'https://folio-pc.one-folio.cloud'},{instanceId:'asset-test',cdnConfigured:true,
  logDestination:new Writable({write(_chunk,_encoding,done){done();}})});
 try {
  const response=await server.inject({url:'/v1/public/system-assets/default-watermark.png',headers:{origin:'https://folio-pc.one-folio.cloud'}});
  assert.equal(response.statusCode,302);assert.equal(response.headers['cache-control'],'no-store');
  assert.equal(response.headers['access-control-allow-origin'],'https://folio-pc.one-folio.cloud');
  const url=new URL(response.headers.location);
  assert.equal(url.origin,cdn);assert.equal(url.pathname,'/yingji/published/_system/20261116/default-watermark.png');
  assert.equal(url.searchParams.get('sign'),createHash('md5').update(env.CDN_AUTH_KEY+url.pathname+url.searchParams.get('t')).digest('hex'));
  const metadata=await server.inject({url:'/v1/public/system-assets/default-watermark.png',headers:{accept:'application/json',origin:'https://folio-pc.one-folio.cloud'}});
  assert.equal(metadata.statusCode,200);assert(new URL(metadata.json().image).searchParams.has('sign'));
  assert.equal((await server.inject('/v1/public/system-assets/private.jpg')).statusCode,404);
  assert.equal((await server.inject('/v1/public/system-assets/toString')).statusCode,404);
 } finally {await server.close();}
});
