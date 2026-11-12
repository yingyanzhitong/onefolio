import Taro from "@tarojs/taro";
import {api, getAccount, type Session} from "./api";

export async function loginWithPassword(phone: string, password: string) {
  const value = await api<Session>("/v1/auth/password", "POST", {phone, password, agreementAccepted: true}, false);
  Taro.setStorageSync("yingji.session", value);
  return value;
}
export const sendLoginSms = (phone: string) => api("/v1/auth/sms/code", "POST", {phone}, false);
export async function loginWithSms(phone: string, smsCode: string) {
  const value = await api<Session>("/v1/auth/sms", "POST", {phone, smsCode, agreementAccepted: true}, false);
  Taro.setStorageSync("yingji.session", value);
  return value;
}
export async function enterAccount() {
  const {home} = await getAccount();
  await Taro.reLaunch({url: home.logo && home.name.trim() ? "/pages/home/index" : "/packages/account/base-info"});
}
export const getLegalDocument = (kind: "terms" | "privacy") => api<{id: string; title: string; html: string; version: string}>(`/v1/public/legal/${kind}`, "GET", undefined, false);
