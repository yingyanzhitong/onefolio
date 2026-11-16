import test from 'node:test';
import assert from 'node:assert/strict';
import {membershipPaymentCode, createPaymentOrder, paymentQuote} from '../.tmp/node/virtual-payments.mjs';
import {createMembershipCodeService} from '../.tmp/node/home-code.mjs';

const expiry = new Date();
expiry.setUTCFullYear(expiry.getUTCFullYear() + 1);
const tenant = {id: 'desktop-member', plan: 'advanced', home_json: JSON.stringify({memberStatus: 2, membershipExpiresAt: expiry.toISOString()})};
const env = {WECHAT_APP_ID: 'wx-code-test', WECHAT_APP_SECRET: 'test-secret', WECHAT_VIRTUAL_OFFER_ID: 'test-offer', WECHAT_VIRTUAL_APP_KEY: 'test-key'};

test('高级版升级专业版复用服务端报价，二维码绑定账号和对应小程序结算页', async () => {
  const requests = [];
  const codeService = createMembershipCodeService(async (url, options) => {
    const path = new URL(url).pathname, body = JSON.parse(options.body);
    requests.push({path, body});
    if (path === '/cgi-bin/stable_token') return Response.json({access_token: 'test-token', expires_in: 7200});
    assert.equal(path, '/wxa/getwxacode');
    assert.equal(body.path, 'packages/membership/checkout?plan=2&home=desktop-member');
    return new Response(new Uint8Array([137,80,78,71,13,10,26,10]), {headers: {'content-type': 'image/png'}});
  });
  const quote = paymentQuote(env, tenant, 'vip_max_12m');
  assert.equal(quote.action, 'upgrade');
  assert.equal(quote.totalFen, 17000);
  const result = await membershipPaymentCode(env, tenant, 'vip_max_12m', quote.totalFen, codeService);
  assert.equal(result.homeId, tenant.id);
  assert.equal(result.quote.totalFen, 17000);
  assert.equal(result.quote.expiresAt, Math.floor(expiry.getTime() / 1000));
  assert.equal(result.baseline.plan, 'advanced');
  assert.equal(result.path, 'packages/membership/checkout?plan=2&home=desktop-member');
  assert.equal(result.contentType, 'image/png');
  assert.equal(requests.length, 2);
});

test('较低版本、篡改差价及非会员商品都无法生成支付码', async () => {
  let calls = 0;
  const codeService = async () => {calls++; throw new Error('不应生成二维码');};
  await assert.rejects(membershipPaymentCode(env, tenant, 'vip_air_12m', 19900, codeService), /低版本/);
  await assert.rejects(membershipPaymentCode(env, tenant, 'vip_max_12m', 49900, codeService), error => error.status === 409);
  await assert.rejects(membershipPaymentCode(env, tenant, 'storage_20g_1m', 7200, codeService), /会员套餐/);
  assert.equal(calls, 0);
});

test('支付尚未配置也提供真实差价，生成支付码返回明确错误', async () => {
  const unavailable = {...env, WECHAT_VIRTUAL_APP_KEY: undefined};
  assert.equal(paymentQuote(unavailable, tenant, 'vip_max_12m').totalFen, 17000);
  await assert.rejects(membershipPaymentCode(unavailable, tenant, 'vip_max_12m', 17000), error => error.code === 'PAYMENT_NOT_CONFIGURED');
});

test('手机账号与二维码账号不一致时在创建支付单之前拒绝', async () => {
  await assert.rejects(createPaymentOrder(env, tenant, {productId: 'vip_max_12m', expectedTotalFen: 17000,
    expectedHomeId: 'another-account', code: 'unused', requestKey: 'unused-request-key'}), error => error.code === 'PAYMENT_ACCOUNT_MISMATCH');
});
