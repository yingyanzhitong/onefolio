import type {HomePage, Tenant} from "./types";

// 原版公开接口的只读采样，完整文案目录尚未取得。
export const calendarQuotes = [
  "心情如诗岁月如歌，寻得宁静与美好",
  "四月蔷薇开，爬满篱笆院墙",
  "可以再浪漫些，日落晚风还有鲜花",
  "青春有限志无限，岁月无情人有情",
];
export const defaultCalendarCover = "https://image.toshow.cc/qiniu/v_home/1/homeCover/d7492d24949c4e3b832a4f3f408adb8f.jpg";

export function photoCalendar(tenant: Tenant) {
  const home = JSON.parse(tenant.home_json) as HomePage;
  return {
    homeId: tenant.id,
    name: home.name,
    cover: home.shareCover || home.covers[0] || defaultCalendarCover,
    quote: calendarQuotes[Math.floor(Math.random() * calendarQuotes.length)],
    shareCodeUrl: "",
    formalShareCodeAvailable: false,
  };
}
