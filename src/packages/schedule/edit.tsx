import {useEffect, useRef, useState} from "react";
import {Button, Input, Picker, Switch, Text, View} from "@tarojs/components";
import Taro, {useDidShow, useRouter} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {api, getAccount, session} from "../../services/api";
import {beginRemark, clearRemark, readRemark} from "./draft";
import {emptySchedule, failure, getSchedule, getTypes, go, notice, payload, root, today, type Schedule, type ScheduleContact, type ScheduleType, type ScheduleStatus, type TimeSlot} from "./api";
import {contactRoles, dateInfo, money, statuses, timeSlots} from "./model";
import DateSlotSheet from "./DateSlotSheet";
import "./manage.scss";

export default function ScheduleEditor() {
  const {params} = useRouter();
  const [row,setRow] = useState<Schedule>(emptySchedule), [ready,setReady] = useState(false), [error,setError] = useState(""), [attempt,setAttempt] = useState(0), [saving,setSaving] = useState(false);
  const [amount,setAmount] = useState(""), [paid,setPaid] = useState(""), [types,setTypes] = useState<ScheduleType[]>([]), [services,setServices] = useState<{id:string;name:string;amount:number|null}[]>([]);
  const [choosingDate, setChoosingDate] = useState(false), [dateChosen, setDateChosen] = useState(!!params.id);
  const [roleTarget, setRoleTarget] = useState<number | null>(null);
  const busy = useRef(false), token = useRef(session()?.token), draft = useRef(`schedule-${Date.now()}-${Math.random().toString(36).slice(2)}`).current;
  useEffect(()=>{
    let active=true;setReady(false);setError("");
    void Promise.all([params.id?getSchedule(params.id):Promise.resolve({...emptySchedule(),startTime:(params.startTime||today())+" 12:00:00"}),getTypes(),getAccount()]).then(([value,categories,account])=>{
      if(!active || token.current!==session()?.token)return;
      const initialType = !params.id ? categories[0] : undefined;
      setRow(initialType ? {...value, typeId: initialType.id, typeName: initialType.name} : value);
      setAmount(value.amount?String(value.amount):"");setPaid(value.paidAmount?String(value.paidAmount):"");setTypes(categories);
      setServices(account.home.services.map(item=>({id:item.id,name:item.name,amount:item.amount??null})));
      beginRemark(draft,value.remark,value.remarkImages);setReady(true);
      setDateChosen(!!params.id);setChoosingDate(!params.id);
      void Taro.setNavigationBarTitle({title:params.id?"编辑档期":"新建档期"});
    }).catch(reason=>{if(active)setError(reason.message);});
    return()=>{active=false;};
  },[attempt,params.id]);
  useEffect(()=>()=>clearRemark(draft),[]);
  useDidShow(()=>{
    if(token.current!==session()?.token){token.current=session()?.token;clearRemark(draft);setReady(false);setAttempt(value=>value+1);return;}
    const remark=readRemark(draft);if(remark)setRow(value=>({...value,remark:remark.content,remarkImages:remark.images}));
    if(ready) {
      const owner=session()?.token;
      void getTypes().then(value=>{
        if(owner!==session()?.token)return;
        setTypes(value);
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
  function contact(index:number,value:Partial<ScheduleContact>){patch({contacts:(row.contacts||[]).map((item,i)=>i===index?{...item,...value}:item)});}
  function changeStatus(status:ScheduleStatus){patch({status,...(status==="blocked"?{isPending:0 as const,startTime:row.startTime||today()+" 00:00:00"}:{})});}
  function selectDate(day: string, timeSlot: TimeSlot) {
    patch({timeSlot, isPending: 0, startTime: day + " " + (row.startTime.slice(11,16) || "12:00") + ":00"});
    setDateChosen(true);setChoosingDate(false);
  }
  function cancelDate() {
    setChoosingDate(false);
    if (!dateChosen) {
      const exit = Taro.getCurrentPages().length > 1 ? Taro.navigateBack() : Taro.reLaunch({url:"/pages/home/index?tab=schedule"});
      void exit.catch(failure);
    }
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
    if(row.status!=="blocked"&&!row.customerName.trim())return notice("请填写联系人姓名");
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
      if(params.id)await Taro.navigateBack();
      else await Taro.reLaunch({url:"/pages/home/index?tab=schedule"});
    }catch(reason){failure(reason);}finally{busy.current=false;setSaving(false);}
  }
  if(!ready)return <PageState error={error} retry={()=>setAttempt(value=>value+1)}/>;
  const day=row.startTime.slice(0,10)||today(),time=row.startTime.slice(11,16)||"12:00",blocked=row.status==="blocked";
  const date = dateInfo(day), slot = timeSlots.find(item => item.value === (row.timeSlot || "specific"));
  const field=(label:string,input:React.ReactNode)=><View className="manage-field"><Text className="manage-label">{label}</Text><View className="manage-value">{input}</View></View>;
  return <View className="schedule-manage">
    <View className="manage-section"><View className="manage-status">{statuses.map(item=><Button key={item.value} className={row.status===item.value?"selected":""} onClick={()=>changeStatus(item.value)}>{item.label}</Button>)}</View>
      <View className="manage-date-row">
        <Button className="manage-date-button" onClick={()=>setChoosingDate(true)} aria-label="选择日期与时段">
          <View className="manage-date-title">{row.isPending ? "日期待定" : day + (blocked ? "" : "　" + slot?.label)}</View>
          {!row.isPending && <View className="manage-date-lunar">{date.lunar} {date.week}</View>}
        </Button>
        {!blocked && !row.isPending && <Picker className="manage-start-time-picker" mode="time" value={time} onChange={event=>patch({startTime:day+" "+event.detail.value+":00"})}>
          <View className="manage-start-time"><View className="manage-time-label">开始时间</View><View className="manage-time-value">{time}</View></View>
        </Picker>}
      </View>
      {!blocked&&field("日期待定",<Switch className="manage-pending" checked={!!row.isPending} color="#3c72e2" onChange={event=>patch({isPending:event.detail.value?1:0,startTime:event.detail.value?"":today()+" "+time+":00"})}/>)}
      {row.status==="reserved"&&field("预留天数",<Picker range={Array.from({length:365},(_,index)=>`${index+1}天`)} value={(row.reservedDays||3)-1} onChange={event=>patch({reservedDays:Number(event.detail.value)+1})}><View className="manage-picker">{row.reservedDays||3}天</View></Picker>)}
    </View>
    {!blocked&&<>
    <View className="manage-section manage-classification">
      <View className="manage-type-header"><Text>类型</Text><Button className="manage-type-manager" onClick={()=>go("types")}>管理分类</Button></View>
      <View className="manage-type-options">
        <Button className={!row.typeId?"selected":""} onClick={()=>patch({typeId:"",typeName:""})}>无</Button>
        {types.map(item=><Button key={item.id} className={String(item.id)===String(row.typeId)?"selected":""} onClick={()=>patch({typeId:item.id,typeName:item.name})}>{item.name}</Button>)}
        {!!row.typeId && !types.some(item=>String(item.id)===String(row.typeId)) && <Button className="selected">{row.typeName || "原分类"}</Button>}
      </View>
    </View>
    <View className="manage-section">
      {field("公司",<Input className="schedule-company" value={row.company||""} maxlength={200} placeholder="婚庆公司或合作方" onInput={event=>patch({company:event.detail.value})}/>)}
      {field("地点",<Input className="schedule-place" value={row.servicePlace} maxlength={200} placeholder="酒店、宴会厅或拍摄地点" onInput={event=>patch({servicePlace:event.detail.value,lat:"",lon:""})}/>)}
      {field("联系人 *",<Input className="schedule-customerName" value={row.customerName} maxlength={100} placeholder="填写联系人姓名" onInput={event=>patch({customerName:event.detail.value})}/>)}
      {field("电话",<Input className="schedule-phone" type="number" value={row.phone} maxlength={20} placeholder="填写联系电话" onInput={event=>patch({phone:event.detail.value})}/>)}
    </View>
    <View className="manage-section"><View className="manage-section-heading">其他联系人</View>{(row.contacts||[]).map((item,index)=><View className="manage-contact" key={index}>
      <Button className="manage-contact-role" onClick={()=>openRoles(index)}>{item.role}</Button>
      <Input className="schedule-contact-name" value={item.name} maxlength={100} placeholder="姓名" onInput={event=>contact(index,{name:event.detail.value})}/><Input className="schedule-contact-phone" type="number" value={item.phone} maxlength={20} placeholder="电话" onInput={event=>contact(index,{phone:event.detail.value})}/>
      <Button className="manage-remove" aria-label={`移除${item.role}`} onClick={()=>patch({contacts:row.contacts!.filter((_,i)=>i!==index)})}>移除</Button>
    </View>)}<Button className="manage-add-contact" disabled={(row.contacts?.length||0)>=20} onClick={()=>openRoles(-1)}>添加联系人</Button></View>
    <View className="manage-section">
      {field("总价",<Input className="schedule-amount" type="digit" value={amount} placeholder="0.00" onInput={event=>setAmount(event.detail.value)}/>)}
      {field("已付",<Input className="schedule-paid" type="digit" value={paid} placeholder="0.00" onInput={event=>setPaid(event.detail.value)}/>)}
      {field("已结清",<Switch className="manage-settled" checked={!!row.isSettle} color="#3c72e2" onChange={event=>patch({isSettle:event.detail.value?1:0})}/>)}
      <View className="manage-hint">{row.isSettle?"该档期已结清":`待收 ¥${money(Math.max(0,Number(amount)-Number(paid)))}`}</View>
    </View>
    <View className="manage-section">
      {field("服务套餐",<Picker range={["无",...services.map(item=>item.name)]} value={Math.max(0,services.findIndex(item=>String(item.id)===String(row.servicePackageId))+1)} onChange={event=>{const item=services[Number(event.detail.value)-1];patch({servicePackageId:item?.id||"",servicePackageName:item?.name||""});if(item?.amount!=null)setAmount(String(item.amount));}}><View className="manage-picker">{row.servicePackageName||"选择套餐（可选）"}</View></Picker>)}
    </View></>}
    <View className="manage-section">{field("图文备注",<Button className="manage-remark" onClick={()=>go("remark?draft="+draft)}>{row.remark||"填写备注"}{row.remarkImages.length>0?`（${row.remarkImages.length}张图片）`:""}</Button>)}</View>
    <View className="manage-footer"><Button className="manage-primary schedule-save" loading={saving} disabled={saving} onClick={()=>void save()}>保存档期</Button></View>
    {choosingDate && <DateSlotSheet day={day} timeSlot={row.timeSlot || "specific"} onCancel={cancelDate} onConfirm={selectDate}/>}
    {roleTarget !== null && <View className="manage-overlay" catchMove onClick={()=>setRoleTarget(null)}>
      <View className="manage-sheet manage-role-sheet" onClick={event=>event.stopPropagation()}>
        <View className="manage-role-title">选择联系人角色</View>
        <View className="manage-role-grid">{contactRoles.map(role=><Button key={role} onClick={()=>chooseRole(role)}>{role}</Button>)}</View>
        <Button className="manage-role-cancel" onClick={()=>setRoleTarget(null)}>取消</Button>
      </View>
    </View>}
  </View>;
}
