import {nativeContext} from "./native-context.mjs";
import {seedHome,inspectTenant,seedDesktop,seedSecurity,failureTrigger,resetRates,rateCount} from "./native-model.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {hashPassword, verifyPassword} from "../src/password.ts";
import { readFile, readdir } from "node:fs/promises";
import { createHash, createHmac, randomBytes } from "node:crypto";

const hash = (s) => createHash("sha256").update(s).digest("hex");

test("PC扩容目录按原版返回四档月费，读取不改变容量且未配置支付不下单", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const before = await inspectTenant(s.db,"a",["plan","home_json","quota_bytes","used_bytes","reserved_bytes"]);
  const response = await s.request("/v1/desktop/servicePack/list", {method:"POST", data:{}});
  assert.equal(response.status, 200);
  const {data: packs} = await response.json();
  assert.deepEqual(packs.map(pack => [pack.size,pack.price,pack.type,pack.unit]), [[500,120,2,1],[100,25,2,1],[50,14,2,1],[20,6,2,1]]);
  assert.equal(new Set(packs.map(pack => pack.id)).size, 4);
  assert.equal((await s.request("/v1/desktop/servicePack/list", {method:"POST", data:{}, token:""})).status, 401);
  assert.deepEqual((await (await s.request("/v1/desktop/config/getSupportPayMethod")).json()).data, []);
  for (const pack of packs) {
    const payment = await s.request("/v1/desktop/pay/wxPcPay", {method:"POST", data:{sourceType:99,memberLevelPriceId:pack.id}});
    assert.equal(payment.status, 503);
  }
  assert.deepEqual(await inspectTenant(s.db,"a",["plan","home_json","quota_bytes","used_bytes","reserved_bytes"]), before);
});

test("PC会员套餐返回三档年费与完整权益，和账号资料接口分离", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const response = await s.request("/v1/desktop/member/homeV2", {method:"POST", data:{sourceType:3}});
  assert.equal(response.status, 200);
  const {data: plans} = await response.json();
  assert(Array.isArray(plans), "会员弹窗需要套餐数组，不能返回账号资料");
  assert.deepEqual(plans.map(plan => plan.name), ["初级版", "高级版", "专业版"]);
  assert.deepEqual(plans.map(plan => plan.htMemberLevelPriceInfos.map(price => [price.timeUnit, price.price])), [[[0,199]], [[0,329]], [[0,499]]]);
  for (const [index, plan] of plans.entries()) {
    assert(Object.values(plan.notesVo).includes(`存储空间：${[20,40,60][index]}G`));
    const rows = plan.classifyPermissions.flatMap(group => group.content);
    assert(rows.length > 10);
    assert(rows.some(row => row.name === "存储空间" && row.desc1 === `${[20,40,60][index]}G`));
    assert(!rows.some(row => ["专属小程序", "关联公众号", "二维码名片"].includes(row.name)));
    assert.deepEqual(plan.classifyPermissions.map(group => group.content.map(row => row.name)), plans[0].classifyPermissions.map(group => group.content.map(row => row.name)));
  }
  const profile = (await (await s.request("/v1/desktop/home/homeChild1")).json()).data;
  assert(!Array.isArray(profile)); assert(profile.memberInfo); assert.equal(profile.id, "a");
  assert.equal((await s.request("/v1/desktop/member/homeV2", {method:"POST", data:{}, token:""})).status, 401);
  for (const path of ["pay/wxPcPay", "pay/aliPcPay", "member/upgradeCountV2"])
    assert.equal((await s.request("/v1/desktop/" + path, {method:"POST", data:{memberLevelPriceId: plans[0].htMemberLevelPriceInfos[0].id}})).status, 503);
});

test("PC会员显示真实到期状态及中文等级，目录读取不修改会员或容量", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  for (const [plan, name] of [["basic","初级版"],["advanced","高级版"],["professional","专业版"],["team","团队版"]]) {
    const current = {...home("a"), memberStatus:1, membershipExpiresAt:"2000-01-01T00:00:00.000Z"};
    await seedHome(s.db,"a",JSON.stringify(current),{plan:plan});
    const before = await inspectTenant(s.db,"a",["plan","home_json","quota_bytes","used_bytes"]);
    const profile = (await (await s.request("/v1/desktop/home/homeChild1")).json()).data;
    assert.equal(profile.memberStatus, 5);
    assert.equal(profile.memberInfo.status, 0);
    assert.equal(profile.memberInfo.htMemberLevelInfo.name, name);
    assert.equal(profile.memberInfo.endTime, current.membershipExpiresAt);
    await s.request("/v1/desktop/member/homeV2", {method:"POST", data:{sourceType:3}});
    assert.deepEqual(await inspectTenant(s.db,"a",["plan","home_json","quota_bytes","used_bytes"]), before);
  }
});

const scheduleFixture=()=>({customerName:"档期测试客户",phone:"13800001111",isPending:0,startTime:"2026-11-06 10:30:00",amount:1000,paidAmount:300,isSettle:0,remark:"只用于测试",remarkPic:"",typeId:"",servicePackageId:""});
test("小程序档期CRUD与原数据共用，姓名手机号检索、日期待定及账号隔离",async t=>{const s=await setup();t.after(()=>s.runtime.dispose());const call=async(path,method="GET",data,tenant="a",status=200)=>{const r=await s.request("/v1/me/schedules"+path,{method,data,tenant});assert.equal(r.status,status,await r.clone().text());return r.json()};assert.deepEqual((await call("/types")).map(item=>item.name),["婚礼","领证","亲子"]);const row=await call("","POST",scheduleFixture());assert.equal(row.unpaidAmount,700);const pc=await(await s.request("/v1/desktop/schedule/getById?id="+row.id)).json();assert.equal(pc.data.customerName,row.customerName);assert.equal((await call("?keyword=1111")).items.length,1);assert.equal((await call("?keyword=档期测试")).items.length,1);assert.equal((await call("?keyword=不存在")).items.length,0);assert.equal((await call("?day=2026-11-07")).items.length,0);assert.equal((await call("",undefined,undefined,"b")).items.length,0);await call("/"+row.id,"GET",undefined,"b",404);await call("/"+row.id,"PATCH",{remark:"越权"},"b",404);await call("/"+row.id,"PATCH",{isPending:1});assert.equal((await call("?pending=1")).items[0].startTime,"");await call("/"+row.id,"PATCH",{isPending:0,startTime:"2026-11-07 09:00:00",isSettle:1});assert.equal((await call("/"+row.id)).unpaidAmount,0);await call("/"+row.id,"DELETE");await call("/"+row.id,"GET",undefined,"a",404);assert.equal((await call("")).items.length,0);assert.equal((await s.request("/v1/me/schedules",{token:""})).status,401);});
test("档期字段、真实日期、金额和媒体归属失败不写入",async t=>{const s=await setup();t.after(()=>s.runtime.dispose());for(const change of[{customerName:""},{startTime:"2026-02-30 12:00:00"},{startTime:"2026-11-06 25:00:00"},{isPending:2},{amount:-1},{paidAmount:1001},{amount:0.001},{isSettle:2},{remarkPic:"https://other.example.com/photo.png"},{typeId:999},{servicePackageId:"other"},{tenant_id:"b"},{lat:"100"},{phone:"test"}]){const r=await s.request("/v1/me/schedules",{method:"POST",data:{...scheduleFixture(),...change}});assert.equal(r.status,400,JSON.stringify(change));}assert.equal((await(await s.request("/v1/me/schedules")).json()).items.length,0);});
test("档期类型新建编辑删除排序完整验证，删除类型保留已建档期快照",async t=>{const s=await setup();t.after(()=>s.runtime.dispose());const call=async(path,method="GET",data,status=200)=>{const r=await s.request("/v1/me/schedules"+path,{method,data});assert.equal(r.status,status,await r.clone().text());return r.json()};const type=await call("/types","POST",{name:"婚礼"}),row=await call("","POST",{...scheduleFixture(),typeId:type.id,typeName:"伪造名称"});assert.equal(row.typeName,"婚礼");await call("/types/"+type.id,"PATCH",{name:"纪实"});const list=await call("/types");await call("/types/order","PATCH",{ids:list.map(x=>x.id).reverse()});assert.deepEqual((await call("/types")).map(x=>x.id),list.map(x=>x.id).reverse());await call("/types/order","PATCH",{ids:[type.id,type.id]},400);await call("/types","POST",{name:"超过八个字的类型名称"},400);await call("/types/"+type.id,"DELETE");assert.equal((await call("/"+row.id)).typeName,"婚礼");});
test("开放星期、单量、会员预约权限与自定义场次按原版字段持久化",async t=>{const s=await setup({plan:"basic"});t.after(()=>s.runtime.dispose());const path="/v1/me/schedules/settings";assert.equal((await(await s.request(path)).json()).dailySingleQuantity,10);assert.equal((await s.request(path,{method:"PATCH",data:{onlineBooking:1}})).status,403);for(const data of[{openSchedule:"1;1"},{openSchedule:"8"},{dailySingleQuantity:100},{cusSessions:[{startTime:"25:00",maxQuantity:1}]},{cusSessions:[{startTime:"10:00",maxQuantity:1},{startTime:"10:00",maxQuantity:2}]}])assert.equal((await s.request(path,{method:"PATCH",data})).status,400);const valid={openSchedule:"1;3;7",dailySingleQuantity:99,cusSessions:[{id:1,startTime:"10:00",maxQuantity:3}]};assert.equal((await s.request(path,{method:"PATCH",data:valid})).status,200);assert.equal((await(await s.request(path)).json()).cusSessions[0].maxQuantity,3);assert.equal((await(await s.request("/v1/desktop/scheduleSetting/getCurrentLogin")).json()).data.openSchedule,"1;3;7");});

test("档期设置拒绝已到期高级会员开启预约，场次空项返回400而非异常",async t=>{const s=await setup();t.after(()=>s.runtime.dispose());await seedHome(s.db,"a",JSON.stringify({...home("a"),memberStatus:5}),{});assert.equal((await s.request("/v1/me/schedules/settings",{method:"PATCH",data:{onlineBooking:1}})).status,403);assert.equal((await s.request("/v1/me/schedules/settings",{method:"PATCH",data:{cusSessions:[null]}})).status,400);const created=await(await s.request("/v1/me/schedules/types",{method:"POST",data:{name:"旧类型"}})).json();const row=await(await s.request("/v1/me/schedules",{method:"POST",data:{...scheduleFixture(),typeId:created.id}})).json();await s.request("/v1/me/schedules/types/"+created.id,{method:"DELETE"});assert.equal((await s.request("/v1/me/schedules/"+row.id,{method:"PATCH",data:{remark:"类型删除后仍可编辑原档期"}})).status,200);});

test("密码登录使用带盐scrypt，保留密码空格，签发及注销普通会话", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const password = " local-account-password ", encoded = hashPassword(password);
  assert.notEqual(encoded, hashPassword(password));
  assert(verifyPassword(password, encoded)); assert(!verifyPassword(password.trim(), encoded));
  assert(!verifyPassword(password, "broken"));
  await s.db.prepare("UPDATE tenants SET phone=?,password_hash=?,password_disabled=? WHERE id=?").bind("18800001104",encoded,0,"a").run();
  const response = await s.request("/v1/auth/password", {method:"POST", token:"", data:{phone:"18800001104", password, agreementAccepted:true}});
  assert.equal(response.status,200);
  const session = await response.json(); assert.match(session.token,/^[a-f0-9]{64}$/); assert.equal(session.homeId,"a");
  assert(!JSON.stringify(session).includes(encoded));
  assert.equal((await s.request("/v1/me",{token:session.token})).status,200);
  assert.equal((await s.request("/v1/auth/logout",{method:"POST",token:session.token})).status,200);
  assert.equal((await s.request("/v1/me",{token:session.token})).status,401);
});

test("密码登录拒绝无协议、非法字段及停用账户，错误账号与错误密码统一响应", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  await s.db.prepare("UPDATE tenants SET phone=?,password_hash=?,password_disabled=? WHERE id=?").bind("18800001104",hashPassword("valid-password"),0,"a").run();
  const valid={phone:"18800001104",password:"valid-password",agreementAccepted:true};
  for(const data of [{...valid,agreementAccepted:false},{...valid,phone:"123"},{...valid,password:""},{...valid,password:"x".repeat(101)},{...valid,password:1},{...valid,extra:true}])
    assert.equal((await s.request("/v1/auth/password",{method:"POST",token:"",data})).status,400);
  const incorrect=[];
  for(const data of [{...valid,password:"wrong"},{...valid,phone:"18800001105"}]){
    const response=await s.request("/v1/auth/password",{method:"POST",token:"",data});assert.equal(response.status,401);incorrect.push((await response.json()).error);
  }
  assert.deepEqual(incorrect[0],incorrect[1]);
  await s.db.prepare("UPDATE tenants SET password_disabled=1 WHERE password_hash IS NOT NULL").run();
  const disabled=await s.request("/v1/auth/password",{method:"POST",token:"",data:valid});assert.equal(disabled.status,401);assert.deepEqual((await disabled.json()).error,incorrect[0]);
  assert.equal((await s.db.prepare("SELECT COUNT(*) AS total FROM sessions").first()).total,2);
});

test("密码登录并发次数原子累计，窗口切换及IP限流不签发额外会话", async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  await s.db.prepare("UPDATE tenants SET phone=?,password_hash=?,password_disabled=? WHERE id=?").bind("18800001104",hashPassword("valid-password"),0,"a").run();
  const data={phone:"18800001104",password:"wrong",agreementAccepted:true};
  const responses=await Promise.all(Array.from({length:15},()=>s.request("/v1/auth/password",{method:"POST",token:"",data})));
  assert.equal(responses.filter(response=>response.status===401).length,10);assert.equal(responses.filter(response=>response.status===429).length,5);
  assert.equal((await rateCount(s,"phone:"+hash(data.phone))).attempts,15);
  await resetRates(s);
  const recovered=await s.request("/v1/auth/password",{method:"POST",token:"",data:{...data,password:"valid-password"}});assert.equal(recovered.status,200);
  await s.state.put('rate','ip:'+hash(s.ip),60,300);
  assert.equal((await s.request("/v1/auth/password",{method:"POST",token:"",data:{...data,password:"valid-password"}})).status,429);
  assert.equal((await s.db.prepare("SELECT COUNT(*) AS total FROM sessions").first()).total,3);
});

test("协议读取为只读配置，未配置短信明确返回不可用", async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  const defaultLegal = await s.request("/v1/public/legal/terms", {token: ""});
  assert.equal(defaultLegal.status, 200);
  assert.match((await defaultLegal.json()).html, /片刻留光用户条款/);
  await s.db.prepare("INSERT INTO legal_documents VALUES(?,?,?,?)").bind("terms","本机联调用户条款","<p>仅验证本机页面。</p>","qa-1").run();
  const legal=await s.request("/v1/public/legal/terms",{token:""});assert.equal(legal.status,200);assert.deepEqual(await legal.json(),{id:"terms",title:"本机联调用户条款",html:"<p>仅验证本机页面。</p>",version:"qa-1"});
  assert.equal((await s.request("/v1/public/legal/terms",{method:"POST",token:"",data:{html:"修改"}})).status,404);
  for(const path of ["/v1/auth/sms/code","/v1/auth/sms"])assert.equal((await s.request(path,{method:"POST",token:"",data:{phone:"18800001104"}})).status,503);
  assert.equal(s.calls.length,0);
});

test("账号安全只返回当前账户登录手机号，密码修改校验旧密码并撤销会话", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  await s.db.prepare("UPDATE tenants SET phone=?,password_hash=?,password_disabled=? WHERE id=?").bind("18800001104",hashPassword("old-password"),0,"a").run();
  await s.db.prepare("UPDATE tenants SET phone=?,password_hash=?,password_disabled=? WHERE id=?").bind("18800001105",hashPassword("other-password"),0,"b").run();
  const security = await (await s.request("/v1/me/account/security?phone=18800001105")).json();
  assert.equal(security.mobile, "18800001104");
  assert.equal(security.hasPassword, true);
  assert.equal(security.smsConfigured, false);
  assert.equal((await s.request("/v1/me/account/security", {token: ""})).status, 401);
  const path = "/v1/me/account/password";
  assert.equal((await s.request(path, {method: "PATCH", data: {phone: "18800001105", password: "new-password", oldPassword: "other-password"}})).status, 409);
  assert.equal((await s.request(path, {method: "PATCH", data: {phone: "18800001104", password: "new-password", oldPassword: "wrong"}})).status, 400);
  assert.equal((await s.request(path, {method: "PATCH", data: {phone: "18800001104", password: "new-password", oldPassword: "old-password"}})).status, 200);
  assert.equal((await s.request("/v1/me")).status, 401);
  assert.equal((await s.request("/v1/me", {tenant: "b"})).status, 200);
  const login = await s.request("/v1/auth/password", {method: "POST", token: "", data: {phone: "18800001104", password: "new-password", agreementAccepted: true}});
  assert.equal(login.status, 200);
  const session = await login.json();
  const changed = await (await s.request("/v1/me/account/security", {token: session.token})).json();
  assert.equal(changed.closure.notEditPassword, false);
  assert(!JSON.stringify(changed).includes("password_hash"));
});

test("账号注销校验会员与近期改密，申请隐藏主页，重新登录自动取消", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const path = "/v1/me/account/closure";
  const data = {confirm: true};
  assert.equal((await s.request(path, {method: "POST", data})).status, 409);
  await seedHome(s.db,"a",JSON.stringify({...home("a"), memberStatus: 0}),{});
  await s.db.prepare("UPDATE tenants SET phone=?,password_hash=?,password_disabled=? WHERE id=?").bind("18800001104",hashPassword("login-password"),0,"a").run();
  assert.equal((await s.request(path, {method: "POST", data: {confirm: false}})).status, 400);
  const response = await s.request(path, {method: "POST", data});
  assert.equal(response.status, 200);
  const closure = await response.json();
  assert(closure.dueAt > Date.now() / 1000 + 2 * 86400);
  assert.equal((await s.request("/v1/me")).status, 401);
  assert.equal((await s.request("/v1/public/homes/a", {token: ""})).status, 404);
  const login = await s.request("/v1/auth/password", {method: "POST", token: "", data: {phone: "18800001104", password: "login-password", agreementAccepted: true}});
  assert.equal(login.status, 200);
  const session = await login.json();
  assert.equal((await s.request("/v1/me", {token: session.token})).status, 200);
  assert.equal((await s.db.prepare("SELECT closure_requested_at FROM tenants WHERE id='a'").first()).closure_requested_at, 0);
  assert.equal((await s.request("/v1/public/homes/a", {token: ""})).status, 200);
});

test("注销清理可重试，完成后删除业务内容并拒绝旧账号登录", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const {cleanupClosedAccounts} = await import("../.tmp/node/account-security.mjs");
  await seedSecurity(s.db,'a',{closure_requested_at:1,closure_due_at:1});
  await s.db.prepare("UPDATE tenants SET phone=?,password_hash=?,password_disabled=? WHERE id=?").bind("18800001104",hashPassword("login-password"),0,"a").run();
  await cleanupClosedAccounts({DB: s.db});
  await cleanupClosedAccounts({DB: s.db});
  const row = await inspectTenant(s.db,"a",undefined);
  assert.equal(row.published, 0);
  assert.equal(JSON.parse(row.home_json).name, "已注销账号");
  assert.equal((await s.db.prepare("SELECT COUNT(*) total FROM tenants WHERE id='a' AND password_hash IS NOT NULL").first()).total, 0);
  assert.equal((await s.request("/v1/me")).status, 401);
  assert((await s.db.prepare("SELECT closed_at FROM tenants WHERE id='a'").first()).closed_at > 0);
  assert.equal((await s.request("/v1/me", {tenant: "b"})).status, 200);
});

test("导航兼容旧数据，固定菜单、名称和访客隐藏规则保持一致", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const initial = await (await s.request("/v1/me/navigation")).json();
  assert.equal(initial.items.length, 4);
  assert.deepEqual(initial.items.map(item => item.kind), ["home", "works", "services", "about"]);
  for (const id of ["home", "works"])
    assert.equal((await s.request(`/v1/me/navigation/${id}`, {method: "PATCH", data: {enabled: false}})).status, 400);
  for (const name of ["", "六个字的菜单", 1])
    assert.equal((await s.request("/v1/me/navigation/works", {method: "PATCH", data: {name}})).status, 400);
  assert.equal((await s.request("/v1/me/navigation/works", {method: "PATCH", data: {name: "摄影作品"}})).status, 200);
  assert.equal((await s.request("/v1/me/navigation/services", {method: "PATCH", data: {name: "服务报价", enabled: false}})).status, 200);
  const publicHome = await (await s.request("/v1/public/homes/a", {token: ""})).json();
  assert.equal(publicHome.workTitle, "摄影作品");
  assert.equal(publicHome.serviceTitle, "服务报价");
  assert.equal(publicHome.menus.some(item => item.kind === "services"), false);
  const current = await (await s.request("/v1/me/navigation")).json();
  assert.equal(current.items.find(item => item.kind === "services").enabled, false);
  assert.equal((await s.request("/v1/me/navigation/works", {token: ""})).status, 401);
  assert.equal((await s.request("/v1/me/navigation/absent", {method: "PATCH", data: {name: "菜单"}})).status, 404);
});
test("旧版导航补齐未启用标准项，保留原有顺序与固定标记", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const legacy = {...home("a"), menus: [{kind: "home", name: "主页", id: "a-home"}, {kind: "works", name: "客片", id: "a-work", fixed: true}, {kind: "about", name: "介绍"}]};
  await seedHome(s.db,"a",JSON.stringify(legacy),{});
  const list = await (await s.request("/v1/me/navigation")).json();
  assert.deepEqual(list.items.map(item => item.kind), ["home", "works", "about", "services"]);
  assert.equal(list.items[3].enabled, false);
  assert.equal(list.items[2].id, "about-2");
  assert.equal((await s.request("/v1/me/navigation/a-work", {method: "PATCH", data: {name: "新客片"}})).status, 200);
  assert.equal((await (await s.request("/v1/public/homes/a")).json()).menus.length, 3);
  assert.equal((await (await s.request("/v1/me/navigation", {tenant: "b"})).json()).items[1].name, "作品");
});
test("套餐启用检查会员与五菜单上限，失败更新不写入名称", async (t) => {
  const s = await setup({plan: "basic"});
  t.after(() => s.runtime.dispose());
  assert.equal((await s.request("/v1/me/navigation/services", {method: "PATCH", data: {enabled: false}})).status, 200);
  assert.equal((await s.request("/v1/me/navigation/services", {method: "PATCH", data: {enabled: true, name: "不应保存"}})).status, 403);
  assert.equal((await (await s.request("/v1/me/navigation")).json()).items.find(item => item.kind === "services").name, "套餐");
  const menus = (await (await s.request("/v1/me/navigation")).json()).items;
  menus.push({id: "work-extra-1", kind: "works", name: "样片", enabled: true, fixed: false, orderNumber: 5}, {id: "work-extra-2", kind: "works", name: "客片", enabled: true, fixed: false, orderNumber: 6});
  await seedHome(s.db,"a",JSON.stringify({...home("a"), menus}),{plan:"advanced"});
  assert.equal((await s.request("/v1/me/navigation/services", {method: "PATCH", data: {enabled: true}})).status, 400);
  assert.equal((await s.request("/v1/me/navigation/work-extra-1", {method: "PATCH", data: {enabled: false}})).status, 200);
  assert.equal((await s.request("/v1/me/navigation/services", {method: "PATCH", data: {enabled: true}})).status, 200);
  const after = (await (await s.request("/v1/me/navigation")).json()).items;
  assert.equal(after.filter(item => item.enabled).length, 5);
});
test("并发导航编辑保留已提交字段，冲突可刷新重试", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const edits = [{id: "works", name: "新作品"}, {id: "about", name: "新关于"}];
  const responses = await Promise.all(edits.map(edit => s.request(`/v1/me/navigation/${edit.id}`, {method: "PATCH", data: {name: edit.name}})));
  for (const [index, response] of responses.entries()) {
    assert([200, 409].includes(response.status));
    if (response.status === 409) assert.equal((await s.request(`/v1/me/navigation/${edits[index].id}`, {method: "PATCH", data: {name: edits[index].name}})).status, 200);
  }
  const after = (await (await s.request("/v1/me/navigation")).json()).items;
  for (const edit of edits) assert.equal(after.find(item => item.id === edit.id).name, edit.name);
});

test("多人管理不导出手机号与密码散列，读取成员不改变账号", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const encoded = hashPassword("existing-collaboration-password");
  for (const [phone, tenant, disabled] of [["18800001105", "a", 0], ["18800001108", "b", 0]])
    await s.db.prepare("UPDATE tenants SET phone=?,password_hash=?,password_disabled=? WHERE id=?").bind(phone,encoded,disabled,tenant).run();
  const before = await (await s.request("/v1/me")).json();
  const response = await s.request("/v1/me/collaboration"); assert.equal(response.status, 200);
  const data = await response.json(); assert.deepEqual(data, {eligible: true, members: [], invitations: []});
  assert(!JSON.stringify(data).includes(encoded));
  assert.deepEqual(await (await s.request("/v1/me")).json(), before);
  assert.equal((await s.request("/v1/me/collaboration", {token: ""})).status, 401);
});

test("多人管理按会员等级和有效套餐限制，保留旧主页默认规则", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  for (const [plan, status, eligible] of [["basic", 3, false], ["advanced", 2, true], ["professional", 3, true], ["team", 4, true], ["advanced", 0, false], ["advanced", 5, false], ["advanced", 6, false], ["advanced", undefined, true]]) {
    const value = {...home("a"), ...(status === undefined ? {} : {memberStatus: status})};
    await seedHome(s.db,"a",JSON.stringify(value),{plan:plan});
    assert.deepEqual(await (await s.request("/v1/me/collaboration")).json(), {eligible, members: [], invitations: []});
  }
});

test("同手机号双会话同时管理，第二次登录和单会话注销保持其他设备可用", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const phone = "18800001105", password = "existing-collaboration-password";
  await s.db.prepare("UPDATE tenants SET phone=?,password_hash=?,password_disabled=? WHERE id=?").bind(phone,hashPassword(password),0,"a").run();
  const signIn = async () => {
    const response = await s.request("/v1/auth/password", {method: "POST", token: "", data: {phone, password, agreementAccepted: true}});
    assert.equal(response.status, 200); return response.json();
  };
  const first = await signIn(), second = await signIn(); assert.notEqual(first.token, second.token);
  for (const session of [first, second]) {
    assert.equal(session.mobile, phone);
    assert.deepEqual(await (await s.request("/v1/me/collaboration", {token: session.token})).json(), {eligible: true, members: [], invitations: []});
  }
  assert.equal((await s.request("/v1/me/home", {method: "PATCH", token: second.token, data: {name: "多设备同步验收"}})).status, 200);
  assert.equal((await (await s.request("/v1/me", {token: first.token})).json()).home.name, "多设备同步验收");
  assert.equal((await s.request("/v1/auth/logout", {method: "POST", token: second.token})).status, 200);
  assert.equal((await s.request("/v1/me", {token: second.token})).status, 401);
  assert.equal((await s.request("/v1/me", {token: first.token})).status, 200);
  assert.equal((await (await s.request("/v1/me", {tenant: "b"})).json()).home.name, home("b").name);
});

test("公开引导素材目录保留三步和完成页，分类保存复用鉴权接口", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const response = await s.request("/v1/public/guide", {token: ""});
  assert.equal(response.status, 200); const assets = await response.json();
  assert.deepEqual(assets.steps.map(items => items.length), [2, 2, 1]);
  assert.equal(assets.finishedImages.length, 3);
  assert.deepEqual(assets.classifications.map(item => [item.value, item.name]), [[0, "横向列表"], [1, "左侧菜单"]]);
  const urls = [...assets.steps.flat(), ...assets.finishedImages, assets.finishedIcon, ...assets.classifications.map(item => item.image)];
  assert.equal(urls.length, 11); assert(urls.every(url => new URL(url).protocol === "https:"));
  assert.equal(urls.filter(url => url.endsWith(".gif")).length, 3);
  assert.equal((await s.request("/v1/me/work-display", {token: ""})).status, 401);
  assert.equal((await s.request("/v1/public/guide", {method: "POST", token: "", data: {}})).status, 404);
});

test("模板目录保留原版顺序，基础版不能绕过高级模板权限", async (t) => {
  const s = await setup({plan: "basic"});
  t.after(() => s.runtime.dispose());
  const catalog = await (await s.request("/v1/public/templates", {token: ""})).json();
  assert.deepEqual(catalog.map(item => item.id), [2, 1, 3, 5, 8, 4, 6, 7, 9, 10]);
  assert(catalog.every(item => item.imageUrl.startsWith("https://") && item.name));
  const rejected = await s.request("/v1/me/home", {method: "PATCH", data: {templateId: 10}});
  assert.equal(rejected.status, 403);
  assert.equal((await (await s.request("/v1/me")).json()).home.templateId, 2);
  assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {templateId: 3}})).status, 200);
});
test("品牌字段局部保存、手机号规范化及失败更新保持原数据", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const change = await s.request("/v1/me/home", {method: "PATCH", data: {name: "品牌新名称", synopsis: "新简介", wechat: "public-contact", phone: " 13800138000,13900139000 "}});
  assert.equal(change.status, 200);
  const saved = (await change.json()).home;
  assert.equal(saved.phone, "13800138000,13900139000");
  for (const phone of ["123", "13800138000,13800138000", "13800138000,13900139000,13700137000,13600136000"]) {
    const response = await s.request("/v1/me/home", {method: "PATCH", data: {name: "不应保存", phone}});
    assert.equal(response.status, 400);
    const account = await (await s.request("/v1/me")).json();
    assert.equal(account.home.name, "品牌新名称");
    assert.equal(account.home.phone, saved.phone);
  }
  assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {phone: ""}})).status, 200);
  const after = (await (await s.request("/v1/me")).json()).home;
  assert.equal(after.phone, "");
  assert.equal(after.synopsis, "新简介");
  assert.equal(after.wechat, "public-contact");
});
test("坐标成对保存、支持零值和清除，拒绝越界和半对坐标", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {latitude: 0, longitude: 0, address: "测试位置"}})).status, 200);
  for (const patch of [{latitude: 91, longitude: 0}, {latitude: 0, longitude: 181}, {latitude: 1}, {latitude: null, longitude: 1}, {latitude: "1", longitude: 2}]) {
    assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: patch})).status, 400);
    const current = (await (await s.request("/v1/me")).json()).home;
    assert.equal(current.latitude, 0); assert.equal(current.longitude, 0);
  }
  assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {latitude: null, longitude: null, address: ""}})).status, 200);
});
test("头像与二维码只引用本账号已确认图片，清除引用保留实际存储计费", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  async function intent(key, mime, tenant = "a", complete = true) {
    const response = await s.request("/v1/me/uploads", {method: "POST", tenant, data: upload(key, 50, mime)});
    assert.equal(response.status, 201);
    const item = await response.json();
    if (complete) {
      s.objects.set("/" + item.upload.formData.key, {size: 50, mime, id: item.id});
      assert.equal((await s.request(`/v1/me/uploads/${item.id}/complete`, {method: "POST", tenant})).status, 200);
    }
    return item.id;
  }
  const image = await intent("profile-image", "image/png");
  const other = await intent("other-image", "image/png", "b");
  const video = await intent("profile-video", "video/mp4");
  const pending = await intent("pending-image", "image/png", "a", false);
  for (const field of ["logoMediaId", "qrCodeMediaId", "redbookQrMediaId", "douyinQrMediaId"]) {
    for (const id of [other, video, pending, "missing"]) assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {[field]: id}})).status, 400);
    assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {[field]: image}})).status, 200);
  }
  const current = (await (await s.request("/v1/me")).json()).home;
  assert.equal(current.logo, current.qrCode);
  assert.equal(current.logo, current.redbookQr);
  assert.equal(current.logo, current.douyinQr);
  assert(current.logo.startsWith("https://media.example.com/yingji/published/a/"));
  assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {qrCodeMediaId: null}})).status, 200);
  const after = await (await s.request("/v1/me")).json();
  assert.equal(after.home.qrCode, "");
  assert.equal(after.home.logo, current.logo);
  assert.equal(after.quota.usedBytes, 100);
  for (const field of ["redbookQrMediaId", "douyinQrMediaId"])
    assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {[field]: null}})).status, 200);
  const cleared = await (await s.request("/v1/me")).json();
  assert.equal(cleared.home.redbookQr, "");
  assert.equal(cleared.home.douyinQr, "");
  assert.equal(cleared.quota.usedBytes, 100);
});
test("社交资料局部保存、视频号规则与失败更新保持原字段", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  for (const value of ["wrong", " sph_test", null, 1, "sph" + "a".repeat(138)]) {
    assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {wechat: "不应保存", finderUserName: value}})).status, 400);
    assert.equal((await (await s.request("/v1/me")).json()).home.wechat, "");
  }
  assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {finderUserName: "sph_onefolio_qa", wechat: "draft-contact", synopsis: "草稿简介"}})).status, 200);
  const first = (await (await s.request("/v1/me")).json()).home;
  assert.equal(first.finderUserName, "sph_onefolio_qa");
  assert.equal(first.wechat, "draft-contact");
  assert.equal(first.synopsis, "草稿简介");
  assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {finderUserName: ""}})).status, 200);
  const after = (await (await s.request("/v1/me")).json()).home;
  assert.equal(after.finderUserName, "");
  assert.equal(after.wechat, first.wechat);
  for (const field of ["redbookQr", "douyinQr"])
    assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {[field]: "https://unverified.example/code.png"}})).status, 400);
});
const home = (id) => ({
  id,
  name: "片刻留光测试",
  synopsis: "测试数据",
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
  workTitle: "作品",
  serviceTitle: "套餐",
});
async function setup({
  configured = true,
  quota = 1024,
  plan = "advanced",
  releaseTenants = "",
  deleteFailure = false,
} = {}) {
  const objects = new Map();
  const calls = [];
  const deleteState = {fail:deleteFailure, before:null};
  const putState = {before:null};
  const transport=async (url,init)=>{
    const req=new Request(url,init);
        const u = new URL(req.url);
        calls.push({
          method: req.method,
          path: u.pathname,
          headers: Object.fromEntries(req.headers),
        });
        if (req.method === "HEAD") {
          const o = objects.get(u.pathname);
          return new Response(null, {
            status: o ? 200 : 404,
            headers: o
              ? {
                  "content-length": String(o.size),
                  "content-type": o.mime,
                  "x-cos-meta-upload-id": o.id,
                  etag: '"test-etag"',
                }
              : {},
          });
        }
        if (req.method === "PUT") {
          const source = req.headers.get("x-cos-copy-source");
          const o = objects.get(source?.slice(source.indexOf("/")));
          if (!o) return new Response("<Error/>", { status: 404 });
          if (putState.before) await putState.before(u.pathname);
          if(req.headers.get("x-cos-forbid-overwrite")==='true' && objects.has(u.pathname)) return new Response("<Error>ObjectAlreadyExists</Error>",{status:409});
          objects.set(u.pathname, o);
          return new Response(
            "<CopyObjectResult><ETag>test-etag</ETag></CopyObjectResult>",
          );
        }
        if (req.method === "DELETE") {
          if (deleteState.before) await deleteState.before(u.pathname);
          if (deleteState.fail) return new Response("<Error>Unavailable</Error>", {status:503});
          objects.delete(u.pathname);
          return new Response(null, { status: 204 });
        }
        throw new Error("Unexpected outbound request");
  };
  const context=await nativeContext({configured,quota,plan,releaseTenants,home,transport});
  return {...context,objects,calls,deleteState,putState};
}

const upload = (key = "request-1", size = 100, mime = "image/png") => ({
  requestKey: key,
  name: "sample." + (mime === "video/mp4" ? "mp4" : "png"),
  size,
  mime,
});
test("作品创建重试幂等，编辑隔离与公开隐藏不会把隐藏作品发给访客", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const intent = await (await s.request("/v1/me/uploads", {method: "POST", data: upload("work-management")})).json();
  s.objects.set("/" + intent.upload.formData.key, {size: 100, mime: "image/png", id: intent.id});
  assert.equal((await s.request(`/v1/me/uploads/${intent.id}/complete`, {method: "POST"})).status, 200);
  const data = {name: "待公开作品", mediaIds: [intent.id], requestKey: "stable-work-request", published: false, layout: 2, imageSavingAllowed: false};
  const created = await s.request("/v1/me/works", {method: "POST", data}); assert.equal(created.status, 201);
  const {work} = await created.json();
  const repeated = await s.request("/v1/me/works", {method: "POST", data}); assert.equal(repeated.status, 200);
  assert.equal((await repeated.json()).work.id, work.id);
  assert.equal((await (await s.request("/v1/me")).json()).home.works.length, 1);
  assert.equal((await (await s.request("/v1/public/homes/a", {token: ""})).json()).works.length, 0);
  for (const method of ["PATCH", "DELETE"]) assert.equal((await s.request(`/v1/me/works/${work.id}`, {method, tenant: "b", ...(method === "PATCH" ? {data: {name: "越权"}} : {})})).status, 404);
  for (const patch of [{published: "false"}, {layout: 3}, {categoryId: "missing"}, {name: ""}, {mediaIds: [intent.id]}])
    assert.equal((await s.request(`/v1/me/works/${work.id}`, {method: "PATCH", data: patch})).status, 400);
  assert.equal((await s.request(`/v1/me/works/${work.id}`, {method: "PATCH", data: {name: "公开作品", published: true, pinned: true}})).status, 200);
  const visible = await (await s.request("/v1/public/homes/a", {token: ""})).json();
  assert.equal(visible.works[0].name, "公开作品"); assert.equal(visible.works[0].pinned, true);
  assert.equal(visible.works[0].detail.layout, 2); assert.equal(visible.works[0].detail.imageSavingAllowed, false);
  assert.equal((await s.request(`/v1/me/works/${work.id}`, {method: "DELETE"})).status, 200);
  assert.equal((await (await s.request("/v1/public/homes/a", {token: ""})).json()).works.length, 0);
  assert.equal((await s.request(`/v1/me/works/${work.id}`, {method: "PATCH", data: {name: "已删除"}})).status, 404);
});
test("团队作品支持五个视频和图片混合，其他套餐仍限制本地视频数量", async t => {
  const s = await setup({plan: "team"}); t.after(() => s.runtime.dispose());
  const ids = [];
  for (let i = 0; i < 6; i++) {
    const intent = await (await s.request("/v1/me/uploads", {method: "POST", data: upload(`team-video-${i}`, 100, "video/mp4")})).json();
    s.objects.set("/" + intent.upload.formData.key, {size: 100, mime: "video/mp4", id: intent.id});
    assert.equal((await s.request(`/v1/me/uploads/${intent.id}/complete`, {method: "POST"})).status, 200); ids.push(intent.id);
  }
  const saved = await s.request("/v1/me/works", {method: "POST", data: {name: "团队多视频", mediaIds: ids.slice(0, 5), layout: 2}});
  assert.equal(saved.status, 201); const {work} = await saved.json(); assert.equal(work.detail.media.length, 5); assert(work.detail.media.every(item => item.type === 1));
  assert.equal((await s.request("/v1/me/works", {method: "POST", data: {name: "超限", mediaIds: ids}})).status, 400);
  const image = await (await s.request("/v1/me/uploads", {method: "POST", data: upload("team-image", 100)})).json();
  s.objects.set("/" + image.upload.formData.key, {size: 100, mime: "image/png", id: image.id});
  assert.equal((await s.request(`/v1/me/uploads/${image.id}/complete`, {method: "POST"})).status, 200);
  const mixed=await s.request("/v1/me/works", {method: "POST", data: {name: "图片视频混合", mediaIds: [image.id,...ids.slice(0,5)]}});assert.equal(mixed.status,201);
  const mixedWork=(await mixed.json()).work;assert.equal(mixedWork.images.length,1);assert.equal(mixedWork.detail.media.length,6);assert.equal(mixedWork.onlyHaveVideo,false);assert.equal(mixedWork.cover,mixedWork.images[0]);assert.equal(mixedWork.detail.media.filter(item=>item.type===1).length,5);
  await s.db.prepare("UPDATE tenants SET plan='advanced' WHERE id='a'").run();
  assert.equal((await s.request("/v1/me/works", {method: "POST", data: {name: "高级版不可多视频", mediaIds: ids.slice(0, 2)}})).status, 400);
});
test("作品访问密码只存哈希，公开数据不返回原文件，正确密码才解锁；关闭后恢复普通展示", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const intent = await (await s.request("/v1/me/uploads", {method: "POST", data: upload("locked-work")})).json();
  s.objects.set("/" + intent.upload.formData.key, {size: 100, mime: "image/png", id: intent.id});
  await s.request(`/v1/me/uploads/${intent.id}/complete`, {method: "POST"});
  const created = await s.request("/v1/me/works", {method: "POST", data: {name: "有密码作品", mediaIds: [intent.id], accessPassword: "Az12", layout: 0}});
  assert.equal(created.status, 201); const owner = await created.json(), id = owner.work.id;
  assert.equal(owner.work.accessPasswordEnabled, true); assert(owner.work.images.length); assert(!JSON.stringify(owner).includes("scrypt$"));
  const stored = await inspectTenant(s.db,"a",["home_json"]); assert(stored.home_json.includes("scrypt$")); assert(!stored.home_json.includes("Az12"));
  const publicHome = await (await s.request("/v1/public/homes/a", {token: ""})).json();
  assert.equal(publicHome.works[0].locked, true); assert.deepEqual(publicHome.works[0].images, []); assert.equal(publicHome.works[0].cover, ""); assert.deepEqual(publicHome.covers, []); assert.deepEqual(publicHome.works[0].detail.media, []); assert(!JSON.stringify(publicHome).includes("scrypt$"));
  const endpoint = `/v1/public/homes/a/works/${id}/unlock`;
  assert.equal((await s.request(endpoint, {method: "POST", token: "", data: {password: "bad"}})).status, 401);
  const accepted = await s.request(endpoint, {method: "POST", token: "", data: {password: "Az12"}}); assert.equal(accepted.status, 200);
  const unlocked = await accepted.json(); assert.equal(unlocked.work.locked, false); assert.equal(unlocked.work.images[0], owner.work.images[0]); assert(!JSON.stringify(unlocked).includes("scrypt$"));
  assert.equal((await s.request(`/v1/me/works/${id}`, {method: "PATCH", tenant: "b", data: {accessPassword: null}})).status, 404);
  for (const accessPassword of ["", "超过长度123", "Ab12345", true]) assert.equal((await s.request(`/v1/me/works/${id}`, {method: "PATCH", data: {accessPassword}})).status, 400);
  assert.equal((await s.request(`/v1/me/works/${id}`, {method: "PATCH", data: {published: false}})).status, 200);
  assert.equal((await s.request(endpoint, {method: "POST", token: "", data: {password: "Az12"}})).status, 404);
  assert.equal((await s.request(`/v1/me/works/${id}`, {method: "PATCH", data: {published: true, accessPassword: null}})).status, 200);
  const visible = await (await s.request("/v1/public/homes/a", {token: ""})).json(); assert.equal(visible.works[0].accessPasswordEnabled, false); assert.equal(visible.works[0].images.length, 1);
});
test("作品密码错误尝试限流，窗口过期后可重新验证", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const value = home("a"); value.works = [{id: "locked", name: "密码限流", images: ["https://media.example.com/a.png"], cover: "", categoryId: "", description: "", accessPasswordHash: hashPassword("Ab12")}];
  await seedHome(s.db,"a",JSON.stringify(value),{});
  const endpoint = "/v1/public/homes/a/works/locked/unlock";
  for (let index = 0; index < 8; index++) assert.equal((await s.request(endpoint, {method: "POST", token: "", data: {password: "wrong"}})).status, 401);
  assert.equal((await s.request(endpoint, {method: "POST", token: "", data: {password: "Ab12"}})).status, 429);
  await resetRates(s);
  assert.equal((await s.request(endpoint, {method: "POST", token: "", data: {password: "Ab12"}})).status, 200);
});
test("鉴权、一次性口令并发兑换和退出", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  assert.equal((await s.request("/v1/me", { token: "" })).status, 401);
  const code = randomBytes(32).toString("hex");
  await s.state.put('access-code',hash(code),{tenant_id:"a",auth_version:1,expires_at:Math.floor(Date.now() / 1000) + 600},300);
  const results = await Promise.all(
    [1, 2].map(() =>
      s.request("/v1/auth/access-code", {
        method: "POST",
        data: { code },
        token: "",
      }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 401]);
  const login = await results.find((r) => r.status === 200).json();
  assert.equal(login.homeId, "a");
  assert.equal((await s.request("/v1/me", { token: login.token })).status, 200);
  assert.equal(
    (await s.request("/v1/auth/logout", { method: "POST", token: login.token }))
      .status,
    200,
  );
  assert.equal((await s.request("/v1/me", { token: login.token })).status, 401);
});
test("主页持久化、模板校验和发布状态", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  assert.equal(
    (
      await s.request("/v1/me/home", {
        method: "PATCH",
        data: { templateId: 11 },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await s.request("/v1/me/home", {
        method: "PATCH",
        data: { templateId: 10 },
      })
    ).status,
    200,
  );
  assert.equal(
    (await (await s.request("/v1/public/homes/a", { token: "" })).json())
      .templateId,
    10,
  );
  await s.request("/v1/me/home", {
    method: "PATCH",
    data: { published: false },
  });
  assert.equal(
    (await s.request("/v1/public/homes/a", { token: "" })).status,
    404,
  );
  assert.equal(
    (
      await s.request("/v1/auth/wechat", {
        method: "POST",
        data: { code: "test" },
        token: "",
      })
    ).status,
    503,
  );
});
test("未配置COS明确失败，没有伪上传或额度预占", async (t) => {
  const s = await setup({ configured: false });
  t.after(() => s.runtime.dispose());
  const res = await s.request("/v1/me/uploads", {
    method: "POST",
    data: upload(),
  });
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error.code, "MEDIA_NOT_CONFIGURED");
  assert.equal(
    (await (await s.request("/v1/me")).json()).quota.reservedBytes,
    0,
  );
});
test("并发上传预占不能超额，重复请求不重复扣额", async (t) => {
  const s = await setup({ quota: 150 });
  t.after(() => s.runtime.dispose());
  const results = await Promise.all(
    ["r1", "r2"].map((k) =>
      s.request("/v1/me/uploads", { method: "POST", data: upload(k) }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal(
    (await (await s.request("/v1/me")).json()).quota.reservedBytes,
    100,
  );
  const successful = await results.find((r) => r.status === 201).json();
  const row = await s.db
    .prepare("SELECT request_key FROM uploads WHERE id=?")
    .bind(successful.id)
    .first();
  const repeat = await (
    await s.request("/v1/me/uploads", {
      method: "POST",
      data: upload(row.request_key),
    })
  ).json();
  assert.equal(repeat.id, successful.id);
  assert.equal(
    (await (await s.request("/v1/me")).json()).quota.reservedBytes,
    100,
  );
  assert.equal(
    (
      await s.request("/v1/me/uploads", {
        method: "POST",
        data: upload(row.request_key, 101),
      })
    ).status,
    409,
  );
});
test("COS表单签名、精确大小、租户路径和不可覆盖条件", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const intent = await (
    await s.request("/v1/me/uploads", { method: "POST", data: upload() })
  ).json();
  const f = intent.upload.formData,
    policy = Buffer.from(f.policy, "base64").toString("utf8"),
    parsed = JSON.parse(policy);
  assert.deepEqual(
    parsed.conditions.find((c) => Array.isArray(c)),
    ["content-length-range", 100, 100],
  );
  assert.equal(
    parsed.conditions.find((c) => c["x-cos-forbid-overwrite"])[
      "x-cos-forbid-overwrite"
    ],
    "true",
  );
  assert.match(f.key, /^yingji\/staging\/a\//);
  const sk = createHmac("sha1", "test-secret")
    .update(f["q-key-time"])
    .digest("hex");
  assert.equal(
    f["q-signature"],
    createHmac("sha1", sk)
      .update(createHash("sha1").update(policy).digest("hex"))
      .digest("hex"),
  );
  assert.ok(!JSON.stringify(intent).includes("test-secret"));
});
test("文件校验、隔离发布、确认幂等、作品读取和租户隔离", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const intent = await (
    await s.request("/v1/me/uploads", { method: "POST", data: upload() })
  ).json();
  const path = "/" + intent.upload.formData.key;
  const endpoint = "/v1/me/uploads/" + intent.id + "/complete";
  assert.equal(
    (await s.request(endpoint, { method: "POST", tenant: "b" })).status,
    404,
  );
  assert.equal((await s.request(endpoint, { method: "POST" })).status, 409);
  s.objects.set(path, { size: 99, mime: "image/png", id: intent.id });
  assert.equal((await s.request(endpoint, { method: "POST" })).status, 409);
  s.objects.set(path, { size: 100, mime: "image/png", id: intent.id });
  const complete = await s.request(endpoint, { method: "POST" });
  assert.equal(complete.status, 200);
  const media = await complete.json();
  assert.match(
    media.url,
    /^https:\/\/media.example.com\/yingji\/published\/a\//,
  );
  assert.equal((await s.request(endpoint, { method: "POST" })).status, 200);
  const me = await (await s.request("/v1/me")).json();
  assert.equal(me.quota.usedBytes, 100);
  assert.equal(me.quota.reservedBytes, 0);
  const create = { name: "测试作品", mediaIds: [intent.id] };
  assert.equal(
    (
      await s.request("/v1/me/works", {
        method: "POST",
        tenant: "b",
        data: create,
      })
    ).status,
    400,
  );
  assert.equal(
    (await s.request("/v1/me/works", { method: "POST", data: create })).status,
    201,
  );
  const page = await (
    await s.request("/v1/public/homes/a", { token: "" })
  ).json();
  assert.equal(page.works[0].images[0], media.url);
  assert.ok(
    s.calls.every((call) =>
      call.headers.authorization?.includes("q-signature="),
    ),
  );
});
test("基础版禁本地视频，高级版单文件上限200MiB", async (t) => {
  const basic = await setup({ plan: "basic", quota: 1024 ** 3 });
  t.after(() => basic.runtime.dispose());
  assert.equal(
    (
      await basic.request("/v1/me/uploads", {
        method: "POST",
        data: upload("v1", 100, "video/mp4"),
      })
    ).status,
    403,
  );
  const advanced = await setup({ quota: 1024 ** 3 });
  t.after(() => advanced.runtime.dispose());
  assert.equal(
    (
      await advanced.request("/v1/me/uploads", {
        method: "POST",
        data: upload("v1", 200 * 1024 ** 2 + 1, "video/mp4"),
      })
    ).status,
    413,
  );
  assert.equal(
    (
      await advanced.request("/v1/me/uploads", {
        method: "POST",
        data: upload("v2", 1024, "video/mp4"),
      })
    ).status,
    201,
  );
});

test("视频封面与作品分开关联，两个文件计入额度，旧视频发布仍可用", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  async function completed(key, mime, size) {
    const response = await s.request("/v1/me/uploads", {method: "POST", data: upload(key, size, mime)});
    assert.equal(response.status, 201);
    const intent = await response.json();
    s.objects.set("/" + intent.upload.formData.key, {size, mime, id: intent.id});
    const result = await s.request(`/v1/me/uploads/${intent.id}/complete`, {method: "POST"});
    assert.equal(result.status, 200);
    return result.json();
  }
  const video = await completed("video", "video/mp4", 100);
  const poster = await completed("poster", "image/png", 50);
  const response = await s.request("/v1/me/works", {method: "POST", data: {
    name: "带封面的视频", mediaIds: [video.id], coverMediaId: poster.id,
  }});
  assert.equal(response.status, 201);
  const {work, home: publishedHome} = await response.json();
  assert.equal(work.cover, poster.url);
  assert.equal(work.videoUrl, video.url);
  assert.equal(work.onlyHaveVideo, true);
  assert.equal(work.picTotal, 0);
  assert.deepEqual(work.images, []);
  assert.equal(publishedHome.videoPoster, poster.url);
  const account = await (await s.request("/v1/me")).json();
  assert.equal(account.quota.usedBytes, 150);
  assert.equal(account.quota.reservedBytes, 0);
  const legacy = await s.request("/v1/me/works", {method: "POST", data: {
    name: "旧版无缩略图的视频", mediaIds: [video.id],
  }});
  assert.equal(legacy.status, 201);
  const old = (await legacy.json()).work;
  assert.equal(old.videoUrl, video.url);
  assert.equal(old.cover, "");
  assert.equal(old.onlyHaveVideo, true);
  assert.equal((await (await s.request("/v1/me")).json()).home.videoPoster, poster.url);
});

test("作品封面拒绝跨账号、未完成、视频及无效文件引用", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  async function intent(key, mime, tenant = "a", complete = true) {
    const response = await s.request("/v1/me/uploads", {method: "POST", tenant, data: upload(key, 50, mime)});
    assert.equal(response.status, 201);
    const item = await response.json();
    if (complete) {
      s.objects.set("/" + item.upload.formData.key, {size: 50, mime, id: item.id});
      assert.equal((await s.request(`/v1/me/uploads/${item.id}/complete`, {method: "POST", tenant})).status, 200);
    }
    return item.id;
  }
  const image = await intent("image", "image/png");
  const otherOwner = await intent("other-owner", "image/png", "b");
  const pending = await intent("pending", "image/png", "a", false);
  const video = await intent("wrong-cover", "video/mp4");
  for (const coverMediaId of [otherOwner, pending, video, "missing", null, {}]) {
    const response = await s.request("/v1/me/works", {method: "POST", data: {
      name: "不可接受的封面", mediaIds: [image], coverMediaId,
    }});
    assert.equal(response.status, 400);
  }
  assert.equal((await (await s.request("/v1/me")).json()).home.works.length, 0);
  const valid = await s.request("/v1/me/works", {method: "POST", data: {
    name: "图片作品使用自身封面", mediaIds: [image], coverMediaId: image,
  }});
  assert.equal(valid.status, 201);
  const work = (await valid.json()).work;
  assert.equal(work.cover, work.images[0]);
  assert.equal(work.onlyHaveVideo, false);
  assert.equal(work.picTotal, 1);
});

test("匿名主页访问真实计数、并发幂等、账号隔离与取消发布", async (t) => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const data = {visitorId: "1".repeat(64), requestKey: "concurrent-visit-0001"};
  const responses = await Promise.all(Array.from({length: 8}, () => s.request("/v1/public/homes/a/visits", {method: "POST", data, token: ""})));
  assert.equal(responses.filter(r => r.status === 201).length, 1);
  assert.equal(responses.filter(r => r.status === 200).length, 7);
  await s.request("/v1/public/homes/a/visits", {method: "POST", token: "", data: {...data, requestKey: "another-visit-0002"}});
  await s.request("/v1/public/homes/a/visits", {method: "POST", token: "", data: {visitorId: "2".repeat(64), requestKey: "another-person-0003"}});
  const report = await (await s.request("/v1/me/visitors")).json();
  assert.equal(report.totalVisits, 3); assert.equal(report.visitorTotal, 2);
  assert.equal(report.todayVisits, 3); assert.equal(report.todaySeeVisitor, 2); assert.equal(report.todayNewVisitor, 2);
  assert.equal(report.scope, "home-views"); assert.equal(report.hasMore, false);
  assert.equal(JSON.stringify(report).includes(data.visitorId), false);
  assert(report.visitorRecordResultVo.timeGroupVisitorRecordVos.flatMap(g => g.visitorRecordInfos).every(r => r.visitorVo.phone === "" && r.visitorVo.nickName === "匿名访客"));
  assert.equal((await (await s.request("/v1/me/visitors", {tenant: "b"})).json()).totalVisits, 0);
  assert.equal((await s.request("/v1/me/visitors", {token: ""})).status, 401);
  await s.request("/v1/me/home", {method: "PATCH", data: {published: false}});
  assert.equal((await s.request("/v1/public/homes/a/visits", {method: "POST", token: "", data})).status, 404);
  assert.equal((await (await s.request("/v1/me/visitors")).json()).totalVisits, 3);
});

test("访客按北京时间跨日统计，分页保持日期分组及个人累计访问数", async (t) => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const today = Math.floor((Date.now() / 1000 + 8 * 3600) / 86400) * 86400 - 8 * 3600;
  for (const [person, first] of [["p1", today - 10], ["p2", today + 2], ["p3", today - 172800 + 3]])
    await s.db.prepare("INSERT INTO visitors VALUES(?,?,?)").bind("a", person, first).run();
  for (const [i, person, time] of [[1, "p1", today - 1], [2, "p1", today + 1], [3, "p2", today + 2], [4, "p3", today - 172800 + 3], [5, "p3", today + 3]])
    await s.db.prepare("INSERT INTO visitor_events(tenant_id,visitor_hash,request_key,happened_at) VALUES(?,?,?,?)").bind("a", person, `seed-${i}`, time).run();
  const first = await (await s.request("/v1/me/visitors?page=1&pageSize=2")).json();
  assert.equal(first.totalVisits, 5); assert.equal(first.todayVisits, 3); assert.equal(first.addVisits, 2);
  assert.equal(first.todaySeeVisitor, 3); assert.equal(first.todayNewVisitor, 1); assert.equal(first.visitorTotal, 3);
  assert.equal(first.visitorRecordResultVo.timeGroupVisitorRecordVos.length, 1);
  assert.deepEqual(first.visitorRecordResultVo.timeGroupVisitorRecordVos[0].visitorRecordInfos.map(r => r.visitorVo.total), [2, 1]);
  assert.equal(first.hasMore, true);
  const second = await (await s.request("/v1/me/visitors?page=2&pageSize=2")).json();
  const groups = second.visitorRecordResultVo.timeGroupVisitorRecordVos;
  assert.equal(groups.length, 2); assert.notEqual(groups[0].dateTime, groups[1].dateTime);
  assert.equal(groups[1].visitorRecordInfos[0].visitTime2, "23:59");
  const third = await (await s.request("/v1/me/visitors?page=3&pageSize=2")).json();
  assert.equal(third.hasMore, false); assert.equal(third.visitorRecordResultVo.timeGroupVisitorRecordVos[0].visitorRecordInfos.length, 1);
});

test("访客接口拒绝伪造身份字段、非法分页及不存在的主页", async (t) => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const valid = {visitorId: "3".repeat(64), requestKey: "valid-request-0001"};
  for (const data of [{}, {...valid, visitorId: "bad"}, {...valid, requestKey: "short"}, {...valid, phone: "123"}, {...valid, happenedAt: 1}])
    assert.equal((await s.request("/v1/public/homes/a/visits", {method: "POST", token: "", data})).status, 400);
  assert.equal((await s.request("/v1/public/homes/missing/visits", {method: "POST", token: "", data: valid})).status, 404);
  for (const query of ["page=0", "page=1.5", "page=10001", "page=bad", "pageSize=0", "pageSize=51"])
    assert.equal((await s.request(`/v1/me/visitors?${query}`)).status, 400);
  assert.equal((await (await s.request("/v1/me/visitors")).json()).totalVisits, 0);
});

async function coverUpload(s, key, mime = "image/png", tenant = "a", complete = true) {
  const response = await s.request("/v1/me/uploads", {method: "POST", tenant, data: upload(key, 1, mime)});
  assert.equal(response.status, 201);
  const ticket = await response.json();
  if (complete) {
    s.objects.set("/" + ticket.upload.formData.key, {size: 1, mime, id: ticket.id});
    assert.equal((await s.request(`/v1/me/uploads/${ticket.id}/complete`, {method: "POST", tenant})).status, 200);
  }
  return ticket.id;
}
test("作品更新时间由服务端生成，编辑旧作品保留创建日期、自定义顺序与其他作品", async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  const image=await coverUpload(s,"work-update-time");
  const response=await s.request('/v1/me/works',{method:'POST',data:{name:'新作品',mediaIds:[image],requestKey:'work-update-time'}});
  assert.equal(response.status,201);const created=(await response.json()).work;
  assert(Number.isFinite(Date.parse(created.updatedAt)));assert.match(created.date,/^\d{4}-\d{2}-\d{2}$/);
  const current=(await(await s.request('/v1/me')).json()).home;
  current.works=[{...created,id:'legacy',name:'旧作品',date:'2020-01-02',updatedAt:'2020-01-02T00:00:00.000Z',categoryOrder:{portrait:7}},created];
  delete current.works[0].requestKey;
  await seedHome(s.db,"a",JSON.stringify(current),{});
  const before=Date.now(),edit=await s.request('/v1/me/works/legacy',{method:'PATCH',data:{description:'实际编辑'}});
  assert.equal(edit.status,200);const works=(await edit.json()).home.works;
  assert.deepEqual(works.map(work=>work.id),['legacy',created.id]);
  assert.equal(works[0].date,'2020-01-02');assert.deepEqual(works[0].categoryOrder,{portrait:7});
  assert(Date.parse(works[0].updatedAt)>=before);assert.deepEqual(works[1],created);
  const replay=await s.request('/v1/me/works',{method:'POST',data:{name:'忽略重复',mediaIds:[image],requestKey:'work-update-time'}});
  assert.equal((await replay.json()).work.updatedAt,created.updatedAt);
});

test("无权或无效作品更新不改变时间、版本或配额，客户端不能伪造更新时间", async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  const image=await coverUpload(s,"work-update-time-guards");
  const created=await(await s.request('/v1/me/works',{method:'POST',data:{name:'作品',mediaIds:[image]}})).json();
  const id=created.work.id,before=await(await s.request('/v1/me')).json();
  for(const data of [{updatedAt:'2099-01-01T00:00:00Z'},{name:''},{layout:9},{published:'true'}])
    assert.equal((await s.request('/v1/me/works/'+id,{method:'PATCH',data})).status,400);
  assert.equal((await s.request('/v1/me/works/'+id,{method:'PATCH',data:{name:'越权'},tenant:'b'})).status,404);
  assert.equal((await s.request('/v1/me/works/'+id,{method:'PATCH',data:{name:'未登录'},token:''})).status,401);
  assert.deepEqual(await(await s.request('/v1/me')).json(),before);
});
test("封面排序与分享封面原子保存，旧链接保留原参数且解除引用不减少实际占用", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const legacy = "https://legacy.example/cover.jpg?width=900";
  await seedHome(s.db,"a",JSON.stringify({...home("a"), covers: [legacy], phone: "13800138000"}),{});
  const first = await coverUpload(s, "cover-first"), second = await coverUpload(s, "cover-second");
  const save = await s.request("/v1/me/covers", {method: "PATCH", data: {covers: [{mediaId: second}, {url: "https://legacy.example/cover.jpg?signature=temporary"}, {mediaId: first}], shareCover: {mediaId: first}}});
  assert.equal(save.status, 200);
  const saved = (await save.json()).home;
  assert.equal(saved.covers[1], legacy); assert(saved.covers[0].includes(second)); assert.equal(saved.shareCover, saved.covers[2]); assert.equal(saved.phone, "13800138000");
  const retainedObjects = s.objects.size;
  assert.equal((await s.request("/v1/me/covers", {method: "PATCH", data: {covers: [{url: legacy}], shareCover: null}})).status, 200);
  const after = await (await s.request("/v1/me")).json();
  assert.equal(after.home.shareCover, ""); assert.equal(after.quota.usedBytes, 2); assert.equal(s.objects.size, retainedObjects);
});
test("封面拒绝跨账号、未完成、视频、任意链接和无效列表，失败保持主页整体不变", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const valid = await coverUpload(s, "cover-valid"), other = await coverUpload(s, "cover-other", "image/png", "b"), pending = await coverUpload(s, "cover-pending", "image/png", "a", false), video = await coverUpload(s, "cover-video", "video/mp4");
  const before = await (await s.request("/v1/me")).json();
  for (const invalid of [[], Array(21).fill({mediaId: valid}), [{mediaId: other}], [{mediaId: pending}], [{mediaId: video}], [{mediaId: "absent"}], [{url: "https://unapproved.example/cover.jpg"}], [null], [{mediaId: valid, url: "https://unapproved.example/a"}]]) {
    assert.equal((await s.request("/v1/me/covers", {method: "PATCH", data: {covers: invalid, shareCover: {mediaId: valid}}})).status, 400);
    const after = await (await s.request("/v1/me")).json(); assert.deepEqual(after.home, before.home); assert.equal(after.version, before.version);
  }
  for (const reference of [{mediaId: other}, {mediaId: video}, {}, false]) assert.equal((await s.request("/v1/me/covers", {method: "PATCH", data: {covers: [{mediaId: valid}], shareCover: reference}})).status, 400);
  assert.equal((await s.request("/v1/me/covers", {method: "PATCH", token: "", data: {covers: [{mediaId: valid}]}})).status, 401);
});
test("二十张轮播与独立分享图可一次保存二十一张本账号图片", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const ids = []; for (let index = 0; index < 21; index++) ids.push(await coverUpload(s, `cover-max-${index}`));
  const response = await s.request("/v1/me/covers", {method: "PATCH", data: {covers: ids.slice(0, 20).map(mediaId => ({mediaId})), shareCover: {mediaId: ids[20]}}});
  assert.equal(response.status, 200); const saved = (await response.json()).home;
  assert.equal(saved.covers.length, 20); assert(saved.shareCover.includes(ids[20]));
});
test("主页封面遵循30720000字节上限，作品兼容已有封面，资料图片和视频限制生效", async t => {
  const s = await setup({quota: 100_000_000}); t.after(() => s.runtime.dispose());
  const largeResponse = await s.request("/v1/me/uploads", {method: "POST", data: {...upload("large-cover", 30_720_000), purpose: "home-cover"}});
  assert.equal(largeResponse.status, 201);
  const large = await largeResponse.json();
  s.objects.set("/" + large.upload.formData.key, {size: 30_720_000, mime: "image/png", id: large.id});
  assert.equal((await s.request(`/v1/me/uploads/${large.id}/complete`, {method: "POST"})).status, 200);
  assert.equal((await s.request("/v1/me/covers", {method: "PATCH", data: {covers: [{mediaId: large.id}]}})).status, 200);
  assert.equal((await s.request("/v1/me/works", {method: "POST", data: {name: "原版允许30MB作品图", mediaIds: [large.id]}})).status, 201);
  const small = await coverUpload(s, "small-work-image");
  assert.equal((await s.request("/v1/me/works", {method: "POST", data: {name: "允许30MB作品封面", mediaIds: [small], coverMediaId: large.id}})).status, 201);
  assert.equal((await s.request("/v1/me/home", {method: "PATCH", data: {logoMediaId: large.id}})).status, 413);
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload("too-large-cover", 30_720_001), purpose: "home-cover"}})).status, 413);
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: upload("large-normal", 21_000_000)})).status, 413);
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload("video-purpose", 1, "video/mp4"), purpose: "home-cover"}})).status, 400);
});

test("品牌介绍局部编辑保留视频及其他主页字段，图文顺序与旧签名链接兼容", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const oldCover = "https://legacy.example/brand.jpg?width=900";
  const oldImage = "https://legacy.example/article.jpg?width=1200";
  const previous = {cover: oldCover, title: "旧标题", subtitle: "Old", synopsis: "旧正文", images: [oldImage], textAlign: "right", videoUrl: "https://legacy.example/intro.mp4"};
  await seedHome(s.db,"a",JSON.stringify({...home("a"), phone: "13800138000", brandIntroduction: previous}),{});
  const image = await coverUpload(s, "article-image");
  const response = await s.request("/v1/me/introduction", {method: "PATCH", data: {
    title: " 新标题 ", subtitle: " New ", cover: {url: oldCover.split("?")[0]},
    synopsis: " 保留空白\n第二行 ", textAlign: "center", images: [{mediaId: image}, {url: oldImage.split("?")[0]}],
  }});
  assert.equal(response.status, 200);
  const saved = (await response.json()).home;
  assert.equal(saved.brandIntroduction.title, "新标题");
  assert.equal(saved.brandIntroduction.subtitle, "New");
  assert.equal(saved.brandIntroduction.synopsis, " 保留空白\n第二行 ");
  assert.equal(saved.brandIntroduction.textAlign, "center");
  assert(saved.brandIntroduction.images[0].includes(image));
  assert.equal(saved.brandIntroduction.images[1], oldImage);
  assert.equal(saved.brandIntroduction.cover, oldCover);
  assert.equal(saved.brandIntroduction.videoUrl, previous.videoUrl);
  assert.equal(saved.phone, "13800138000");
  assert.equal((await s.request("/v1/me/introduction", {method: "PATCH", data: {title: "仅改标题"}})).status, 200);
  const publicHome = await (await s.request("/v1/public/homes/a", {token: ""})).json();
  assert.deepEqual(publicHome.brandIntroduction, {...saved.brandIntroduction, title: "仅改标题"});
  const count = s.objects.size;
  assert.equal((await s.request("/v1/me/introduction", {method: "PATCH", data: {cover: null, images: [], synopsis: ""}})).status, 200);
  const cleared = await (await s.request("/v1/me")).json();
  assert.equal(cleared.home.brandIntroduction.cover, "");
  assert.deepEqual(cleared.home.brandIntroduction.images, []);
  assert.equal(cleared.quota.usedBytes, 1);
  assert.equal(s.objects.size, count);
});

test("品牌介绍拒绝非法字段、跨账号媒体及任意链接，失败更新整体不变", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const image = await coverUpload(s, "intro-valid");
  const other = await coverUpload(s, "intro-other", "image/png", "b");
  const pending = await coverUpload(s, "intro-pending", "image/png", "a", false);
  const video = await coverUpload(s, "intro-video", "video/mp4");
  const before = await (await s.request("/v1/me")).json();
  const invalid = [
    {}, {title: " "}, {title: "字".repeat(11)}, {subtitle: "a".repeat(31)}, {synopsis: "a".repeat(301)},
    {textAlign: "invalid"}, {textAlign: ["left"]}, {videoUrl: "https://bad.example/a.mp4"},
    {images: null}, {images: {}}, {images: Array(16).fill({mediaId: image})}, {cover: false},
    ...[other, pending, video, "missing"].map(mediaId => ({title: "不应保存", images: [{mediaId}]})),
    {cover: {url: "https://unverified.example/a.jpg"}}, {cover: {mediaId: image, url: "https://unverified.example/a.jpg"}},
  ];
  for (const data of invalid) {
    const response = await s.request("/v1/me/introduction", {method: "PATCH", data});
    assert.equal(response.status, 400, JSON.stringify(data));
    const after = await (await s.request("/v1/me")).json();
    assert.deepEqual(after.home, before.home);
    assert.equal(after.version, before.version);
  }
  assert.equal((await s.request("/v1/me/introduction", {method: "PATCH", token: "", data: {title: "标题"}})).status, 401);
  const response = await s.request("/v1/me/introduction", {method: "PATCH", data: {images: Array(15).fill({mediaId: image})}});
  assert.equal(response.status, 200);
  assert.equal((await response.json()).home.brandIntroduction.images.length, 15);
});

test("旧长正文原样保存可兼容，详情图片不接受封面专用大图", async t => {
  const s = await setup({quota: 100_000_000});
  t.after(() => s.runtime.dispose());
  const legacy = {cover: "", title: "旧文章", subtitle: "", synopsis: "a".repeat(350)};
  await seedHome(s.db,"a",JSON.stringify({...home("a"), brandIntroduction: legacy}),{});
  assert.equal((await s.request("/v1/me/introduction", {method: "PATCH", data: {synopsis: legacy.synopsis, textAlign: "right"}})).status, 200);
  assert.equal((await s.request("/v1/me/introduction", {method: "PATCH", data: {synopsis: legacy.synopsis + "b"}})).status, 400);
  const bytes = 21 * 1024 ** 2;
  const ticket = await (await s.request("/v1/me/uploads", {method: "POST", data: {...upload("intro-large-cover", bytes), purpose: "home-cover"}})).json();
  s.objects.set("/" + ticket.upload.formData.key, {size: bytes, mime: "image/png", id: ticket.id});
  assert.equal((await s.request(`/v1/me/uploads/${ticket.id}/complete`, {method: "POST"})).status, 200);
  for (const data of [{cover: {mediaId: ticket.id}}, {images: [{mediaId: ticket.id}]}])
    assert.equal((await s.request("/v1/me/introduction", {method: "PATCH", data})).status, 413);
});

test("介绍视频独立保存，基础版30MiB不放开普通视频作品，删除引用保留占用", async t => {
  const s = await setup({plan: "basic", quota: 1024 ** 3});
  t.after(() => s.runtime.dispose());
  const bytes = 30 * 1024 ** 2;
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload("intro-over-limit", bytes + 1, "video/mp4"), purpose: "introduction-video"}})).status, 413);
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload("intro-wrong-mime", 1), purpose: "introduction-video"}})).status, 400);
  const ticketResponse = await s.request("/v1/me/uploads", {method: "POST", data: {...upload("intro-basic-video", bytes, "video/mp4"), purpose: "introduction-video"}});
  assert.equal(ticketResponse.status, 201);
  const ticket = await ticketResponse.json();
  s.objects.set("/" + ticket.upload.formData.key, {size: bytes, mime: "video/mp4", id: ticket.id});
  assert.equal((await s.request(`/v1/me/uploads/${ticket.id}/complete`, {method: "POST"})).status, 200);
  assert.equal((await s.request("/v1/me/introduction", {method: "PATCH", data: {title: "视频说明", synopsis: "正文"}})).status, 200);
  const response = await s.request("/v1/me/introduction/video", {method: "PATCH", data: {video: {mediaId: ticket.id}}});
  assert.equal(response.status, 200);
  const saved = (await response.json()).home;
  assert(saved.brandIntroduction.videoUrl.includes(ticket.id));
  assert.equal(saved.videoUrl, "");
  assert.equal(saved.brandIntroduction.synopsis, "正文");
  assert.equal((await s.request("/v1/me/works", {method: "POST", data: {name: "不可绕过作品限制", mediaIds: [ticket.id]}})).status, 403);
  assert.equal((await s.request("/v1/me/introduction/video", {method: "PATCH", data: {video: {url: saved.brandIntroduction.videoUrl + "?new-signature=1"}}})).status, 200);
  assert.equal((await s.request("/v1/me/introduction/video", {method: "PATCH", data: {video: null}})).status, 200);
  const cleared = await (await s.request("/v1/me")).json();
  assert.equal(cleared.home.brandIntroduction.videoUrl, "");
  assert.equal(cleared.home.brandIntroduction.synopsis, "正文");
  assert.equal(cleared.quota.usedBytes, bytes);
  assert.equal(cleared.quota.reservedBytes, 0);
});

test("介绍视频拒绝未确认、跨账号、图片及伪造引用，高级版200MiB上限", async t => {
  const s = await setup({quota: 1024 ** 3});
  t.after(() => s.runtime.dispose());
  const other = await coverUpload(s, "intro-other-video", "video/mp4", "b");
  const pending = await coverUpload(s, "intro-pending-video", "video/mp4", "a", false);
  const image = await coverUpload(s, "intro-image-not-video");
  const before = await (await s.request("/v1/me")).json();
  for (const video of [false, {}, [], {mediaId: other}, {mediaId: pending}, {mediaId: image}, {mediaId: "absent"}, {url: "https://unapproved.example/a.mp4"}, {mediaId: image, url: "https://unapproved.example/a.mp4"}]) {
    assert.equal((await s.request("/v1/me/introduction/video", {method: "PATCH", data: {video}})).status, 400);
    assert.deepEqual((await (await s.request("/v1/me")).json()).home, before.home);
  }
  const bytes = 200 * 1024 ** 2;
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload("intro-advanced-max", bytes, "video/mp4"), purpose: "introduction-video"}})).status, 201);
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload("intro-advanced-over", bytes + 1, "video/mp4"), purpose: "introduction-video"}})).status, 413);
});

test("主页视频独立用途和保存，基础版30MiB与作品限制分离，移除引用不释放媒体", async t => {
  const s = await setup({plan: "basic", quota: 1024 ** 3});
  t.after(() => s.runtime.dispose());
  const bytes = 30 * 1024 ** 2;
  const initial = {...home("a"), coverVideo: "https://example.com/cover.mp4", videoPoster: "https://example.com/old.jpg", brandIntroduction: {cover: "", title: "介绍", subtitle: "", videoUrl: "https://example.com/introduction.mp4"}};
  await seedHome(s.db,"a",JSON.stringify(initial),{});
  assert.equal((await (await s.request("/v1/me")).json()).capabilities.homeVideoMaxBytes, bytes);
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload("home-over-limit", bytes + 1, "video/mp4"), purpose: "home-video"}})).status, 413);
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload("home-wrong-mime", 1), purpose: "home-video"}})).status, 400);
  const response = await s.request("/v1/me/uploads", {method: "POST", data: {...upload("home-basic-video", bytes, "video/mp4"), purpose: "home-video"}});
  assert.equal(response.status, 201);
  const ticket = await response.json();
  s.objects.set("/" + ticket.upload.formData.key, {size: bytes, mime: "video/mp4", id: ticket.id});
  assert.equal((await s.request(`/v1/me/uploads/${ticket.id}/complete`, {method: "POST"})).status, 200);
  const saved = await s.request("/v1/me/home/video", {method: "PATCH", data: {video: {mediaId: ticket.id}}});
  assert.equal(saved.status, 200);
  const current = (await saved.json()).home;
  assert(current.videoUrl.includes(ticket.id)); assert.equal(current.videoPoster, "");
  assert.deepEqual(current.brandIntroduction, initial.brandIntroduction); assert.equal(current.coverVideo, initial.coverVideo);
  assert.equal((await s.request("/v1/me/works", {method: "POST", data: {name: "不可绕过", mediaIds: [ticket.id]}})).status, 403);
  assert.equal((await s.request("/v1/me/home/video", {method: "PATCH", data: {video: {url: current.videoUrl + "?new-signature=1"}}})).status, 200);
  for (let index = 0; index < 2; index++) assert.equal((await s.request("/v1/me/home/video", {method: "PATCH", data: {video: null}})).status, 200);
  const cleared = await (await s.request("/v1/me")).json();
  assert.equal(cleared.home.videoUrl, ""); assert.equal(cleared.quota.usedBytes, bytes); assert.equal(cleared.quota.reservedBytes, 0);
  assert.deepEqual(cleared.home.brandIntroduction, initial.brandIntroduction);
});

test("主页视频拒绝跨账号、未确认、图片和任意链接，失败保持旧配置", async t => {
  const s = await setup({quota: 1024 ** 3}); t.after(() => s.runtime.dispose());
  const other = await coverUpload(s, "home-other-video", "video/mp4", "b");
  const pending = await coverUpload(s, "home-pending-video", "video/mp4", "a", false);
  const image = await coverUpload(s, "home-not-video");
  const before = await (await s.request("/v1/me")).json();
  for (const video of [false, {}, [], {mediaId: other}, {mediaId: pending}, {mediaId: image}, {mediaId: "absent"}, {url: "https://unapproved.example/a.mp4"}, {mediaId: image, url: "https://unapproved.example/a.mp4"}]) {
    assert.equal((await s.request("/v1/me/home/video", {method: "PATCH", data: {video}})).status, 400);
    assert.deepEqual((await (await s.request("/v1/me")).json()).home, before.home);
  }
  assert.equal((await s.request("/v1/me/home/video", {method: "PATCH", data: {video: null, covers: []}})).status, 400);
  assert.equal((await s.request("/v1/me/home/video", {method: "PATCH", token: "", data: {video: null}})).status, 401);
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload("home-advanced-max", 200 * 1024 ** 2, "video/mp4"), purpose: "home-video"}})).status, 201);
  assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload("home-advanced-over", 200 * 1024 ** 2 + 1, "video/mp4"), purpose: "home-video"}})).status, 413);
});

test("未开通和到期主页视频阻止上传及新绑定，旧视频可保留或移除", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const mediaId = await coverUpload(s, "home-before-expiration", "video/mp4");
  for (const memberStatus of [0, 5]) {
    const oldUrl = "https://example.com/legacy.mp4";
    await seedHome(s.db,"a",JSON.stringify({...home("a"), memberStatus, videoUrl: oldUrl}),{});
    assert.equal((await (await s.request("/v1/me")).json()).capabilities.homeVideoMaxBytes, 0);
    assert.equal((await s.request("/v1/me/uploads", {method: "POST", data: {...upload(`home-member-${memberStatus}`, 1, "video/mp4"), purpose: "home-video"}})).status, 403);
    assert.equal((await s.request("/v1/me/home/video", {method: "PATCH", data: {video: {mediaId}}})).status, 403);
    assert.equal((await s.request("/v1/me/home/video", {method: "PATCH", data: {video: {url: oldUrl + "?refresh=1"}}})).status, 200);
    assert.equal((await s.request("/v1/me/home/video", {method: "PATCH", data: {video: null}})).status, 200);
  }
});

test("作品展示兼容旧主页，布局目录保留原顺序，未知名称目录保留未取证状态", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const response = await s.request('/v1/me/work-display');
  assert.equal(response.status, 200);
  const value = await response.json();
  assert.deepEqual(value.config, {classifyStyle: 0, layoutType: 0, opusShowPosition: 0, hideAll: false, showHeaders: true});
  assert.deepEqual(value.options.layouts.map(item => item.value), [4, 3, 2, 0, 1]);
  assert.deepEqual(value.options.classifications.map(item => item.value), [0, 1]);
  assert.deepEqual(value.options.headers.map(item => item.value), [true, false]);
  assert.deepEqual(value.options.namePositions, []);
  const old = {...home('a'), showWorkNames: false, workDisplay: {classifyStyle: 1, layoutType: 3, opusShowPosition: 1, hideAll: true}};
  await seedHome(s.db,"a",JSON.stringify(old),{});
  assert.deepEqual((await (await s.request('/v1/me/work-display')).json()).config, {...old.workDisplay, showHeaders: true});
  delete old.workDisplay;
  await seedHome(s.db,"a",JSON.stringify(old),{});
  assert.equal((await (await s.request('/v1/me/work-display')).json()).config.opusShowPosition, 2);
  assert.equal((await s.request('/v1/me/work-display', {token: ''})).status, 401);
});

test("作品展示逐字段保存和公开读取，不覆盖品牌、菜单、作品及额度", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const before = await (await s.request('/v1/me')).json();
  for (const data of [{layoutType: 4}, {classifyStyle: 1}, {hideAll: true}, {opusShowPosition: 1}, {showHeaders: false}]) {
    const response = await s.request('/v1/me/work-display', {method: 'PATCH', data});
    assert.equal(response.status, 200);
  }
  const after = await (await s.request('/v1/me')).json();
  const expected = {layoutType: 4, classifyStyle: 1, hideAll: true, opusShowPosition: 1, showHeaders: false};
  assert.deepEqual(after.home.workDisplay, expected);
  assert.deepEqual({...after.home, workDisplay: undefined}, {...before.home, workDisplay: undefined});
  assert.deepEqual(after.quota, before.quota);
  assert.equal(after.version, before.version + 5);
  assert.deepEqual((await (await s.request('/v1/public/homes/a', {token: ''})).json()).workDisplay, expected);
  assert.equal((await (await s.request('/v1/me/work-display', {tenant: 'b'})).json()).config.classifyStyle, 0);
});

test("作品展示拒绝字符串枚举、越界值和非布尔开关，失败保持主页和版本", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const before = await (await s.request('/v1/me')).json();
  for (const data of [{}, {layoutType: '1'}, {layoutType: -1}, {layoutType: 5}, {layoutType: 1.5}, {layoutType: [1]}, {classifyStyle: 2}, {opusShowPosition: 3}, {hideAll: 'true'}, {hideAll: null}, {showHeaders: 1}, {showHeaders: []}, {name: '禁止写入'}, {layoutType: 2, showHeaders: 'false'}]) {
    assert.equal((await s.request('/v1/me/work-display', {method: 'PATCH', data})).status, 400, JSON.stringify(data));
    const after = await (await s.request('/v1/me')).json();
    assert.equal(after.version, before.version);
    assert.deepEqual(after.home, before.home);
  }
  assert.equal((await s.request('/v1/me/work-display', {method: 'PATCH', data: {layoutType: 1}, token: ''})).status, 401);
});

test("新旧名称显示接口保持一致，启用时保留已选叠加位置", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  for (const [path, data, position, visible] of [
    ['/v1/me/work-display', {layoutType: 3, showHeaders: false}, 0, true],
    ['/v1/me/home', {showWorkNames: false}, 2, false],
    ['/v1/me/home', {showWorkNames: true}, 0, true],
    ['/v1/me/work-display', {opusShowPosition: 1}, 1, true],
    ['/v1/me/home', {showWorkNames: true}, 1, true],
    ['/v1/me/work-display', {opusShowPosition: 2}, 2, false],
    ['/v1/me/work-display', {opusShowPosition: 0}, 0, true],
  ]) {
    assert.equal((await s.request(path, {method: 'PATCH', data})).status, 200);
    const home = await (await s.request('/v1/public/homes/a', {token: ''})).json();
    assert.equal(home.showWorkNames, visible);
    assert.equal(home.workDisplay.opusShowPosition, position);
    assert.equal(home.workDisplay.layoutType, 3);
    assert.equal(home.workDisplay.showHeaders, false);
  }
});

test("并发修改布局与分类设置冲突可刷新重试，已提交设置保持", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const patches = [{layoutType: 3}, {classifyStyle: 1}, {showHeaders: false}];
  const responses = await Promise.all(patches.map(data => s.request('/v1/me/work-display', {method: 'PATCH', data})));
  for (const [index, response] of responses.entries()) {
    assert([200, 409].includes(response.status));
    if (response.status === 409) assert.equal((await s.request('/v1/me/work-display', {method: 'PATCH', data: patches[index]})).status, 200);
  }
  const after = await (await s.request('/v1/me/work-display')).json();
  assert.equal(after.config.layoutType, 3);
  assert.equal(after.config.classifyStyle, 1);
  assert.equal(after.config.showHeaders, false);
});

test('套餐创建及重试幂等，保存首图、定金与说明，额度只由媒体计费', async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const mediaId = await coverUpload(s, 'service-create');
  const before = await (await s.request('/v1/me')).json();
  const data = {requestKey: 'service-once', name: '人像套餐', images: [{mediaId}], amount: 899.5, deposit: 100, description: '精修十张', tips: '提前预约', published: true};
  const response = await s.request('/v1/me/services', {method: 'POST', data});
  assert.equal(response.status, 201);
  const saved = await response.json();
  assert.equal(saved.service.cover, saved.service.images[0]);
  assert.equal(saved.service.deposit, 100);
  assert.equal(saved.service.description, '精修十张');
  const replay = await s.request('/v1/me/services', {method: 'POST', data});
  assert.equal(replay.status, 200);
  assert.deepEqual((await replay.json()).service, saved.service);
  assert.equal((await s.request('/v1/me/services', {method: 'POST', data: {...data, name: '不同内容'}})).status, 409);
  const after = await (await s.request('/v1/me')).json();
  assert.equal(after.home.services.length, 1);
  assert.equal(after.version, before.version + 1);
  assert.deepEqual(after.quota, before.quota);
});

test('套餐隐藏与公开读取隔离，编辑兼容旧套餐图片及长说明', async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const legacy = {...home('a'), services: [{id: 'old', name: '旧套餐', cover: 'https://media.example.com/old.jpg', description: '旧'.repeat(600), amount: 0}]};
  await seedHome(s.db,"a",JSON.stringify(legacy),{});
  const response = await s.request('/v1/me/services/old', {method: 'PATCH', data: {published: false}});
  assert.equal(response.status, 200);
  const saved = (await response.json()).service;
  assert.deepEqual(saved.images, [legacy.services[0].cover]);
  assert.equal(saved.description.length, 600);
  assert.equal((await (await s.request('/v1/public/homes/a', {token: ''})).json()).services.length, 0);
  assert.equal((await s.request('/v1/me/services/old', {tenant: 'b'})).status, 404);
  assert.equal((await s.request('/v1/me/services/old', {token: ''})).status, 401);
  assert.equal((await s.request('/v1/me/services/old', {method: 'PATCH', data: {published: true, deposit: null}})).status, 200);
  assert.equal((await (await s.request('/v1/public/homes/a', {token: ''})).json()).services.length, 1);
});

test('套餐图片最多30张，拒绝未完成、跨账号、视频与伪造链接，失败不改主页', async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const image = await coverUpload(s, 'service-image');
  const foreign = await coverUpload(s, 'service-foreign', 'image/png', 'b');
  const pending = await coverUpload(s, 'service-pending', 'image/png', 'a', false);
  const video = await coverUpload(s, 'service-video', 'video/mp4');
  const before = await (await s.request('/v1/me')).json();
  const base = {requestKey: 'service-validate', name: '套餐', images: [{mediaId: image}]};
  for (const images of [[], Array(31).fill({mediaId: image}), [{mediaId: foreign}], [{mediaId: pending}], [{mediaId: video}], [{url: 'https://unapproved.example/x.jpg'}], [{mediaId: image, url: 'x'}]]) {
    assert.equal((await s.request('/v1/me/services', {method: 'POST', data: {...base, images}})).status, 400);
    assert.deepEqual(await (await s.request('/v1/me')).json(), before);
  }
  const imageIds = [];
  for (let index = 0; index < 30; index++) imageIds.push(await coverUpload(s, `service-maximum-${index}`));
  const maximum = await s.request('/v1/me/services', {method: 'POST', data: {...base, images: imageIds.map(mediaId => ({mediaId}))}});
  assert.equal(maximum.status, 201);
  assert.equal((await maximum.json()).service.images.length, 30);
});

test('套餐字段严格校验且按原版在保存时要求高级会员', async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const mediaId = await coverUpload(s, 'service-fields');
  const base = {requestKey: 'service-fields', name: '套餐', images: [{mediaId}]};
  const before = await (await s.request('/v1/me')).json();
  for (const patch of [{name: ''}, {name: '字'.repeat(19)}, {amount: -1}, {amount: '100'}, {amount: 0.123}, {deposit: -1}, {published: 0}, {description: '字'.repeat(501)}, {tips: '字'.repeat(501)}, {unknown: true}]) {
    assert.equal((await s.request('/v1/me/services', {method: 'POST', data: {...base, ...patch}})).status, 400);
    assert.deepEqual(await (await s.request('/v1/me')).json(), before);
  }
  const basic = await setup({plan: 'basic'}); t.after(() => basic.runtime.dispose());
  assert.equal((await basic.request('/v1/me/services', {method: 'POST', data: base})).status, 403);
});

test('套餐四种排序、名称搜索及十条分页，旧套餐无新增字段继续可读', async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const legacy = {...home('a'), services: Array.from({length: 12}, (_, index) => ({id: `s-${index}`, name: `Photo ${index}`, cover: 'https://media.example.com/a.jpg', description: '', amount: index ? 12 - index : null}))};
  await seedHome(s.db,"a",JSON.stringify(legacy),{});
  const first = await (await s.request('/v1/me/services')).json();
  assert.equal(first.items.length, 10); assert.equal(first.total, 12); assert.equal(first.items[0].id, 's-0');
  assert.equal((await (await s.request('/v1/me/services?page=2')).json()).items.length, 2);
  assert.equal((await (await s.request('/v1/me/services?name=pHoTo%201')).json()).total, 3);
  assert.equal((await s.request('/v1/me/services?page=1.1')).status, 400);
  for (const [sort, expected] of [[1, 's-0'], [2, 's-1'], [0, 's-0']]) {
    assert.equal((await s.request('/v1/me/service-settings', {method: 'PATCH', data: {sort}})).status, 200);
    assert.equal((await (await s.request('/v1/me/services')).json()).items[0].id, expected);
    assert.equal((await (await s.request('/v1/public/homes/a', {token: ''})).json()).services[0].id, expected);
  }
  const ids = legacy.services.map(item => item.id).reverse();
  assert.equal((await s.request('/v1/me/services/order', {method: 'PATCH', data: {ids}})).status, 200);
  assert.equal((await (await s.request('/v1/me/services')).json()).items[0].id, 's-11');
  assert.equal((await (await s.request('/v1/me/services')).json()).sort, 3);
  for (const data of [{ids: ['s-1']}, {ids: Array(12).fill('s-1')}, {ids: ids.map(id => id === 's-0' ? 'foreign' : id)}])
    assert.equal((await s.request('/v1/me/services/order', {method: 'PATCH', data})).status, 400);
});

test('删除套餐可安全重试，不删除共享媒体或释放实际占用', async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const mediaId = await coverUpload(s, 'service-delete');
  const response = await s.request('/v1/me/services', {method: 'POST', data: {requestKey: 'delete-once', name: '待删除', images: [{mediaId}]}});
  const {service} = await response.json();
  const before = await (await s.request('/v1/me')).json();
  assert.equal((await s.request(`/v1/me/services/${service.id}`, {method: 'DELETE'})).status, 200);
  const after = await (await s.request('/v1/me')).json();
  assert.equal(after.home.services.length, 0); assert.deepEqual(after.quota, before.quota);
  assert.equal((await s.request(`/v1/me/services/${service.id}`, {method: 'DELETE'})).status, 200);
  assert.equal((await (await s.request('/v1/me')).json()).version, after.version);
});

test('并发编辑套餐冲突可刷新重试，其他已保存字段保持', async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const mediaId = await coverUpload(s, 'service-concurrency');
  const {service} = await (await s.request('/v1/me/services', {method: 'POST', data: {requestKey: 'service-concurrency', name: '套餐', images: [{mediaId}]}})).json();
  const patches = [{description: '详情'}, {tips: '提示'}, {amount: 200}];
  const responses = await Promise.all(patches.map(data => s.request(`/v1/me/services/${service.id}`, {method: 'PATCH', data})));
  for (const [index, response] of responses.entries()) {
    assert([200, 409].includes(response.status));
    if (response.status === 409) assert.equal((await s.request(`/v1/me/services/${service.id}`, {method: 'PATCH', data: patches[index]})).status, 200);
  }
  const saved = await (await s.request(`/v1/me/services/${service.id}`)).json();
  assert.equal(saved.description, '详情'); assert.equal(saved.tips, '提示'); assert.equal(saved.amount, 200);
});

test('喜欢状态持久化、请求重试与账号隔离，未登录禁止读写', async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const value = {...home('a'), works: [{id:'same',name:'作品',cover:'https://example.com/a.jpg',images:[],categoryId:'',description:''}], services:[{id:'same',name:'套餐',cover:'https://example.com/a.jpg',amount:100,description:''}]};
  await seedHome(s.db,"a",JSON.stringify(value),{});
  const path = '/v1/me/likes/a/work/same';
  assert.equal((await s.request(path,{method:'PATCH',data:{liked:true},token:''})).status,401);
  assert.equal((await s.request('/v1/me/likes/a',{token:''})).status,401);
  for(let index=0;index<2;index++) assert.equal((await s.request(path,{method:'PATCH',data:{liked:true},tenant:'b'})).status,200);
  assert.equal((await s.db.prepare('SELECT COUNT(*) AS count FROM resource_likes').first()).count,1);
  assert.deepEqual((await (await s.request('/v1/me/likes/a/states',{tenant:'b'})).json()).works,['same']);
  assert.deepEqual((await (await s.request('/v1/me/likes/a/states')).json()).works,[]);
  assert.equal((await (await s.request('/v1/me/likes/a?kind=service',{tenant:'b'})).json()).total,0);
  await s.request('/v1/me/likes/a/service/same',{method:'PATCH',data:{liked:true},tenant:'b'});
  assert.equal((await (await s.request('/v1/me/likes/a?kind=service',{tenant:'b'})).json()).total,1);
  for(let index=0;index<2;index++) assert.equal((await s.request(path,{method:'PATCH',data:{liked:false},tenant:'b'})).status,200);
  assert.equal((await (await s.request('/v1/me/likes/a',{tenant:'b'})).json()).total,0);
  assert.equal((await (await s.request('/v1/me')).json()).quota.usedBytes,0);
});

test('喜欢拒绝不存在、隐藏和未发布内容，严格校验字段及页码', async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  const value={...home('a'),services:[{id:'hidden',name:'隐藏套餐',cover:'',amount:null,description:'',published:false}]};
  await seedHome(s.db,"a",JSON.stringify(value),{});
  assert.equal((await s.request('/v1/me/likes/a/service/hidden',{method:'PATCH',data:{liked:true}})).status,404);
  assert.equal((await s.request('/v1/me/likes/a/work/missing',{method:'PATCH',data:{liked:true}})).status,404);
  assert.equal((await s.request('/v1/me/likes/absent')).status,404);
  for(const data of [{},{liked:1},{liked:true,actorId:'b'}])assert.equal((await s.request('/v1/me/likes/a/work/missing',{method:'PATCH',data})).status,400);
  for(const query of ['kind=other','page=0','page=-1','page=1.5','page=NaN','page=9007199254740992'])assert.equal((await s.request('/v1/me/likes/a?'+query)).status,400);
  await s.db.prepare("UPDATE home_settings SET published=0 WHERE tenant_id='a'").run();
  assert.equal((await s.request('/v1/me/likes/a')).status,404);
  assert.equal((await s.request('/v1/me/likes/a/share',{method:'POST',data:{}})).status,404);
});

test('喜欢分页按有效内容计数，下架和删除资源不泄漏', async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  const works=Array.from({length:23},(_,index)=>({id:'work-'+String(index).padStart(2,'0'),name:'作品'+index,cover:'',images:[],categoryId:'',description:''}));
  await seedHome(s.db,"a",JSON.stringify({...home('a'),works}),{});
  for(const [index,work]of works.entries())await s.db.prepare('INSERT INTO resource_likes VALUES(?,?,?,?,?,?)').bind('b','a','work',work.id,1,index).run();
  const pages=await Promise.all([1,2,3,4].map(async page=>(await s.request('/v1/me/likes/a?page='+page,{tenant:'b'})).json()));
  assert.deepEqual(pages.map(page=>page.items.length),[10,10,3,0]);
  assert.equal(new Set(pages.flatMap(page=>page.items.map(item=>item.id))).size,23);
  assert.equal(pages[0].items[0].id,'work-22');
  await seedHome(s.db,"a",JSON.stringify({...home('a'),works:works.slice(0,21)}),{});
  const visible=await(await s.request('/v1/me/likes/a',{tenant:'b'})).json();assert.equal(visible.total,21);assert.equal(visible.items[0].id,'work-20');
});

test('喜欢分享使用独立随机凭据，只读本主页公开且仍存在的资源', async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  const service={id:'package',name:'套餐',cover:'',amount:100,description:''};
  await seedHome(s.db,"a",JSON.stringify({...home('a'),services:[service]}),{});
  await s.request('/v1/me/likes/a/service/package',{method:'PATCH',data:{liked:true},tenant:'b'});
  const prepare=()=>s.request('/v1/me/likes/a/share',{method:'POST',data:{},tenant:'b'}).then(response=>response.json());
  const [first,again]=await Promise.all([prepare(),prepare()]);assert.match(first.shareKey,/^[a-f0-9]{64}$/);assert.equal(first.shareKey,again.shareKey);
  const path='/v1/public/homes/a/likes/'+first.shareKey+'?kind=service';
  const shared=await(await s.request(path,{token:''})).json();assert.equal(shared.total,1);assert.equal(shared.items[0].name,'套餐');
  assert.equal((await s.request('/v1/public/homes/b/likes/'+first.shareKey,{token:''})).status,404);
  assert.equal((await s.request('/v1/public/homes/a/likes/'+'0'.repeat(64),{token:''})).status,404);
  assert.equal((await s.request(path,{method:'PATCH',data:{liked:false},token:''})).status,404);
  await seedHome(s.db,"a",JSON.stringify({...home('a'),services:[{...service,published:false}]}),{});
  assert.equal((await(await s.request(path,{token:''})).json()).total,0);
  await s.db.prepare("UPDATE home_settings SET published=0 WHERE tenant_id='a'").run();
  assert.equal((await s.request(path,{token:''})).status,404);
});

test('编辑旧套餐保留专用详情参数和图片保存权限', async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  const mediaId=await coverUpload(s,'service-detail');
  const created=await(await s.request('/v1/me/services',{method:'POST',data:{requestKey:'detail',name:'原套餐',images:[{mediaId}]}})).json();
  const current=(await(await s.request('/v1/me')).json()).home;
  const parameters={type:1,shootTime:'2小时',ypTotal:100,jxTotal:20,finishWay:'网盘',dressNumber:2,makeup:1};
  current.services[0]={...current.services[0],serviceParameters:parameters,imageSavingAllowed:true};
  await seedHome(s.db,"a",JSON.stringify(current),{});
  const changed=await s.request('/v1/me/services/'+created.service.id,{method:'PATCH',data:{name:'编辑后'}});
  assert.equal(changed.status,200);const value=(await changed.json()).service;
  assert.deepEqual(value.serviceParameters,parameters);assert.equal(value.imageSavingAllowed,true);
  const visible=await(await s.request('/v1/public/homes/a',{token:''})).json();
  assert.deepEqual(visible.services[0].serviceParameters,parameters);
});

test("公开案例按分类和原顺序分页，仅展示已发布主页且不导出账户字段", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  await s.db.prepare("INSERT INTO example_categories VALUES('photo','摄影',0),('video','电影',1),('empty','空分类',2)").run();
  for (let index = 0; index < 23; index++) await s.db.prepare("INSERT INTO example_entries VALUES(?,?,?,?,?,?,?)")
    .bind(String(index), index % 2 ? 'video' : 'photo', 'a', `https://media.example.com/${index}.jpg`, `案例${index}`, '公开简介', index).run();
  await s.db.prepare("INSERT INTO example_entries VALUES('hidden','photo','b','https://media.example.com/h.jpg','未发布','',24)").run();
  await s.db.prepare("UPDATE home_settings SET published=0 WHERE tenant_id='b'").run();
  assert.deepEqual(await (await s.request('/v1/public/example-categories', {token: ''})).json(), [{id:'photo',name:'摄影'},{id:'video',name:'电影'},{id:'empty',name:'空分类'}]);
  const all = [];
  for (let page=1;page<=4;page++) {
    const response=await s.request(`/v1/public/examples?page=${page}`, {token:''});assert.equal(response.status,200);
    const result=await response.json();assert.equal(result.total,23);assert.equal(result.page,page);all.push(...result.items);
  }
  assert.deepEqual(all.map(item=>item.id), Array.from({length:23},(_,index)=>String(index)));
  assert.deepEqual(Object.keys(all[0]).sort(), ['categoryId','homeId','homeName','id','imageUrl','synopsis']);
  const photo=await (await s.request('/v1/public/examples?category=photo',{token:''})).json();assert.equal(photo.total,12);assert(photo.items.every(item=>item.categoryId==='photo'));
  assert.deepEqual((await (await s.request('/v1/public/examples?category=empty',{token:''})).json()).items,[]);
  assert.deepEqual((await (await s.request('/v1/public/examples?category=unknown',{token:''})).json()).items,[]);
  assert(!JSON.stringify(all).includes('quota'));assert(!JSON.stringify(all).includes('token'));
});

test("案例拒绝非法页码和超长分类，读取保持账户版本及额度", async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());const before=await (await s.request('/v1/me')).json();
  for(const query of ['page=0','page=-1','page=1.5','page=NaN','page=1e2','page=1000001','category='+ 'x'.repeat(81)])
    assert.equal((await s.request('/v1/public/examples?'+query,{token:''})).status,400);
  assert.equal((await s.request('/v1/public/examples?category='+encodeURIComponent("' OR 1=1 --"),{token:''})).status,200);
  assert.deepEqual(await (await s.request('/v1/me')).json(),before);
  assert.equal((await s.request('/v1/public/examples',{method:'POST',token:'',data:{}})).status,404);
});

test("公众号路径只使用当前会话账户标识，保持三条原版入口且不暴露凭据", async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  const before=await(await s.request('/v1/me')).json();
  for(const tenant of ['a','b']){
    const response=await s.request('/v1/me/official-account-paths',{tenant});assert.equal(response.status,200);
    const result=await response.json();assert.equal(result.eligible,true);assert.equal(result.website,'https://one-folio.cloud/');
    assert.deepEqual(result.items.map(item=>item.name),['首页','作品页','关于页']);
    assert.deepEqual(result.items.map(item=>item.path),['pageIndex','page-work','page-about'].map(page=>`pages/tab-page/${page}?uid=${Buffer.from(tenant).toString('base64')}&isShare=1`));
    assert(!JSON.stringify(result).includes('token'));assert(!JSON.stringify(result).includes('password'));
  }
  assert.equal((await s.request('/v1/me/official-account-paths',{token:''})).status,401);
  assert.deepEqual(await(await s.request('/v1/me')).json(),before);
  const guide=await(await s.request('/v1/public/official-account-guide',{token:''})).json();assert.equal(guide.images.length,3);assert(guide.images.every(url=>url.startsWith('https://media.one-folio.cloud/yingji/published/_system/20261116/')));
});

test("公众号会员入口与原版未开通、到期、基础至团队及旧数据规则一致",async t=>{
  const s=await setup();t.after(()=>s.runtime.dispose());
  for(const [plan,memberStatus,eligible]of [['basic',1,true],['advanced',2,true],['professional',3,true],['team',4,true],['advanced',0,false],['advanced',5,false],['basic',6,true],['basic',undefined,true]]){
    await seedHome(s.db,'a',JSON.stringify({...home('a'),memberStatus}),{plan:plan});
    assert.equal((await(await s.request('/v1/me/official-account-paths')).json()).eligible,eligible);
  }
});

test("水印旧主页默认关闭，读取及草稿预览不修改内容、版本和额度", async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());const before=await(await s.request('/v1/me')).json();
  const info=await(await s.request('/v1/me/watermark')).json();assert.deepEqual(info.config,{enabled:false,content:'片刻留光',distribution:0,transparency:25});assert.equal(info.eligible,true);
  const base='https://media.one-folio.cloud/yingji/published/_system/20261116/coast.jpg?imageMogr2/thumbnail/1000x/quality/75/interlace/1';assert.equal(info.previewUrl,base);
  for(const config of [{...info.config,enabled:true,content:''},{...info.config,content:'草稿'}]){
    const response=await s.request('/v1/me/watermark/preview',{method:'POST',data:config});assert.equal(response.status,200);
  }
  assert.deepEqual(await(await s.request('/v1/me')).json(),before);
  assert.equal((await s.request('/v1/me/watermark',{token:''})).status,401);
});

test("三种水印分布预览与原版公开模板参数一致，预览透明度固定25",async t=>{
  const s=await setup();t.after(()=>s.runtime.dispose());const base='https://media.one-folio.cloud/yingji/published/_system/20261116/coast.jpg?imageMogr2/thumbnail/1000x/quality/75/interlace/1|watermark/2/text/5Zu-56eA5Li76aG1/fontsize/39/dissolve/25';
  for(const[distribution,tail]of [[0,'/gravity/SouthEast/dx/45/dy/20/fill/I0ZGRkZGRg/shadow/15'],[1,'/gravity/center/fill/I0ZGRkZGRg/shadow/15'],[2,'/gravity/SouthEast/dx/45/dy/20/fill/I0ZGRkZGRg/batch/1/spacing/80/degree/45/shadow/15']]){
    const response=await s.request('/v1/me/watermark/preview',{method:'POST',data:{enabled:true,content:'图秀主页',distribution,transparency:80}});assert.equal(response.status,200);assert.equal((await response.json()).url,base+tail);
  }
});

test("水印保存和关闭影响当前账号访客图片参数，其他字段及账号保持",async t=>{
  const s=await setup();t.after(()=>s.runtime.dispose());const before=await(await s.request('/v1/me')).json(),other=await(await s.request('/v1/me',{tenant:'b'})).json();
  const config={enabled:true,content:'水印联调',distribution:2,transparency:40};
  const saved=await s.request('/v1/me/watermark',{method:'PATCH',data:config});assert.equal(saved.status,200);
  const publicHome=await(await s.request('/v1/public/homes/a',{token:''})).json();assert.deepEqual(publicHome.watermark,config);assert(publicHome.watermarkSuffix.includes('/fontsize/46/dissolve/40'));assert(publicHome.watermarkSuffix.endsWith('/batch/1/spacing/80/degree/45/shadow/15'));
  const after=await(await s.request('/v1/me')).json();assert.deepEqual({...after.home,watermark:undefined,watermarkSuffix:undefined},{...before.home,watermark:undefined,watermarkSuffix:undefined});assert.deepEqual(after.quota,before.quota);assert.equal(after.version,before.version+1);assert.deepEqual(await(await s.request('/v1/me',{tenant:'b'})).json(),other);
  await s.request('/v1/me/watermark',{method:'PATCH',data:{...config,enabled:false}});assert.equal((await(await s.request('/v1/public/homes/a',{token:''})).json()).watermarkSuffix,undefined);
});

test("水印拒绝越界、未知字段和外部账号参数，失败不修改状态",async t=>{
  const s=await setup();t.after(()=>s.runtime.dispose());const data={enabled:true,content:'水印',distribution:0,transparency:25},before=await(await s.request('/v1/me')).json();
  for(const patch of [{enabled:1},{content:''},{content:'字'.repeat(11)},{distribution:'0'},{distribution:3},{transparency:0},{transparency:101},{transparency:1.5},{userId:'b'},{id:'other'}])assert.equal((await s.request('/v1/me/watermark',{method:'PATCH',data:{...data,...patch}})).status,400);
  assert.deepEqual(await(await s.request('/v1/me')).json(),before);
});

test("基础至团队会员可以保存，未开通及到期不能修改，已有水印效果保留",async t=>{
  const s=await setup();t.after(()=>s.runtime.dispose());const config={enabled:true,content:'QA',distribution:1,transparency:25};
  for(const[plan,memberStatus,allowed]of [['basic',1,true],['advanced',2,true],['professional',3,true],['team',4,true],['basic',6,true],['advanced',0,false],['advanced',5,false]]){
    await seedHome(s.db,'a',JSON.stringify({...home('a'),memberStatus,watermark:config}),{plan:plan});
    const before=await(await s.request('/v1/me')).json();const response=await s.request('/v1/me/watermark',{method:'PATCH',data:config});assert.equal(response.status,allowed?200:403);
    if(!allowed){assert.deepEqual(await(await s.request('/v1/me')).json(),before);assert.equal((await(await s.request('/v1/me/watermark')).json()).config.enabled,false);assert((await(await s.request('/v1/public/homes/a',{token:''})).json()).watermarkSuffix);}
  }
});

test("摄影日历绑定当前会话且只读，旧主页使用自有AI默认图，分享码明确未配置", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const before = await (await s.request('/v1/me')).json();
  assert.equal((await s.request('/v1/me/photo-calendar', {token: ''})).status, 401);
  const first = await (await s.request('/v1/me/photo-calendar?userId=b')).json();
  assert.equal(first.homeId, 'a'); assert.equal(first.name, before.home.name);
  assert.equal(typeof first.quote, 'string'); assert(first.quote.length > 0);
  assert.equal(first.shareCodeUrl, ''); assert.equal(first.formalShareCodeAvailable, false);
  assert.equal(first.cover, 'https://media.one-folio.cloud/yingji/published/_system/20261116/coast.jpg');
  const second = await (await s.request('/v1/me/photo-calendar', {tenant: 'b'})).json();
  assert.equal(second.homeId, 'b'); assert.equal(second.name, home('b').name);
  assert.deepEqual(await (await s.request('/v1/me')).json(), before);
  const current = {...home('a'), shareCover: 'https://media.example.com/share.jpg', covers: ['https://media.example.com/cover.jpg']};
  await seedHome(s.db,'a',JSON.stringify(current),{});
  assert.equal((await (await s.request('/v1/me/photo-calendar')).json()).cover, current.shareCover);
  delete current.shareCover;
  await seedHome(s.db,'a',JSON.stringify(current),{});
  assert.equal((await (await s.request('/v1/me/photo-calendar')).json()).cover, current.covers[0]);
});

test("首次介绍公开提供四张自有演示轮播，任意账号参数不改动主页与配额", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const before = await (await s.request('/v1/me')).json();
  const response = await s.request('/v1/public/home-introduction?userId=b', {token: ''});
  assert.equal(response.status, 200);
  const items = await response.json();
  assert.deepEqual(items.map(item => item.title), ['专属主页 一键生成', '作品展示 有的放矢', '多种模版 随意选择', '访客跟踪 一览无余']);
  assert.deepEqual(items.map(item => new URL(item.img).pathname.split('/').pop()), ['introduction-home.jpg', 'introduction-works.jpg', 'introduction-templates-v2.jpg', 'introduction-visitors.jpg']);
  assert(items.every(item => item.subTitle.length > 0));
  assert.deepEqual(await (await s.request('/v1/me')).json(), before);
});

test("访客作品列表会员状态由服务端计算，旧字段与伪造公开标记不覆盖真实权益", async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  for(const [level,expected] of [[undefined,true],[0,false],[5,false],[1,true],[2,true],[3,true],[4,true],[6,true]]){
    const value={...home('a'),memberStatus:level,workListMemberActive:!expected};
    await seedHome(s.db,'a',JSON.stringify(value),{});
    const before=await(await s.request('/v1/me')).json();
    const response=await s.request('/v1/public/homes/a?userId=b',{token:''});assert.equal(response.status,200);
    assert.equal((await response.json()).workListMemberActive,expected);
    assert.deepEqual(await(await s.request('/v1/me')).json(),before);
  }
});

test("PC原版密码登录契约、会话、配额与未配置能力", async (t) => {
  const s = await setup({ quota: 1024 ** 3 });
  t.after(() => s.runtime.dispose());
  await s.db.prepare("UPDATE tenants SET phone=?,password_hash=?,password_disabled=? WHERE id=?").bind("18800001104",hashPassword("desktop-password"),0,"a").run();
  const login = await s.request("/v1/desktop/user/login", {
    method: "POST",
    token: "",
    data: {
      loginType: 0,
      phone: "18800001104",
      passWord: "desktop-password",
      regSource: 3,
    },
  });
  assert.equal(login.status, 200);
  const session = (await login.json()).data;
  assert.equal(session.userBaseInfo.id, "a");
  assert.match(session.token, /^[a-f0-9]{64}$/);
  assert.equal(
    (await s.request("/v1/desktop/user/getCurrentLogin", { token: "" })).status,
    401,
  );
  assert.equal(
    (await s.request("/v1/desktop/userCustomer/add?name=forged")).status,
    400,
  );
  assert.equal(
    (await s.request("/v1/desktop/userCustomer/unknown")).status,
    404,
  );
  assert.equal(
    (await s.request("/v1/desktop/pay/wxPcPay", { method: "POST", data: {} }))
      .status,
    503,
  );
  const capacity = (
    await (await s.request("/v1/desktop/capacity/getCurrentLogin")).json()
  ).data;
  assert.equal(capacity.surplusStorage, 1);
  assert.equal(capacity.localOnly, false);
  assert.equal(
    (
      await s.request("/v1/auth/logout", {
        method: "POST",
        token: session.token,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await s.request("/v1/desktop/user/getCurrentLogin", {
        token: session.token,
      })
    ).status,
    401,
  );
});

test("PC客户和档期持久化、部分修改、筛选与租户隔离", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const pc = async (path, data, tenant = "a") => {
    const response = await s.request("/v1/desktop/" + path, {
      method: data === undefined ? "GET" : "POST",
      data,
      tenant,
    });
    assert.equal(response.status, 200, await response.clone().text());
    return (await response.json()).data;
  };
  const customer = await pc("userCustomer/add", {
    name: "PC客户",
    phone: "13800000000",
    notes: "保留备注",
  });
  await pc("userCustomer/edit", { id: customer.id, name: "已编辑客户" });
  assert.equal(
    (await pc("userCustomer/getById?id=" + customer.id)).notes,
    "保留备注",
  );
  assert.equal((await pc("userCustomer/getCurrentLogin", {})).total, 1);
  assert.equal((await pc("userCustomer/getCurrentLogin", {}, "b")).total, 0);
  assert.equal(
    (
      await s.request("/v1/desktop/userCustomer/edit", {
        method: "POST",
        tenant: "b",
        data: { id: customer.id, name: "越权" },
      })
    ).status,
    400,
  );
  const schedule = await pc("schedule/add", {
    isPending: 1,
    userCustomerInfos: [{ id: customer.id, name: "已编辑客户" }],
  });
  assert.equal(
    (await pc("schedule/list", { isPending: 1 }))[0].customerName,
    "已编辑客户",
  );
  await pc("schedule/editV2", {
    id: schedule.id,
    isPending: 0,
    startTime: "2026-11-05 10:00:00",
  });
  assert.equal(
    (
      await pc("schedule/list", {
        startTime: "2026-11-01",
        endTime: "2026-11-30",
        isPending: 0,
      })
    ).length,
    1,
  );
  await pc("scheduleSetting/edit", { dailySingleQuantity: 5 });
  await pc("scheduleSetting/edit", { openSchedule: "1;2;3" });
  assert.equal(
    (await pc("scheduleSetting/getCurrentLogin")).dailySingleQuantity,
    5,
  );
  await pc("schedule/remove", { id: schedule.id });
  assert.equal((await pc("schedule/getScheduleTotal")).total, 0);
  await pc("userCustomer/remove", { id: customer.id });
  assert.equal((await pc("userCustomer/getCurrentLogin", {})).total, 0);
});

test("PC选片逐行入库、批量返回ID、照片删除和拍摄时间保持项目隔离", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const pc = async (path, data) => {
    const response = await s.request("/v1/desktop/" + path, {
      method: data === undefined ? "GET" : "POST",
      data,
    });
    assert.equal(response.status, 200, await response.clone().text());
    return (await response.json()).data;
  };
  const first = await pc("selectPhoto/add", { name: "第一项目" }),
    second = await pc("selectPhoto/add", { name: "第二项目" });
  const ids = await pc("selectPhoto/uploadSelectPhotoDetail", [
    { selectPhotoId: first, name: "a.jpg", type: 0 },
  ]);
  const other = await pc("selectPhoto/uploadSelectPhotoDetail", [
    { selectPhotoId: second, name: "b.jpg", type: 0 },
  ]);
  assert.notEqual(ids[0], other[0]);
  await pc("selectPhoto/updateShootingTime", [
    { id: ids[0], shootingTime: "2026-11-05 10:00:00" },
  ]);
  assert.equal(
    (await pc("selectPhoto/getByIdPage", { id: first, type: 0 })).items[0]
      .shootingTime,
    "2026-11-05 10:00:00",
  );
  await pc("selectPhoto/batchRemoveDetail", { ids });
  assert.equal(
    (await pc("selectPhoto/getByIdV2", { id: first })).oriPicTotal,
    0,
  );
  assert.equal(
    (await pc("selectPhoto/getByIdV2", { id: second })).oriPicTotal,
    1,
  );
  await pc("selectPhoto/remove", { id: second });
  assert.equal(
    (
      await s.db.prepare("SELECT count(*) n FROM selection_photos").first()
    ).n,
    0,
  );
  assert.equal(
    (await pc("selectPhoto/pageListV2", { param: { nameOrShowId: "第一" } }))
      .total,
    1,
  );
});

test("PC布局与套餐写入同一主页，移动端修改后PC读取最新值", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const request = async (path, data) => {
    const response = await s.request("/v1/desktop/" + path, {
      method: data === undefined ? "GET" : "POST",
      data,
    });
    assert.equal(response.status, 200, await response.clone().text());
    return (await response.json()).data;
  };
  const config = await request("config/queryUserLayoutType");
  await request("config/edit", { ...config, configValue: "2" });
  assert.equal(
    (await (await s.request("/v1/me")).json()).home.workDisplay.layoutType,
    2,
  );
  assert.equal(
    (
      await s.request("/v1/me/work-display", {
        method: "PATCH",
        data: { layoutType: 3 },
      })
    ).status,
    200,
  );
  assert.equal((await request("config/queryUserLayoutType")).configValue, "3");
  const authorized = await (
    await s.request("/v1/me/uploads", {
      method: "POST",
      data: upload("desktop-service"),
    })
  ).json();
  s.objects.set("/" + authorized.upload.formData.key, {
    id: authorized.id,
    size: 100,
    mime: "image/png",
  });
  const completed = await (
    await s.request("/v1/me/uploads/" + authorized.id + "/complete", {
      method: "POST",
    })
  ).json();
  const service = await request("servicePackage/add", {
    name: "PC套餐",
    amount: 800,
    deposit: 200,
    serviceDetails: "两小时",
    servicePackagePics: [{ url: completed.url, isCover: 1 }],
  });
  const canonical = (await (await s.request("/v1/me")).json()).home.services[0];
  assert.equal(canonical.id, String(service.id));
  assert.equal(canonical.description, "两小时");
  assert.equal(
    (
      await s.request("/v1/me/services/" + canonical.id, {
        method: "PATCH",
        data: { name: "移动端改名" },
      })
    ).status,
    200,
  );
  assert.equal(
    (await request("servicePackage/getById?id=" + canonical.id)).name,
    "移动端改名",
  );
});

test("PC作品复用已确认媒体并拒绝跨租户和本机路径，访问密码只存散列", async (t) => {
  const s = await setup({ quota: 10000 });
  t.after(() => s.runtime.dispose());
  const authorized = await (
    await s.request("/v1/me/uploads", {
      method: "POST",
      data: upload("desktop-image"),
    })
  ).json();
  s.objects.set("/" + authorized.upload.formData.key, {
    id: authorized.id,
    size: 100,
    mime: "image/png",
  });
  const completed = await (
    await s.request("/v1/me/uploads/" + authorized.id + "/complete", {
      method: "POST",
    })
  ).json();
  const project = (await (await s.request("/v1/desktop/selectPhoto/add", {
    method: "POST", data: {name: "照片重试项目"},
  })).json()).data;
  const photos = [{selectPhotoId: project, picUrl: completed.url, name: "retry.png", type: 0}];
  const firstPhotos = await (await s.request("/v1/desktop/selectPhoto/uploadSelectPhotoDetail", {method: "POST", data: photos})).json();
  const retryPhotos = await (await s.request("/v1/desktop/selectPhoto/uploadSelectPhotoDetail", {method: "POST", data: photos})).json();
  assert.deepEqual(retryPhotos.data, firstPhotos.data);
  const work = {
    name: "PC作品",
    coverUrl: completed.url,
    opusDetailsInfos: [{ url: completed.url, type: 0, isCover: 1 }],
    password: "Ab9XyQ",
  };
  for (const [tenant, payload] of [
    ["b", work],
    ["a", { ...work, coverUrl: "file:///private/photo.raw" }],
  ])
    assert.equal(
      (
        await s.request("/v1/desktop/opus/add", {
          method: "POST",
          tenant,
          data: payload,
        })
      ).status,
      400,
    );
  const response = await s.request("/v1/desktop/opus/add", {
    method: "POST",
    data: work,
  });
  assert.equal(response.status, 200, await response.clone().text());
  const row = (await response.json()).data;
  assert(!JSON.stringify(row).includes("Ab9XyQ"));
  const tenant = await inspectTenant(s.db,"a",["home_json"]);
  assert(!tenant.home_json.includes("Ab9XyQ"));
  assert(tenant.home_json.includes("accessPasswordHash"));
  assert.equal(
    (await (await s.request("/v1/public/homes/a", { token: "" })).json())
      .works[0].images.length,
    0,
  );
  await s.request("/v1/desktop/opus/edit", {
    method: "POST",
    data: { id: row.id, name: "保留密码" },
  });
  assert.equal(
    (await (await s.request("/v1/me")).json()).home.works[0]
      .accessPasswordEnabled,
    true,
  );
});

test("PC并发写冲突返回409且整个业务事务回滚", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const responses = await Promise.all(
    Array.from({ length: 6 }, (_, i) =>
      s.request("/v1/desktop/userCustomer/add", {
        method: "POST",
        data: { name: "并发" + i },
      }),
    ),
  );
  assert(responses.some((response) => response.status === 200));
  assert(
    responses.every((response) => [200, 409].includes(response.status)),
    await Promise.all(responses.map((response) => response.clone().text())),
  );
  const success = responses.filter(
    (response) => response.status === 200,
  ).length;
  const rows = (
    await (await s.request("/v1/desktop/userCustomer/getCurrentLogin")).json()
  ).data;
  assert.equal(rows.total, success);
});

test("作品分类支持新建、重命名和删除，保留作品并同步多分类引用，账号间隔离", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const first = await s.request("/v1/me/categories", {
    method: "POST",
    data: { name: "人像写真" },
  });
  assert.equal(first.status, 201);
  const a = (await first.json()).home.categories[0];
  const second = await (
    await s.request("/v1/me/categories", {
      method: "POST",
      data: { name: "旅行" },
    })
  ).json();
  const b = second.home.categories[0];
  const value = second.home;
  value.works = [
    {
      id: "work",
      name: "保留作品",
      cover: "",
      images: [],
      description: "",
      categoryId: a.id,
      categoryIds: [a.id, b.id],
      categoryNames: [a.name, b.name],
    },
  ];
  await seedHome(s.db,"a",JSON.stringify(value),{});
  for (const method of ["PATCH", "DELETE"])
    assert.equal(
      (
        await s.request("/v1/me/categories/" + a.id, {
          method,
          tenant: "b",
          data: { name: "越权" },
        })
      ).status,
      404,
    );
  const changed = await (
    await s.request("/v1/me/categories/" + a.id, {
      method: "PATCH",
      data: { name: "人像" },
    })
  ).json();
  assert.deepEqual(changed.home.works[0].categoryNames, ["人像", "旅行"]);
  const removed = await (
    await s.request("/v1/me/categories/" + a.id, { method: "DELETE" })
  ).json();
  assert.equal(removed.home.works.length, 1);
  assert.deepEqual(removed.home.works[0].categoryIds, [b.id]);
  assert.equal(removed.home.works[0].categoryId, b.id);
  assert.deepEqual(removed.home.works[0].categoryNames, ["旅行"]);
  const noCategory = await (
    await s.request("/v1/me/categories/" + b.id, { method: "DELETE" })
  ).json();
  assert.deepEqual(noCategory.home.works[0].categoryIds, []);
  assert.equal(noCategory.home.works[0].categoryId, "");
});

test("分类封面只接受本账号完成的图片，分类排序必须是完整且无重复的当前集合", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const mediaId = await coverUpload(s, "category-cover");
  const response = await s.request("/v1/me/categories", {
    method: "POST",
    data: { name: "封面分类", coverMediaId: mediaId },
  });
  assert.equal(response.status, 201);
  const first = (await response.json()).home.categories[0];
  assert(first.cover.startsWith("https://media.example.com/"));
  assert.equal(
    (
      await s.request("/v1/me/categories", {
        method: "POST",
        tenant: "b",
        data: { name: "越权封面", coverMediaId: mediaId },
      })
    ).status,
    400,
  );
  const other = await (
    await s.request("/v1/me/categories", {
      method: "POST",
      data: { name: "第二类" },
    })
  ).json();
  const ids = other.home.categories.map((item) => item.id);
  for (const invalid of [
    [],
    [ids[0], ids[0]],
    [...ids, "unknown"],
    ["foreign", ids[0]],
  ])
    assert.equal(
      (
        await s.request("/v1/me/categories/order", {
          method: "PATCH",
          data: { ids: invalid },
        })
      ).status,
      400,
    );
  const ordered = await (
    await s.request("/v1/me/categories/order", {
      method: "PATCH",
      data: { ids: [...ids].reverse() },
    })
  ).json();
  assert.deepEqual(
    ordered.home.categories.map((item) => item.id),
    [...ids].reverse(),
  );
  for (const data of [
    { name: "" },
    { name: "一二三四五六七八九十一二三" },
    { name: "正常", cover: "https://other.example.com/x.jpg" },
  ])
    assert.equal(
      (await s.request("/v1/me/categories", { method: "POST", data })).status,
      400,
    );
});

test("作品最多选择三个本账号分类，拒绝重复、越权与同时提交两种分类参数", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  for (let i = 0; i < 4; i++)
    await s.request("/v1/me/categories", {
      method: "POST",
      data: { name: "分类" + i },
    });
  const { home: value } = await (await s.request("/v1/me")).json();
  const ids = value.categories.map((item) => item.id);
  value.works = [
    {
      id: "work",
      name: "已有作品",
      cover: "",
      images: [],
      description: "",
      categoryId: "",
    },
  ];
  await seedHome(s.db,"a",JSON.stringify(value),{});
  const path = "/v1/me/works/work";
  assert.equal(
    (
      await s.request(path, {
        method: "PATCH",
        data: { categoryIds: ids.slice(0, 3) },
      })
    ).status,
    200,
  );
  const saved = await (await s.request("/v1/me")).json();
  assert.deepEqual(saved.home.works[0].categoryIds, ids.slice(0, 3));
  assert.deepEqual(
    saved.home.works[0].categoryNames,
    value.categories.slice(0, 3).map((item) => item.name),
  );
  for (const data of [
    { categoryIds: ids },
    { categoryIds: [ids[0], ids[0]] },
    { categoryIds: ["foreign"] },
    { categoryIds: [ids[0]], categoryId: ids[0] },
    { categoryIds: "bad" },
  ])
    assert.equal(
      (await s.request(path, { method: "PATCH", data })).status,
      400,
    );
  assert.equal(
    (await s.request(path, { method: "PATCH", data: { categoryIds: [] } }))
      .status,
    200,
  );
});

test("PC客户储值按分记账、幂等与余额不足回滚，编辑客户不能改余额", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const pc = (path, data) =>
    s.request("/v1/desktop/" + path, { method: "POST", data });
  const customer = (
    await (
      await pc("userCustomer/add", { name: "储值客户", phone: "13800000000" })
    ).json()
  ).data;
  const recharge = {
    customerId: customer.id,
    amount: 100.25,
    paymentMethod: 4,
    requestKey: "recharge-1",
  };
  assert.equal((await pc("customerStorage/recharge", recharge)).status, 200);
  assert.equal((await pc("customerStorage/recharge", recharge)).status, 200);
  const consume = {
    customerId: customer.id,
    amount: 40.1,
    consumptionItem: "线下拍摄服务",
    requestKey: "consume-1",
  };
  assert.equal((await pc("customerStorage/consumption", consume)).status, 200);
  assert.equal(
    (
      await pc("customerStorage/consumption", {
        ...consume,
        requestKey: "consume-2",
        amount: 100,
      })
    ).status,
    400,
  );
  assert.equal(
    (await pc("userCustomer/edit", { id: customer.id, storageBalance: 9999 }))
      .status,
    400,
  );
  const current = (
    await (await pc("userCustomer/getById", { id: customer.id })).json()
  ).data;
  assert.equal(current.storageBalance, 60.15);
  assert.equal(
    (
      await s.db.prepare("SELECT count(*) n FROM customer_ledger").first()
    ).n,
    2,
  );
  assert.equal(
    (
      await s.request("/v1/desktop/customerStorage/recharge", {
        method: "POST",
        tenant: "b",
        data: recharge,
      })
    ).status,
    400,
  );
});

test("PC导航和文字水印复用主页，固定菜单和会员权限由服务端校验", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const pc = async (path, data) =>
    s.request("/v1/desktop/" + path, {
      method: data === undefined ? "GET" : "POST",
      data,
    });
  const menus = (await (await pc("navigationMenu/getCurrentLogin")).json())
    .data;
  assert.equal(menus.length, 4);
  const works = menus.find((menu) => menu.menuType === 2);
  assert.equal(
    (await pc("navigationMenu/edit", { ...works, name: "摄影作品" })).status,
    200,
  );
  assert.equal(
    (await (await s.request("/v1/me")).json()).home.workTitle,
    "摄影作品",
  );
  assert.equal(
    (await pc("navigationMenu/edit", { ...works, isEnabled: 1 })).status,
    400,
  );
  assert.equal(
    (
      await pc("opusWatermarkSet/edit", {
        onOff: 1,
        content: "摄影作品",
        spreadType: 2,
        transparency: 30,
      })
    ).status,
    200,
  );
  assert.equal(
    (await (await s.request("/v1/me/watermark")).json()).config.content,
    "摄影作品",
  );
  assert.equal(
    (
      await s.request("/v1/me/watermark", {
        method: "PATCH",
        data: {
          enabled: false,
          content: "移动修改",
          distribution: 0,
          transparency: 40,
        },
      })
    ).status,
    200,
  );
  assert.equal(
    (await (await pc("opusWatermarkSet/getCurrentLogin")).json()).data.content,
    "移动修改",
  );
});

test("PC一万张照片元数据独立分页，项目备注不携带全部照片，删除项目原子清理", async (t) => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const pc = async (path, data) =>
    s.request("/v1/desktop/" + path, { method: "POST", data });
  const project = (
    await (await pc("selectPhoto/add", { name: "一万张元数据项目" })).json()
  ).data;
  await s.db.prepare("INSERT INTO selection_photos(tenant_id,project_id,id,type,selected,metadata) SELECT 'a',$1::text,id::text,0,0,jsonb_build_object('legacy',jsonb_build_object('id',id,'selectPhotoId',$1::bigint,'name','photo-'||id||'.raw','type',0,'isSelected',0)) FROM generate_series(1,10000) id").bind(project).run();
  const response = await pc("selectPhoto/getByIdV2", { id: project });
  assert.equal(response.status, 200);
  const metadata = (await response.json()).data;
  assert.equal(
    metadata.oriPicTotal,
    10000,
    JSON.stringify({ project, metadata }),
  );
  assert.equal(metadata.selectPhotoDetails.length, 0);
  assert(JSON.stringify(metadata).length < 2048);
  const page = (
    await (
      await pc("selectPhoto/getByIdPage", {
        id: project,
        type: 0,
        pageIndex: 2,
        pageSize: 100,
      })
    ).json()
  ).data;
  assert.equal(page.total, 10000);
  assert.equal(page.items.length, 100);
  assert.equal(
    (await pc("selectPhoto/edit", { ...metadata, remarks: "万张项目备注" }))
      .status,
    200,
  );
  assert.equal((await pc("selectPhoto/remove", { id: project })).status, 200);
  assert.equal(
    (
      await s.db.prepare("SELECT count(*) n FROM selection_photos").first()
    ).n,
    0,
  );
});


test("编辑作品只接受已有媒体或本账号确认上传，调整顺序和封面并保留设置及密码", async t => {
 const s=await setup();t.after(()=>s.runtime.dispose());const first=await coverUpload(s,'edit-first'), second=await coverUpload(s,'edit-second'), third=await coverUpload(s,'edit-third');
 const created=await(await s.request('/v1/me/works',{method:'POST',data:{name:'媒体编辑',mediaIds:[first,second],accessPassword:'Ab12',layout:2}})).json();const id=created.work.id, [a,b]=created.work.images;
 assert.equal((await s.request('/v1/me/works/'+id,{method:'PATCH',data:{media:[{url:b+'?q-signature=temporary'},{mediaId:third}],cover:{url:b}}})).status,200);
 const value=await(await s.request('/v1/me')).json();const work=value.home.works[0];assert.equal(work.images.length,2);assert.equal(work.images[0],b);assert.equal(work.cover,b);assert.equal(work.detail.layout,2);assert.equal(work.accessPasswordEnabled,true);assert.equal(work.detail.media[0].isCover,true);
 const visible=await(await s.request('/v1/public/homes/a',{token:''})).json();assert.deepEqual(visible.works[0].images,[]);
 for(const data of [{media:[]},{media:[{url:a}]},{media:[{url:b.replace('media.example.com','foreign.example.com')}]},{media:[{url:b},{url:b}]},{media:[{mediaId:first,url:b}]}])assert.equal((await s.request('/v1/me/works/'+id,{method:'PATCH',data})).status,400);
 assert.equal((await s.request('/v1/me/works/'+id,{method:'PATCH',tenant:'b',data:{media:[{mediaId:third}]}})).status,404);
});

test("作品裁切封面与原图分别保存，重新编辑保留，换封面或清除时移除旧裁切引用", async t => {
 const s=await setup();t.after(()=>s.runtime.dispose());const first=await coverUpload(s,'crop-original'),second=await coverUpload(s,'crop-second'),cropped=await coverUpload(s,'crop-derivative');
 const response=await s.request('/v1/me/works',{method:'POST',data:{name:'裁切作品',mediaIds:[first,second],coverMediaId:first,cutCoverMediaId:cropped,coverAspectRatio:1.78}});assert.equal(response.status,201);
 const original=(await response.json()).work,id=original.id;assert(original.cutCover);assert.notEqual(original.cover,original.cutCover);assert.equal(original.coverAspectRatio,1.78);assert.equal(original.detail.media.length,2);assert(!original.images.includes(original.cutCover));
 let changed=await s.request('/v1/me/works/'+id,{method:'PATCH',data:{media:original.images.map(url=>({url})),cover:{url:original.cover+'?sign=new'},cutCover:{url:original.cutCover+'?sign=new'}}});assert.equal(changed.status,200);
 let work=(await changed.json()).home.works[0];assert.equal(work.cutCover,original.cutCover);assert.equal(work.coverAspectRatio,1.78);
 changed=await s.request('/v1/me/works/'+id,{method:'PATCH',data:{cover:{url:original.images[1]}}});assert.equal(changed.status,200);work=(await changed.json()).home.works[0];assert.equal(work.cutCover,'');assert.equal(work.coverAspectRatio,undefined);
 assert.equal((await s.request('/v1/me/works/'+id,{method:'PATCH',data:{cutCover:{mediaId:cropped},coverAspectRatio:1.78}})).status,200);
 changed=await s.request('/v1/me/works/'+id,{method:'PATCH',data:{cutCover:null,coverAspectRatio:null}});assert.equal(changed.status,200);work=(await changed.json()).home.works[0];assert.equal(work.cutCover,'');assert.equal(work.coverAspectRatio,undefined);
});

test("作品置顶图与封面独立读写，检查图片归属及加密作品保护", async t => {
  const s = await setup();
  t.after(() => s.runtime.dispose());
  const first = await coverUpload(s, "header-body-one");
  const second = await coverUpload(s, "header-body-two");
  const header = await coverUpload(s, "header-first");
  const replacement = await coverUpload(s, "header-second");
  const foreign = await coverUpload(s, "header-foreign", "image/png", "b");
  const video = await coverUpload(s, "header-video", "video/mp4");
  const created = await s.request("/v1/me/works", {method: "POST", data: {
    name: "独立置顶图", mediaIds: [first, second], coverMediaId: first, headerImageMediaId: header,
  }});
  assert.equal(created.status, 201, await created.clone().text());
  const {work} = await created.json();
  assert(work.headerImage);
  assert.notEqual(work.headerImage, work.cover);
  assert(!work.images.includes(work.headerImage));

  const path = "/v1/me/works/" + work.id;
  const patch = data => s.request(path, {method: "PATCH", data});
  const read = async () => (await (await s.request("/v1/me")).json()).home.works.find(item => item.id === work.id);
  assert.equal((await patch({cover: {url: work.images[1]}})).status, 200);
  assert.equal((await read()).headerImage, work.headerImage);
  assert.equal((await patch({headerImageMediaId: replacement})).status, 200);
  const edited = await read();
  assert.equal(edited.cover, work.images[1]);
  assert.notEqual(edited.headerImage, work.headerImage);
  assert.deepEqual(edited.images, work.images);
  for (const headerImageMediaId of [foreign, video, "missing"]) {
    assert.equal((await patch({headerImageMediaId})).status, 400);
  }
  assert.equal((await read()).headerImage, edited.headerImage);

  const publicWork = async () => (await (await s.request("/v1/public/homes/a", {token: ""})).json()).works.find(item => item.id === work.id);
  assert.equal((await publicWork()).headerImage, edited.headerImage);
  assert.equal((await patch({accessPassword: "Ab12"})).status, 200);
  assert.equal((await publicWork()).headerImage, undefined);
  assert.equal((await patch({headerImageMediaId: null})).status, 200);
  assert.equal((await read()).headerImage, undefined);
  assert.equal((await read()).cover, edited.cover);
});

test("裁切封面拒绝越权、未确认文件、视频及任意URL，无效比例不写入作品", async t => {
 const s=await setup({plan:'advanced'});t.after(()=>s.runtime.dispose());const image=await coverUpload(s,'crop-safe'),foreign=await coverUpload(s,'crop-foreign','image/png','b'),pending=await coverUpload(s,'crop-pending','image/png','a',false),video=await coverUpload(s,'crop-video','video/mp4');
 const data={name:'裁切校验',mediaIds:[image]};for(const cutCoverMediaId of [foreign,pending,video,'missing',null,{}])assert.notEqual((await s.request('/v1/me/works',{method:'POST',data:{...data,cutCoverMediaId}})).status,201);
 const work=(await(await s.request('/v1/me/works',{method:'POST',data})).json()).work;
 for(const input of [{cutCover:{url:'https://foreign.example/crop.png'}},{cutCover:{mediaId:foreign}},{cutCover:{mediaId:pending}},{cutCover:{mediaId:video}},{cutCover:{}},...[-1,0,1001,'1.78',{}].map(coverAspectRatio=>({coverAspectRatio}))])assert.notEqual((await s.request('/v1/me/works/'+work.id,{method:'PATCH',data:input})).status,200);
 assert.equal((await(await s.request('/v1/me')).json()).home.works[0].cutCover,undefined);
});

test("混合作品编辑保留图片、视频与独立封面，删除视频后恢复图片作品且套餐限额不放宽", async t => {
 const s=await setup({plan:'advanced'});t.after(()=>s.runtime.dispose());const image=await coverUpload(s,'mixed-photo'),video=await coverUpload(s,'mixed-video','video/mp4'),second=await coverUpload(s,'mixed-video-second','video/mp4');
 const created=await s.request('/v1/me/works',{method:'POST',data:{name:'混合编辑',mediaIds:[image,video]}});assert.equal(created.status,201);const work=(await created.json()).work;
 assert.equal(work.images.length,1);assert.equal(work.onlyHaveVideo,false);assert.equal(work.detail.media.length,2);
 const references=work.detail.media.map(item=>({url:item.url}));assert.equal((await s.request('/v1/me/works/'+work.id,{method:'PATCH',data:{media:[...references,{mediaId:second}]}})).status,400);
 let changed=await s.request('/v1/me/works/'+work.id,{method:'PATCH',data:{media:references,cover:{url:work.cover}}});assert.equal(changed.status,200);let value=(await changed.json()).home.works[0];assert.deepEqual(value.detail.media.map(item=>item.type),[0,1]);assert.equal(value.cover,work.cover);
 changed=await s.request('/v1/me/works/'+work.id,{method:'PATCH',data:{media:[{url:work.images[0]}]}});assert.equal(changed.status,200);value=(await changed.json()).home.works[0];assert.equal(value.videoUrl,undefined);assert.equal(value.onlyHaveVideo,false);assert.equal(value.detail.media.length,1);
 await s.db.prepare("UPDATE tenants SET plan='basic' WHERE id='a'").run();assert.equal((await s.request('/v1/me/works',{method:'POST',data:{name:'基础不可本地视频',mediaIds:[image,video]}})).status,403);
});

test("作品全局与分类顺序分开保存，拖动穿过置顶区同步置顶状态，拒绝漏项和越权", async t => {
 const s=await setup();t.after(()=>s.runtime.dispose());const value=home('a');value.categories=[{id:'one',name:'一',cover:''},{id:'two',name:'二',cover:''}];value.works=['first','second','third'].map((id,index)=>({id,name:id,cover:'',images:[],description:'',categoryId:index<2?'one':'two',pinned:index===0}));await seedHome(s.db,"a",JSON.stringify(value),{});
 assert.equal((await s.request('/v1/me/works/order',{method:'PATCH',data:{ids:['second','first','third'],draggedId:'second'}})).status,200);
 let current=(await(await s.request('/v1/me')).json()).home;assert.deepEqual(current.works.map(x=>x.id),['second','first','third']);assert(current.works[0].pinned);
 assert.equal((await s.request('/v1/me/works/order',{method:'PATCH',data:{ids:['first','third','second'],draggedId:'second'}})).status,200);current=(await(await s.request('/v1/me')).json()).home;assert.equal(current.works[2].pinned,false);
 assert.equal((await s.request('/v1/me/works/order',{method:'PATCH',data:{ids:['second','first'],categoryId:'one'}})).status,200);current=(await(await s.request('/v1/me')).json()).home;assert.deepEqual(current.works.map(x=>x.id),['first','third','second']);assert.equal(current.works.find(x=>x.id==='second').categoryOrder.one,0);
 for(const data of [{ids:['first']},{ids:['first','first','third']},{ids:['first','second','unknown']},{ids:['first','third'],categoryId:'one'},{ids:['first','second','third'],draggedId:'foreign'}])assert.equal((await s.request('/v1/me/works/order',{method:'PATCH',data})).status,400);
});

test("通用设置批量更新当前作品并用于新作品，非布尔字段不落库", async t => {
 const s=await setup();t.after(()=>s.runtime.dispose());const first=await coverUpload(s,'settings-image');
 const create=()=>s.request('/v1/me/works',{method:'POST',data:{name:'通用设置作品',mediaIds:[first]}});
 assert.equal((await create()).status,201);const config={imageSavingAllowed:false,showCreatedAt:false,showViewCount:false,shareHomeVisible:false};assert.equal((await s.request('/v1/me/work-settings',{method:'PATCH',data:config})).status,200);assert.equal((await create()).status,201);
 const current=await(await s.request('/v1/me')).json();assert.deepEqual(current.home.workDefaults,config);for(const work of current.home.works)for(const [key,value]of Object.entries(config))assert.equal(work.detail[key],value);
 for(const data of [{},{imageSavingAllowed:1},{layout:1}])assert.equal((await s.request('/v1/me/work-settings',{method:'PATCH',data})).status,400);
});

test("作品图片允许32MB并可保存为作品与封面，超出1字节拒绝，会员图片数量对应20/150/300", async t => {
 const s=await setup({quota:2**30,plan:'advanced'});t.after(()=>s.runtime.dispose());assert.equal((await(await s.request('/v1/me')).json()).capabilities.workImageMaxCount,300);
 const limit=32*1024*1024;
 assert.equal((await(await s.request('/v1/me')).json()).capabilities.workImageMaxBytes,limit);
 const response=await s.request('/v1/me/uploads',{method:'POST',data:{...upload('work-large',limit),purpose:'work-image'}});
 assert.equal(response.status,201);const large=await response.json();
 s.objects.set('/'+large.upload.formData.key,{size:limit,mime:'image/png',id:large.id});
 assert.equal((await s.request(`/v1/me/uploads/${large.id}/complete`,{method:'POST'})).status,200);
 const largeWorkResponse=await s.request('/v1/me/works',{method:'POST',data:{name:'32MB原图作品',mediaIds:[large.id],coverMediaId:large.id}});
 assert.equal(largeWorkResponse.status,201);const work=(await largeWorkResponse.json()).work;
 assert.equal((await s.request(`/v1/me/works/${work.id}`,{method:'PATCH',data:{media:[{mediaId:large.id}],cover:{mediaId:large.id},cutCover:{mediaId:large.id}}})).status,200);
 const rejected=await s.request('/v1/me/uploads',{method:'POST',data:{...upload('work-too-large',limit+1),purpose:'work-image'}});
 assert.equal(rejected.status,413);assert.match(await rejected.text(),/32MB，请压缩后上传/);
 assert.equal((await s.request('/v1/me/uploads',{method:'POST',data:upload('profile-too-large',limit)})).status,413);
 let value=home('a');value.memberStatus=0;await seedHome(s.db,"a",JSON.stringify(value),{});assert.equal((await(await s.request('/v1/me')).json()).capabilities.workImageMaxCount,20);
 value.memberStatus=2;await seedHome(s.db,"a",JSON.stringify(value),{plan:"basic"});assert.equal((await(await s.request('/v1/me')).json()).capabilities.workImageMaxCount,150);
 await s.db.prepare("UPDATE tenants SET plan='advanced' WHERE id='a'").run();const media=await coverUpload(s,'batch-work');const ids=Array.from({length:120},(_,index)=>'bulk-'+index);
 for(let start=0;start<ids.length;start+=20)await s.db.batch(ids.slice(start,start+20).flatMap(id=>[
  s.db.prepare("INSERT INTO uploads(id,tenant_id,request_key,original_name,mime,expected_size,staging_key,object_key,status,url,expires_at,created_at) SELECT ?,tenant_id,?,original_name,mime,expected_size,?,?,'reserved',?,expires_at,created_at FROM uploads WHERE id=?").bind(id,id,'staging/'+id,'published/'+id,'https://media.example.com/'+id+'.png',media),
  s.db.prepare("UPDATE uploads SET status='complete' WHERE id=?").bind(id)]));
 const result=await s.request('/v1/me/works',{method:'POST',data:{name:'超过100媒体引用',mediaIds:ids}});assert.equal(result.status,201);const created=(await result.json()).work;assert.equal(created.images.length,120);assert(created.images[119].endsWith('bulk-119.png'));
 assert.equal((await s.request('/v1/me/works',{method:'POST',data:{name:'重复引用',mediaIds:[media,media]}})).status,400);
});

test("大型既有作品媒体编辑允许超过32KiB的有效请求，但仍拒绝超过256KiB", async t => {
 const s=await setup();t.after(()=>s.runtime.dispose());const value=home('a');const images=Array.from({length:120},(_,index)=>'https://legacy.example.com/'+('segment/'.repeat(35))+index+'.jpg');value.works=[{id:'large',name:'大型作品',images,cover:images[0],categoryId:'',description:''}];await seedHome(s.db,"a",JSON.stringify(value),{});
 const media=images.map(url=>({url}));assert(Buffer.byteLength(JSON.stringify({media}))>32768);const r=await s.request('/v1/me/works/large',{method:'PATCH',data:{media,cover:{url:images[0]}}});assert.equal(r.status,200);assert.equal((await r.json()).home.works[0].images.length,120);
 assert.equal((await s.request('/v1/me/works/large',{method:'PATCH',data:{description:'x'.repeat(262145)}})).status,413);
});

test("推荐分类只接受服务端快照ID，保留原版名称和空封面，不接受覆盖字段", async t=>{
 const s=await setup();t.after(()=>s.runtime.dispose());
 const added=await s.request('/v1/me/categories',{method:'POST',data:{recommendationId:'1'}});assert.equal(added.status,201);const category=(await added.json()).home.categories[0];assert.equal(category.name,'写真');assert.equal(category.cover,'');
 for(const data of [{recommendationId:'missing'},{recommendationId:1},{recommendationId:null},{recommendationId:'1',name:'覆盖名称'},{recommendationId:'1',coverMediaId:'foreign'}])assert.equal((await s.request('/v1/me/categories',{method:'POST',data})).status,400);
 assert.equal((await s.request('/v1/me/categories/'+category.id,{method:'PATCH',data:{recommendationId:'2'}})).status,400);
 assert.equal((await s.request('/v1/me/categories',{method:'POST',token:'',data:{recommendationId:'2'}})).status,401);
 const current=(await(await s.request('/v1/me')).json()).home;assert.equal(current.categories.length,1);assert.equal(current.categories[0].name,'写真');
});

test("既有子分类用于作品归属与分类排序，名称解析和一级分类改名不损坏子分类引用",async t=>{
 const s=await setup();t.after(()=>s.runtime.dispose());const value=home('a');value.categories=[{id:'portrait',name:'人像',cover:'',children:[{id:'studio',name:'棚拍',cover:''},{id:'outdoor',name:'外景',cover:''}]}];await seedHome(s.db,"a",JSON.stringify(value),{});const media=await coverUpload(s,'child-work-photo');
 const saved=await s.request('/v1/me/works',{method:'POST',data:{name:'棚拍作品',mediaIds:[media],categoryIds:['portrait','studio']}});assert.equal(saved.status,201);const work=(await saved.json()).work;assert.deepEqual(work.categoryNames,['人像','棚拍']);
 const changed=await s.request('/v1/me/categories/portrait',{method:'PATCH',data:{name:'人像摄影'}});assert.equal(changed.status,200);let current=(await changed.json()).home;assert.deepEqual(current.works[0].categoryNames,['人像摄影','棚拍']);assert.equal(current.categories[0].children.length,2);
 assert.equal((await s.request('/v1/me/works/order',{method:'PATCH',data:{categoryId:'studio',ids:[work.id]}})).status,200);assert.equal((await s.request('/v1/me/works/'+work.id,{method:'PATCH',data:{categoryIds:['portrait','outdoor']}})).status,200);
 current=(await(await s.request('/v1/me')).json()).home;assert.deepEqual(current.works[0].categoryNames,['人像摄影','外景']);assert.equal((await s.request('/v1/me/works/'+work.id,{method:'PATCH',data:{categoryIds:['foreign-child']}})).status,400);
});

test("删除父分类同时解除子分类引用和独立排序，保留作品与其他归属",async t=>{
 const s=await setup();t.after(()=>s.runtime.dispose());const value=home('a');value.categories=[{id:'parent',name:'父类',cover:'',children:[{id:'child',name:'子类',cover:''}]},{id:'travel',name:'旅行',cover:''}];value.works=[{id:'work',name:'保留作品',images:[],cover:'',description:'',categoryId:'parent',categoryIds:['parent','child','travel'],categoryNames:['父类','子类','旅行'],categoryOrder:{parent:0,child:0,travel:1}}];await seedHome(s.db,"a",JSON.stringify(value),{});
 const changed=await s.request('/v1/me/categories/parent',{method:'DELETE'});assert.equal(changed.status,200);const currentHome=(await changed.json()).home;assert.equal(currentHome.works.length,1);assert.deepEqual(currentHome.works[0].categoryIds,['travel']);assert.deepEqual(currentHome.works[0].categoryNames,['旅行']);assert.deepEqual(currentHome.works[0].categoryOrder,{travel:1});
});

test("基础版创建视频号作品只引用封面，不产生本地视频或重复计入视频容量",async t=>{
 const s=await setup({plan:'basic'});t.after(()=>s.runtime.dispose());const cover=await coverUpload(s,'channel-cover');const quotaBefore=await inspectTenant(s.db,"a",["used_bytes","reserved_bytes"]);
 const response=await s.request('/v1/me/works',{method:'POST',data:{name:'视频号作品',mediaIds:[],channelVideos:[{feedId:'export/qa-feed',poster:{mediaId:cover}}],requestKey:'channel-create'}});assert.equal(response.status,201,await response.clone().text());
 const work=(await response.json()).work;assert.equal(work.onlyHaveVideo,true);assert.equal(work.picTotal,0);assert.deepEqual(work.images,[]);assert.equal(work.videoUrl,undefined);assert.equal(work.detail.media[0].type,2);assert.equal(work.detail.media[0].feedId,'export/qa-feed');assert.equal(work.cover,work.detail.media[0].poster);
 assert.deepEqual(await inspectTenant(s.db,"a",["used_bytes","reserved_bytes"]),quotaBefore);
 const publicHome=await(await s.request('/v1/public/homes/a',{token:''})).json();assert.equal(publicHome.works[0].detail.media[0].feedId,'export/qa-feed');
 const replay=await s.request('/v1/me/works',{method:'POST',data:{name:'重复请求',mediaIds:[],channelVideos:[{feedId:'export/qa-feed',poster:{mediaId:cover}}],requestKey:'channel-create'}});assert.equal(replay.status,200);assert.equal((await replay.json()).work.id,work.id);
});

test("视频号编辑保留ID与封面，支持签名链接回填及替换，并与图片和本地视频共用数量限制",async t=>{
 const s=await setup({plan:'team'});t.after(()=>s.runtime.dispose());const first=await coverUpload(s,'channel-first'),second=await coverUpload(s,'channel-second');
 let r=await s.request('/v1/me/works',{method:'POST',data:{name:'混合作品',mediaIds:[first],channelVideos:[{feedId:'export/qa-one',poster:{mediaId:second}}]}});assert.equal(r.status,201);let work=(await r.json()).work;const id=work.id,channelId=work.detail.media[1].id;
 r=await s.request('/v1/me/works/'+id,{method:'PATCH',data:{media:[{url:work.images[0]},{feedId:'export/qa-one',poster:{url:work.detail.media[1].poster+'?q-signature=new'}}],cover:{url:work.cover}}});assert.equal(r.status,200,await r.clone().text());work=(await r.json()).home.works[0];assert.equal(work.detail.media[1].id,channelId);assert.equal(work.detail.media[1].feedId,'export/qa-one');assert.equal(work.videoUrl,undefined);assert.equal(work.images.length,1);
 r=await s.request('/v1/me/works/'+id,{method:'PATCH',data:{media:[{feedId:'export/qa-two',poster:{mediaId:first}}]}});assert.equal(r.status,200);work=(await r.json()).home.works[0];assert.equal(work.onlyHaveVideo,true);assert.equal(work.cover,work.detail.media[0].poster);
 assert.equal((await s.request('/v1/me/works/'+id,{method:'PATCH',data:{cutCover:null,coverAspectRatio:null}})).status,200);
 await s.db.prepare("UPDATE tenants SET plan='basic' WHERE id='a'").run();assert.equal((await s.request('/v1/me/works/'+id,{method:'PATCH',data:{media:[{feedId:'export/qa-two',poster:{mediaId:first}},{feedId:'export/qa-three',poster:{mediaId:second}}]}})).status,400);
});

test("视频号封面校验拒绝跨租户上传与任意外链，ID无效及重复视频不会修改作品",async t=>{
 const s=await setup();t.after(()=>s.runtime.dispose());const cover=await coverUpload(s,'channel-owned');const before=await(await s.request('/v1/me')).json();
 for(const channelVideos of [[{feedId:'abc',poster:{mediaId:cover}}],[{feedId:'export/',poster:{mediaId:cover}}],[{feedId:'export/with space',poster:{mediaId:cover}}],[{feedId:'export/qa',poster:{url:'https://evil.example/cover.jpg'}}],[{feedId:'export/qa',poster:{mediaId:'foreign'}}],[{feedId:'export/qa',poster:{mediaId:cover}},{feedId:'export/qa',poster:{mediaId:cover}}]]){
 const r=await s.request('/v1/me/works',{method:'POST',data:{name:'拒绝非法',mediaIds:[],channelVideos}});assert.equal(r.status,400,await r.clone().text());}
 assert.equal((await s.request('/v1/me/works',{method:'POST',tenant:'b',data:{name:'跨租户',mediaIds:[],channelVideos:[{feedId:'export/qa',poster:{mediaId:cover}}]}})).status,400);
 assert.deepEqual(await(await s.request('/v1/me')).json(),before);
});

test("到期或未开通不能新增视频号作品，已有作品仍可改名称和解除视频引用",async t=>{
 const s=await setup();t.after(()=>s.runtime.dispose());const cover=await coverUpload(s,'channel-membership');const r=await s.request('/v1/me/works',{method:'POST',data:{name:'已有视频号',mediaIds:[cover],channelVideos:[{feedId:'export/qa-existing',poster:{mediaId:cover}}]}});assert.equal(r.status,201);const work=(await r.json()).work;
 for(const memberStatus of [0,5]){const account=await(await s.request('/v1/me')).json();account.home.memberStatus=memberStatus;await seedHome(s.db,"a",JSON.stringify(account.home),{});
 assert.equal((await s.request('/v1/me/works',{method:'POST',data:{name:'禁止新增',mediaIds:[],channelVideos:[{feedId:'export/qa-new',poster:{mediaId:cover}}]}})).status,403);
 assert.equal((await s.request('/v1/me/works/'+work.id,{method:'PATCH',data:{name:'保留原引用',media:work.detail.media.map(item=>item.type===2?{feedId:item.feedId,poster:{url:item.poster}}:{url:item.url})}})).status,200);
 }
 assert.equal((await s.request('/v1/me/works/'+work.id,{method:'PATCH',data:{media:[{url:work.images[0]}]}})).status,200);
});

async function mediaReleaseWork(s, mediaIds, name="回收测试", tenant="a") {
 // 创建首件作品会自动补充主页封面；“最后引用”场景需已有独立封面。
 const record=await inspectTenant(s.db,tenant,["home_json"]);
 const value=JSON.parse(record.home_json);
 if(!value.covers.length){value.covers=['https://media.example.com/existing-home-cover.png'];await seedHome(s.db,tenant,JSON.stringify(value),{});}
 const response=await s.request('/v1/me/works',{method:'POST',tenant,data:{name,mediaIds}});
 assert.equal(response.status,201);return(await response.json()).work;
}
async function runMediaCleanup(s) {const {cleanup}=await import("../.tmp/node/index.mjs");await cleanup(s.env);}

test('媒体回收默认关闭，未灰度租户删除作品不改变用量或发布文件',async t=>{
 const s=await setup({releaseTenants:'b'});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-disabled'),work=await mediaReleaseWork(s,[id]);
 assert.equal((await s.request('/v1/me/works/'+work.id,{method:'DELETE'})).status,200);
 assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,1);
 assert.equal((await s.db.prepare('SELECT released_at FROM uploads WHERE id=?').bind(id).first()).released_at,null);
 assert.equal((await s.db.prepare('SELECT COUNT(*) AS total FROM media_deletions').first()).total,0);
 await runMediaCleanup(s);assert(s.objects.has('/yingji/published/a/'+id+'.png'));
});

test('删除最后引用：内容、额度及持久删除队列原子提交，定时任务清理对象且不重复释放',async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-last'),work=await mediaReleaseWork(s,[id]);
 const before=(await inspectTenant(s.db,"a",["version"])).version;
 const deleted=await s.request('/v1/me/works/'+work.id,{method:'DELETE'});assert.equal(deleted.status,200);assert.equal((await deleted.json()).version,before+1);
 assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,0);
 assert((await s.db.prepare('SELECT released_at FROM uploads WHERE id=?').bind(id).first()).released_at>0);
 assert.equal((await s.db.prepare('SELECT deleted_at FROM media_deletions WHERE upload_id=?').bind(id).first()).deleted_at,null);
 assert(s.objects.has('/yingji/published/a/'+id+'.png'),'异步物理删除前仍保留文件');
 await runMediaCleanup(s);assert(!s.objects.has('/yingji/published/a/'+id+'.png'));
 assert((await s.db.prepare('SELECT deleted_at FROM media_deletions WHERE upload_id=?').bind(id).first()).deleted_at>0);
 const deletes=s.calls.filter(x=>x.method==='DELETE'&&x.path==='/yingji/published/a/'+id+'.png').length;
 await runMediaCleanup(s);assert.equal(s.calls.filter(x=>x.method==='DELETE'&&x.path==='/yingji/published/a/'+id+'.png').length,deletes);
 assert.equal((await s.request('/v1/me/works/'+work.id,{method:'DELETE'})).status,404);
 assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,0);
});

test('共用媒体只在最后一件作品删除后释放，隐藏作品同样保留引用',async t=>{
 const s=await setup({releaseTenants:'*'});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-shared'),first=await mediaReleaseWork(s,[id],'第一件'),last=await mediaReleaseWork(s,[id],'隐藏共用');
 assert.equal((await s.request('/v1/me/works/'+last.id,{method:'PATCH',data:{published:false}})).status,200);
 await s.request('/v1/me/works/'+first.id,{method:'DELETE'});assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,1);
 await runMediaCleanup(s);assert(s.objects.has('/yingji/published/a/'+id+'.png'));
 await s.request('/v1/me/works/'+last.id,{method:'DELETE'});assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,0);
 await runMediaCleanup(s);assert(!s.objects.has('/yingji/published/a/'+id+'.png'));
});

test('主页封面、电脑端独立记录或公开案例仍引用时不回收，其他未使用上传也不受影响',async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());const ids=[];for(const key of ['home-ref','desktop-ref','example-ref','unattached'])ids.push(await coverUpload(s,'release-'+key));
 const current=(await(await s.request('/v1/me')).json()).home;current.covers=[`https://media.example.com/yingji/published/a/${ids[0]}.png`];await seedHome(s.db,"a",JSON.stringify(current),{});
 await seedDesktop(s.db,'a','delivery','1',JSON.stringify({image:`https://media.example.com/yingji/published/a/${ids[1]}.png`}));
 await s.db.prepare('INSERT INTO example_categories VALUES(?,?,?)').bind('qa','测试',0).run();await s.db.prepare('INSERT INTO example_entries VALUES(?,?,?,?,?,?,?)').bind('qa','qa','a',`https://media.example.com/yingji/published/a/${ids[2]}.png`,'测试','',0).run();
 const work=await mediaReleaseWork(s,ids.slice(0,3));await s.request('/v1/me/works/'+work.id,{method:'DELETE'});await runMediaCleanup(s);
 assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,4);
 for(const id of ids){assert.equal((await s.db.prepare('SELECT released_at FROM uploads WHERE id=?').bind(id).first()).released_at,null);assert(s.objects.has('/yingji/published/a/'+id+'.png'));}
});

test('墓碑文件拒绝重复确认、重复上传标识和重新绑定；租户之间不能删除或回收文件',async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-reuse'),work=await mediaReleaseWork(s,[id]);
 assert.equal((await s.request('/v1/me/works/'+work.id,{method:'DELETE',tenant:'b'})).status,404);
 assert.equal((await s.db.prepare('SELECT released_at FROM uploads WHERE id=?').bind(id).first()).released_at,null);
 await s.request('/v1/me/works/'+work.id,{method:'DELETE'});
 assert.equal((await s.request('/v1/me/uploads/'+id+'/complete',{method:'POST'})).status,410);
 assert.equal((await s.request('/v1/me/uploads',{method:'POST',data:upload('release-reuse',1)})).status,410);
 assert.equal((await s.request('/v1/me/works',{method:'POST',data:{name:'重新引用',mediaIds:[id]}})).status,400);
 assert.equal((await s.request('/v1/me/works',{method:'POST',tenant:'b',data:{name:'越权',mediaIds:[id]}})).status,400);
});

test('COS清理失败保持队列可重试，不恢复已释放额度；双清理并发不重复扣减额度',async t=>{
 const s=await setup({releaseTenants:'a',deleteFailure:true});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-retry'),work=await mediaReleaseWork(s,[id]);await s.request('/v1/me/works/'+work.id,{method:'DELETE'});
 await runMediaCleanup(s);let row=await s.db.prepare('SELECT * FROM media_deletions WHERE upload_id=?').bind(id).first();assert.equal(row.deleted_at,null);assert.equal(row.attempts,1);assert(s.objects.has('/yingji/published/a/'+id+'.png'));
 assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,0);
 s.deleteState.fail=false;await Promise.all([runMediaCleanup(s),runMediaCleanup(s)]);row=await s.db.prepare('SELECT * FROM media_deletions WHERE upload_id=?').bind(id).first();assert(row.deleted_at>0);assert(!s.objects.has('/yingji/published/a/'+id+'.png'));
 assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,0);
});

test('队列插入异常回滚作品删除、墓碑和容量；不触发物理删除',async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-rollback'),work=await mediaReleaseWork(s,[id]);const before=await inspectTenant(s.db,"a",["home_json","version","used_bytes","reserved_bytes"]);
 await failureTrigger(s.db,'qa_reject_media_queue','media_deletions','INSERT','QA_QUEUE_FAILURE');
 assert.equal((await s.request('/v1/me/works/'+work.id,{method:'DELETE'})).status,500);
 assert.deepEqual(await inspectTenant(s.db,"a",["home_json","version","used_bytes","reserved_bytes"]),before);
 assert.equal((await s.db.prepare('SELECT released_at FROM uploads WHERE id=?').bind(id).first()).released_at,null);assert(s.objects.has('/yingji/published/a/'+id+'.png'));
});

test('文件墓碑不可撤销或二次计费，已释放额度可用于新上传预占',async t=>{
 const s=await setup({releaseTenants:'a',quota:1});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-quota'),work=await mediaReleaseWork(s,[id]);await s.request('/v1/me/works/'+work.id,{method:'DELETE'});
 await assert.rejects(s.db.prepare('UPDATE uploads SET released_at=NULL WHERE id=?').bind(id).run(),/MEDIA_RELEASE_ALREADY_CLOSED/);
 await assert.rejects(s.db.prepare('UPDATE uploads SET released_at=released_at+1 WHERE id=?').bind(id).run(),/MEDIA_RELEASE_ALREADY_CLOSED/);
 const next=await s.request('/v1/me/uploads',{method:'POST',data:upload('after-release',1)});assert.equal(next.status,201);
 assert.deepEqual(await inspectTenant(s.db,"a",["used_bytes","reserved_bytes"]),{used_bytes:0,reserved_bytes:1});
});

test('自动采用首图的主页封面仍引用，删除作品后保留图片及容量',async t=>{
 const s=await setup({releaseTenants:'*'});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-auto-cover');
 const created=await s.request('/v1/me/works',{method:'POST',data:{name:'自动主页封面',mediaIds:[id]}});assert.equal(created.status,201);const data=await created.json();assert(data.home.covers[0].includes(id));
 assert.equal((await s.request('/v1/me/works/'+data.work.id,{method:'DELETE'})).status,200);await runMediaCleanup(s);
 assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,1);assert(s.objects.has('/yingji/published/a/'+id+'.png'));
});

test('删除混合媒体作品释放独立图片、视频、封面、裁切图和置顶图，不受业务文字中的UUID影响',async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());const ids=[];for(let i=0;i<6;i++)ids.push(await coverUpload(s,'release-mixed-'+i,i===1?'video/mp4':'image/png'));
 await seedHome(s.db,"a",JSON.stringify({...home('a'),covers:['https://media.example.com/other.png']}),{});
 const created=await s.request('/v1/me/works',{method:'POST',data:{name:ids[5],description:ids[5],mediaIds:ids.slice(0,2),coverMediaId:ids[2],cutCoverMediaId:ids[3],headerImageMediaId:ids[4]}});assert.equal(created.status,201);const work=(await created.json()).work;
 assert.equal((await s.request('/v1/me/works/'+work.id,{method:'DELETE'})).status,200);await runMediaCleanup(s);
 assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,1);
 for(let i=0;i<5;i++)assert(!s.objects.has('/yingji/published/a/'+ids[i]+(i===1?'.mp4':'.png')));
 assert(s.objects.has('/yingji/published/a/'+ids[5]+'.png'));
});

test('并发删除共用媒体的两个作品，冲突重试后仅释放一次',async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-concurrent'),works=[await mediaReleaseWork(s,[id]),await mediaReleaseWork(s,[id])];
 const responses=await Promise.all(works.map(work=>s.request('/v1/me/works/'+work.id,{method:'DELETE'})));
 for(let i=0;i<responses.length;i++){assert([200,409].includes(responses[i].status));if(responses[i].status===409)assert.equal((await s.request('/v1/me/works/'+works[i].id,{method:'DELETE'})).status,200);}
 assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,0);assert.equal((await s.db.prepare('SELECT COUNT(*) AS n FROM media_deletions').first()).n,1);
});

test('对象路径不属于上传记录的账号前缀时保守保留，不排入删除队列',async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-prefix'),work=await mediaReleaseWork(s,[id]);
 await assert.rejects(s.db.query('UPDATE uploads SET object_key=$1 WHERE id=$2',['yingji/published/b/'+id+'.png',id]),/UPLOAD_IDENTITY_IMMUTABLE/);
 await s.owner.query('ALTER TABLE uploads DISABLE TRIGGER USER');
 try{await s.owner.query('UPDATE uploads SET object_key=$1 WHERE id=$2',['yingji/published/b/'+id+'.png',id]);}finally{await s.owner.query('ALTER TABLE uploads ENABLE TRIGGER USER');}
 assert.equal((await s.request('/v1/me/works/'+work.id,{method:'DELETE'})).status,200);await runMediaCleanup(s);
 assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,1);assert.equal((await s.db.prepare('SELECT COUNT(*) AS n FROM media_deletions').first()).n,0);
});

test('过期上传租约的复制迟到时重新排队，已释放额度不重复计算', {timeout:15000},async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-late-copy','image/png','a',false),row=await s.db.prepare('SELECT * FROM uploads WHERE id=?').bind(id).first();
 s.objects.set('/'+row.staging_key,{size:1,mime:row.mime,id});let unblock,started;const ready=new Promise(resolve=>started=resolve),gate=new Promise(resolve=>unblock=resolve);t.after(()=>unblock());
 s.putState.before=async()=>{started();await gate;};const pending=s.request('/v1/me/uploads/'+id+'/complete',{method:'POST'});await ready;
 // 模拟租约到期后的另一个实例已完成发布；旧实例仍在COS复制中。
 const url='https://media.example.com/'+row.object_key;s.objects.set('/'+row.object_key,{size:1,mime:row.mime,id});
 await s.db.prepare("UPDATE uploads SET status='complete',url=?,lease_token=NULL,lease_until=NULL WHERE id=?").bind(url,id).run();
 const work=await mediaReleaseWork(s,[id]);assert.equal((await s.request('/v1/me/works/'+work.id,{method:'DELETE'})).status,200);await runMediaCleanup(s);assert(!s.objects.has('/'+row.object_key));
 unblock();assert.equal((await pending).status,410);let queue=await s.db.prepare('SELECT generation,deleted_at FROM media_deletions WHERE upload_id=?').bind(id).first();assert.deepEqual(queue,{generation:2,deleted_at:null});assert(s.objects.has('/'+row.object_key));
 await runMediaCleanup(s);assert(!s.objects.has('/'+row.object_key));assert.equal((await inspectTenant(s.db,"a",["used_bytes"])).used_bytes,0);
});

test('旧清理任务的完成回执不能关闭较新一代删除任务', {timeout:15000},async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());const id=await coverUpload(s,'release-generation'),work=await mediaReleaseWork(s,[id]);await s.request('/v1/me/works/'+work.id,{method:'DELETE'});
 let unblock,started;const ready=new Promise(resolve=>started=resolve),gate=new Promise(resolve=>unblock=resolve);t.after(()=>unblock());s.deleteState.before=async path=>{if(path.includes('/published/')){started();await gate;}};
 const cleanup=runMediaCleanup(s);await ready;await s.db.prepare('UPDATE media_deletions SET generation=generation+1,deleted_at=NULL WHERE upload_id=?').bind(id).run();unblock();await cleanup;
 assert.deepEqual(await s.db.prepare('SELECT generation,deleted_at FROM media_deletions WHERE upload_id=?').bind(id).first(),{generation:2,deleted_at:null});s.deleteState.before=null;await runMediaCleanup(s);assert((await s.db.prepare('SELECT deleted_at FROM media_deletions WHERE upload_id=?').bind(id).first()).deleted_at>0);
});

for(const [plan,rank] of Object.entries({basic:1,advanced:2,professional:3,team:4}))test('模板权限双接口矩阵：'+plan+'，正式/未开通/到期/SELF_MONTH和旧数据缺省',async t=>{
 const s=await setup({plan});t.after(()=>s.runtime.dispose());const catalog=await(await s.request('/v1/public/templates',{token:''})).json();
 for(const memberStatus of[undefined,0,rank,5,6]){
  await seedHome(s.db,"a",JSON.stringify({...home('a'),...(memberStatus===undefined?{}:{memberStatus})}),{});
  for(const template of catalog)for(const desktop of[false,true]){
   const before=await inspectTenant(s.db,"a",["home_json","version"]),level=memberStatus??rank,allowed=template.memberLevelLimit===0||[1,2,3,4].includes(level)&&level>=template.memberLevelLimit;
   const response=await s.request(desktop?'/v1/desktop/template/currentLogin/useEdit':'/v1/me/home',{method:desktop?'POST':'PATCH',data:{templateId:template.id}});
   assert.equal(response.status,allowed?200:403,JSON.stringify({plan,memberStatus,templateId:template.id,desktop}));
   if(!allowed){assert.equal((await response.json()).error.code,'TEMPLATE_PLAN_REQUIRED');assert.deepEqual(await inspectTenant(s.db,"a",["home_json","version"]),before);}
   else assert.equal(JSON.parse((await inspectTenant(s.db,"a",["home_json"])).home_json).templateId,template.id);
  }
 }
});

test('登录访客输入正确作品密码后可跨请求读取，其他账号与其他作品不继承权限',async t=>{
  const s=await setup();t.after(()=>s.runtime.dispose());const value=home('a');value.works=['locked','other'].map(id=>({id,name:id,images:['https://media.example.com/'+id+'.png'],cover:'',categoryId:'',description:'',accessPasswordHash:hashPassword('Ab12')}));await seedHome(s.db,"a",JSON.stringify(value),{});const endpoint='/v1/me/work-access/a/locked';
  assert.equal((await s.request(endpoint,{token:''})).status,401);
  assert.deepEqual(await(await s.request(endpoint,{tenant:'b'})).json(),{granted:false});
  const wrong=await s.request(endpoint,{tenant:'b',method:'POST',data:{password:'wrong'}});assert.equal(wrong.status,401);assert.equal((await wrong.json()).error.code,'INVALID_WORK_PASSWORD');assert.equal((await s.db.prepare('SELECT count(*) n FROM work_access').first()).n,0);
  const correct=await s.request(endpoint,{tenant:'b',method:'POST',data:{password:'Ab12'}});assert.equal(correct.status,200);assert.equal((await correct.json()).work.locked,false);
  const remembered=await(await s.request(endpoint,{tenant:'b'})).json();assert(remembered.granted);assert.deepEqual(remembered.work.images,['https://media.example.com/locked.png']);assert(!JSON.stringify(remembered).includes('scrypt$'));assert(!JSON.stringify(remembered).includes('Ab12'));
  assert.deepEqual(await(await s.request(endpoint,{tenant:'a'})).json(),{granted:false});assert.deepEqual(await(await s.request('/v1/me/work-access/a/other',{tenant:'b'})).json(),{granted:false});
  const row=await s.db.prepare("SELECT actor_id,home_id,work_id,credential_hash FROM work_access WHERE actor_id='b'").first();assert.equal(row.actor_id,'b');assert.equal(row.home_id,'a');assert.equal(row.work_id,'locked');assert(row.credential_hash.startsWith('scrypt$'));assert(!JSON.stringify(row).includes('Ab12'));
  const anonymous=await(await s.request('/v1/public/homes/a',{token:''})).json();assert(anonymous.works.every(w=>w.locked&&w.images.length===0));
  assert.equal((await s.request(endpoint,{tenant:'b',method:'POST',data:{password:'Ab12',actorId:'a'}})).status,400);
});
test('作品改密立即撤销旧访问记录，重新验证才能恢复；保留密码的编辑不撤销',async t=>{
  const s=await setup();t.after(()=>s.runtime.dispose());const value=home('a');value.works=[{id:'locked',name:'密码记忆',images:['https://media.example.com/a.png'],cover:'',categoryId:'',description:'',accessPasswordHash:hashPassword('Ab12')}];await seedHome(s.db,"a",JSON.stringify(value),{});const endpoint='/v1/me/work-access/a/locked';
  assert.equal((await s.request(endpoint,{tenant:'b',method:'POST',data:{password:'Ab12'}})).status,200);
  assert.equal((await s.request('/v1/me/works/locked',{method:'PATCH',data:{name:'保留密码'}})).status,200);assert.equal((await(await s.request(endpoint,{tenant:'b'})).json()).granted,true);
  assert.equal((await s.request('/v1/me/works/locked',{method:'PATCH',data:{accessPassword:'New9'}})).status,200);assert.deepEqual(await(await s.request(endpoint,{tenant:'b'})).json(),{granted:false});
  assert.equal((await s.request(endpoint,{tenant:'b',method:'POST',data:{password:'Ab12'}})).status,401);assert.deepEqual(await(await s.request(endpoint,{tenant:'b'})).json(),{granted:false});
  assert.equal((await s.request(endpoint,{tenant:'b',method:'POST',data:{password:'New9'}})).status,200);assert.equal((await(await s.request(endpoint,{tenant:'b'})).json()).granted,true);
});
test('已记忆访问仍受隐藏、主页下线及删除约束，退出后旧会话不能使用记录',async t=>{
  const s=await setup();t.after(()=>s.runtime.dispose());const value=home('a');value.works=[{id:'locked',name:'权限边界',images:['https://media.example.com/a.png'],cover:'',categoryId:'',description:'',accessPasswordHash:hashPassword('Ab12')}];await seedHome(s.db,"a",JSON.stringify(value),{});const endpoint='/v1/me/work-access/a/locked';await s.request(endpoint,{tenant:'b',method:'POST',data:{password:'Ab12'}});
  await s.request('/v1/me/works/locked',{method:'PATCH',data:{published:false}});assert.equal((await s.request(endpoint,{tenant:'b'})).status,404);assert.equal((await s.request(endpoint,{tenant:'b',method:'POST',data:{password:'Ab12'}})).status,404);
  await s.request('/v1/me/works/locked',{method:'PATCH',data:{published:true}});await s.request('/v1/me/home',{method:'PATCH',data:{published:false}});assert.equal((await s.request(endpoint,{tenant:'b'})).status,404);await s.request('/v1/me/home',{method:'PATCH',data:{published:true}});
  assert.equal((await(await s.request(endpoint,{tenant:'b'})).json()).granted,true);await s.request('/v1/auth/logout',{tenant:'b',method:'POST'});assert.equal((await s.request(endpoint,{tenant:'b'})).status,401);
  await s.db.prepare('INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,?,?)').bind(hash('c'.repeat(64)),'b',Math.floor(Date.now()/1000)+3600).run();assert.equal((await(await s.request(endpoint,{token:'c'.repeat(64)})).json()).granted,true);
  await s.request('/v1/me/works/locked',{method:'DELETE'});assert.equal((await s.request(endpoint,{token:'c'.repeat(64)})).status,404);
});
test('匿名解锁不创建账号访问记录，无密码作品可读取；删除账号自动清理相关记录',async t=>{
  const s=await setup();t.after(()=>s.runtime.dispose());const value=home('a');value.works=[{id:'locked',name:'访问',images:['https://media.example.com/a.png'],cover:'',categoryId:'',description:'',accessPasswordHash:hashPassword('Ab12')},{id:'open',name:'无密码',images:['https://media.example.com/b.png'],cover:'',categoryId:'',description:''}];await seedHome(s.db,"a",JSON.stringify(value),{});const endpoint='/v1/me/work-access/a/locked';
  assert.equal((await s.request('/v1/public/homes/a/works/locked/unlock',{token:'',method:'POST',data:{password:'Ab12'}})).status,200);assert.equal((await s.db.prepare('SELECT count(*) n FROM work_access').first()).n,0);
  assert.equal((await(await s.request('/v1/me/work-access/a/open',{tenant:'b'})).json()).granted,true);assert.equal((await s.request('/v1/me/work-access/a/missing',{tenant:'b'})).status,404);
  await s.request(endpoint,{tenant:'b',method:'POST',data:{password:'Ab12'}});await s.db.batch([s.db.prepare("DELETE FROM sessions WHERE tenant_id='b'"),s.db.prepare("DELETE FROM tenants WHERE id='b'")]);assert.equal((await s.db.prepare('SELECT count(*) n FROM work_access').first()).n,0);
});
test('校验与记忆写入之间并发改密、隐藏、下线或删除，不能写入旧访问权限',async t=>{
  const {unlockWork}=await import('../.tmp/node/work-password.mjs');
  for(const mode of ['password','hidden','unpublished','deleted']){
    const s=await setup();try{const value=home('a');value.works=[{id:'locked',name:'并发权限',images:['https://media.example.com/a.png'],cover:'',categoryId:'',description:'',accessPasswordHash:hashPassword('Ab12')}];await seedHome(s.db,"a",JSON.stringify(value),{});
      let changed=false;
      const db=new Proxy(s.db,{get(target,key){
        if(key==='transaction') return async(operation,options)=>{
          if(!options?.readOnly && !changed){
            changed=true;
            if(mode==='password')value.works[0].accessPasswordHash=hashPassword('New9');
            if(mode==='hidden')value.works[0].published=false;
            if(mode==='deleted')value.works=[];
            await seedHome(s.db,'a',value,{published:mode==='unpublished'?0:1});
          }
          return target.transaction(operation,options);
        };
        const member=Reflect.get(target,key,target);return typeof member==='function'?member.bind(target):member;
      }});

      await assert.rejects(()=>unlockWork(new Request('https://api.example.com'),{...s.env,DB:db},'a','locked',{password:'Ab12'},'b'),e=>e.code==='WORK_ACCESS_CHANGED'&&e.status===409);assert.equal((await s.db.prepare('SELECT count(*) n FROM work_access').first()).n,0,mode);
    }finally{await s.runtime.dispose()}
  }
});

test("通知欢迎消息幂等、已读持久化、鉴权及账号隔离", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const summaries = await Promise.all(Array.from({length: 8}, () => s.request('/v1/me/notifications/summary').then(r => r.json())));
  assert(summaries.every(row => row.unreadCount === 1));
  const page = await (await s.request('/v1/me/notifications')).json();
  assert.equal(page.items.length, 1); assert.equal(page.items[0].readAt, 0);
  const other = await (await s.request('/v1/me/notifications', {tenant:'b'})).json();
  const foreign = await s.request('/v1/me/notifications/read', {method:'POST',data:{id:other.items[0].id}});
  assert.equal((await foreign.json()).unreadCount, 1);
  const read = await s.request('/v1/me/notifications/read', {method:'POST',data:{id:page.items[0].id}});
  assert.equal((await read.json()).unreadCount, 0);
  assert.equal((await (await s.request('/v1/me/notifications/summary',{tenant:'b'})).json()).unreadCount, 1);
  assert((await (await s.request('/v1/me/notifications')).json()).items[0].readAt > 0);
  assert.equal((await (await s.request('/v1/me/notifications/read',{method:'POST',data:{id:page.items[0].id}})).json()).unreadCount, 0);
  for(const data of [{id:'1'},{throughId:0},{id:1,tenantId:'b'},{id:1,throughId:1}])
    assert.equal((await s.request('/v1/me/notifications/read',{method:'POST',data})).status, 400);
  assert.equal((await s.request('/v1/me/notifications',{token:''})).status, 401);
  assert.equal((await s.request('/v1/me/notifications?before=-1')).status, 400);
});

test("通知从真实奖励及扩容记录补发，一键已读保留之后到达的消息，游标分页完整", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const stamp = Math.floor(Date.now()/1000);
  await s.db.prepare("INSERT INTO referrals(invitee_id,inviter_id,created_at) VALUES('b','a',?)").bind(stamp).run();
  await s.db.prepare("INSERT INTO referral_rewards(id,tenant_id,invitee_id,kind,days,created_at,applied_at) VALUES('notice-reward','a','b','registration',3,?,?)").bind(stamp,stamp).run();
  await s.db.prepare("INSERT INTO storage_expansion_requests(id,tenant_id,request_key,additional_gib,status,created_at) VALUES('notice-storage','a','notice-key',20,'applied',?)").bind(stamp).run();
  const page = await (await s.request('/v1/me/notifications')).json();
  assert.equal(page.unreadCount, 3); assert.equal(page.items.length, 3);
  assert(page.items.some(row=>row.destination==='referrals'&&row.content.includes('3天')));
  assert(page.items.some(row=>row.destination==='storage'&&row.content.includes('20G')));
  await s.db.prepare("INSERT INTO notifications(tenant_id,event_key,title,content,destination,created_at,kind,visible_at) VALUES('a','after-snapshot','新消息','测试','',? ,'system',?)").bind(stamp,stamp).run();
  const read = await (await s.request('/v1/me/notifications/read',{method:'POST',data:{throughId:page.throughId}})).json();
  assert.equal(read.unreadCount, 1);
  for(let i=0;i<22;i++) await s.db.prepare("INSERT INTO notifications(tenant_id,event_key,title,content,destination,created_at,kind,visible_at) VALUES('a',?,'消息','内容','',? ,'system',?)").bind('page-'+i,stamp,stamp).run();
  const first = await (await s.request('/v1/me/notifications')).json();
  const second = await (await s.request('/v1/me/notifications?before='+first.nextBefore)).json();
  assert.equal(first.items.length, 20); assert.equal(second.items.length, 6); assert.equal(second.nextBefore, 0);
  assert.equal(new Set([...first.items,...second.items].map(row=>row.id)).size, 26);
  assert.equal((await (await s.request('/v1/me/notifications/summary')).json()).unreadCount, 23);
});

test("访客设置默认兼容旧账号，保存按账号隔离并拒绝手机验证及非法字段", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const path = '/v1/me/visitor-settings';
  assert.deepEqual(await (await s.request(path)).json(), {loginRequired:false, phoneRequired:false});
  const saved = await s.request(path, {method:'PATCH', data:{loginRequired:true}});
  assert.equal(saved.status, 200); assert.equal((await saved.json()).loginRequired, true);
  assert.equal((await (await s.request(path)).json()).loginRequired, true);
  assert.equal((await (await s.request(path, {tenant:'b'})).json()).loginRequired, false);
  for (const data of [{}, {loginRequired:1}, {phoneRequired:true}, {loginRequired:false,tenantId:'b'}])
    assert.equal((await s.request(path, {method:'PATCH',data})).status, 400);
  assert.equal((await s.request(path, {token:''})).status, 401);
  assert.equal((await s.request('/v1/me/visitor-blocks', {token:''})).status, 401);
});

test("访客授权登录覆盖公开主页、解锁、分享及统计，登录访客可访问，本人预览不计数", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  await s.request('/v1/me/visitor-settings', {method:'PATCH',data:{loginRequired:true}});
  for (const [path, method, data] of [
    ['/v1/public/homes/a','GET'],
    ['/v1/public/homes/a/works/work/unlock','POST',{password:'123'}],
    ['/v1/public/homes/a/likes/'+'f'.repeat(64),'GET'],
    ['/v1/public/homes/a/visits','POST',{visitorId:'1'.repeat(64),requestKey:'protected-visit-0001'}],
  ]) {
    const response = await s.request(path, {method,data,token:''});
    assert.equal(response.status,403,path); assert.equal((await response.json()).error.code,'VISITOR_LOGIN_REQUIRED');
  }
  assert.equal((await s.request('/v1/public/homes/a', {token:'f'.repeat(64)})).status,403);
  assert.equal((await s.request('/v1/public/homes/a', {tenant:'b'})).status,200);
  assert.equal((await s.request('/v1/public/homes/a')).status,200);
  await s.request('/v1/public/homes/a/visits',{method:'POST',data:{visitorId:'1'.repeat(64),requestKey:'owner-preview-0001'}});
  assert.equal((await (await s.request('/v1/me/visitors')).json()).totalVisits,0);
  await s.request('/v1/me/visitor-settings',{method:'PATCH',data:{loginRequired:false}});
  assert.equal((await s.request('/v1/public/homes/a', {token:''})).status,200);
});

test("黑名单绑定真实登录访客、跨设备保持身份，加入移出幂等且无法跨账号管理", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const visit = id => s.request('/v1/public/homes/a/visits',{tenant:'b',method:'POST',data:{visitorId:id.repeat(64),requestKey:'logged-in-visit-'+id}});
  assert.equal((await visit('1')).status,201); assert.equal((await visit('2')).status,201);
  const report = await (await s.request('/v1/me/visitors')).json();
  assert.equal(report.totalVisits,2); assert.equal(report.visitorTotal,1);
  const record = report.visitorRecordResultVo.timeGroupVisitorRecordVos[0].visitorRecordInfos[0];
  assert.equal(record.visitorVo.blockable,true);
  for (let i=0;i<2;i++) assert.equal((await s.request('/v1/me/visitor-blocks',{method:'POST',data:{visitorId:record.visitorId}})).status,200);
  assert.equal((await s.request('/v1/me/visitor-blocks',{tenant:'b',method:'POST',data:{visitorId:record.visitorId}})).status,400);
  assert.equal((await (await s.request('/v1/me/visitor-blocks')).json()).items.length,1);
  assert.equal((await s.request('/v1/public/homes/a',{tenant:'b'})).status,403);
  assert.equal((await s.request('/v1/me/work-access/a/work',{tenant:'b'})).status,403);
  assert.equal((await visit('3')).status,403);
  const blockedReport = await (await s.request('/v1/me/visitors')).json();
  assert.equal(blockedReport.totalVisits,2);
  assert(blockedReport.visitorRecordResultVo.timeGroupVisitorRecordVos[0].visitorRecordInfos.every(row=>row.visitorVo.isBlack));
  await s.request('/v1/me/visitor-blocks/b',{tenant:'b',method:'DELETE'});
  assert.equal((await (await s.request('/v1/me/visitor-blocks')).json()).items.length,1);
  for (let i=0;i<2;i++) assert.equal((await s.request('/v1/me/visitor-blocks/b',{method:'DELETE'})).status,200);
  assert.equal((await s.request('/v1/public/homes/a',{tenant:'b'})).status,200);
  assert.equal((await (await s.request('/v1/me/visitor-blocks')).json()).items.length,0);
  assert.equal((await s.request('/v1/me/visitor-blocks',{method:'POST',data:{visitorId:'f'.repeat(64)}})).status,400);
});

test("匿名访问记录无法伪装为可拉黑账号，删除访客账号级联清理设置、身份和黑名单", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  await s.request('/v1/public/homes/a/visits',{token:'',method:'POST',data:{visitorId:'1'.repeat(64),requestKey:'anonymous-visit-001'}});
  const report = await (await s.request('/v1/me/visitors')).json();
  const record = report.visitorRecordResultVo.timeGroupVisitorRecordVos[0].visitorRecordInfos[0];
  assert.equal(record.visitorVo.blockable,false);
  assert.equal((await s.request('/v1/me/visitor-blocks',{method:'POST',data:{visitorId:record.visitorId}})).status,400);
  await s.db.prepare("INSERT INTO visitor_accounts VALUES('a',?,'b')").bind('f'.repeat(64)).run();
  await s.db.prepare("INSERT INTO visitor_blocks VALUES('a','b',1)").run();
  await s.db.prepare("INSERT INTO visitor_settings VALUES('b',1)").run();
  await s.db.prepare("DELETE FROM sessions WHERE tenant_id='b'").run();
  await s.db.prepare("DELETE FROM tenants WHERE id='b'").run();
  assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM visitor_accounts').first()).n,0);
  assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM visitor_blocks').first()).n,0);
  assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM visitor_settings').first()).n,0);
});

test("在线选片客户提交与PC结果共用，密码、加片确认、重试幂等和账号隔离", async t => {
  const s = await setup(); t.after(() => s.runtime.dispose());
  const created = await s.request('/v1/me/selections', {method:'POST',data:{name:'客户选片', optionalTotal:1,addPhotoAmount:25,passwordAccessSwitch:0,password:'1234',noteSwitch:1,labelSwitch:1,labelContent:'调亮;去杂物'}});
  assert.equal(created.status,201); const {id} = await created.json();
  for (const photo of [{id:'p1',name:'01.jpg'},{id:'p2',name:'02.jpg'}]) await seedDesktop(s.db,'a','selectPhotoDetail',photo.id,JSON.stringify({...photo,selectPhotoId:id,type:0,picUrl:'https://media.example.com/yingji/published/a/'+photo.id+'.jpg'}));
  assert.equal((await s.request(`/v1/me/selections/${id}/status`,{method:'PATCH',data:{status:2}})).status,200);
  const key='f'.repeat(32),stamp=Math.floor(Date.now()/1000);
  await s.db.prepare("INSERT INTO selection_links(tenant_id,project_id,share_key,created_at,expires_at) VALUES('a',?,?,?,?)").bind(id,key,stamp,stamp+3600).run();
  assert.equal((await s.request('/v1/public/selections/'+key,{token:''})).status,403);
  assert.equal((await s.request('/v1/public/selections/'+key+'/unlock',{token:'',method:'POST',data:{password:'wrong'}})).status,403);
  const ticket=await(await s.request('/v1/public/selections/'+key+'/unlock',{token:'',method:'POST',data:{password:'1234'}})).json();
  const publicRequest=(path, data)=>s.runtime.dispatchFetch('https://api.example.com/v1/public/selections/'+key+path,{method:data?'POST':'GET',headers:{'x-selection-access':ticket.accessToken,...(data?{'content-type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})});
  const view=await(await publicRequest('')).json(); assert.equal(view.items.length,2); assert.equal(view.password,undefined); assert.equal(view.contact,undefined);
  const submission={requestKey:'customer-submit-0001',selectedIds:['p1','p2'],notes:{p1:'请调亮'},labels:{p2:['去杂物']}};
  assert.equal((await publicRequest('/submit',submission)).status,400);
  const result=await publicRequest('/submit',{...submission,acknowledgeExtra:true}); assert.equal(result.status,200);assert.equal((await result.json()).extraAmount,25);
  assert.equal((await publicRequest('/submit',{...submission,acknowledgeExtra:true})).status,200);
  assert.equal((await publicRequest('/submit',{...submission,selectedIds:['p1'],labels:{},acknowledgeExtra:true})).status,409);
  const detail=await(await s.request(`/v1/me/selections/${id}`)).json(); assert.equal(detail.status,3); assert.equal(detail.selectedTotal,2);assert.equal(detail.photos.find(p=>p.id==='p1').note,'请调亮');assert.deepEqual(detail.photos.find(p=>p.id==='p2').labels,['去杂物']);
  const pc=await(await s.request('/v1/desktop/selectPhoto/getByIdPage',{method:'POST',data:{id,type:1,pageSize:20}})).json();assert.equal(pc.data.items.length,2);
  assert.equal((await s.request(`/v1/me/selections/${id}`,{tenant:'b'})).status,404);
  assert.equal((await s.db.prepare("SELECT COUNT(*) total FROM notifications WHERE kind='selection'").first()).total,1);
  await s.request(`/v1/me/selections/${id}`,{method:'PATCH',data:{name:'客户选片',password:'5678'}});
  assert.equal((await publicRequest('')).status,403);
});

test("客户1500张选片使用批量事务，跨项目照片和过期链接被拒绝", async t => {
  const s=await setup();t.after(()=>s.runtime.dispose());
  const {id}=await(await s.request('/v1/me/selections',{method:'POST',data:{name:'批量选片'}})).json();
  const ids=Array.from({length:1500},(_,i)=>'photo-'+i);
  for(let start=0;start<ids.length;start+=50) await Promise.all(ids.slice(start,start+50).map(photoId=>seedDesktop(s.db,'a','selectPhotoDetail',photoId,JSON.stringify({id:photoId,selectPhotoId:id,type:0,picUrl:'https://media.example.com/'+photoId}))));
  await s.request(`/v1/me/selections/${id}/status`,{method:'PATCH',data:{status:2}});
  const key='e'.repeat(32),stamp=Math.floor(Date.now()/1000);
  await s.db.prepare("INSERT INTO selection_links(tenant_id,project_id,share_key,created_at,expires_at) VALUES('a',?,?,?,?)").bind(id,key,stamp,stamp+3600).run();
  const path='/v1/public/selections/'+key+'/submit';
  assert.equal((await s.request(path,{method:'POST',token:'',data:{requestKey:'large-selection-0001',selectedIds:['foreign']}})).status,400);
  const result=await s.request(path,{method:'POST',token:'',data:{requestKey:'large-selection-0001',selectedIds:ids}});assert.equal(result.status,200,await result.text());
  assert.equal((await s.db.prepare("SELECT COUNT(*) total FROM selection_photos WHERE selected=1").first()).total,1500);
  await s.db.prepare('UPDATE selection_links SET expires_at=? WHERE share_key=?').bind(stamp-1,key).run();
  assert.equal((await s.request('/v1/public/selections/'+key,{token:''})).status,404);
});

test("微信提醒场景目录、偏好、提前时间与历史按账号隔离，未配置模板不伪造可用",async t=>{
 const s=await setup();t.after(()=>s.runtime.dispose());
 const settings=await(await s.request('/v1/me/wechat-reminders')).json();assert.equal(settings.items.length,12);assert(settings.items.every(item=>!item.templateId&&!item.credits));
 assert.equal((await s.request('/v1/me/wechat-reminders',{method:'PATCH',data:{kind:'selection',enabled:true}})).status,200);
 assert((await(await s.request('/v1/me/wechat-reminders')).json()).items.find(item=>item.id==='selection').enabled);
 assert(!(await(await s.request('/v1/me/wechat-reminders',{tenant:'b'})).json()).items.find(item=>item.id==='selection').enabled);
 assert.equal((await s.request('/v1/me/wechat-reminders',{method:'PATCH',data:{leadMinutes:180}})).status,200);
 assert.equal((await s.request('/v1/me/wechat-reminders',{method:'PATCH',data:{leadMinutes:17}})).status,400);
 assert.equal((await s.request('/v1/me/wechat-reminders/authorize',{method:'POST',data:{kind:'selection',templateId:'fake',code:'fake',requestKey:'fake-consent-0001'}})).status,400);
 assert.equal((await s.request('/v1/me/wechat-reminders/history',{token:''})).status,401);
});

test('PC既有预约状态与取消落库提醒，访客按天幂等',async t=>{
 const s=await setup();t.after(()=>s.runtime.dispose());
 const id='booking-1';
 await seedDesktop(s.db,'a','onlineBooking',id,JSON.stringify({id,customerName:'客户',status:1}));
 assert.equal((await s.request('/v1/desktop/onlineBooking/updateStatus',{method:'POST',data:{id,status:2}})).status,200);
 assert.equal((await s.request('/v1/desktop/onlineBooking/remove',{method:'POST',data:{id}})).status,200);
 const booking=await s.db.prepare("SELECT COUNT(*) total FROM notifications WHERE kind='booking'").first();assert.equal(booking.total,2);
 const visit={visitorId:'a'.repeat(64),requestKey:'visit-deduplicate-0001'};
 await s.request('/v1/public/homes/a/visits',{method:'POST',token:'',data:visit});await s.request('/v1/public/homes/a/visits',{method:'POST',token:'',data:visit});
 assert.equal((await s.db.prepare("SELECT COUNT(*) total FROM notifications WHERE kind='visitor'").first()).total,1);
});

test('删除选片项目撤销分享，复用项目编号也不恢复旧链接',async t=>{
 const s=await setup();t.after(()=>s.runtime.dispose());
 const {id}=await(await s.request('/v1/me/selections',{method:'POST',data:{name:'旧项目'}})).json();
 const key='d'.repeat(32),stamp=Math.floor(Date.now()/1000);
 await s.db.prepare("INSERT INTO selection_links(tenant_id,project_id,share_key,created_at,expires_at) VALUES('a',?,?,?,?)").bind(id,key,stamp,stamp+3600).run();
 assert.equal((await s.request('/v1/desktop/selectPhoto/remove',{method:'POST',data:{id}})).status,200);
 const created=await s.request('/v1/me/selections',{method:'POST',data:{name:'新项目'}});assert.equal(created.status,201);
 assert.equal((await s.request('/v1/public/selections/'+key,{token:''})).status,404);
 assert.equal((await s.db.prepare('SELECT COUNT(*) total FROM selection_links').first()).total,0);
});

test('PC删除作品与小程序共用最后引用释放事务',async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());
 const id=await coverUpload(s,'pc-shared-release'),work=await mediaReleaseWork(s,[id]);
 const response=await s.request('/v1/desktop/opus/remove',{method:'POST',data:{ids:[work.id]}});
 assert.equal(response.status,200,await response.clone().text());
 assert((await s.db.prepare('SELECT released_at FROM uploads WHERE id=?').bind(id).first()).released_at>0);
 assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM media_deletions WHERE upload_id=?').bind(id).first()).n,1);
});

test('PC旧版对象清理经账号引用校验排队回收，保留共用对象且阻断旧版本复活',async t=>{
 const s=await setup({releaseTenants:'a'});t.after(()=>s.runtime.dispose());
 const removed=await coverUpload(s,'legacy-remove'),kept=await coverUpload(s,'legacy-keep'),work=await mediaReleaseWork(s,[removed,kept]);
 const changed=await s.request('/v1/me/works/'+work.id,{method:'PATCH',data:{media:[{mediaId:kept}],cover:{mediaId:kept}}});assert.equal(changed.status,200,await changed.clone().text());
 const old=await inspectTenant(s.db,'a'),keys=[];
 for(const id of [removed,kept])keys.push((await s.db.prepare('SELECT object_key FROM uploads WHERE id=?').bind(id).first()).object_key);
 const response=await s.request('/v1/me/media/releases',{method:'POST',data:{keys}});assert.equal(response.status,202,await response.clone().text());assert.equal((await response.json()).queued,1);
 assert((await s.db.prepare('SELECT released_at FROM uploads WHERE id=?').bind(removed).first()).released_at>0);assert.equal((await s.db.prepare('SELECT released_at FROM uploads WHERE id=?').bind(kept).first()).released_at,null);
 const {writePortfolio}=await import('../.tmp/node/portfolio-store.mjs');await assert.rejects(s.db.transaction(db=>writePortfolio(db,old,JSON.parse(old.home_json))),error=>error.status===409);
 const again=await s.request('/v1/me/media/releases',{method:'POST',data:{keys}});assert.equal((await again.json()).queued,0);
 assert.equal((await s.db.prepare('SELECT COUNT(*) n FROM media_deletions').first()).n,1);
});
