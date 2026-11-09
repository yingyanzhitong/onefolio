import {imageUrl} from "../../domain/image-url";
import { Image, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { useEffect, useState } from "react";
import type { HomePage } from "../../types/home";
import "./contact-popup.scss";

export function WechatContactPopup({home, visible, onClose, profile = false, missingCodePlaceholder = profile, missingWechatText = "未提供"}: {
  home: HomePage;
  visible: boolean;
  onClose: () => void;
  profile?: boolean;
  missingCodePlaceholder?: boolean;
  missingWechatText?: string;
}) {
  if (!visible) return null;
  return <View className={`original-contact-popup ${profile ? "profile-popup" : ""}`}>
    <View className="popup-mask" onClick={onClose} catchMove />
    <View className="popup-wrapper">
      <Image className="close-icon" src="/static/index/close-icon.png" onClick={onClose} />
      <View className="code-title">{missingCodePlaceholder && !home.qrCode ? "暂未上传二维码" : "长按添加微信"}</View>
      {home.qrCode ? <Image className="wx-image" src={imageUrl(home.qrCode, 600)} showMenuByLongpress /> :
        missingCodePlaceholder ? <Image className="mask-wxcode" src="/static/reference/masked-wechat.png" /> : <Image className="wx-image" src="" />}
      <View className="wx-code">微信号：{home.wechat || missingWechatText}</View>
    </View>
  </View>;
}

export function SocialContactPopup({image, onClose}: {image: string; onClose: () => void}) {
  const [displayedImage, setDisplayedImage] = useState(image);
  useEffect(() => {
    if (image) {setDisplayedImage(image); return;}
    const timer = setTimeout(() => setDisplayedImage(""), 300);
    return () => clearTimeout(timer);
  }, [image]);
  async function imageActions() {
    let tapIndex: number;
    try {({tapIndex} = await Taro.showActionSheet({itemList: ["保存图片", "转发给朋友", "收藏"]}));}
    catch {return;}
    if (tapIndex === 0) {
      let downloaded: Taro.downloadFile.FileSuccessCallbackResult;
      try {downloaded = await Taro.downloadFile({url: displayedImage});}
      catch {void Taro.showToast({title: "下载失败", icon: "none"}); return;}
      if (downloaded.statusCode !== 200) return;
      try {await Taro.saveImageToPhotosAlbum({filePath: downloaded.tempFilePath}); void Taro.showToast({title: "保存成功", icon: "success"});}
      catch {void Taro.showToast({title: "保存失败", icon: "none"});}
    } else if (tapIndex === 1) {
      try {await Taro.showShareImageMenu({path: displayedImage});}
      catch {void Taro.showToast({title: "分享失败", icon: "none"});}
    } else if (tapIndex === 2) {
      try {await Taro.addFileToFavorites({filePath: displayedImage, fileName: "二维码图片"}); void Taro.showToast({title: "已收藏", icon: "success"});}
      catch {void Taro.showToast({title: "收藏失败", icon: "none"});}
    }
  }
  if (!displayedImage) return null;
  return <View className={`original-social-popup qr-popup-${image ? "enter" : "leave"}`}>
    <View className="popup-mask" onClick={onClose} catchMove />
    <View className="popup-wrapper">
      <Image className="qr-popup-image" src={imageUrl(displayedImage, 600)} mode="aspectFill" onLongPress={() => void imageActions()} />
      <Image className="qr-popup-close" src="/static/common/popup-close.png" onClick={onClose} />
    </View>
  </View>;
}
