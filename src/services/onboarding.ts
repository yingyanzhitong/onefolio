import Taro from "@tarojs/taro";
import {api} from "./api";

export const FIRST_ENTER_KEY = "yingji.first-enter";
export interface HomeIntroduction {title: string; subTitle: string; img: string}
export const getHomeIntroduction = () => api<HomeIntroduction[]>("/v1/public/home-introduction", "GET", undefined, false);
export function beginFirstEntry() {
  if (Taro.getStorageSync(FIRST_ENTER_KEY)) return false;
  Taro.setStorageSync(FIRST_ENTER_KEY, 1);
  return true;
}
