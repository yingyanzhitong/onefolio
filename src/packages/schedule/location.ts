import Taro from "@tarojs/taro";
import {notice, type Schedule} from "./api";

export function scheduleCoordinates(row: Pick<Schedule, "lat" | "lon">) {
  if (row.lat == null || row.lon == null || String(row.lat).trim() === "" || String(row.lon).trim() === "") return null;
  const latitude = Number(row.lat), longitude = Number(row.lon);
  return Number.isFinite(latitude) && Math.abs(latitude) <= 90 && Number.isFinite(longitude) && Math.abs(longitude) <= 180 ? {latitude, longitude} : null;
}

export async function openScheduleLocation(row: Schedule) {
  const coordinates = scheduleCoordinates(row);
  if (!coordinates) return;
  try {
    await Taro.openLocation({...coordinates, name:row.servicePlace || "档期地点"});
  } catch (failure) {
    const error = failure as {errMsg?: string; message?: string};
    if (!/cancel/i.test(error?.errMsg || error?.message || "")) notice("地图暂不可用，请稍后重试");
  }
}
