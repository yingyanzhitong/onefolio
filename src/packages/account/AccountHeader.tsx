import type {CSSProperties} from "react";
import {useEffect} from "react";
import {Image, Label, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {profileFailure} from "../../services/profile";

export function accountHeaderMetrics() {
  const status = Taro.getWindowInfo().statusBarHeight || 0, menu = Taro.getMenuButtonBoundingClientRect();
  return {status, height: status + 2 * Math.max(menu.top - status, 4) + menu.height + 4, center: menu.top + menu.height / 2};
}
export default function AccountHeader({title = ""}: {title?: string}) {
  useEffect(() => {void Taro.hideHomeButton().catch(() => {});}, []);
  const {status, height, center} = accountHeaderMetrics();
  return <View className="account-header" style={{height: `${height}px`, paddingTop: `${status}px`, "--nav-menu-center": `${center}px`} as CSSProperties}>
    <Image className="back-icon" src="/static/common/back-icon.png" onClick={() => void Taro.navigateBack().catch(profileFailure)} /><Label className="title">{title}</Label>
  </View>;
}
