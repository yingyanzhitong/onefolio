import {useRef, useState} from "react";
import {Button, Image, Text, View} from "@tarojs/components";
import Taro, {useRouter} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {imageUrl} from "../../domain/image-url";
import {api, session} from "../../services/api";
import {failure, phoneFailure, getSchedule, go, notice, root, useScheduleData, type Schedule} from "./api";
import {dateInfo, money, statusLabel, statusOf, timeSlots} from "./model";
import {openScheduleLocation, scheduleCoordinates} from "./location";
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
  const date=row.isPending?null:dateInfo(row.startTime.slice(0,10)), blocked=statusOf(row)==="blocked";
  const slot=timeSlots.find(item=>item.value===row.timeSlot), time=row.startTime.slice(11,16);
  const located = Boolean(scheduleCoordinates(row));
  const phone=(name:string,number:string)=><Button className="manage-call" aria-label={`拨打${name}的电话`} onClick={()=>void Taro.makePhoneCall({phoneNumber:number}).catch(phoneFailure)}>{number}</Button>;
  return <View className="schedule-manage schedule-editor schedule-detail">
    <View className="manage-section">
      <View className="manage-date-row">
        <View className="manage-date-button">
          <Image className="manage-date-icon" src="/static/index/schedule.png"/>
          <View>
            <View className="manage-date-title">{row.isPending ? "日期待定" : row.startTime.slice(0,10)+(blocked ? "" : "　"+(slot?.label || "具体时间"))}</View>
            <View className="manage-date-lunar">{date ? `${date.lunar} ${date.week} · ` : ""}{statusLabel(row)}</View>
          </View>
        </View>
        {!blocked && !row.isPending && <View className="manage-start-time-picker"><View className="manage-start-time"><View className="manage-time-label">开始时间</View><View className="manage-time-value">{time}</View></View></View>}
      </View>
      {!blocked && <View className="manage-date-options">
        <View className="manage-option-text">分类 · {row.typeName || "未选择"}</View>
        <View className="manage-option-text">套餐 · {row.servicePackageName || "未选择"}</View>
      </View>}
    </View>
    {!blocked && <>
      <View className="manage-section">
        <View className="manage-compact-row">
          <View className="manage-inline-field"><Image className="manage-field-image" src="/packages/schedule/static/field-home.svg" mode="aspectFit"/><Text className={`manage-detail-value ${row.company ? "" : "is-empty"}`}>{row.company || "公司"}</Text></View>
          {located ? <Button className="manage-inline-field manage-place-link" aria-label={`导航至${row.servicePlace || "档期地点"}`} onClick={()=>void openScheduleLocation(row)}><Image className="manage-place-icon" src="/static/worklist/location-icon.svg"/><Text className="manage-place-label">{row.servicePlace || "档期地点"}</Text></Button> : <View className="manage-inline-field"><Text className={`manage-detail-value ${row.servicePlace ? "" : "is-empty"}`}>{row.servicePlace || "地点"}</Text></View>}
        </View>
        <View className="manage-compact-row">
          <View className="manage-inline-field"><Image className="manage-field-image" src="/packages/schedule/static/field-user.svg" mode="aspectFit"/><Text className={`manage-detail-value ${row.customerName ? "" : "is-empty"}`}>{row.customerName || "联系人"}</Text></View>
          <View className="manage-inline-field"><Image className="manage-field-image" src="/packages/schedule/static/field-phone.svg" mode="aspectFit"/>{row.phone ? phone(row.customerName,row.phone) : <Text className="manage-detail-value is-empty">电话</Text>}</View>
        </View>
        {(row.contacts || []).map((item,index)=><View className="manage-contact" key={index}>
          <Text className="manage-contact-role">{item.role}</Text><Text className="manage-detail-value">{item.name}</Text>{item.phone && phone(item.name,item.phone)}
        </View>)}
      </View>
      <View className="manage-section manage-price-row">
        <View className="manage-inline-field"><Text className="manage-price-label">总价</Text><Text className="manage-detail-money">¥{money(row.amount)}</Text></View>
        <View className="manage-inline-field"><Text className="manage-price-label">已付</Text><Text className="manage-detail-money">¥{money(row.isSettle ? row.amount : row.paidAmount)}</Text></View>
        <Button className="manage-settled" disabled={saving || row.isSettle===1} aria-label={row.isSettle ? "已结清" : "标记已结清"} onClick={()=>void update({isSettle:1},"确认该档期款项已全部结清？")}><View className={`manage-check ${row.isSettle ? "checked" : ""}`}>{row.isSettle ? "✓" : ""}</View><Text>已结清</Text></Button>
      </View>
    </>}
    <View className="manage-section">
      <View className="manage-remark-row"><Image className="manage-field-image" src="/static/common/edit.png" mode="aspectFit"/><View className={`manage-detail-remark ${row.remark ? "" : "is-empty"}`}>{row.remark || "档期备注"}</View></View>
      {row.remarkImages.length>0 && <View className="manage-images">{row.remarkImages.map(url=><Image key={url} src={imageUrl(url,600)} mode="aspectFill" onClick={()=>void Taro.previewImage({current:url,urls:row.remarkImages}).catch(failure)}/>)}</View>}
    </View>
    {statusOf(row)==="reserved" && <View className="manage-section"><View className="manage-reservation"><Button className="manage-confirm" disabled={saving} onClick={()=>void update({status:"confirmed"},"将这条预留档期确认为已定订单？")}>确定订单</Button></View></View>}
    {error && <View className="manage-hint" onClick={()=>void reload()}>刷新失败，点击重试</View>}
    <View className="manage-footer"><Button className="manage-delete schedule-delete" disabled={saving} onClick={()=>void remove()}>删除</Button><Button className="manage-primary schedule-edit" disabled={saving} onClick={()=>go(`edit?id=${encodeURIComponent(String(row.id))}`)}>编辑档期</Button></View>
  </View>;
}
