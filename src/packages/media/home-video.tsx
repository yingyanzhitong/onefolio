import { useEffect, useRef, useState } from "react";
import { Image, Video, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import { uploadHomeVideo } from "../../services/api";
import { profileFailure, useAccount } from "../../services/profile";
import { saveHomeVideo } from "../../services/home-video";
import "./home-video.scss";

export default function HomeVideoSettings() {
  const {account, error, retry} = useAccount();
  const [video, setVideo] = useState(""), [savedVideo, setSavedVideo] = useState(""), [mediaId, setMediaId] = useState("");
  const [uploading, setUploading] = useState(false), [progress, setProgress] = useState(0), [playing, setPlaying] = useState(false);
  const initialized = useRef(""), busy = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    if (account && initialized.current !== account.home.id) {
      initialized.current = account.home.id;
      setVideo(account.home.videoUrl || ""); setSavedVideo(account.home.videoUrl || "");
    }
  }, [account?.home.id]);
  useEffect(() => () => {if (timer.current) clearTimeout(timer.current);}, []);
  if (!account) return <PageState error={error} retry={retry} />;
  async function choose() {
    if (busy.current || !account) return;
    busy.current = true;
    try {
      if ([0, 5].includes(account.home.memberStatus ?? -1)) {
        await Taro.showModal({title: "开通会员", content: "上传视频为会员专属服务，请开通后使用", confirmText: "立即开通"});
        return;
      }
      if (account.quota.totalBytes <= account.quota.usedBytes + account.quota.reservedBytes) return void Taro.showToast({title: "剩余存储空间不足！", icon: "none"});
      let selected: {tempFilePath: string; size: number};
      if (Taro.getDeviceInfo().platform === "devtools") {
        const {tempFiles} = await Taro.chooseMessageFile({count: 1, type: "video"});
        const file = tempFiles[0];
        if (!file || !/\.mp4$/i.test(file.name)) throw new Error("请选择MP4视频");
        selected = {tempFilePath: file.path, size: file.size};
      } else selected = await Taro.chooseVideo({sourceType: ["album"], compressed: false});
      const maximum = account.capabilities.homeVideoMaxBytes ?? (account.plan === "basic" ? 30 * 1024 ** 2 : account.capabilities.videoMaxBytes);
      if (selected.size > maximum) {
        await Taro.showModal({title: account.plan === "basic" ? "升级会员" : "视频过大", content: `视频大小超过${maximum / 1024 ** 2}M，请${account.plan === "basic" ? "进行压缩或升级会员后" : "剪辑或压缩后"}上传`, confirmText: account.plan === "basic" ? "升级会员" : "知道了", showCancel: account.plan === "basic"});
        return;
      }
      setProgress(0); setUploading(true);
      const uploaded = await uploadHomeVideo({path: selected.tempFilePath, size: selected.size, mime: "video/mp4"}, setProgress);
      setVideo(uploaded.url); setMediaId(uploaded.id); setPlaying(false);
    } catch (failure) {
      if (!((failure as {errMsg?: string}).errMsg || "").includes("cancel")) profileFailure(failure);
    } finally {busy.current = false; setUploading(false);}
  }
  async function remove() {
    if (busy.current) return;
    busy.current = true;
    try {
      if (!(await Taro.showModal({title: "确定删除视频吗？"})).confirm) return;
      if (savedVideo) {await saveHomeVideo(null); setSavedVideo("");}
      setVideo(""); setMediaId(""); setPlaying(false);
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false;}
  }
  async function save() {
    if (busy.current) return;
    busy.current = true;
    try {
      if (mediaId || video || savedVideo) await saveHomeVideo(mediaId ? {mediaId} : video ? {url: video} : null);
      void Taro.showToast({title: "保存成功", icon: "success"});
      timer.current = setTimeout(() => void Taro.navigateBack(), 2000);
    } catch (failure) {profileFailure(failure); busy.current = false;}
  }
  function toggleVideo() {
    const context = Taro.createVideoContext("homeVideoPreview");
    if (playing) context.pause(); else context.play();
    setPlaying(!playing);
  }
  return <View className="home-video-settings"><View className="p-video">
    {video ? <View className="video-wrapper"><View className="home-video-player" onClick={toggleVideo}>
      <View className="mask" hidden={playing} /><Video id="homeVideoPreview" src={video} controls showCenterPlayBtn={false} objectFit="contain" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
    </View><Image className="del-icon" src="/static/common/remove-icon.png" onClick={() => void remove()} /></View> : <View className="upload-content" onClick={() => void choose()}><Image className="upload-icon" src="/packages/media/static/upload.png" /><View className="upload-txt">上传主页视频</View></View>}
    <View className="upload-info">* 初级版会员支持上传30M以内的视频，高级版及以上可上传 200M以内视频；</View>
    <Image className="example-image" mode="widthFix" src="/packages/media/static/example.png" />
    <View className="global-btn" onClick={() => void save()}>保存</View>
  </View>{uploading && <View className="upload-overlay"><View className="popup-mask" catchMove /><View className="popup-wrapper"><View className="upload-pop"><View className="upload-pop__title">正在上传</View><View className="upload-pop__process">已完成{progress}%</View><View className="process-wrapper"><View className="inner-process" style={{width: `${progress}%`}} /></View></View></View></View>}</View>;
}
