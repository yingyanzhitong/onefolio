import { useState } from "react";
import { Image, View } from "@tarojs/components";
import {useDidHide} from "@tarojs/taro";
import "./WorkbenchTabbar.scss";

export default function WorkbenchTabbar({current, authenticated, onLogin, onManage, onCreate, onTabChange}: {current: "home" | "schedule"; authenticated: boolean; onLogin: () => void; onManage: () => void; onCreate: () => void; onTabChange: (tab: "home" | "schedule") => void}) {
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
      <View className="tabbar-item single-icon" onClick={() => authenticated ? setPublishing(value => !value) : onLogin()}><View className="item-img"><View className="mask-tab" /><Image className={`publish-icon ${publishing ? "is-open" : ""}`} src="/static/reference/publish.png" /></View><View className="item-name">{publishing ? "收起" : "上传内容"}</View></View>
      <View className={`tabbar-item tabbar-schedule ${current === "schedule" ? "is-active" : ""}`} onClick={() => switchTab("schedule")}><Image className="item-img" src="/static/index/schedule.png" /><View className={`item-name ${current === "schedule" ? "tabbarActive" : ""}`}>档期</View></View>
    </View>
    <View className={`mask-publish ${publishing ? "show" : ""}`} catchMove>
      <View className="publish-title">上传的内容将同步更新在小程序主页中</View>
      <View className="action-btns">
        <View className="action-btn" onClick={() => {setPublishing(false); onManage();}}><View className="image-wrap"><Image className="img-icon" src="/static/reference/publish-home.png" /></View>主页信息</View>
        <View className="action-btn" onClick={() => {setPublishing(false); onCreate();}}><View className="image-wrap orange"><Image className="img-icon" src="/static/reference/publish-work.png" /></View>创建作品</View>
      </View>
      <Image className="close-icon" src="/static/reference/publish-close.png" onClick={() => setPublishing(false)} />
    </View>
  </View>;
}
