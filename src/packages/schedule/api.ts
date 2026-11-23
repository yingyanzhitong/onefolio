import Taro from "@tarojs/taro";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {useEffect,useRef, useState} from "react";
import {api, session} from "../../services/api";
export type ScheduleStatus = "confirmed" | "reserved" | "blocked";
export type TimeSlot = "morning" | "noon" | "afternoon" | "evening" | "all-day" | "specific";
export type ScheduleContact = {role: string; name: string; phone: string};
export type Schedule = {onlineBookingId?: string;id?: string | number; createTime?: string; customerName: string; phone: string; typeId: string | number; typeName: string; servicePackageId: string | number; servicePackageName: string; servicePlace: string; lat: string; lon: string; startTime: string; isPending: 0 | 1; amount: number; paidAmount: number; unpaidAmount: number; isSettle: 0 | 1; remark: string; remarkImages: string[]; status?: ScheduleStatus; timeSlot?: TimeSlot; company?: string; contacts?: ScheduleContact[]; reservedDays?: number};
export type ScheduleType = {id: string | number; name: string; orderNumber?: number};
export type Settings = {isPublic?: 0 | 1; openSchedule: string; dailySingleQuantity: number; onlineBooking: 0 | 1; cusSessions: {id?: string | number; startTime: string; maxQuantity: number}[]};
export const root = "/v1/me/schedules";
export const scheduleList = (query = "") => api<{items: Schedule[]; settings: Settings}>(root + query);
export const getSchedule = (id: string) => api<Schedule>(`${root}/${encodeURIComponent(id)}`);
export const getTypes = () => api<ScheduleType[]>(root + "/types");
export const getSettings = () => api<Settings>(root + "/settings");
export const notice = (title: string) => void Taro.showToast({title, icon: "none"});
export const failure = (e: unknown) => notice((e as Error).message || "操作失败，请重试");
export function phoneFailure(error: unknown) {
  const value = error as {errMsg?: string; message?: string};
  if (!/cancel|取消/i.test(value?.errMsg || value?.message || String(error))) failure(error);
}
export const go = (path: string) => void Taro.navigateTo({url: `/packages/schedule/${path}`}).catch(failure);
export const today = () => {const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
export const defaultSettings = (): Settings => ({isPublic:0,openSchedule:"1;2;3;4;5;6;7",dailySingleQuantity:10,onlineBooking:0,cusSessions:[]});
export function useScheduleData<T>(load: () => Promise<T>, active?: boolean) {
  const [value, setValue] = useState<T | null>(null), [error, setError] = useState(""), version = useRef(0), token = useRef("");
  async function reload() {const current = session()?.token || "", n = ++version.current;if (current !== token.current) setValue(null);token.current=current;setError("");try {const v=await load();if(n===version.current&&current===session()?.token)setValue(v);}catch(e){if(n===version.current)setError((e as Error).message);}}
  useEffect(()=>()=>{version.current++;},[]);
  useRefreshOnShow(["schedules"], reload, active !== false);
  return {value: token.current === session()?.token ? value : null, setValue, error, reload};
}
export const emptySchedule = (): Schedule => ({customerName:"",phone:"",typeId:"",typeName:"",servicePackageId:"",servicePackageName:"",servicePlace:"",lat:"",lon:"",startTime:today()+" 12:00:00",isPending:0,amount:0,paidAmount:0,unpaidAmount:0,isSettle:0,remark:"",remarkImages:[],status:"confirmed",timeSlot:"noon",company:"",contacts:[],reservedDays:3});
export const payload = (row: Schedule) => {
  const {customerName,phone,typeId,typeName,servicePackageId,servicePackageName,servicePlace,lat,lon,startTime,isPending,amount,paidAmount,unpaidAmount,isSettle,remark,remarkImages}=row;
  return {...(row.onlineBookingId?{onlineBookingId:row.onlineBookingId}:{}),customerName,phone,typeId,typeName,servicePackageId,servicePackageName,servicePlace,lat,lon,startTime,isPending,amount,paidAmount,unpaidAmount,isSettle,remark,remarkPic:remarkImages.map(url=>url.split("?")[0]).join(","),status:row.status||"confirmed",timeSlot:row.timeSlot||"specific",company:row.company||"",contacts:row.contacts||[],reservedDays:row.reservedDays||3};
};
