import {ApiError, now, requireValue, text, type Env, type Tenant} from "./types";
import {loadPortfolio} from "./portfolio-store";
import {hasActiveMembership} from "./membership";
import {randomToken} from "./crypto";
import {reminderStatements, reminderTime} from "./reminder-events";
import {businessTimestamp} from "./desktop-entities";
import type {Row} from "./desktop-store";

const today = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0,10);
const validDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0,10) === day;
export function bookingEligible(tenant: Tenant) {
  const level=tenant.member_status??JSON.parse(tenant.home_json).memberStatus??({basic:1,advanced:2,professional:3,team:4}[tenant.plan]);
  return hasActiveMembership(tenant) && [2,3,4].includes(level) && ["advanced","professional","team"].includes(tenant.plan) && (!tenant.membership_expires_at||tenant.membership_expires_at>now());
}
export async function bookingEnabled(env: Env, id: string) {
  const owner = await loadPortfolio(env.DB, id, "none");
  const config = await bookingSettings(env, id);
  return !!owner && owner.status === "active" && bookingEligible(owner) && config.onlineBooking === 1;
}
async function bookingSettings(env: Env, id: string) {
  const row = await env.DB.prepare("SELECT business_settings FROM tenants WHERE id=?").bind(id).first<{business_settings: Row}>();
  return {openSchedule:"1;2;3;4;5;6;7",dailySingleQuantity:10,cusSessions:[],...row?.business_settings?.["$settings"]?.[0]?.schedule} as {openSchedule:string;dailySingleQuantity:number;onlineBooking?:number;cusSessions:{startTime:string;maxQuantity:number}[]};
}
async function accepting(env: Env, id: string) {
  const owner = await loadPortfolio(env.DB,id);
  if (!owner || owner.status !== "active" || !owner.published || !bookingEligible(owner)) throw new ApiError(403,"BOOKING_UNAVAILABLE","当前工作室暂不接受线上预约");
  const config = await bookingSettings(env,id);
  if (config.onlineBooking !== 1) throw new ApiError(403,"BOOKING_CLOSED","工作室尚未开启线上预约");
  return {owner,config};
}
function present(row: Row) {
  const value = row.metadata.legacy;
  return {id:row.id,status:row.status,visitorName:value.visitorName||"",visitorPhone:value.visitorPhone||"",servicePackageId:value.servicePackageId||"",servicePackageName:value.servicePackageName||"",arrivalTime:value.arrivalTime||"",remarks:value.remarks||"",createTime:value.createTime||"",scheduleId:row.schedule_id||""};
}
async function events(env: Env,id:string,month:string,exclude = '') {
  const result = await env.DB.query<Row>(`SELECT to_char(to_timestamp(start_at) AT TIME ZONE 'Asia/Shanghai','YYYY-MM-DD') AS "day",
    to_char(to_timestamp(start_at) AT TIME ZONE 'Asia/Shanghai','HH24:MI') AS "time",metadata->'legacy'->>'status' status,metadata->'legacy'->>'timeSlot' slot
    FROM schedules WHERE tenant_id=$1 AND is_pending=0 AND to_char(to_timestamp(start_at) AT TIME ZONE 'Asia/Shanghai','YYYY-MM')=$2
    UNION ALL SELECT to_char(to_timestamp(b.start_at) AT TIME ZONE 'Asia/Shanghai','YYYY-MM-DD'),
    to_char(to_timestamp(b.start_at) AT TIME ZONE 'Asia/Shanghai','HH24:MI'),'booking','specific' FROM bookings b
    WHERE b.tenant_id=$1 AND b.id<>$3 AND b.status IN (0,1) AND to_char(to_timestamp(b.start_at) AT TIME ZONE 'Asia/Shanghai','YYYY-MM')=$2
    AND NOT EXISTS(SELECT 1 FROM schedules s WHERE s.tenant_id=b.tenant_id AND s.metadata->'legacy'->>'onlineBookingId'=b.id)`,[id,month,exclude]);
  return result.results;
}
function available(config: Awaited<ReturnType<typeof bookingSettings>>, rows: Row[], day:string) {
  const localWeekday = new Date(day+'T00:00:00Z').getUTCDay() || 7;
  const occupied=rows.filter(row=>row.day===day);
  const daily=config.dailySingleQuantity;
  if(day<today() || !config.openSchedule.split(';').includes(String(localWeekday)) || daily===0 || daily!==99&&occupied.length>=daily || occupied.some(row=>row.status==='blocked'&&row.slot==='all-day')) return {date:day,available:false,sessions:[] as string[]};
  const sessions=config.cusSessions.filter(session=>{
    const matching=occupied.filter(row=>row.slot==='all-day'||row.time===session.startTime || row.status==='blocked'&&({morning:Number(session.startTime.slice(0,2))<12,noon:[12,13].includes(Number(session.startTime.slice(0,2))),afternoon:Number(session.startTime.slice(0,2))>=14&&Number(session.startTime.slice(0,2))<18,evening:Number(session.startTime.slice(0,2))>=18} as Row)[row.slot]);
    return session.maxQuantity>0 && !matching.some(row=>row.status==='blocked') && (session.maxQuantity===99||matching.length<session.maxQuantity) && (day>today()||(businessTimestamp(day+' '+session.startTime+':00')||0)>now());
  }).map(session=>session.startTime).sort();
  return {date:day,available:config.cusSessions.length?sessions.length>0:!occupied.some(row=>row.status==='blocked'),sessions};
}
export async function bookingOptions(env:Env,id:string,query:URLSearchParams) {
  const {owner,config}=await accepting(env,id),month=query.get('month')||today().slice(0,7);
  requireValue(/^\d{4}-(0[1-9]|1[0-2])$/.test(month)&&validDay(month+'-01'),'月份无效');
  const rows=await events(env,id,month),count=new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate();
  const home=JSON.parse(owner.home_json);
  return {name:home.name,hasSessions:config.cusSessions.length>0,services:home.services.filter((row:Row)=>row.published!==false).map((row:Row)=>({id:row.id,name:row.name,amount:row.amount})),days:Array.from({length:count},(_,i)=>available(config,rows,month+'-'+String(i+1).padStart(2,'0')))};
}
async function changed(env:Env,owner:string,row:Row,action:string) {
  await env.DB.prepare('UPDATE tenants SET version=version+1 WHERE id=?').bind(owner).run();
  await env.DB.batch(reminderStatements(env,owner,'booking',`booking:${row.id}:${action}`,{title:action==='created'?'收到新的线上预约':'预约状态已更新',subject:row.servicePackageName||'线上预约',detail:action==='created'?`${row.visitorName}提交了预约`:'线上预约状态已变更',status:action,time:reminderTime(),page:'/packages/booking/manage'}));
}
export async function createBooking(env:Env,id:string,actor:string,input:Row) {
  requireValue(Object.keys(input).every(key=>['visitorName','visitorPhone','servicePackageId','arrivalTime','remarks','requestKey'].includes(key)),'预约字段无效');
  const name=text(input.visitorName,'您的称呼',15),phone=text(input.visitorPhone,'联系电话',20),remarks=text(input.remarks??'','预约备注',200,false),key=text(input.requestKey,'请求编号',100);
  requireValue(/^\d{6,20}$/.test(phone),'请填写正确的联系电话');
  const serviceId=text(input.servicePackageId??'','预约服务',100,false),arrival=text(input.arrivalTime,'预约时间',16),day=arrival.slice(0,10),time=arrival.slice(11);
  requireValue(validDay(day)&&(!time||/^\d{2}:\d{2}$/.test(time))&&arrival===(time?day+' '+time:day),'预约时间无效');
  return env.DB.transaction(async db=>{
    await db.query('SELECT id FROM tenants WHERE id=$1 FOR UPDATE',[id]);const local={...env,DB:db};
    const previous=await db.query<Row>("SELECT * FROM bookings WHERE tenant_id=$1 AND metadata->'legacy'->>'actorId'=$2 AND metadata->'legacy'->>'requestKey'=$3",[id,actor,key]);
    if(previous.results[0]) {
      const value=previous.results[0].metadata.legacy;
      if(value.visitorName!==name||value.visitorPhone!==phone||value.arrivalTime!==arrival||value.remarks!==remarks||value.servicePackageId!==serviceId) throw new ApiError(409,'BOOKING_REQUEST_REUSED','该预约已提交，请先到我的预约查看');
      return present(previous.results[0]);
    }
    const {owner,config}=await accepting(local,id);
    const slot=available(config,await events(local,id,day.slice(0,7)),day);
    if(!slot.available||config.cusSessions.length>0&&!slot.sessions.includes(time)||config.cusSessions.length===0&&!!time)throw new ApiError(409,'BOOKING_SLOT_FULL','该日期或场次已不可预约，请重新选择');
    const service=JSON.parse(owner.home_json).services.find((row:Row)=>String(row.id)===serviceId&&row.published!==false);
    requireValue(!serviceId||service,'预约套餐已下架，请重新选择');
    const stamp=new Date().toISOString(),row={id:randomToken().slice(0,32),actorId:actor,requestKey:key,status:0,visitorName:name,visitorPhone:phone,remarks,servicePackageId:serviceId,servicePackageName:service?.name||'',arrivalTime:arrival,startTime:day+' '+(time||'00:00')+':00',createTime:stamp,updateTime:stamp};
    await db.query('INSERT INTO bookings(tenant_id,id,status,start_at,metadata) VALUES($1,$2,0,$3,$4::jsonb)',[id,row.id,businessTimestamp(row.startTime),JSON.stringify({legacy:row})]);
    await changed(local,id,row,'created');return present({id:row.id,status:0,metadata:{legacy:row}});
  });
}
export async function bookingList(env:Env,id:string,query:URLSearchParams,actor?:string) {
  const status=query.get('status')??'0',keyword=query.get('keyword')||'',page=Number(query.get('page')||1),limit=10;
  requireValue(['0','1','2','3'].includes(status)&&Number.isSafeInteger(page)&&page>0&&page<=100000&&keyword.length<=100,'查询条件无效');
  const filter=`b.tenant_id=$1 AND b.status=$2 AND ($3::text IS NULL OR b.metadata->'legacy'->>'actorId'=$3)
    AND ($4='' OR position(lower($4) in lower(coalesce(b.metadata->'legacy'->>'visitorName','')||' '||coalesce(b.metadata->'legacy'->>'visitorPhone','')))>0)`;
  const params=[id,Number(status),actor||null,keyword];
  const total=(await env.DB.query<{count:number}>(`SELECT count(*)::int count FROM bookings b WHERE ${filter}`,params)).results[0].count;
  const rows=await env.DB.query<Row>(`SELECT b.*,s.id schedule_id FROM bookings b LEFT JOIN schedules s ON s.tenant_id=b.tenant_id AND s.metadata->'legacy'->>'onlineBookingId'=b.id WHERE ${filter} ORDER BY b.metadata->'legacy'->>'createTime' DESC,b.id DESC LIMIT $5 OFFSET $6`,[...params,limit,(page-1)*limit]);
  const contact=actor?await loadPortfolio(env.DB,id,"none"):null;
  return {items:rows.results.map(present),total,page,hasNext:page*limit<total,...(contact?{contactPhone:JSON.parse(contact.home_json).phone}: {})};
}
export async function getBooking(env:Env,id:string,bookingId:string) {
  const row=(await env.DB.query<Row>("SELECT b.*,s.id schedule_id FROM bookings b LEFT JOIN schedules s ON s.tenant_id=b.tenant_id AND s.metadata->'legacy'->>'onlineBookingId'=b.id WHERE b.tenant_id=$1 AND b.id=$2",[id,bookingId])).results[0];
  if(!row)throw new ApiError(404,'BOOKING_NOT_FOUND','预约不存在');return present(row);
}
export async function updateBooking(env:Env,id:string,bookingId:string,input:Row,actor?:string) {
  requireValue(Object.keys(input).length===1&&[1,2,3].includes(input.status),'预约状态无效');
  requireValue(actor?input.status===3:[1,2].includes(input.status),'无权修改该状态');
  return env.DB.transaction(async db=>{
    await db.query('SELECT id FROM tenants WHERE id=$1 FOR UPDATE',[id]);
    const row=(await db.query<Row>('SELECT * FROM bookings WHERE tenant_id=$1 AND id=$2 FOR UPDATE',[id,bookingId])).results[0];
    if(!row||actor&&row.metadata.legacy.actorId!==actor)throw new ApiError(404,'BOOKING_NOT_FOUND','预约不存在');
    if(row.status===input.status)return present(row);
    if(row.status!==0)throw new ApiError(409,'BOOKING_STATE_CHANGED','预约状态已变化，请刷新后重试');
    if(input.status===1) {
      const local={...env,DB:db},value=row.metadata.legacy;
      const {config}=await accepting(local,id);
      const day=value.arrivalTime.slice(0,10),time=value.arrivalTime.slice(11);
      const slot=available(config,await events(local,id,day.slice(0,7),bookingId),day);
      if(!slot.available||config.cusSessions.length>0&&!slot.sessions.includes(time))throw new ApiError(409,'BOOKING_SLOT_FULL','该日期或场次已不可预约，请联系客户后处理');
    }
    const value={...row.metadata.legacy,status:input.status,updateTime:new Date().toISOString()};
    await db.query('UPDATE bookings SET status=$3,metadata=$4::jsonb,version=version+1 WHERE tenant_id=$1 AND id=$2',[id,bookingId,input.status,JSON.stringify({legacy:value})]);
    await changed({...env,DB:db},id,value,String(input.status));return present({...row,status:input.status,metadata:{legacy:value}});
  });
}
