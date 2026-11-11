import {useRef, useState} from "react";
import {Button, Image, Picker, Text, View} from "@tarojs/components";
import Taro, {useRouter} from "@tarojs/taro";
import {Phone} from "@nutui/icons-react-taro";
import PageState from "../../components/PageState";
import {imageUrl} from "../../domain/image-url";
import {api, session} from "../../services/api";
import {failure, getSchedule, go, notice, root, useScheduleData, type Schedule} from "./api";
import {dateInfo, money, statusLabel, statusOf, timeLabel} from "./model";
import "./manage.scss";

export default function ScheduleDetail() {
  const {params}=useRouter(),{value:row,error,reload}=useScheduleData(()=>getSchedule(params.id||""));
  const busy=useRef(false),[saving,setSaving]=useState(false),token=useRef(session()?.token);
  async function update(change:Partial<Schedule>,confirmText?:string){
    if(busy.current||!row)return;
    busy.current=true;setSaving(true);
    try{
      if(confirmText&&!(await Taro.showModal({title:"档期",content:confirmText,confirmText:"确认"})).confirm)return;
      if(token.current!==session()?.token)return notice("登录状态已变化，请重新打开");
      await api(`${root}/${encodeURIComponent(String(row.id))}`,"PATCH",change);await reload();notice("已更新");
    }catch(reason){failure(reason);}finally{busy.current=false;setSaving(false);}
  }
  async function remove(){
    if(busy.current||!row)return;busy.current=true;setSaving(true);
    try{
      if(!(await Taro.showModal({title:"删除档期",content:"确认删除这条档期？删除后无法恢复。",confirmText:"删除",confirmColor:"#ae4039"})).confirm)return;
      if(token.current!==session()?.token)return notice("登录状态已变化，请重新打开");
      await api(`${root}/${encodeURIComponent(String(row.id))}`,"DELETE");notice("已删除");await Taro.navigateBack();
    }catch(reason){failure(reason);}finally{busy.current=false;setSaving(false);}
  }
  if(!row)return <PageState error={error} retry={()=>void reload()}/>;
  const date=row.isPending?null:dateInfo(row.startTime.slice(0,10));
  const field=(label:string,value:React.ReactNode)=><View className="manage-field"><Text className="manage-label">{label}</Text><View className="manage-value manage-readonly">{value||"未填写"}</View></View>;
  const phone=(name:string,number:string)=><Button className="manage-call" aria-label={`拨打${name}的电话`} onClick={()=>void Taro.makePhoneCall({phoneNumber:number}).catch(failure)}>{number}<Phone size={18}/></Button>;
  return <View className="schedule-manage">
    <View className="manage-section"><View className="manage-title">{row.isPending?"日期待定":row.startTime.slice(0,10)}　{timeLabel(row)}</View><View className="manage-subtitle">{date?`${date.lunar} ${date.week} · `:""}{statusLabel(row)}</View>
      {field("公司",row.company)}{field("地点",row.servicePlace)}
      {row.lat&&row.lon&&<Button className="manage-text-button" onClick={()=>void Taro.openLocation({latitude:Number(row.lat),longitude:Number(row.lon),name:row.servicePlace}).catch(failure)}>地图导航</Button>}
      {field("联系人",row.customerName)}{field("电话",row.phone?phone(row.customerName,row.phone):null)}
    </View>
    {!!row.contacts?.length&&<View className="manage-section"><View className="manage-section-heading">其他联系人</View>{row.contacts.map((item,index)=><View key={index}>{field(item.role,<View><View>{item.name}</View>{item.phone&&phone(item.name,item.phone)}</View>)}</View>)}</View>}
    {statusOf(row)!=="blocked"&&<View className="manage-section">{field("总价",`¥${money(row.amount)}`)}{field("已收",`¥${money(row.isSettle?row.amount:row.paidAmount)}`)}{field("待收",row.isSettle?"已结清":`¥${money(row.unpaidAmount)}`)}{!row.isSettle&&<Button className="manage-text-button manage-settle" disabled={saving} onClick={()=>void update({isSettle:1},"确认该档期款项已全部结清？")}>标记已结清</Button>}</View>}
    {(row.typeName||row.servicePackageName)&&<View className="manage-section">{row.typeName&&field("分类",row.typeName)}{row.servicePackageName&&field("服务套餐",row.servicePackageName)}</View>}
    {statusOf(row)==="reserved"&&<View className="manage-section">{field("预留天数",`${row.reservedDays||3}天`)}<View className="manage-reservation"><Picker range={Array.from({length:365},(_,index)=>`${index+1}天`)} value={(row.reservedDays||3)-1} onChange={event=>void update({reservedDays:Number(event.detail.value)+1})}><Button disabled={saving}>修改预留天数</Button></Picker><Button className="manage-confirm" disabled={saving} onClick={()=>void update({status:"confirmed"},"将这条预留档期确认为已定订单？")}>确定订单</Button></View><View className="manage-hint">预留天数用于记录，不会自动删除档期</View></View>}
    {(row.remark||row.remarkImages.length>0)&&<View className="manage-section"><View className="manage-remark-text">{row.remark}</View><View className="manage-images">{row.remarkImages.map(url=><Image key={url} src={imageUrl(url,600)} mode="aspectFill" onClick={()=>void Taro.previewImage({current:url,urls:row.remarkImages}).catch(failure)}/>)}</View></View>}
    {error&&<View className="manage-hint" onClick={()=>void reload()}>刷新失败，点击重试</View>}
    <View className="manage-footer"><Button className="manage-delete schedule-delete" disabled={saving} onClick={()=>void remove()}>删除</Button><Button className="manage-primary schedule-edit" disabled={saving} onClick={()=>go(`edit?id=${encodeURIComponent(String(row.id))}`)}>编辑档期</Button></View>
  </View>;
}
