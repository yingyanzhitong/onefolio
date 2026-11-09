import type {CSSProperties, ReactNode} from "react";
import {Image, Label, View} from "@tarojs/components";
import Taro from "@tarojs/taro";

export function workHeaderMetrics() {
  const status = Taro.getWindowInfo().statusBarHeight || 0, menu = Taro.getMenuButtonBoundingClientRect();
  return {status, menu, height: status + 2 * Math.max(menu.top - status, 4) + menu.height + 4, center: menu.top + menu.height / 2};
}
export default function WorkHeader({title, onBack, children, transparent = false}: {title?: string; onBack?: () => void; children?: ReactNode; transparent?: boolean}) {
  const {status, height, center} = workHeaderMetrics();
  return <View className={`m-header ${transparent ? "" : "m-header__dark"} m-header__center`} style={{paddingTop: `${status}px`, height: `${height}px`, "--nav-menu-center": `${center}px`} as CSSProperties}>
    {children || <><Image className="back-icon" src="/static/common/back-icon.png" onClick={onBack || (() => void Taro.navigateBack())} /><Label className="title">{title}</Label></>}
  </View>;
}
