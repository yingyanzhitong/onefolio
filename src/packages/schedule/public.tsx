import {useEffect, useRef, useState} from "react";
import {Picker, Text, View} from "@tarojs/components";
import Taro, {usePullDownRefresh, useRouter} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {api, session} from "../../services/api";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {dateInfo, timeSlots} from "./model";
import type {ScheduleStatus, TimeSlot} from "./api";
import "./public.scss";

type PublicSchedule = {startTime: string; timeSlot: TimeSlot; status: ScheduleStatus};
type PublicAgenda = {name: string; items: PublicSchedule[]};

export default function PublicSchedulePage() {
  const {params} = useRouter();
  const homeId = params.home || "";
  const [value, setValue] = useState<PublicAgenda | null>(null), [error, setError] = useState("");
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const version = useRef(0);
  useEffect(() => {setValue(null);return () => {version.current++;};}, [homeId]);
  async function load() {
    const current = ++version.current, token = session()?.token;
    setError("");
    try {
      const result = await api<PublicAgenda>(`/v1/public/homes/${encodeURIComponent(homeId)}/schedules`, "GET", undefined, false);
      if (current === version.current && token === session()?.token) setValue(result);
    } catch (reason) {
      if (current === version.current && token === session()?.token) {setValue(null);setError((reason as Error).message);}
    }
  }
  useRefreshOnShow(["schedules"], load, true, homeId);
  usePullDownRefresh(() => {void load().finally(() => Taro.stopPullDownRefresh());});
  if (!value) return <PageState error={error} retry={() => void load()}/>;
  const items = value.items.filter(item => item.startTime.startsWith(month));
  return <View className="public-agenda">
    <View className="public-agenda-owner">{value.name}</View>
    <Picker mode="date" fields="month" value={month} onChange={event => setMonth(event.detail.value.slice(0, 7))}>
      <View className="public-agenda-month">{month.replace("-", "年")}月<Text>切换月份 ›</Text></View>
    </Picker>
    <View className="public-agenda-list">
      {items.map((item, index) => {
        const date = dateInfo(item.startTime.slice(0, 10));
        const slot = timeSlots.find(slot => slot.value === item.timeSlot);
        return <View className="public-agenda-row" key={`${item.startTime}-${index}`}>
          <View className="public-agenda-date"><View>{date.day}<Text>日</Text></View><Text>{date.week}</Text></View>
          <View className="public-agenda-time">{slot?.value !== "specific" && slot?.label}<Text>{item.startTime.slice(11, 16)}</Text></View>
          <Text className={`public-agenda-status is-${item.status}`}>{{confirmed:"已定", reserved:"预留", blocked:"不接单"}[item.status]}</Text>
        </View>;
      })}
      {!items.length && <View className="public-agenda-empty">当月暂无公开档期</View>}
    </View>
  </View>;
}
