import test from "node:test";
import assert from "node:assert/strict";
import {nativeContext} from "./native-context.mjs";
import {seedDesktop} from "./native-model.mjs";
const configured=!!process.env.PG_TEST_CONFIG;
const fixture=(change={})=>({customerName:"档期客户",phone:"13800000000",typeId:"",typeName:"",servicePackageId:"",servicePackageName:"",servicePlace:"西湖宴会厅",lat:"",lon:"",startTime:"2026-11-24 12:00:00",isPending:0,amount:1000.25,paidAmount:300.1,isSettle:0,remark:"摄影",remarkPic:"",...change});
async function setup(t){const s=await nativeContext();t.after(()=>s.dispose());const call=async(path="",method="GET",data,tenant="a",status=200)=>{const r=await s.request("/v1/me/schedules"+path,{method,data,tenant});assert.equal(r.status,status,await r.clone().text());return r.json();};return {...s,call};}

test("档期列表扩展保留旧记录与PC接口，支持多联系人和公司地点检索",{skip:!configured},async t=>{
 const s=await setup(t);
 const legacy=await s.call("","POST",fixture());assert.equal(legacy.status,"confirmed");assert.equal(legacy.timeSlot,"specific");assert.deepEqual(legacy.contacts,[]);assert.equal(legacy.unpaidAmount,700.15);
 const row=await s.call("","POST",fixture({status:"reserved",timeSlot:"morning",company:"婚语合作公司",contacts:[{role:"新娘",name:"林女士",phone:"13900001111"}],reservedDays:7}));
 for(const word of ["婚语合作公司","西湖宴会厅","林女士","13900001111"])assert((await s.call("?keyword="+encodeURIComponent(word))).items.some(item=>item.id===row.id));
 assert.equal((await s.call("/"+row.id)).reservedDays,7);await s.call("/"+row.id,"PATCH",{reservedDays:14});await s.call("/"+row.id,"PATCH",{status:"confirmed"});assert.equal((await s.call("/"+row.id)).status,"confirmed");
 const pc=await(await s.request("/v1/desktop/schedule/getById?id="+row.id)).json();assert.equal(pc.data.company,"婚语合作公司");assert.equal(pc.data.customerName,row.customerName);
 await s.call("/"+row.id,"GET",undefined,"b",404);await s.call("/"+row.id,"PATCH",{status:"confirmed"},"b",404);
 assert.equal((await s.request("/v1/me/schedules",{token:""})).status,401);
});

test("不接单可以无联系人，金额归零且必须有明确日期",{skip:!configured},async t=>{
 const s=await setup(t),row=await s.call("","POST",fixture({status:"blocked",customerName:"",amount:8888,paidAmount:100,isSettle:1,timeSlot:"all-day"}));
 assert.equal(row.amount,0);assert.equal(row.paidAmount,0);assert.equal(row.unpaidAmount,0);assert.equal(row.isSettle,0);
 await s.call("","POST",fixture({status:"blocked",customerName:"",isPending:1}),"a",400);
 await s.call("/"+row.id,"DELETE");await s.call("/"+row.id,"GET",undefined,"a",404);
});

test("档期新增字段失败不写入，拒绝非法状态、联系人、预留天数和日期",{skip:!configured},async t=>{
 const s=await setup(t),row=await s.call("","POST",fixture());
 for(const change of [{status:"unknown"},{timeSlot:"night"},{contacts:[null]},{contacts:[{role:"新娘",name:"",phone:"1"}]},{contacts:[{role:"新郎",name:"客户",phone:"bad"}]},{contacts:[{role:"其它",name:"客户",tenantId:"b"}]},{contacts:Array.from({length:21},()=>({role:"其它",name:"客户"}))},{reservedDays:0},{reservedDays:366},{reservedDays:1.5},{company:"a".repeat(201)},{amount:1.001},{startTime:"2026-02-30 12:00:00"}])await s.call("/"+row.id,"PATCH",change,"a",400);
 assert.equal((await s.call()).items.length,1);assert.equal((await s.call("/"+row.id)).status,"confirmed");assert.equal((await s.call("/"+row.id)).amount,1000.25);
});

test("默认婚礼领证亲子可选择、改名、排序和删除，清空后不再补回",{skip:!configured},async t=>{
 const s=await setup(t);
 const defaults=await s.call("/types");
 assert.deepEqual(defaults.map(item=>item.name),["婚礼","领证","亲子"]);
 const row=await s.call("","POST",fixture({typeId:defaults[0].id,typeName:"伪造",timeSlot:"all-day",startTime:"2026-11-24 08:35:00"}));
 assert.equal(row.typeName,"婚礼");assert.equal(row.startTime,"2026-11-24 08:35:00");
 await s.call("/types/"+defaults[0].id,"PATCH",{name:"生日"});
 assert.equal((await s.call("/types"))[0].name,"生日");
 await s.call("/types/order","PATCH",{ids:defaults.map(item=>item.id).reverse()});
 assert.deepEqual((await s.call("/types")).map(item=>item.id),defaults.map(item=>item.id).reverse());
 for(const type of defaults)await s.call("/types/"+type.id,"DELETE");
 assert.deepEqual(await s.call("/types"),[]);
 await s.call("/"+row.id,"PATCH",{remark:"分类删除后保留档期快照"});
 assert.deepEqual(await s.call("/types"),[]);
 assert.equal((await s.call("/"+row.id)).typeName,"婚礼");
 const custom=await s.call("/types","POST",{name:"纪实"});
 assert.deepEqual((await s.call("/types")).map(item=>item.id),[custom.id]);
 assert.deepEqual((await s.call("/types","GET",undefined,"b")).map(item=>item.name),["婚礼","领证","亲子"]);
});

test("已有个人分类保留并补齐默认项，同名分类复用且开始时间兼容",{skip:!configured},async t=>{
 const s=await setup(t);
 await seedDesktop(s.db,"a","scheduleType",42,{id:42,name:"商业拍摄",orderNumber:0});
 await seedDesktop(s.db,"a","scheduleType",43,{id:43,name:"婚礼",orderNumber:1});
 const types=await s.call("/types");
 assert.deepEqual(types.map(item=>item.name),["商业拍摄","婚礼","领证","亲子"]);
 assert.equal(types.find(item=>item.name==="婚礼").id,43);
 const row=await s.call("","POST",fixture({typeId:42,timeSlot:"afternoon",startTime:"2026-11-24 14:20:00"}));
 assert.equal(row.typeName,"商业拍摄");
 assert.equal((await s.call("/"+row.id)).startTime,"2026-11-24 14:20:00");
});


test("档期预留仅选日期或日期待定即可保存，空资料不能直接确认为已定",{skip:!configured},async t=>{
 const s=await setup(t);
 const blank={status:"reserved",isSettle:0,startTime:"2026-11-24 12:00:00",isPending:0};
 for(const change of [{},{startTime:"",isPending:1}]){
  const row=await s.call("","POST",{...blank,...change});
  for(const key of ["customerName","phone","company","servicePlace","typeName","servicePackageName","remark"])assert.equal(row[key],"");
  assert.equal(row.amount,0);assert.equal(row.paidAmount,0);assert.deepEqual(row.contacts,[]);
  await s.call("/"+row.id,"PATCH",{remark:"保留预留"});
  await s.call("/"+row.id,"PATCH",{status:"confirmed"},"a",400);
  assert.equal((await s.call("/"+row.id)).status,"reserved");
  const confirmed=await s.call("/"+row.id,"PATCH",{status:"confirmed",customerName:"已确认客户"});
  assert.equal(confirmed.status,"confirmed");assert.equal(confirmed.customerName,"已确认客户");
 }
 await s.call("","POST",{...blank,status:"confirmed"},"a",400);
});
