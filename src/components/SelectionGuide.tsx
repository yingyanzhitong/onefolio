import {Button, Image, Text, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {profileFailure} from "../services/profile";
import "./SelectionGuide.scss";

export default function SelectionGuide({url, visible, onClose}: {url: string; visible: boolean; onClose: () => void}) {
  async function copy() {
    try {
      await Taro.setClipboardData({data: url});
      await Taro.showToast({title: "复制成功", icon: "success"});
    } catch (failure) {profileFailure(failure);}
  }
  return <View className={`selection-guide-layer ${visible ? "is-open" : ""}`} aria-hidden={!visible} catchMove onClick={onClose}>
    <View className="selection-guide-card" role="dialog" aria-label="电脑端使用说明" onClick={event => event.stopPropagation()}>
      <Image className="selection-guide-image" mode="aspectFit" src="/static/reference/selection-guide.png" />
      <View className="selection-guide-text">请在电脑浏览器打开<Text className="selection-guide-link" onClick={() => void copy()}>{url.replace(/^https?:\/\//, "").replace(/\/$/, "")}</Text>，登录账号使用</View>
      <Button className="selection-guide-copy" onClick={() => void copy()}>复制链接</Button>
    </View>
    <Button className="selection-guide-close" aria-label="关闭使用说明" onClick={event => {event.stopPropagation(); onClose();}}><View className="selection-guide-close-icon" /></Button>
  </View>;
}
