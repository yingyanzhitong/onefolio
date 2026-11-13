import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {nativeContext,nativeHome} from './native-context.mjs';
import {failureTrigger} from './native-model.mjs';
import {loadPortfolio} from '../.tmp/node/portfolio-store.mjs';
import {paymentQuote,checkPaymentOrder,reconcilePayments} from '../.tmp/node/virtual-payments.mjs';
import {applyPaymentEntitlements} from '../.tmp/node/payment-entitlements.mjs';
const G=1024**3;
const hmac=(key,value)=>createHmac('sha256',key).update(value).digest('hex');

async function setup(t,{active=true}={}) {
 const expiry=new Date();expiry.setUTCFullYear(expiry.getUTCFullYear()+1);
 const s=await nativeContext({configured:true,plan:'basic',quota:20*G,poolMax:4,home:id=>({...nativeHome(id),memberStatus:active?1:0,membershipExpiresAt:active?expiry.toISOString():undefined})});
 t.after(()=>s.dispose());
 Object.assign(s.env,{WECHAT_APP_ID:'wx-payment-test',WECHAT_APP_SECRET:'test-app-secret',WECHAT_VIRTUAL_OFFER_ID:'test-offer',WECHAT_VIRTUAL_APP_KEY:'test-only-payment-key',WECHAT_VIRTUAL_ENV:'0'});
 await s.db.query("UPDATE tenants SET wechat_app_id='wx-payment-test',wechat_open_id='payment-openid-'||id");
 const remote=new Map(), calls=[];
 s.env.WECHAT_FETCH=async(url,options)=>{
  const address=new URL(url),body=options.body?JSON.parse(options.body):{};
  if(address.pathname==='/cgi-bin/stable_token')return Response.json({access_token:'test-token',expires_in:7200});
  if(address.pathname==='/sns/jscode2session')return Response.json({openid:address.searchParams.get('js_code')==='wrong-user'?'other-openid':'payment-openid-a',session_key:'test-payment-session-key'});
  assert.equal(address.searchParams.get('pay_sig'),hmac(s.env.WECHAT_VIRTUAL_APP_KEY,address.pathname+'&'+options.body));
  calls.push({path:address.pathname,body});
  if(address.pathname==='/xpay/query_order'){
   const row=await s.db.prepare('SELECT * FROM virtual_payment_orders WHERE id=?').bind(body.order_id).first();
   const override=remote.get(body.order_id)||{};
   return Response.json({errcode:0,order:{order_id:body.order_id,env_type:1,order_type:0,status:2,order_fee:row.sale_price_fen*row.quantity,biz_meta:row.id,wx_order_id:'wx-'+row.id,paid_time:Math.floor(Date.now()/1000),...override}});
  }
  if(address.pathname==='/xpay/notify_provide_goods')return Response.json({errcode:0});
  throw Error('Unexpected provider request');
 };
 async function create(productId,extra={}){
  const quote=paymentQuote(s.env,await loadPortfolio(s.db,'a'),productId);
  return s.request('/v1/me/payment-orders',{method:'POST',data:{productId,expectedTotalFen:quote.totalFen,requestKey:randomUUID(),code:'payment-code',...extra}});
 }
 return {...s,remote,calls,create};
}

test('七款商品ID、价格和扩容剩余自然月数量与已配置目录一致',async t=>{
 const s=await setup(t,{active:false});
 for(const[id,price,space]of[['vip_air_12m',19900,20],['vip_pro_12m',32900,40],['vip_max_12m',49900,60]]){
  const quote=paymentQuote(s.env,await loadPortfolio(s.db,'a'),id);assert.equal(quote.totalFen,price);assert.equal(quote.product.spaceGiB,space);assert.equal(quote.product.months,12);
 }
 assert.throws(()=>paymentQuote(s.env,{plan:'basic',home_json:'{"memberStatus":0}'},'storage_20g_1m'));
});

test('下单使用新商品ID、双重签名和服务端价格，密钥与session_key不返回',async t=>{
 const s=await setup(t,{active:false});const response=await s.create('vip_air_12m');assert.equal(response.status,201,await response.clone().text());
 const result=await response.json(),data=JSON.parse(result.payment.signData);
 assert.equal(data.productId,'vip_air_12m');assert.equal(data.goodsPrice,19900);assert.equal(data.buyQuantity,1);assert.equal(data.env,0);
 assert.equal(result.payment.paySig,hmac(s.env.WECHAT_VIRTUAL_APP_KEY,'requestVirtualPayment&'+result.payment.signData));
 assert.equal(result.payment.signature,hmac('test-payment-session-key',result.payment.signData));
 assert(!JSON.stringify(result).includes(s.env.WECHAT_VIRTUAL_APP_KEY));assert(!JSON.stringify(result).includes('test-payment-session-key'));
 assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,20*G);
});

test('篡改金额、跨微信身份、未登录和商品ID无效均不能创建支付单',async t=>{
 const s=await setup(t,{active:false});
 assert.equal((await s.create('vip_air_12m',{expectedTotalFen:1})).status,409);
 assert.equal((await s.create('vip_air_12m',{code:'wrong-user'})).status,403);
 assert.equal((await s.request('/v1/me/payment-orders',{method:'POST',token:'',data:{}})).status,401);
 assert.equal((await s.request('/v1/me/payment-quote?productId=unknown')).status,400);
 assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM virtual_payment_orders').first()).n,0);
});

test('请求重试返回同一订单，其他容量不可复用请求编号',async t=>{
 const s=await setup(t);const requestKey=randomUUID();
 const first=await(await s.create('storage_20g_1m',{requestKey})).json();
 const second=await(await s.create('storage_20g_1m',{requestKey})).json();assert.equal(first.order.id,second.order.id);
 assert.equal((await s.create('storage_50g_1m',{requestKey})).status,400);
});

test('未支付和金额不匹配不发货，其他账号无法查单',async t=>{
 const s=await setup(t);const {order}=await(await s.create('storage_20g_1m')).json();
 s.remote.set(order.id,{status:1});assert.equal((await checkPaymentOrder(s.env,'a',order.id)).status,'pending');
 assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,20*G);
 s.remote.set(order.id,{order_fee:1});await assert.rejects(checkPaymentOrder(s.env,'a',order.id));
 assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,20*G);
 await assert.rejects(checkPaymentOrder(s.env,'b',order.id),error=>error.status===404);
});

test('已支付订单并发查单只发放一次扩容，数量为剩余月份且会员到期日保持一致',async t=>{
 const s=await setup(t);const before=await loadPortfolio(s.db,'a'),expiry=JSON.parse(before.home_json).membershipExpiresAt;
 const {order,payment}=await(await s.create('storage_20g_1m')).json();assert.equal(order.totalFen,7200);assert.equal(JSON.parse(payment.signData).buyQuantity,12);
 const results=await Promise.all(Array.from({length:6},()=>checkPaymentOrder(s.env,'a',order.id)));assert(results.every(item=>item.status==='delivered'));
 const after=await loadPortfolio(s.db,'a');assert.equal(after.quota_bytes,40*G);assert.equal(Date.parse(JSON.parse(after.home_json).membershipExpiresAt),Date.parse(expiry));
 assert.equal((await s.db.prepare('SELECT expires_at FROM virtual_payment_orders WHERE id=?').bind(order.id).first()).expires_at,Math.floor(Date.parse(expiry)/1000));
});

test('新购会员从支付成功起增加12个自然月，同档续费从原到期日顺延12个月',async t=>{
 const s=await setup(t,{active:false});const {order}=await(await s.create('vip_air_12m')).json();
 const paid=await checkPaymentOrder(s.env,'a',order.id);let account=await loadPortfolio(s.db,'a');assert.equal(JSON.parse(account.home_json).memberStatus,1);
 const firstExpiry=Date.parse(JSON.parse(account.home_json).membershipExpiresAt);const expected=new Date(paid.paidAt*1000);expected.setUTCFullYear(expected.getUTCFullYear()+1);assert.equal(firstExpiry,expected.getTime());
 const renewal=await(await s.create('vip_air_12m')).json();await checkPaymentOrder(s.env,'a',renewal.order.id);
 account=await loadPortfolio(s.db,'a');const second=new Date(firstExpiry);second.setUTCFullYear(second.getUTCFullYear()+1);assert.equal(Date.parse(JSON.parse(account.home_json).membershipExpiresAt),second.getTime());
});

test('会员升级按剩余自然月差价支付，保留原到期日并提升等级和容量',async t=>{
 const s=await setup(t);const before=await loadPortfolio(s.db,'a'),expiry=Date.parse(JSON.parse(before.home_json).membershipExpiresAt);
 const response=await s.create('vip_pro_12m');assert.equal(response.status,201,await response.clone().text());const {order,payment}=await response.json(),data=JSON.parse(payment.signData);
 assert.equal(data.goodsPrice,32900);assert.equal(data.activitySellingPrice,13000);assert.equal(order.totalFen,13000);
 await checkPaymentOrder(s.env,'a',order.id);const after=await loadPortfolio(s.db,'a');assert.equal(after.plan,'advanced');assert.equal(after.quota_bytes,40*G);assert.equal(Date.parse(JSON.parse(after.home_json).membershipExpiresAt),expiry);
});

test('iOS已付款发货中状态3立即发放权益并确认发货，重复查询不重复升级',async t=>{
 const s=await setup(t);
 const before=await loadPortfolio(s.db,'a'),expiry=Date.parse(JSON.parse(before.home_json).membershipExpiresAt);
 const {order}=await(await s.create('vip_pro_12m')).json();
 // 模拟测试活动结束前已落库的一元订单，历史订单仍按落单金额查单。
 await s.db.query('UPDATE virtual_payment_orders SET sale_price_fen=100,quantity=1 WHERE id=$1',[order.id]);
 s.remote.set(order.id,{status:3,order_type:7,order_fee:99});
 await assert.rejects(checkPaymentOrder(s.env,'a',order.id));
 assert.equal((await loadPortfolio(s.db,'a')).plan,'basic');
 s.remote.set(order.id,{status:3,order_type:7,order_fee:100,paid_fee:100,biz_meta:JSON.stringify({attach:order.id})});
 assert.equal((await checkPaymentOrder(s.env,'a',order.id)).status,'delivered');
 const after=await loadPortfolio(s.db,'a');assert.equal(after.plan,'advanced');assert.equal(after.quota_bytes,40*G);
 assert.equal(Date.parse(JSON.parse(after.home_json).membershipExpiresAt),expiry);
 assert.equal(s.calls.filter(item=>item.path==='/xpay/notify_provide_goods').length,1);
 await checkPaymentOrder(s.env,'a',order.id);
 assert.equal(s.calls.filter(item=>item.path==='/xpay/notify_provide_goods').length,1);
 assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,40*G);
});

test('已退款支付单撤回对应扩容，重复确认不重复扣减',async t=>{
 const s=await setup(t);const {order}=await(await s.create('storage_20g_1m')).json();await checkPaymentOrder(s.env,'a',order.id);
 s.remote.set(order.id,{status:5});await checkPaymentOrder(s.env,'a',order.id);assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,40*G);
 s.remote.set(order.id,{status:8});assert.equal((await checkPaymentOrder(s.env,'a',order.id)).status,'refunded');assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,20*G);
 await checkPaymentOrder(s.env,'a',order.id);assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,20*G);
});

test('扩容到期释放额度，已上传的超额文件保留并阻止继续预占',async t=>{
 const s=await setup(t);const {order}=await(await s.create('storage_20g_1m')).json();await checkPaymentOrder(s.env,'a',order.id);
 await s.db.query("UPDATE tenants SET used_bytes=$1 WHERE id='a'",[30*G]);
 await s.db.query('UPDATE virtual_payment_orders SET expires_at=$2 WHERE id=$1',[order.id,Math.floor(Date.now()/1000)-1]);
 const info=await(await s.request('/v1/me/storage')).json();assert.equal(info.quota.totalBytes,20*G);assert.equal(info.quota.usedBytes,30*G);assert.equal(info.quota.availableBytes,0);
 const upload=await s.request('/v1/me/uploads',{method:'POST',data:{name:'extra.jpg',mime:'image/jpeg',size:100,requestKey:randomUUID()}});assert(upload.status>=400);
 const row=await s.db.prepare("SELECT quota_bytes,payment_quota_limit,used_bytes FROM tenants WHERE id='a'").first();assert.equal(row.used_bytes,30*G);assert.equal(row.payment_quota_limit,20*G);
});

test('管理员重新分配权益作为当前基线，随后读取不会恢复先前付费配置',async t=>{
 const s=await setup(t);const {order}=await(await s.create('storage_20g_1m')).json();await checkPaymentOrder(s.env,'a',order.id);
 await s.db.query("UPDATE tenants SET quota_bytes=$1 WHERE id='a'",[80*G]);
 await s.db.transaction(db=>applyPaymentEntitlements(db,'a'));
 assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,80*G);
 await s.db.transaction(db=>applyPaymentEntitlements(db,'a'));assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,80*G);
});

test('权益更新失败时订单与额度整体回滚，重试可以完成发货',async t=>{
 const s=await setup(t);const {order}=await(await s.create('storage_20g_1m')).json();
 await failureTrigger(s.db,'reject_payment_grant','tenants','UPDATE','TEST_PAYMENT_ROLLBACK','NEW.payment_quota_limit IS NOT NULL');
 await assert.rejects(checkPaymentOrder(s.env,'a',order.id));
 assert.equal((await s.db.prepare('SELECT status FROM virtual_payment_orders WHERE id=?').bind(order.id).first()).status,'pending');
 assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,20*G);
 await s.owner.query('DROP TRIGGER reject_payment_grant ON tenants');
 await checkPaymentOrder(s.env,'a',order.id);assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,40*G);
});

test('发货回执失败保留已发权益，后续查单补发回执且不增加第二次容量',async t=>{
 const s=await setup(t);const {order}=await(await s.create('storage_20g_1m')).json();
 const provider=s.env.WECHAT_FETCH;let fail=true;
 s.env.WECHAT_FETCH=(url,options)=>new URL(url).pathname==='/xpay/notify_provide_goods'&&fail?Promise.resolve(Response.json({errcode:-1})):provider(url,options);
 await assert.rejects(checkPaymentOrder(s.env,'a',order.id));assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,40*G);
 fail=false;await s.db.query('UPDATE virtual_payment_orders SET checked_at=0 WHERE id=$1',[order.id]);
 await reconcilePayments(s.env);assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,40*G);
 assert((await s.db.prepare('SELECT provider_notified_at FROM virtual_payment_orders WHERE id=?').bind(order.id).first()).provider_notified_at>0);
});

test('首次购买会员全额退款后回到未开通状态，会员到期保留最后购买的等级名称',async t=>{
 const s=await setup(t,{active:false});const {order}=await(await s.create('vip_max_12m')).json();
 const paid=await checkPaymentOrder(s.env,'a',order.id);
 await s.db.transaction(db=>applyPaymentEntitlements(db,'a',paid.expiresAt+1));
 let account=await loadPortfolio(s.db,'a');assert.equal(account.plan,'professional');assert.equal(JSON.parse(account.home_json).memberStatus,5);
 s.remote.set(order.id,{status:8});await checkPaymentOrder(s.env,'a',order.id);
 account=await loadPortfolio(s.db,'a');assert.equal(account.plan,'basic');assert.equal(JSON.parse(account.home_json).memberStatus,0);
});

test('历史会员到期时间包含毫秒时，同档续费仍按原到期日增加12个自然月',async t=>{
 const s=await setup(t);const before=await loadPortfolio(s.db,'a'),expiry=Date.parse(JSON.parse(before.home_json).membershipExpiresAt);
 const {order}=await(await s.create('vip_air_12m')).json();await checkPaymentOrder(s.env,'a',order.id);
 const expected=new Date(Math.floor(expiry/1000)*1000);expected.setUTCFullYear(expected.getUTCFullYear()+1);
 assert.equal(Date.parse(JSON.parse((await loadPortfolio(s.db,'a')).home_json).membershipExpiresAt),expected.getTime());
});

test('客户端退出后后台查单仍可补发已支付订单，重复运行不重复扩容',async t=>{
 const s=await setup(t);const {order}=await(await s.create('storage_20g_1m')).json();
 await reconcilePayments(s.env);
 assert.equal((await s.db.prepare('SELECT status FROM virtual_payment_orders WHERE id=?').bind(order.id).first()).status,'delivered');
 assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,40*G);
 await reconcilePayments(s.env);assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,40*G);
});

test('微信查单透传信息为空时仍通过归属、环境、单号和金额核验发放已支付权益',async t=>{
 const s=await setup(t);const {order}=await(await s.create('storage_20g_1m')).json();s.remote.set(order.id,{biz_meta:''});
 await checkPaymentOrder(s.env,'a',order.id);assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,40*G);
});

test('到账前会员已到期的升级和扩容保留订单待核查，不确认无有效期的权益已发货',async t=>{
 const s=await setup(t);
 for(const product of ['vip_pro_12m','storage_20g_1m']){
  const {order}=await(await s.create(product)).json();await s.db.query('UPDATE virtual_payment_orders SET expires_at=$2 WHERE id=$1',[order.id,Math.floor(Date.now()/1000)-1]);
  await assert.rejects(checkPaymentOrder(s.env,'a',order.id),error=>error.code==='PAYMENT_ENTITLEMENT_EXPIRED');
  assert.equal((await s.db.prepare('SELECT status FROM virtual_payment_orders WHERE id=?').bind(order.id).first()).status,'pending');
 }
 assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,20*G);
});

test('服务端首次查询时订单已退款，结束待确认状态并保留原有权益',async t=>{
 const s=await setup(t);const {order}=await(await s.create('storage_20g_1m')).json();s.remote.set(order.id,{status:8});
 assert.equal((await checkPaymentOrder(s.env,'a',order.id)).status,'refunded');assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,20*G);
});


test('撤销测试优惠后，管理员与普通账号均恢复正常报价，旧配置与客户端传参不能启用1元价',async t=>{
 const s=await setup(t);await s.db.query("UPDATE tenants SET role='admin' WHERE id='a'");
 const account=await loadPortfolio(s.db,'a');
 s.env.WECHAT_VIRTUAL_TEST_TENANTS='a'; // 旧部署配置即使残留也不能改变报价。
 assert.equal(paymentQuote(s.env,account,'vip_pro_12m').totalFen,13000);
 assert.equal(paymentQuote(s.env,account,'storage_20g_1m').totalFen,7200);
 assert.equal(paymentQuote(s.env,account,'vip_max_12m').totalFen,30000);
 assert.equal(paymentQuote(s.env,account,'storage_50g_1m').totalFen,16800);
 assert.equal(paymentQuote(s.env,await loadPortfolio(s.db,'b'),'storage_20g_1m').totalFen,7200);
 const storage=await(await s.request('/v1/me/storage')).json();
 const offer=storage.paymentProducts.find(item=>item.productId==='storage_20g_1m');
 assert.equal(offer.totalFen,7200);assert.equal(offer.monthlyPrice,6);assert(!('testPrice' in offer));
 assert.equal((await s.create('storage_20g_1m',{testPrice:true})).status,400);
 assert.equal((await s.create('vip_pro_12m',{expectedTotalFen:100})).status,409);
});

test('历史1元新购高级会员仍按落单金额核验，保留40G和12个月权益',async t=>{
 const s=await setup(t,{active:false});
 const {order}=await(await s.create('vip_pro_12m')).json();
 assert.equal(order.totalFen,32900);
 await s.db.query('UPDATE virtual_payment_orders SET sale_price_fen=100,quantity=1 WHERE id=$1',[order.id]);
 s.remote.set(order.id,{order_fee:100});
 const paid=await checkPaymentOrder(s.env,'a',order.id),account=await loadPortfolio(s.db,'a');
 assert.equal(account.plan,'advanced');assert.equal(account.quota_bytes,40*G);
 const expected=new Date(paid.paidAt*1000);expected.setUTCFullYear(expected.getUTCFullYear()+1);
 assert.equal(Date.parse(JSON.parse(account.home_json).membershipExpiresAt),expected.getTime());
});

test('历史1元升级和扩容订单沿用原到期日，新扩容报价恢复按剩余月份计算',async t=>{
 const s=await setup(t);
 const before=await loadPortfolio(s.db,'a'),expiry=Math.floor(Date.parse(JSON.parse(before.home_json).membershipExpiresAt)/1000);
 const upgrade=await(await s.create('vip_pro_12m')).json();assert.equal(upgrade.order.totalFen,13000);
 await s.db.query('UPDATE virtual_payment_orders SET sale_price_fen=100,quantity=1 WHERE id=$1',[upgrade.order.id]);
 await checkPaymentOrder(s.env,'a',upgrade.order.id);
 const {order}=await(await s.create('storage_20g_1m')).json();assert.equal(order.totalFen,7200);
 assert.equal(order.expiresAt,expiry);
 await s.db.query('UPDATE virtual_payment_orders SET sale_price_fen=100,quantity=1 WHERE id=$1',[order.id]);
 s.remote.set(order.id,{order_fee:99});await assert.rejects(checkPaymentOrder(s.env,'a',order.id));
 s.remote.set(order.id,{order_fee:100});await checkPaymentOrder(s.env,'a',order.id);
 const after=await loadPortfolio(s.db,'a');assert.equal(after.plan,'advanced');assert.equal(after.quota_bytes,60*G);
 assert.equal(Math.floor(Date.parse(JSON.parse(after.home_json).membershipExpiresAt)/1000),expiry);
 assert.equal(paymentQuote(s.env,after,'storage_20g_1m').totalFen,7200);
 s.remote.set(order.id,{status:8});await checkPaymentOrder(s.env,'a',order.id);
 assert.equal((await loadPortfolio(s.db,'a')).quota_bytes,40*G);
});
