import {imageUrl} from "../domain/image-url";
import {Button, Image, Text, View} from "@tarojs/components";
import {useEffect, useState} from "react";
import Taro from "@tarojs/taro";
import {APP_NAME} from "../config/brand";
import {features} from "../config/features";
import {homeShareImage} from "../domain/sharing";
import type {Account} from "../services/api";
import "./WorkbenchShare.scss";

export default function WorkbenchShare({account, publishing, onPublish, onClose}: {
  account: Account; publishing: boolean; onPublish: (destination?: "/packages/sharing/card" | "/packages/sharing/poster") => void; onClose: () => void;
}) {
  const [previewHeight, setPreviewHeight] = useState<number>();
  useEffect(() => {
    let current = true;
    Taro.nextTick(() => Taro.createSelectorQuery().select(".workbench-sharing .showimg").boundingClientRect(rect => {
      if (current && rect && !Array.isArray(rect)) setPreviewHeight(rect.width * 4 / 5);
    }).exec());
    return () => {current = false;};
  }, []);
  const navigate = (url: string) => {onClose(); void Taro.navigateTo({url});};
  const openSharePage = (url: "/packages/sharing/card" | "/packages/sharing/poster") => {if (!publishing) onPublish(url);};
  return <View className="workbench-sharing">
    <View className="show-share" onClick={onClose}><View className="content" onClick={event => event.stopPropagation()}>
      <View className="logo"><Image className="logoimg" src="/static/app-share-icon.png" />{APP_NAME}</View>
      <View className="title">{account.home.name}</View>
      <View className="img"><View className="showimg"><Image className="share-preview-image" mode="aspectFill" style={{height: previewHeight === undefined ? "348rpx" : `${previewHeight}px`}} src={imageUrl(homeShareImage(account.home, false), 700)} /></View><View className="share-mask"><View className="reset-cover" onClick={() => navigate("/pages/home-cover/index")}>更换封面</View></View></View>
      <View className="line" /><View className="bot"><Image className="logoimg" mode="aspectFit" src="/static/index/xcx19.png" />小程序</View>
    </View></View>
    <View className="show-bot show"><View className="top"><View className="type"><View className="share-subsection"><View className="share-tab active">通用主页</View>{features.dedicatedMiniProgram && <View className="share-tab" onClick={() => void Taro.showToast({title: "专属小程序暂未开放", icon: "none"})}>专属主页</View>}</View></View></View>
      <View className="types"><View className="box"><View className="btnbox"><Button className="icon share-native" openType={account.published ? "share" : undefined} disabled={publishing} onClick={() => {if (!account.published) onPublish();}}>分享</Button><View className="subbtn"><Image className="iconimg2" src="/static/index/xcx20.png" /></View></View><Text className="text">分享好友</Text></View>
        <View className="box" onClick={() => openSharePage("/packages/sharing/card")}><View className="icon"><Image className="iconimg" src="/static/index/xcx23.png" /></View><Text className="text">小程序码</Text></View>
        <View className="box" onClick={() => openSharePage("/packages/sharing/poster")}><View className="icon"><Image className="iconimg" src="/static/common/timeline.png" /></View><Text className="text">朋友圈海报</Text></View>
      </View><View className="line" /><View className="bot" onClick={onClose}>取消</View>
    </View>
  </View>;
}
