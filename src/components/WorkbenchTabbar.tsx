import { useState } from "react";
import { Image, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import "./WorkbenchTabbar.scss";

export default function WorkbenchTabbar({current, authenticated, onLogin, onManage, onCreate}: {current: "home" | "messages"; authenticated: boolean; onLogin: () => void; onManage: () => void; onCreate: () => void}) {
  const [publishing, setPublishing] = useState(false);
  const model = Taro.getSystemInfoSync().model;
  const padding = model.includes("iPhone") && ["X", "XR", "XS", "11", "12", "13", "14", "15"].some(value => model.includes(value)) ? 40 : 0;
  function openSchedule() {
    if (!authenticated) {onLogin(); return;}
    void Taro.navigateTo({url: "/packages/schedule/index"});
  }
  return <View className="workbench-tabbar">
    <View className="tabbar" style={{paddingBottom: `${padding}rpx`}}>
      <View className="tabbar-item" onClick={() => current !== "home" && void Taro.redirectTo({url: "/pages/home/index"})}><Image className="item-img" src={current === "home" ? "/static/tabbar/index-selected.png" : "/static/reference/tabbar-home.png"} /><View className={`item-name ${current === "home" ? "tabbarActive" : ""}`}>工作台</View></View>
      <View className="tabbar-item single-icon" onClick={() => authenticated ? setPublishing(true) : onLogin()}><View className="item-img"><View className="mask-tab" /><Image className="publish-icon" src="/static/reference/publish.png" /></View><View className="item-name">上传内容</View></View>
      <View className="tabbar-item tabbar-schedule" onClick={openSchedule}><Image className="item-img" src="/static/index/schedule.png" /><View className="item-name">档期</View></View>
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
