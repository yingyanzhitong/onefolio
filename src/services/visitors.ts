import Taro from "@tarojs/taro";
import { api } from "./api";
import type { VisitorGroup, VisitorReport } from "../types/visitors";

export const getVisitors = (page = 1) => api<VisitorReport>(`/v1/me/visitors?page=${page}&pageSize=10`);
export function trackHomeVisit(homeId: string) {
  let visitorId = Taro.getStorageSync("onefolio.anonymousVisitorId") as string;
  if (!/^[a-f0-9]{64}$/.test(visitorId || "")) {
    // An anonymous analytics identifier, never used for account authentication.
    visitorId = Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join("");
    Taro.setStorageSync("onefolio.anonymousVisitorId", visitorId);
  }
  const requestKey = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return api(`/v1/public/homes/${encodeURIComponent(homeId)}/visits`, "POST", {visitorId, requestKey}, false);
}
export function mergeVisitorGroups(previous: VisitorGroup[], incoming: VisitorGroup[]) {
  const groups = previous.map(group => ({...group, visitorRecordInfos: [...group.visitorRecordInfos]}));
  const seen = new Set(groups.flatMap(group => group.visitorRecordInfos.map(record => record.id)));
  for (const group of incoming) {
    const records = group.visitorRecordInfos.filter(record => !seen.has(record.id));
    records.forEach(record => seen.add(record.id));
    if (!records.length) continue;
    const last = groups[groups.length - 1];
    if (last?.dateTime === group.dateTime) last.visitorRecordInfos.push(...records);
    else groups.push({...group, visitorRecordInfos: records});
  }
  return groups;
}

export interface VisitorSettings {loginRequired: boolean; phoneRequired: boolean;}
export interface BlockedVisitor {id: string; name: string; avatarUrl: string; createdAt: number;}
export const getVisitorSettings = () => api<VisitorSettings>("/v1/me/visitor-settings");
export const saveVisitorSettings = (loginRequired: boolean) => api<VisitorSettings>("/v1/me/visitor-settings", "PATCH", {loginRequired});
export const getVisitorBlocks = () => api<{items: BlockedVisitor[]}>("/v1/me/visitor-blocks");
export const blockVisitor = (visitorId: string) => api("/v1/me/visitor-blocks", "POST", {visitorId});
export const unblockVisitor = (id: string) => api(`/v1/me/visitor-blocks/${encodeURIComponent(id)}`, "DELETE");
