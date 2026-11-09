import {useState} from "react";
import {Image, ScrollView, View} from "@tarojs/components";
import PageState from "./PageState";
import {workbenchContentTop} from "./WorkbenchHeader";
import Cards from "../packages/schedule/Cards";
import {calendar} from "../packages/schedule/lunar-calendar";
import {go, scheduleList, today, useScheduleData} from "../packages/schedule/api";
import "./ScheduleCalendar.scss";

export default function ScheduleCalendar({active}: {active: boolean}) {
  const {value, error, reload} = useScheduleData(scheduleList, active);
  const [months, setMonths] = useState(() => [0, 1, 2]);
  const [selected, setSelected] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const date = today();
  const items = value?.items.filter(row => selected === "待定档期" ? row.isPending === 1 : row.startTime?.slice(0, 10) === selected) || [];
  const weeks = value?.settings.openSchedule.split(";") || [];
  const base = new Date(date + "T00:00:00");

  function month(offset: number) {
    const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
    const year = first.getFullYear(), m = first.getMonth() + 1;
    const days = new Date(year, m, 0).getDate(), before = first.getDay();
    const total = Math.ceil((before + days) / 7) * 7;
    return <View className="box" key={offset}>
      <View className="calendarBox">
        <View className="navBox"><View className="date">{year}年{m}月</View></View>
        <View className="list">{Array.from({length: total}, (_, index) => {
          const day = index - before + 1;
          if (day < 1 || day > days) return <View key={index} className="day blur" />;
          const key = `${year}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const week = new Date(year, m - 1, day).getDay() || 7;
          const count = value!.items.filter(row => row.startTime?.slice(0, 10) === key).length;
          const type = !weeks.includes(String(week)) ? "关" : count ? count >= value!.settings.dailySingleQuantity ? "满" : count + "单" : "";
          const lunar = calendar.solar2lunar(year, m, day);
          return <View key={index} data-date={key} className={`day ${type === "关" ? "hday" : type === "满" ? "rday" : type ? "yday" : ""}`} onClick={() => setSelected(key)}>
            <View className={`numberTop ${type === "关" ? "topc1" : type === "满" ? "topc2" : "topc3"}`}>{type || " "}</View>
            <View className={key === date ? "numberNow" : "number"}>{key === date ? "今天" : day}</View>
            <View className="lunarCalendar">{lunar === -1 ? "" : lunar.IDayCn === "初一" ? lunar.IMonthCn : lunar.IDayCn}</View>
          </View>;
        })}</View>
      </View>
    </View>;
  }

  async function refresh() {
    setRefreshing(true);
    setMonths(current => [current[0] - 6, current[0] - 5, current[0] - 4, current[0] - 3, current[0] - 2, current[0] - 1, ...current]);
    try {await reload();} finally {setRefreshing(false);}
  }

  return <View className="schedule-page" style={{visibility: active ? "visible" : "hidden", pointerEvents: active ? "auto" : "none"}}>
    <View className="schedule-panel" style={{top: `calc(${workbenchContentTop()}px + 20rpx)`}}>
      <View className="schedule-heading">
        <View className="schedule-title">档期</View>
        <View className="setting" onClick={() => go("settings")}>设置</View>
      </View>
      <View className="top-week">{"日一二三四五六".split("").map(day => <View className="sub" key={day}>{day}</View>)}</View>
      <View className="scroll-box">
        {value ? <ScrollView className="scroll-Y" scrollY refresherEnabled refresherTriggered={refreshing} onRefresherRefresh={() => void refresh()}
          onScrollToLower={() => setMonths(current => [...current, ...Array.from({length: 6}, (_, index) => current[current.length - 1] + index + 1)])}>
          {months.map(month)}
          <View className="load-more">正在加载往后6个月的档期</View>
        </ScrollView> : <PageState error={error} retry={() => void reload()} />}
      </View>
      {value && <View className="bottom">
        <View className="leftb" onClick={() => setSelected("待定档期")}>待定档期（{value.items.filter(row => row.isPending === 1).length}）</View>
        <View className="rightb" onClick={() => setSelected(date)}>今日档期（{value.items.filter(row => row.startTime?.slice(0, 10) === date).length}）</View>
      </View>}
      {value && <View className="calendar-tools">
        {selected !== "待定档期" && <View className="add" aria-label="新建档期" onClick={() => go(`edit${selected ? "?startTime=" + selected : ""}`)}><Image src="/static/schedule-add.png" /></View>}
        <View className="search" aria-label="搜索档期" onClick={() => go("search")}><Image src="/static/schedule-search.png" /></View>
      </View>}
    </View>
    {selected !== null && <View className="schedule-overlay" onClick={() => setSelected(null)}>
      <View className="schedule-sheet popup-wrap" onClick={event => event.stopPropagation()}>
        <View className="top" onClick={() => setSelected(null)}><View className="block" /></View>
        <View className="title">{selected}{items.length > 0 && <View className="subtitle">{items.length}单</View>}</View>
        {items.length ? <Cards items={items} /> : <View className="nodata"><Image src="/static/show/empty-icon.png" /><View className="tip">暂无档期</View></View>}
      </View>
    </View>}
  </View>;
}
