import type { HomePage, ServicePackage } from "../types/home";
import { api, session } from "./api";
import { existingCover, type CoverImage } from "./covers";

export interface ServiceList {
  items: ServicePackage[];
  total: number;
  sort: 0 | 1 | 2 | 3;
}
export const getServices = (page = 1, name = "") => api<ServiceList>(`/v1/me/services?page=${page}&name=${encodeURIComponent(name)}`);
export const getService = (id: string) => api<ServicePackage>(`/v1/me/services/${encodeURIComponent(id)}`);
export const setServiceSort = (sort: ServiceList["sort"]) => api("/v1/me/service-settings", "PATCH", {sort});
export const saveServiceOrder = (ids: string[]) => api("/v1/me/services/order", "PATCH", {ids});
export const deleteService = (id: string) => api(`/v1/me/services/${encodeURIComponent(id)}`, "DELETE");

export interface ServiceDraft {
  homeId: string;
  id?: string;
  requestKey: string;
  name: string;
  amount: string;
  deposit: string;
  published: boolean;
  description: string;
  tips: string;
  images: CoverImage[];
}
let draft: ServiceDraft | null = null;
export const readServiceDraft = () => draft;
export function changeServiceDraft(value: ServiceDraft) {draft = value;}
export function clearServiceDraft() {draft = null;}
export function beginServiceDraft(homeId: string, service?: ServicePackage) {
  draft = {
    homeId, id: service?.id, requestKey: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name: service?.name || "", amount: service?.amount == null ? "" : String(service.amount),
    deposit: service?.deposit == null ? "" : String(service.deposit), published: service?.published !== false,
    description: service?.description || "", tips: service?.tips || "",
    images: (service?.images || (service?.cover ? [service.cover] : [])).map(existingCover),
  };
  return draft;
}
export function saveServiceDraft(value: ServiceDraft) {
  if (session()?.homeId !== value.homeId) throw new Error("账号已切换，请重新进入套餐编辑页");
  if ([value.amount, value.deposit].some(amount => amount.trim() && !/^\d+(?:\.\d{1,2})?$/.test(amount.trim())))
    throw new Error("金额最多两位小数且不能为负数");
  const data = {
    name: value.name, amount: value.amount.trim() ? Number(value.amount) : null,
    deposit: value.deposit.trim() ? Number(value.deposit) : null,
    published: value.published, description: value.description, tips: value.tips,
    images: value.images.map(image => image.reference),
    ...(!value.id ? {requestKey: value.requestKey} : {}),
  };
  return api<{home: HomePage; service: ServicePackage; version: number}>(
    value.id ? `/v1/me/services/${encodeURIComponent(value.id)}` : "/v1/me/services", value.id ? "PATCH" : "POST", data,
  );
}
