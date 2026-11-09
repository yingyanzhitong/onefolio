import { useState } from "react";
import { Image, Video, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { uploadIntroductionVideo, type Account } from "../../services/api";
import { profileFailure } from "../../services/profile";
import { saveIntroductionVideo } from "../../services/introduction";
import "./video.scss";

export default function IntroductionVideo({account, savedVideo, onSavedVideoChange}: {account: Account; savedVideo: string; onSavedVideoChange: (url: string) => void}) {
  const original = savedVideo;
  const [video, setVideo] = useState(original), [mediaId, setMediaId] = useState("");
  const [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  async function choose() {
    if (busy) return;
    setBusy(true);
    try {
      if (account.quota.totalBytes <= account.quota.usedBytes + account.quota.reservedBytes) return void Taro.showToast({title: "剩余存储空间不足！", icon: "none"});
      const selected = await Taro.chooseVideo({sourceType: ["album"], compressed: false});
      const maximum = account.capabilities.introductionVideoMaxBytes ?? (account.plan === "basic" ? 30 * 1024 ** 2 : account.capabilities.videoMaxBytes);
      if (selected.size > maximum) {await Taro.showModal({title: "视频过大", content: `视频大小超过${maximum / 1024 ** 2}M，请剪辑或压缩后上传`, showCancel: false, confirmText: "知道了"}); return;}
      setUploading(true); setProgress(0);
      const uploaded = await uploadIntroductionVideo({path: selected.tempFilePath, size: selected.size, mime: "video/mp4"}, setProgress);
      setVideo(uploaded.url); setMediaId(uploaded.id);
    } catch (failure) {const message = (failure as {errMsg?: string}).errMsg || ""; if (!message.includes("cancel")) profileFailure(failure);}
    finally {setBusy(false); setUploading(false);}
  }
  async function remove() {
    if (busy) return;
    const result = await Taro.showModal({title: "确定删除视频吗？"}); if (!result.confirm) return;
    setBusy(true);
    try {
      if (original) {await saveIntroductionVideo(null); onSavedVideoChange("");}
      setVideo(""); setMediaId("");
    }
    catch (failure) {profileFailure(failure);}
    finally {setBusy(false);}
  }
  async function save() {
    if (busy) return;
    setBusy(true);
    try {if (mediaId || video || original) await saveIntroductionVideo(mediaId ? {mediaId} : video ? {url: video} : null); void Taro.showToast({title: "保存成功", icon: "success"}); setTimeout(() => void Taro.navigateBack(), 2000);}
    catch (failure) {profileFailure(failure); setBusy(false);}
  }
  return <View className="p-video">
    {video ? <View className="video-wrapper"><Video id="introductionVideo" className="intro-native-video" src={video} controls initialTime={0.01} showCenterPlayBtn={false} objectFit="contain" /><Image className="del-icon" src="/static/common/remove-icon.png" onClick={() => void remove()} /></View> : <View className="upload-content" onClick={() => void choose()}><Image className="upload-icon" src="/static/reference/introduction-video-upload.png" /><View className="upload-txt">上传主页视频</View></View>}
    <View className="upload-info">* 将展示在[我的主页-关于页-品牌介绍]中；</View><View className="upload-info">* 会员支持上传50M以内的主页视频；</View>
    <View className="global-btn" onClick={() => void save()}>保存</View>
    {uploading && <View className="intro-upload-overlay"><View className="popup-mask" catchMove /><View className="popup-wrapper"><View className="upload-pop"><View className="upload-pop__title">正在上传</View><View className="upload-pop__process">已完成{progress}%</View><View className="process-wrapper"><View className="inner-process" style={{width: `${progress}%`}} /></View></View></View></View>}
  </View>;
}
