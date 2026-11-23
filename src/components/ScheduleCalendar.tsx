import {useMemo, useRef, useState} from "react";
import {Button, Image, Picker, ScrollView, Switch, Text, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "./PageState";
import {workbenchContentTop} from "./WorkbenchHeader";
import {failure, go, notice, phoneFailure, root, scheduleList, today, useScheduleData, type Schedule, type Settings} from "../packages/schedule/api";
import {api, session} from "../services/api";
import {dateInfo, groupSchedules, money, statusLabel, statusOf, timeLabel} from "../packages/schedule/model";
import {openScheduleLocation, scheduleCoordinates} from "../packages/schedule/location";
import {useScheduleSwipe} from "./useScheduleSwipe";
import ScheduleSwipeGuide from "./ScheduleSwipeGuide";
import "./ScheduleCalendar.scss";

export default function ScheduleCalendar({active}: {active: boolean}) {
  const {value,setValue,error,reload} = useScheduleData(scheduleList,active);
  const [visibilityTarget, setVisibilityTarget] = useState<boolean | null>(null);
  const visibilityBusy = useRef(false);
  const [history,setHistory] = useState(false), [month,setMonth] = useState(""), [refreshing,setRefreshing] = useState(false);
  const now = Date.now();
  const currentMonth = today().slice(0,7);
  const groups = useMemo(()=>groupSchedules(value?.items || []),[value]);
  const shown = groups.filter(group => month ? group.month === month : history ? group.month < currentMonth : group.month >= currentMonth);
  const pending = value?.items.filter(row=>row.isPending) || [];
  const account=session(), owner=account?.actorHomeId || account?.homeId || "";
  const swipe=useScheduleSwipe(active,account?.token || "",`${history}:${month}`);
  const [guide,setGuide]=useState({id:"",offset:0});
  const deleting=useRef(false), [deleteBusy,setDeleteBusy]=useState(false);
  function edit(row: Schedule) {if(deleteBusy)return;swipe.close();go(`edit?id=${encodeURIComponent(String(row.id))}`);}
  async function remove(row: Schedule) {
    if(deleting.current)return;
    deleting.current=true;setDeleteBusy(true);
    const token=session()?.token;
    try {
      const answer=await Taro.showModal({title:"删除档期",content:`确认删除${row.servicePlace ? `「${row.servicePlace}」这条` : "这条"}档期？删除后无法恢复。`,confirmText:"删除",confirmColor:"#ae4039",cancelText:"取消"});
      if(!answer.confirm || token!==session()?.token)return;
      await api(`${root}/${encodeURIComponent(String(row.id))}`,"DELETE");
      if(token!==session()?.token)return;
      setValue(current=>current ? {...current,items:current.items.filter(item=>String(item.id)!==String(row.id))} : current);
      swipe.close();notice("已删除");
    } catch(reason) {if(token===session()?.token)failure(reason);}
    finally {deleting.current=false;setDeleteBusy(false);}
  }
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
    const status = statusOf(row);
    const blocked = status === "blocked";
    const settled = !blocked && Number(row.isSettle) === 1;
    const age = now - Date.parse(row.createTime || "");
    const isNew = !blocked && age >= 0 && age < 24 * 60 * 60 * 1000;
    const located = !blocked && Boolean(scheduleCoordinates(row));
    const place = row.servicePlace || (located ? "档期地点" : blocked ? "不接单" : "地点待确认");
    const company = row.company || row.typeName;
    const id=String(row.id), guided=guide.id===id, offset=guided ? guide.offset : swipe.swipe.id===id ? swipe.swipe.offset : 0, opened=!guided && offset===-144 && !swipe.swipe.dragging;
    return <View className={`agenda-swipe ${guided ? "is-guide-target" : ""}`} id={`agenda-swipe-${id}`} key={row.id}>
      <View className="agenda-row-actions" aria-hidden={!opened} style={{visibility:offset ? "visible" : "hidden",pointerEvents:opened ? "auto" : "none"}}>
        <Button className="agenda-row-edit" disabled={!opened || deleteBusy} onClick={()=>edit(row)}>编辑</Button><Button className="agenda-row-delete" disabled={!opened || deleteBusy} onClick={()=>void remove(row)}>删除</Button>
      </View>
      <View className={`agenda-row is-${status} ${swipe.swipe.dragging && swipe.swipe.id===id ? "is-dragging" : ""}`} role="button" data-id={row.id} style={{transform:`translateX(${offset}px)`}} onTouchStart={event=>swipe.start(id,event)} onTouchMove={swipe.move} onTouchEnd={swipe.end} onTouchCancel={swipe.cancel} onClick={()=>{if(swipe.allowTap())go(`detail?id=${encodeURIComponent(id)}`);}}>
        <View className="agenda-date">
          <View className="agenda-date-main">
            <Text className="agenda-day">{date ? <>{date.day}<Text className="agenda-day-unit">日</Text></> : "待定"}</Text>
            {date && !blocked && <Text className="agenda-time">{timeLabel(row)}</Text>}
          </View>
          {date && <View className="agenda-lunar">{date.lunar} {date.week}</View>}
        </View>
        <View className="agenda-place">
          {located ? <Button className="agenda-place-link" aria-label={`导航至${place}`} onClick={event=>{event.stopPropagation();if(swipe.allowTap())void openScheduleLocation(row);}}>
            <Image className="agenda-location-icon" src="/static/worklist/location-icon.svg"/><Text className="agenda-place-name">{place}</Text>
          </Button> : <View className={`agenda-place-name ${!row.servicePlace && !blocked ? "is-empty" : ""}`}>{place}</View>}
          {(!blocked || row.servicePlace) && <View className="agenda-meta">
            <Text className={`agenda-status is-${status}`}>{statusLabel(row)}</Text>
            {!blocked && <Text className={settled ? "agenda-settled" : undefined}>{settled ? "已结清" : row.paidAmount ? "已付定金" : "未收款"}</Text>}
            {isNew && <Text className="agenda-new" aria-label="新建档期">NEW</Text>}
          </View>}
        </View>
        <View className="agenda-contact">
          {(row.customerName || row.phone) && <View className="agenda-person" role={row.phone ? "button" : undefined} aria-label={row.phone ? `拨打${row.customerName || "联系人"}的电话` : undefined} onClick={event=>{if(!row.phone)return;event.stopPropagation();if(swipe.allowTap())void Taro.makePhoneCall({phoneNumber:row.phone}).catch(phoneFailure);}}>
            <Text className="agenda-contact-name">{row.customerName || "拨号"}</Text>
            {row.phone && <Image className="agenda-phone-icon" src="/static/worklist/phone-icon.png"/>}
          </View>}
          {company && <View className="agenda-company">{company}</View>}
        </View>
        <Button className="agenda-icon agenda-more" aria-label="更多档期操作" aria-expanded={opened} disabled={guided || deleteBusy} onClick={event=>{event.stopPropagation();swipe.toggle(id);}}>⋮</Button>
      </View>
    </View>;
  }
  return <View className="schedule-page" style={{visibility:active?"visible":"hidden",pointerEvents:active?"auto":"none"}}>
    <View className="schedule-panel" style={{top:`${workbenchContentTop()}px`}}>
      <View className="schedule-heading"><View className="agenda-heading-main"><View className="schedule-title">档期</View><View className="agenda-visibility"><Text>公开档期</Text><Switch aria-label="公开档期" checked={visibilityTarget ?? (value?.settings.isPublic === 1)} disabled={!value || visibilityTarget !== null} color="#3c72e2" onChange={event => void changeVisibility(event.detail.value)}/></View></View><View className="agenda-heading-actions"><Button className="agenda-icon" aria-label="搜索档期" onClick={()=>go("search")}><Image className="agenda-search-icon" src="/static/schedule-search.png"/></Button><Button className="agenda-icon" aria-label="年度统计" onClick={()=>go("statistics")}><Image className="agenda-statistics-icon" src="/static/index/data.png"/></Button><Button className="agenda-settings" onClick={()=>go("settings")}>设置</Button></View></View>
      <View className="agenda-filter"><View className="agenda-tabs">{[false,true].map(item=><Button key={String(item)} className={!month && history===item?"active":""} onClick={()=>{setMonth("");setHistory(item);}}>{item?"历史档期":"本月起"}</Button>)}</View><Picker mode="date" fields="month" value={month||currentMonth} onChange={event=>setMonth(event.detail.value.slice(0,7))}><View className="agenda-month-picker">{month?month.replace("-","年")+"月":"按月查看"}</View></Picker></View>
      <View className="agenda-scroll-wrap">{!value?<PageState error={error} retry={()=>void reload()}/>:<ScrollView className="agenda-scroll" scrollY onScroll={swipe.scroll} refresherEnabled refresherTriggered={refreshing} onRefresherRefresh={()=>void refresh()}>
        {error && <View className="agenda-retry" onClick={()=>void reload()}>刷新失败，点击重试：{error}</View>}
        {pending.length>0 && !month && !history && <View className="agenda-month"><View className="agenda-month-header is-pending"><Text className="agenda-month-title">日期待定</Text><Text className="agenda-month-summary">{pending.length}单</Text></View>{pending.map(rowView)}</View>}
        {shown.map(group=><View className="agenda-month" key={group.month}>
          <View className="agenda-month-header">
            <Text className="agenda-month-year">{group.month.slice(0,4)}年</Text>
            <Text className="agenda-month-title">{Number(group.month.slice(5))}月</Text>
            <View className="agenda-month-summary"><View>共计 {group.rows.length} 单</View><View>总额 <Text className="agenda-month-amount">¥{money(group.amount)}</Text></View></View>
          </View>
          {group.rows.map(rowView)}
        </View>)}
        {!shown.length && !(pending.length&&!month&&!history) && <View className="agenda-empty"><View className="agenda-empty-title">{month?"本月暂无档期":history?"暂无历史档期":"安排好每一个重要日子"}</View><View className="agenda-empty-text">记录已定或预留的时间</View><Button className="agenda-empty-create" onClick={()=>go(`edit${month?`?startTime=${month}-01`:""}`)}>创建档期</Button></View>}
        <View className="agenda-end">{shown.length?"已显示全部档期 · 下拉刷新":""}</View>
      </ScrollView>}</View>
      <View className="agenda-bottom"><Button className="agenda-card-button" onClick={()=>go("card")}><Text>档期卡</Text></Button><Button className="agenda-create" onClick={()=>go(`edit${month?`?startTime=${month}-01`:""}`)}><Image className="agenda-plus-icon" src="/static/schedule-add.png"/><Text>新建档期</Text></Button></View>
    </View>
    <ScheduleSwipeGuide owner={owner} onChange={setGuide} eligible={active && (shown.some(group=>group.rows.length>0) || Boolean(pending.length&&!month&&!history))}/>
  </View>;
}
