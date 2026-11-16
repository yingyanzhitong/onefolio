import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeContext} from './native-context.mjs';
async function administrator(t, options) {
  const s=await nativeContext(options);t.after(()=>s.dispose());
  await s.db.query("UPDATE tenants SET role='admin' WHERE id='a'");return s;
}
const paths=['payments','referrals','feedback','resources/cos','resources/cdn'];
test('新增管理接口拒绝未登录、普通账号和已撤权账号',async t=>{
  const s=await administrator(t);
  for(const name of paths){const path='/v1/admin/'+name;assert.equal((await s.request(path,{token:''})).status,401);assert.equal((await s.request(path,{tenant:'b'})).status,403);}
  await s.db.query("UPDATE tenants SET role='user' WHERE id='a'");
  for(const name of paths)assert.equal((await s.request('/v1/admin/'+name)).status,403);
});
test('平台订单分页、筛选与正式金额统计，支付凭据保持私有',async t=>{
  const s=await administrator(t,{configured:true});
  s.env.CDN_AUTH_KEY='0123456789abcdef0123456789abcdef';
  await s.db.query("UPDATE home_settings SET profile=jsonb_set(profile,'{logo}',to_jsonb($1::text)) WHERE tenant_id='b'", ['https://media.example.com/yingji/published/b/avatar.jpg']);
  await s.db.query(`INSERT INTO virtual_payment_orders
    (id,tenant_id,request_key,openid,product_id,product,price_fen,sale_price_fen,quantity,environment,action,status,created_at)
    SELECT lpad(n::text,32,'0'),'b','order-'||n,'private-openid','membership','{"name":"初级会员"}'::jsonb,
      19900,19900,2,CASE WHEN n=1 THEN 1 ELSE 0 END,'membership',CASE WHEN n=3 THEN 'pending' ELSE 'delivered' END,n
    FROM generate_series(1,24) n`);
  const response=await s.request('/v1/admin/payments');assert.equal(response.status,200,await response.clone().text());
  const first=await response.json();assert.equal(first.total,24);assert.equal(first.items.length,20);assert.equal(first.summary.paidFen,22*19900*2);
  assert.equal(first.items[0].id,'24'.padStart(32,'0'));assert(!JSON.stringify(first).includes('private-openid'));
  assert(first.items[0].avatarUrl.startsWith('https://media.example.com/yingji/published/b/avatar.jpg?sign='));
  assert.equal((await(await s.request('/v1/admin/payments?page=2')).json()).items.length,4);
  assert.equal((await(await s.request('/v1/admin/payments?status=pending')).json()).total,1);
  assert.equal((await(await s.request('/v1/admin/payments?keyword=missing')).json()).total,0);
  assert.equal((await s.request('/v1/admin/payments?page=0')).status,400);assert.equal((await s.request('/v1/admin/payments?status=unknown')).status,400);
});
test('拉新展示双方和邀请人奖励，多次付费不会重复计数',async t=>{
  const s=await administrator(t,{configured:true});
  s.env.CDN_AUTH_KEY='0123456789abcdef0123456789abcdef';
  await s.db.query("UPDATE home_settings SET profile=profile||jsonb_build_object('name','昵称-'||tenant_id,'logo','https://media.example.com/yingji/published/'||tenant_id||'/avatar.jpg')");
  await s.db.query("INSERT INTO referrals(invitee_id,inviter_id,created_at) VALUES('b','a',10)");
  await s.db.query("INSERT INTO referral_purchases(order_id,invitee_id,months,created_at) VALUES('first','b',12,11),('second','b',12,12)");
  await s.db.query(`INSERT INTO referral_rewards(id,tenant_id,invitee_id,kind,days,created_at,applied_at)
    VALUES('reward1','a','b','registration',3,10,11),('reward2','a','b','purchase',30,12,0),('welcome','b','b','welcome',3,10,11)`);
  const response=await s.request('/v1/admin/referrals');assert.equal(response.status,200,await response.clone().text());
  const value=await response.json();assert.equal(value.total,1);assert.equal(value.summary.inviterCount,1);assert.equal(value.summary.purchasedCount,1);
  assert.equal(value.items[0].inviterName,'昵称-a');assert.equal(value.items[0].inviteeName,'昵称-b');
  for (const [key,id] of [['inviterAvatarUrl','a'],['inviteeAvatarUrl','b']])
    assert(value.items[0][key].startsWith('https://media.example.com/yingji/published/'+id+'/avatar.jpg?sign='));
  assert.equal(value.items[0].purchaseCount,2);assert.equal(value.items[0].appliedDays,3);assert.equal(value.items[0].pendingDays,30);
  assert.equal((await(await s.request('/v1/admin/referrals?keyword=b')).json()).total,1);
  assert.equal((await(await s.request('/v1/admin/referrals?keyword=%27%20OR%20true--')).json()).total,0);
});
test('反馈跨账号查询、筛选及安全图片签名，隐藏诊断秘密和伪造路径',async t=>{
  const s=await administrator(t,{configured:true});
  await s.db.query(`INSERT INTO feedbacks(id,tenant_id,request_key,fingerprint,content,status,images,diagnostics,created_at,updated_at)
    VALUES('feedback1','b','feedback1','hash','上传失败','submitted',$1::jsonb,
      '{"appVersion":"1.0.3","page":"/pages/home/index","secret":"private-diagnostic"}'::jsonb,10,10)`,
    [JSON.stringify([{id:'first',objectKey:'yingji/published/_feedback/b/image.png'},{id:'old',objectKey:'yingji/published/b/feedback/legacy.png'},{id:'bad',objectKey:'yingji/published/_feedback/b/../a/foreign.png'}])]);
  const response=await s.request('/v1/admin/feedback');assert.equal(response.status,200,await response.clone().text());
  const value=await response.json();assert.equal(value.total,1);assert.equal(value.summary.submittedCount,1);assert.equal(value.items[0].imageUrls.length,2);
  assert(value.items[0].imageUrls[0].includes('q-signature='));assert(!JSON.stringify(value).includes('private-diagnostic'));assert(!JSON.stringify(value).includes('test-secret'));
  assert.equal((await(await s.request('/v1/admin/feedback?status=resolved')).json()).total,0);
  assert.equal((await(await s.request('/v1/admin/feedback?keyword=上传')).json()).total,1);
});
test('CDN分页与有效期过滤，每次刷新直接向腾讯云查询',async t=>{
  const s=await administrator(t);const stamp=Math.floor(Date.now()/1000);
  const date=offset=>new Date((stamp+offset)*1000+8*3600*1000).toISOString().slice(0,19).replace('T',' ');
  let calls=0;
  Object.assign(s.env,{CLOUD_SECRET_ID:'private-id',CLOUD_SECRET_KEY:'private-key',CLOUD_FETCH:async(url,options)=>{
    calls++;assert.equal(String(url),'https://cdn.tencentcloudapi.com');assert.equal(options.headers['x-tc-action'],'DescribeTrafficPackages');
    assert(options.headers.authorization.includes('TC3-HMAC-SHA256'));const {Offset}=JSON.parse(options.body);
    return Response.json({Response:{TotalCount:2,TrafficPackages:[{Id:Offset+1,Type:'日常流量包',Bytes:1000,BytesUsed:100,Status:'enabled',Area:'mainland',EnableTime:date(-3600),ExpireTime:date(Offset?-60:3600)}]}});
  }});
  const response=await s.request('/v1/admin/resources/cdn');assert.equal(response.status,200,await response.clone().text());
  const value=await response.json();assert.equal(value.items.length,2);assert.equal(value.remainingBytes,900);assert.equal(calls,2);
  await s.request('/v1/admin/resources/cdn');assert.equal(calls,4);assert(!JSON.stringify(value).includes('private-'));
});
test('COS实时分页统计包含备份，账本单列且刷新不复用旧用量',async t=>{
  const s=await administrator(t,{configured:true});let calls=0;
  const backup=68*1024**3, published=60*1024**2;
  await s.db.query("UPDATE tenants SET used_bytes=25000000,reserved_bytes=1000");
  const object=(key,size)=>`<Contents><Key>${encodeURIComponent(key)}</Key><Size>${size}</Size></Contents>`;
  s.env.COS_FETCH=async(input,options)=>{
    const url=new URL(input);calls++;
    assert.equal(url.hostname,'yingji-test-1234567890.cos.ap-shanghai.myqcloud.com');
    assert.equal(url.searchParams.get('max-keys'),'1000');assert.equal(url.searchParams.get('encoding-type'),'url');
    assert(options.headers.authorization.includes('q-sign-algorithm=sha1'));
    const marker=url.searchParams.get('marker');
    return new Response(marker
      ? `<ListBucketResult>${object('yingji/published/相册 & 照片.jpg',published)}${object('yingji/staging/file',30)}${object('system/other',10)}<IsTruncated>false</IsTruncated></ListBucketResult>`
      : `<ListBucketResult>${object('yingji/backups/数据 & WAL',backup)}<IsTruncated>true</IsTruncated><NextMarker>${encodeURIComponent('yingji/backups/数据 & WAL')}</NextMarker></ListBucketResult>`);
  };
  const response=await s.request('/v1/admin/resources/cos');assert.equal(response.status,200,await response.clone().text());
  const cos=await response.json();assert.equal(cos.status,'available');assert.equal(cos.remainingBytes,null);
  assert.equal(cos.storage.usedBytes,backup+published+40);assert.equal(cos.storage.objectCount,4);
  assert.equal(cos.storage.breakdown.find(row=>row.name==='数据库备份').usedBytes,backup);
  assert.equal(cos.storage.breakdown.find(row=>row.name==='已发布文件').usedBytes,published);
  assert.equal(cos.usage.usedBytes,50000000);assert.equal(cos.usage.reservedBytes,2000);
  assert(cos.checkedAt>=cos.startedAt);assert.equal(calls,2);
  await s.request('/v1/admin/resources/cos');assert.equal(calls,4);
  assert(!JSON.stringify(cos).includes('test-secret'));
});
test('COS权限错误、无效大小及分页失败不返回零用量或不完整合计',async t=>{
  const s=await administrator(t,{configured:true});
  for(const [body,status] of [
    ['<Error><Message>private-key</Message></Error>',403],
    ['<ListBucketResult><Contents><Key>file</Key><Size>invalid</Size></Contents><IsTruncated>false</IsTruncated></ListBucketResult>',200],
    ['<ListBucketResult><IsTruncated>true</IsTruncated></ListBucketResult>',200],
    ['<ListBucketResult><IsTruncated>true</IsTruncated><NextMarker>same</NextMarker></ListBucketResult>',200],
  ]) {
    s.env.COS_FETCH=async()=>new Response(body,{status});
    const response=await s.request('/v1/admin/resources/cos');assert.equal(response.status,502);
    const text=await response.text();assert(!text.includes('private-key'));assert(!text.includes('usedBytes'));
  }
  s.env.COS_FETCH=async()=>new Response('<ListBucketResult><IsTruncated>false</IsTruncated></ListBucketResult>');
  const empty=await(await s.request('/v1/admin/resources/cos')).json();assert.equal(empty.storage.usedBytes,0);assert.equal(empty.storage.objectCount,0);
});
test('云查询失败返回可重试的安全错误',async t=>{
  const s=await administrator(t);Object.assign(s.env,{CLOUD_SECRET_ID:'private-id',CLOUD_SECRET_KEY:'private-key',CLOUD_FETCH:async()=>Response.json({Response:{Error:{Message:'private-key'}}})});
  const response=await s.request('/v1/admin/resources/cdn');assert.equal(response.status,502);assert(!(await response.text()).includes('private-key'));
});
