import {calendar} from "./lunar-calendar";
import type {Schedule, ScheduleStatus, TimeSlot} from "./api";

export const statuses: {value: ScheduleStatus; label: string}[] = [{value:"confirmed",label:"已定"},{value:"reserved",label:"预留"},{value:"blocked",label:"不接单"}];
export const timeSlots: {value: TimeSlot; label: string; time: string}[] = [
  {value:"morning",label:"上午",time:"09:00"}, {value:"noon",label:"中午",time:"12:00"},
  {value:"afternoon",label:"下午",time:"15:00"}, {value:"evening",label:"晚上",time:"18:00"},
  {value:"all-day",label:"全天",time:"00:00"}, {value:"specific",label:"具体时间",time:"12:00"},
];
export const contactRoles = ["新郎", "新娘", "策划师", "助理", "督导师", "DJ师", "VJ师", "主持人", "化妆师", "摄影师", "摄像师", "其它"];
export const statusOf = (row: Schedule) => row.status || "confirmed";
export const statusLabel = (row: Schedule) => statuses.find(item => item.value === statusOf(row))!.label;
export function timeLabel(row: Schedule) {
  if (row.isPending) return "日期待定";
  if (statusOf(row) === "blocked") return "不接单";
  const start = row.startTime.slice(11, 16);
  const slot = timeSlots.find(item => item.value === row.timeSlot && item.value !== "specific");
  return slot ? `${slot.label} ${start}`.trim() : start;
}
export const money = (value: number) => (Math.round(value * 100) / 100).toFixed(2).replace(/\.00$/, "");
export const sumAmount = (items: Schedule[]) => items.reduce((sum, row) => sum + (statusOf(row) === "blocked" ? 0 : Math.round(Number(row.amount || 0) * 100)), 0) / 100;
export function dateInfo(day: string) {
  const [year, month, date] = day.split("-").map(Number), lunar = calendar.solar2lunar(year, month, date);
  return {day: String(date).padStart(2,"0"), week: "周" + "日一二三四五六"[new Date(year, month - 1, date).getDay()], lunar: lunar === -1 ? "" : lunar.IMonthCn + lunar.IDayCn};
}
export function groupSchedules(items: Schedule[]) {
  const groups = new Map<string, Schedule[]>();
  const ordered = items.filter(row => !row.isPending && row.startTime).slice().sort((a,b) => a.startTime.localeCompare(b.startTime) || String(a.id).localeCompare(String(b.id)));
  for (const row of ordered) {const month = row.startTime.slice(0,7),rows=groups.get(month);if(rows)rows.push(row);else groups.set(month,[row]);}
  return Array.from(groups, ([month, rows]) => ({month, rows, amount: sumAmount(rows)}));
}
export function yearSummary(items: Schedule[], year: number) {
  return Array.from({length:12}, (_, index) => {
    const prefix = `${year}-${String(index+1).padStart(2,"0")}`;
    const rows = items.filter(row => !row.isPending && row.startTime.startsWith(prefix) && statusOf(row) === "confirmed");
    return {month:index+1,count:rows.length,amount:sumAmount(rows),paid:rows.reduce((sum,row)=>sum+Math.round((row.isSettle ? row.amount : row.paidAmount)*100),0)/100};
  });
}
