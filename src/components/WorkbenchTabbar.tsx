import { useState } from "react";
import { Image, View } from "@tarojs/components";
import {useDidHide} from "@tarojs/taro";
import "./WorkbenchTabbar.scss";

export default function WorkbenchTabbar({current, authenticated, onLogin, onCreateSchedule, onCreate, onTabChange}: {current: "home" | "schedule"; authenticated: boolean; onLogin: () => void; onCreateSchedule: () => void; onCreate: () => void; onTabChange: (tab: "home" | "schedule") => void}) {
  const [publishing, setPublishing] = useState(false);
  useDidHide(() => setPublishing(false));
  function switchTab(target: "home" | "schedule") {
    setPublishing(false);
    if (current === target) return;
    if (target === "schedule" && !authenticated) {onLogin(); return;}
    onTabChange(target);
  }
  return <View className="workbench-tabbar">
    <View className="tabbar">
      <View className="tabbar-item" onClick={() => switchTab("home")}><Image className="item-img" src={current === "home" ? "/static/tabbar/index-selected.png" : "/static/reference/tabbar-home.png"} /><View className={`item-name ${current === "home" ? "tabbarActive" : ""}`}>工作台</View></View>
      <View className="tabbar-item single-icon" role="button" aria-label={publishing ? "收起创建菜单" : "上传内容"} aria-expanded={publishing} onClick={() => authenticated ? setPublishing(value => !value) : onLogin()}><View className="item-img"><View className="mask-tab" /><Image className={`publish-icon ${publishing ? "is-open" : ""}`} src="/static/reference/publish.png" /></View><View className="item-name">{publishing ? "收起" : "上传内容"}</View></View>
      <View className={`tabbar-item tabbar-schedule ${current === "schedule" ? "is-active" : ""}`} onClick={() => switchTab("schedule")}><Image className="item-img" src="/static/index/schedule.png" /><View className={`item-name ${current === "schedule" ? "tabbarActive" : ""}`}>档期</View></View>
    </View>
    <View className={`publish-dismiss ${publishing ? "show" : ""}`} aria-hidden catchMove onClick={() => setPublishing(false)} />
    <View className={`publish-actions action-btns ${publishing ? "show" : ""}`} aria-hidden={!publishing}>
      <View className="action-btn" role="button" hoverClass="is-pressed" hoverStartTime={0} hoverStayTime={80} onClick={() => {setPublishing(false); onCreate();}}><Image className="img-icon" src="/static/index/work-show.png" />创建作品</View>
      <View className="action-btn" role="button" hoverClass="is-pressed" hoverStartTime={0} hoverStayTime={80} onClick={() => {setPublishing(false); onCreateSchedule();}}><Image className="img-icon" src="/static/index/schedule.png" />创建档期</View>
    </View>
  </View>;
}
