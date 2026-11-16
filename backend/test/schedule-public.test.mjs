import test from "node:test";
import assert from "node:assert/strict";
import {nativeContext, nativeHome} from "./native-context.mjs";
import {seedDesktop} from "./native-model.mjs";

const configured = Boolean(process.env.PG_TEST_CONFIG);
const fixture = {
  customerName:"私密客户", phone:"13800001111", company:"私密公司", servicePlace:"私密地点",
  startTime:"2026-11-24 08:35:00", isPending:0, amount:1288.5, paidAmount:288.5, isSettle:0,
  remark:"私密备注", remarkPic:"", typeId:"", servicePackageId:"", status:"reserved", timeSlot:"morning",
  contacts:[{role:"助理", name:"私密联系人", phone:"13900002222"}], reservedDays:7,
};
async function setup(t) {
  const context = await nativeContext();
  t.after(() => context.dispose());
  async function call(path, method = "GET", data, token, expected = 200) {
    const response = await context.request(path, {method, data, token:token === undefined ? context.tokens.a : token});
    assert.equal(response.status, expected, await response.clone().text());
    return response.json();
  }
  return {...context, call};
}

test("公开档期默认关闭，开关持久化且公开响应仅含日期、时段和状态", {skip:!configured}, async t => {
  const s = await setup(t);
  assert.equal((await s.call("/v1/me/schedules/settings")).isPublic, 0);
  assert.equal((await s.call("/v1/public/homes/a", "GET", undefined, "")).scheduleVisible, false);
  await s.call("/v1/public/homes/a/schedules", "GET", undefined, "", 404);
  await s.call("/v1/me/schedules", "POST", fixture);
  await s.call("/v1/me/schedules", "POST", {...fixture, isPending:1, startTime:""});
  await s.call("/v1/me/schedules/settings", "PATCH", {isPublic:1});
  assert.equal((await s.call("/v1/me/schedules/settings")).isPublic, 1);
  assert.equal((await s.call("/v1/public/homes/a", "GET", undefined, "")).scheduleVisible, true);
  const agenda = await s.call("/v1/public/homes/a/schedules", "GET", undefined, "");
  assert.deepEqual(Object.keys(agenda).sort(), ["items", "name"]);
  assert.deepEqual(agenda.items, [{startTime:"2026-11-24 08:35:00", status:"reserved", timeSlot:"morning"}]);
  for (const secret of ["私密", "13800001111", "13900002222", "1288.5", "288.5"]) assert.equal(JSON.stringify(agenda).includes(secret), false);
  await s.call("/v1/me/schedules/settings", "PATCH", {dailySingleQuantity:8});
  assert.equal((await s.call("/v1/me/schedules/settings")).isPublic, 1);
  for (const invalid of [true, "1", 2, null]) await s.call("/v1/me/schedules/settings", "PATCH", {isPublic:invalid}, undefined, 400);
  assert.equal((await s.call("/v1/me/schedules/settings")).isPublic, 1);
  assert.equal((await s.call("/v1/me/schedules/settings", "GET", undefined, s.tokens.b)).isPublic, 0);
  await s.call("/v1/me/schedules/settings", "PATCH", {isPublic:0});
  assert.equal((await s.call("/v1/public/homes/a", "GET", undefined, "")).scheduleVisible, false);
  await s.call("/v1/public/homes/a/schedules", "GET", undefined, "", 404);
});

test("公开档期沿用主页发布状态、访客登录和黑名单限制", {skip:!configured}, async t => {
  const s = await setup(t);
  await s.call("/v1/me/schedules/settings", "PATCH", {isPublic:1});
  await s.call("/v1/me/visitor-settings", "PATCH", {loginRequired:true});
  await s.call("/v1/public/homes/a/schedules", "GET", undefined, "", 403);
  await s.call("/v1/public/homes/a/schedules", "GET", undefined, s.tokens.b);
  await s.db.prepare("INSERT INTO visitor_blocks(tenant_id,actor_id,created_at) VALUES(?,?,?)").bind("a", "b", 1).run();
  await s.call("/v1/public/homes/a/schedules", "GET", undefined, s.tokens.b, 403);
  await s.call("/v1/me/home", "PATCH", {published:false});
  await s.call("/v1/public/homes/a/schedules", "GET", undefined, s.tokens.a, 404);
});

test("到期会员保留历史预约配置时仍可独立关闭公开档期", {skip:!configured}, async t => {
  const s = await nativeContext({home:id => ({...nativeHome(id), membershipExpiresAt:"2000-01-01T00:00:00Z"})});
  t.after(() => s.dispose());
  await seedDesktop(s.db, "a", "$settings", "1", {schedule:{onlineBooking:1,isPublic:1}});
  const response = await s.request("/v1/me/schedules/settings", {method:"PATCH", data:{isPublic:0}});
  assert.equal(response.status, 200, await response.clone().text());
  const settings = await response.json();
  assert.equal(settings.isPublic, 0);assert.equal(settings.onlineBooking, 1);
  assert.equal((await s.request("/v1/public/homes/a/schedules", {token:""})).status, 404);
});
