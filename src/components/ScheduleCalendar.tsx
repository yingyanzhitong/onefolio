import {useMemo, useRef, useState} from "react";
import {Button, Image, Picker, ScrollView, Switch, Text, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "./PageState";
import {workbenchContentTop} from "./WorkbenchHeader";
import {failure, go, phoneFailure, root, scheduleList, today, useScheduleData, type Schedule, type Settings} from "../packages/schedule/api";
import {api, session} from "../services/api";
import {dateInfo, groupSchedules, money, statusLabel, statusOf, timeLabel} from "../packages/schedule/model";
import "./ScheduleCalendar.scss";

export default function ScheduleCalendar({active}: {active: boolean}) {
  const {value,setValue,error,reload} = useScheduleData(scheduleList,active);
  const [visibilityTarget, setVisibilityTarget] = useState<boolean | null>(null);
  const visibilityBusy = useRef(false);
  const [history,setHistory] = useState(false), [month,setMonth] = useState(""), [refreshing,setRefreshing] = useState(false);
  const currentMonth = today().slice(0,7);
  const groups = useMemo(()=>groupSchedules(value?.items || []),[value]);
  const shown = groups.filter(group => month ? group.month === month : history ? group.month < currentMonth : group.month >= currentMonth);
  const pending = value?.items.filter(row=>row.isPending) || [];
  async function refresh() {setRefreshing(true);try {await reload();} finally {setRefreshing(false);}}
  async function changeVisibility(isPublic: boolean) {
    if (!value || visibilityBusy.current) return;
    const token = session()?.token;
    visibilityBusy.current = true;setVisibilityTarget(isPublic);
    try {
      if (isPublic) {
        const answer = await Taro.showModal({title:"公开档期",content:"仅公开可选时间和档期占用状态，公司、地点、联系人、电话、金额及备注等信息均保持私密。",confirmText:"开启公开",cancelText:"取消"});
        if (!answer.confirm || token !== session()?.token) return;
      }
      const settings = await api<Settings>(root + "/settings", "PATCH", {isPublic:isPublic ? 1 : 0});
      if (token === session()?.token) setValue(current => current ? {...current,settings} : current);
    } catch (reason) {if (token === session()?.token) failure(reason);}
    finally {visibilityBusy.current = false;setVisibilityTarget(null);}
  }
  function rowView(row: Schedule) {
    const date = row.isPending ? null : dateInfo(row.startTime.slice(0,10));
    return <View className={`agenda-row is-${statusOf(row)}`} key={row.id} role="button" data-id={row.id} onClick={()=>go(`detail?id=${encodeURIComponent(String(row.id))}`)}>
      <View className="agenda-date"><View className="agenda-day">{date ? <><Text>{date.day}</Text><Text className="agenda-day-unit">日</Text></> : "待定"}</View><View className="agenda-time">{timeLabel(row)}</View>{date && <View className="agenda-lunar">{date.lunar} {date.week}</View>}</View>
      <View className="agenda-place"><View className="agenda-place-name">{row.servicePlace || (statusOf(row)==="blocked" ? "当天不接单" : "地点待确认")}</View><View className="agenda-meta"><Text className={`agenda-status is-${statusOf(row)}`}>{statusLabel(row)}</Text>{statusOf(row)!=="blocked" && <Text>{row.isSettle ? "已结清" : row.paidAmount ? "已付定金" : "未收款"}</Text>}</View></View>
      <View className="agenda-contact"><View className="agenda-company">{row.company || row.typeName}</View><View className="agenda-person" role={row.phone ? "button" : undefined} aria-label={row.phone ? `拨打${row.customerName}的电话` : undefined} onClick={event=>{if(!row.phone)return;event.stopPropagation();void Taro.makePhoneCall({phoneNumber:row.phone}).catch(phoneFailure);}}><Text className="agenda-contact-name">{row.customerName}</Text>{row.phone && <View className="agenda-phone"><Image className="agenda-phone-icon" src="/static/worklist/phone-icon.png"/></View>}</View></View>
    </View>;
  }
  return <View className="schedule-page" style={{visibility:active?"visible":"hidden",pointerEvents:active?"auto":"none"}}>
    <View className="schedule-panel" style={{top:`${workbenchContentTop()}px`}}>
      <View className="schedule-heading"><View className="agenda-heading-main"><View className="schedule-title">档期</View><View className="agenda-visibility"><Text>公开档期</Text><Switch aria-label="公开档期" checked={visibilityTarget ?? (value?.settings.isPublic === 1)} disabled={!value || visibilityTarget !== null} color="#3c72e2" onChange={event => void changeVisibility(event.detail.value)}/></View></View><View className="agenda-heading-actions"><Button className="agenda-icon" aria-label="搜索档期" onClick={()=>go("search")}><Image className="agenda-search-icon" src="/static/schedule-search.png"/></Button><Button className="agenda-icon" aria-label="年度统计" onClick={()=>go("statistics")}><Image className="agenda-statistics-icon" src="/static/index/data.png"/></Button><Button className="agenda-settings" onClick={()=>go("settings")}>设置</Button></View></View>
      <View className="agenda-filter"><View className="agenda-tabs">{[false,true].map(item=><Button key={String(item)} className={!month && history===item?"active":""} onClick={()=>{setMonth("");setHistory(item);}}>{item?"历史档期":"本月起"}</Button>)}</View><Picker mode="date" fields="month" value={month||currentMonth} onChange={event=>setMonth(event.detail.value.slice(0,7))}><View className="agenda-month-picker">{month?month.replace("-","年")+"月":"按月查看"}</View></Picker></View>
      <View className="agenda-scroll-wrap">{!value?<PageState error={error} retry={()=>void reload()}/>:<ScrollView className="agenda-scroll" scrollY refresherEnabled refresherTriggered={refreshing} onRefresherRefresh={()=>void refresh()}>
        {error && <View className="agenda-retry" onClick={()=>void reload()}>刷新失败，点击重试：{error}</View>}
        {pending.length>0 && !month && !history && <View className="agenda-month"><View className="agenda-month-header"><Text className="agenda-month-title">日期待定</Text><Text className="agenda-month-summary">{pending.length}单</Text></View>{pending.map(rowView)}</View>}
        {shown.map(group=><View className="agenda-month" key={group.month}><View className="agenda-month-header"><Text className="agenda-month-title">{group.month.slice(0,4)}年<Text className="agenda-month-number">{Number(group.month.slice(5))}月</Text></Text><View className="agenda-month-summary"><View>共计{group.rows.length}单</View><View>总额 ¥{money(group.amount)}</View></View></View>{group.rows.map(rowView)}</View>)}
        {!shown.length && !(pending.length&&!month&&!history) && <View className="agenda-empty"><View className="agenda-empty-title">{month?"本月暂无档期":history?"暂无历史档期":"安排好每一个重要日子"}</View><View className="agenda-empty-text">记录已定或预留的时间</View><Button className="agenda-empty-create" onClick={()=>go(`edit${month?`?startTime=${month}-01`:""}`)}>创建档期</Button></View>}
        <View className="agenda-end">{shown.length?"已显示全部档期 · 下拉刷新":""}</View>
      </ScrollView>}</View>
      <View className="agenda-bottom"><Button className="agenda-card-button" onClick={()=>go("card")}><Text>档期卡</Text></Button><Button className="agenda-create" onClick={()=>go(`edit${month?`?startTime=${month}-01`:""}`)}><Image className="agenda-plus-icon" src="/static/schedule-add.png"/><Text>新建档期</Text></Button></View>
    </View>
  </View>;
}
