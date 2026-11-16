import type {Booking} from "../booking/api";
import {useEffect, useRef, useState} from "react";
import {Button, Image, Input, Picker, Text, View} from "@tarojs/components";
import Taro, {useDidShow, useRouter} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {api, dataRevision, getAccount, session} from "../../services/api";
import {choosePlace} from "../../services/location";
import {beginRemark, clearRemark, readRemark} from "./draft";
import {emptySchedule, failure, getSchedule, getTypes, go, notice, payload, root, today, type Schedule, type ScheduleContact, type ScheduleType, type TimeSlot} from "./api";
import {contactRoles, dateInfo, timeSlots} from "./model";
import DateSlotSheet from "./DateSlotSheet";
import "./manage.scss";

export default function ScheduleEditor() {
  const {params} = useRouter();
  const [row,setRow] = useState<Schedule>(emptySchedule), [ready,setReady] = useState(false), [error,setError] = useState(""), [attempt,setAttempt] = useState(0), [saving,setSaving] = useState(false);
  const [amount,setAmount] = useState(""), [paid,setPaid] = useState(""), [types,setTypes] = useState<ScheduleType[]>([]), [services,setServices] = useState<{id:string;name:string;amount:number|null}[]>([]);
  const [choosingDate, setChoosingDate] = useState(false);
  const [stage, setStage] = useState<"type" | "date" | "form">(params.id || params.appointId ? "form" : "type");
  const [roleTarget, setRoleTarget] = useState<number | null>(null);
  const busy = useRef(false), token = useRef(session()?.token), draft = useRef(`schedule-${Date.now()}-${Math.random().toString(36).slice(2)}`).current;
  const typesRevision = useRef(dataRevision("schedules/types"));
  const locating = useRef(false), alive = useRef(true);
  useEffect(()=>{
    let active=true;setReady(false);setError("");
    const owner = token.current, revision = dataRevision("schedules/types");
    void Promise.all([params.id?getSchedule(params.id):params.appointId?api<Booking>(`/v1/me/bookings/${encodeURIComponent(params.appointId)}`).then(booking=>{
      if(booking.status!==1)throw new Error("请先确认预约后再创建档期");
      if(booking.scheduleId)throw new Error("该预约已创建档期，请从预约列表查看");
      return {...emptySchedule(),onlineBookingId:booking.id,customerName:booking.visitorName,phone:booking.visitorPhone,servicePackageId:booking.servicePackageId,servicePackageName:booking.servicePackageName,startTime:booking.arrivalTime.slice(0,10)+" "+(booking.arrivalTime.slice(11)||"12:00")+":00",remark:booking.remarks,timeSlot:"specific" as const};
    }):Promise.resolve({...emptySchedule(),startTime:(params.startTime||today())+" 12:00:00"}),getTypes(),getAccount()]).then(([value,categories,account])=>{
      if(!active || owner!==session()?.token)return;
      if(params.appointId){const service=account.home.services.find(item=>item.id===value.servicePackageId);value.amount=service?.amount||0;}
      setRow(value);
      setAmount(value.amount?String(value.amount):"");setPaid(value.paidAmount?String(value.paidAmount):"");setTypes(categories);
      setServices(account.home.services.map(item=>({id:item.id,name:item.name,amount:item.amount??null})));
      beginRemark(draft,value.remark,value.remarkImages);setReady(true);
      typesRevision.current = revision;
      setStage(params.id || params.appointId ? "form" : "type");setChoosingDate(false);setRoleTarget(null);
    }).catch(reason=>{if(active)setError(reason.message);});
    return()=>{active=false;};
  },[attempt,params.id,params.appointId]);
  useEffect(() => {
    if (ready) void Taro.setNavigationBarTitle({title: params.id ? "编辑档期" : stage === "form" ? "添加档期" : "档期类型"});
  }, [ready, params.id, stage]);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;clearRemark(draft);};},[]);
  useDidShow(()=>{
    if(token.current!==session()?.token){token.current=session()?.token;clearRemark(draft);setReady(false);setAttempt(value=>value+1);return;}
    const remark=readRemark(draft);if(remark)setRow(value=>({...value,remark:remark.content,remarkImages:remark.images}));
    if(ready&&typesRevision.current!==dataRevision("schedules/types")) {
      const revision=dataRevision("schedules/types"), owner=session()?.token;
      void getTypes().then(value=>{
        if(owner!==session()?.token)return;
        typesRevision.current=revision;setTypes(value);
        setRow(current=>{
          const selected=value.find(item=>String(item.id)===String(current.typeId));
          if(selected)return {...current,typeName:selected.name};
          if(!params.id)return {...current,typeId:"",typeName:""};
          return current;
        });
      }).catch(failure);
    }
  });
  function patch(value:Partial<Schedule>){setRow(current=>({...current,...value}));}
  async function location() {
    if (locating.current || saving) return;
    locating.current = true;
    const owner = session()?.token;
    const current = () => alive.current && owner === session()?.token;
    try {
      const {tapIndex} = await Taro.showActionSheet({itemList:["地图选点", "手动填写"]});
      if (!current()) return;
      if (tapIndex === 0) {
        const value = await choosePlace(row.lat === "" ? undefined : Number(row.lat), row.lon === "" ? undefined : Number(row.lon));
        if (value && current()) patch({servicePlace:value.name || value.address,lat:String(value.latitude),lon:String(value.longitude)});
      } else if (tapIndex === 1) {
        const options = {title:"手动填写地点",editable:true,content:row.servicePlace,placeholderText:"输入酒店、场馆或地址",confirmText:"确定"};
        // 微信原生支持输入框；Taro 4.2.1 的类型尚未包含 editable 和返回的 content。
        const result = await Taro.showModal(options) as Taro.showModal.SuccessCallbackResult & {content?: string};
        if (!result.confirm || !current()) return;
        const servicePlace = (result.content || "").trim();
        if (servicePlace.length > 200) return notice("地点最多200字");
        if (servicePlace !== row.servicePlace) patch({servicePlace,lat:"",lon:""});
      }
    } catch (reason) {
      const error = reason as {errMsg?: string; message?: string};
      if (current() && !/cancel/i.test(error?.errMsg || error?.message || "")) failure(reason);
    }
    finally {locating.current = false;}
  }
  function contact(index:number,value:Partial<ScheduleContact>){patch({contacts:(row.contacts||[]).map((item,i)=>i===index?{...item,...value}:item)});}
  function selectType(status: "confirmed" | "reserved") {
    patch({status});setStage("date");setChoosingDate(true);
  }
  function selectDate(day: string, timeSlot: TimeSlot) {
    patch({timeSlot, isPending: 0, startTime: day + " " + (row.startTime.slice(11,16) || "12:00") + ":00"});
    setStage("form");setChoosingDate(false);
  }
  function selectPendingDate() {
    patch({isPending: 1, startTime: ""});setStage("form");setChoosingDate(false);
  }
  function cancelDate() {
    setChoosingDate(false);
    if (stage === "date") setStage("type");
  }
  function chooseRole(role: string) {
    if (roleTarget === null) return;
    if (roleTarget === -1) patch({contacts:[...(row.contacts || []),{role,name:"",phone:""}]});
    else contact(roleTarget,{role});
    setRoleTarget(null);
  }
  function openRoles(index: number) {
    void Taro.hideKeyboard();
    setRoleTarget(index);
  }
  async function save(){
    if(busy.current)return;
    if(row.status==="confirmed"&&!row.customerName.trim())return notice("请填写联系人姓名");
    if(!row.isPending&&!row.startTime)return notice("请选择档期日期");
    const total=Number(amount),received=Number(paid);
    if(row.status!=="blocked"&&(!/^\d*(?:\.\d{1,2})?$/.test(amount)||!/^\d*(?:\.\d{1,2})?$/.test(paid)||!Number.isFinite(total)||!Number.isFinite(received)))return notice("金额最多保留两位小数");
    if(row.status!=="blocked"&&received>total)return notice("已付金额不能大于总价");
    if(token.current!==session()?.token)return notice("登录状态已变化，请重新打开");
    busy.current=true;setSaving(true);
    try{
      const remark=readRemark(draft),value={...row,amount:row.status==="blocked"?0:total,paidAmount:row.status==="blocked"?0:received,...(remark?{remark:remark.content,remarkImages:remark.images}:{})};
      await api(root+(params.id?"/"+encodeURIComponent(params.id):""),params.id?"PATCH":"POST",payload(value));
      notice("保存成功");
      if(params.id || params.appointId)await Taro.navigateBack();
      else await Taro.reLaunch({url:"/pages/home/index?tab=schedule"});
    }catch(reason){failure(reason);}finally{busy.current=false;setSaving(false);}
  }
  if(!ready)return <PageState error={error} retry={()=>setAttempt(value=>value+1)}/>;
  const day=row.startTime.slice(0,10)||today(),time=row.startTime.slice(11,16)||"12:00",blocked=row.status==="blocked";
  const date = dateInfo(day), slot = timeSlots.find(item => item.value === (row.timeSlot || "specific"));
  const categories = [{id:"", name:"未选择"}, ...types];
  if (row.typeId && !types.some(item => String(item.id) === String(row.typeId))) categories.push({id: row.typeId, name: row.typeName || "原分类"});
  const dateSheet = choosingDate && <DateSlotSheet day={day} timeSlot={row.timeSlot || "specific"} onCancel={cancelDate} onConfirm={selectDate} onPending={blocked ? undefined : selectPendingDate}/>;
  if (stage !== "form") return <View className="schedule-manage schedule-create-type">
    <View className="manage-create-options">
      <Text className="manage-create-prompt">请选择档期类型</Text>
      <Button className="manage-create-confirmed" onClick={() => selectType("confirmed")}>已定档期</Button>
      <Button className="manage-create-reserved" onClick={() => selectType("reserved")}>档期预留</Button>
    </View>
    {dateSheet}
  </View>;
  return <View className="schedule-manage schedule-editor">
    <View className="manage-section">
      <View className="manage-date-row">
        <Button className="manage-date-button" onClick={() => setChoosingDate(true)} aria-label="选择日期与时段">
          <Image className="manage-date-icon" src="/static/index/schedule.png"/>
          <View>
            <View className="manage-date-title">{row.isPending ? "日期待定" : day + (blocked ? "" : "　" + slot?.label)}</View>
            {!row.isPending && <View className="manage-date-lunar">{date.lunar} {date.week}</View>}
          </View>
        </Button>
        {!blocked && !row.isPending && <Picker className="manage-start-time-picker" mode="time" value={time} onChange={event => patch({startTime:day+" "+event.detail.value+":00"})}>
          <View className="manage-start-time"><View className="manage-time-label">开始时间</View><View className="manage-time-value">{time}</View></View>
        </Picker>}
      </View>
      {!blocked && <View className="manage-date-options">
        <Picker className="manage-category-picker" range={[...categories.map(item => item.name), "管理分类"]} value={Math.max(0, categories.findIndex(item => String(item.id) === String(row.typeId)))} onChange={event => {
          const index = Number(event.detail.value);
          if (index === categories.length) {go("types"); return;}
          const item = categories[index];patch({typeId:item.id,typeName:index === 0 ? "" : item.name});
        }}><View className="manage-option-text">分类 · {row.typeName || "未选择"}</View></Picker>
        {(services.length > 0 || row.servicePackageId) && <Picker className="manage-service-picker" range={["未选择",...services.map(item => item.name)]} value={Math.max(0,services.findIndex(item => String(item.id) === String(row.servicePackageId))+1)} onChange={event => {
          const item = services[Number(event.detail.value)-1];
          patch({servicePackageId:item?.id||"",servicePackageName:item?.name||""});
          if (item?.amount != null) setAmount(String(item.amount));
        }}><View className="manage-option-text">套餐 · {row.servicePackageName || "未选择"}</View></Picker>}
        {services.length === 0 && !row.servicePackageId && <Button className="manage-service-empty manage-option-text" onClick={() => notice("暂无套餐，请先到套餐管理添加")}>套餐 · 未选择</Button>}
      </View>}
    </View>
    {!blocked && <>
      <View className="manage-section">
        <View className="manage-compact-row">
          <View className="manage-inline-field"><Image className="manage-field-image" src="/packages/schedule/static/field-home.svg" mode="aspectFit"/><Input className="schedule-company" value={row.company||""} maxlength={200} placeholder="公司" onInput={event => patch({company:event.detail.value})}/></View>
          <Button className="manage-inline-field manage-location-button" aria-label="选择档期地点" onClick={() => void location()}><Image className="manage-field-image" src="/packages/schedule/static/field-location.svg" mode="aspectFit"/><Text className={`manage-place-label ${row.servicePlace ? "" : "is-empty"}`}>{row.servicePlace || "选择地点"}</Text><Text className="manage-place-chevron">›</Text></Button>
        </View>
        <View className="manage-compact-row">
          <View className="manage-inline-field"><Image className="manage-field-image" src="/packages/schedule/static/field-user.svg" mode="aspectFit"/><Input className="schedule-customerName" value={row.customerName} maxlength={100} placeholder="联系人" onInput={event => patch({customerName:event.detail.value})}/></View>
          <View className="manage-inline-field"><Image className="manage-field-image" src="/packages/schedule/static/field-phone.svg" mode="aspectFit"/><Input className="schedule-phone" type="number" value={row.phone} maxlength={20} placeholder="电话" onInput={event => patch({phone:event.detail.value})}/></View>
        </View>
        {(row.contacts || []).map((item,index) => <View className="manage-contact" key={index}>
          <Button className="manage-contact-role" onClick={() => openRoles(index)}>{item.role}</Button>
          <Input className="schedule-contact-name" value={item.name} maxlength={100} placeholder="姓名" onInput={event => contact(index,{name:event.detail.value})}/>
          <Input className="schedule-contact-phone" type="number" value={item.phone} maxlength={20} placeholder="电话" onInput={event => contact(index,{phone:event.detail.value})}/>
          <Button className="manage-remove" aria-label={`移除${item.role}`} onClick={() => patch({contacts:row.contacts!.filter((_,i) => i!==index)})}>移除</Button>
        </View>)}
        <Button className="manage-add-contact" disabled={(row.contacts?.length||0)>=20} onClick={() => openRoles(-1)}>＋添加联系人</Button>
      </View>
      <View className="manage-section manage-price-row">
        <View className="manage-inline-field"><Text className="manage-currency">¥</Text><Input className="schedule-amount" type="digit" value={amount} placeholder="总价" onInput={event => setAmount(event.detail.value)}/></View>
        <View className="manage-inline-field"><Text className="manage-price-label">已付</Text><Input className="schedule-paid" type="digit" value={paid} placeholder="0.00" onInput={event => setPaid(event.detail.value)}/></View>
        <Button className="manage-settled" aria-label={row.isSettle ? "已结清，点击标记为未结清" : "未结清，点击标记为已结清"} onClick={() => patch({isSettle:row.isSettle?0:1})}><View className={`manage-check ${row.isSettle ? "checked" : ""}`}>{row.isSettle ? "✓" : ""}</View><Text>已结清</Text></Button>
      </View>
    </>}
    <View className="manage-section manage-remark-row">
      <Image className="manage-field-image" src="/static/common/edit.png" mode="aspectFit"/>
      <Button className="manage-remark" onClick={() => go("remark?draft="+draft)}><Text className="manage-remark-preview">{row.remark || "档期备注"}{row.remarkImages.length > 0 ? `（${row.remarkImages.length}张图片）` : ""}</Text><Image className="manage-field-image" src="/static/index/index-cover.png" mode="aspectFit"/></Button>
    </View>
    <View className="manage-footer"><Button className="manage-primary schedule-save" loading={saving} disabled={saving} onClick={() => void save()}>保存</Button></View>
    {dateSheet}
    {roleTarget !== null && <View className="manage-overlay" catchMove onClick={() => setRoleTarget(null)}>
      <View className="manage-sheet manage-role-sheet" onClick={event => event.stopPropagation()}>
        <View className="manage-role-title">选择联系人角色</View>
        <View className="manage-role-grid">{contactRoles.map(role => <Button key={role} onClick={() => chooseRole(role)}>{role}</Button>)}</View>
        <Button className="manage-role-cancel" onClick={() => setRoleTarget(null)}>取消</Button>
      </View>
    </View>}
  </View>;
}
