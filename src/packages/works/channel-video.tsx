import {imageUrl} from "../../domain/image-url";
import {useRef, useState} from "react";
import {Image, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import {uploadMedia} from "../../services/api";
import {coverFile} from "../../services/covers";
import {profileFailure} from "../../services/profile";
import WorkHeader from "./WorkHeader";
import WorkPopup from "./WorkPopup";
import {addWorkChannel, readWorkChannels, type ChannelCover} from "./channel-draft";
import "./create.scss";
import "./channel-video.scss";

export default function ChannelVideoEditor() {
  const [feedId, setFeedId] = useState(""), [cover, setCover] = useState<ChannelCover | null>(null), [help, setHelp] = useState(false), [uploading, setUploading] = useState(false);
  const busy = useRef(false);
  async function chooseCover() {
    if (busy.current) return;
    busy.current = true;
    try {
      const selected = await Taro.chooseImage({count: 1, sizeType: ["compressed"], sourceType: ["album"]});
      const cropped = await Taro.cropImage({src: selected.tempFilePaths[0], cropScale: "16:9"});
      setUploading(true);
      const file = await coverFile(cropped.tempFilePath);
      setCover(await uploadMedia(file, `channel-cover-${Date.now()}`, "work-image"));
    } catch (failure) {if (!/cancel/.test((failure as {errMsg?: string}).errMsg || "")) profileFailure(failure);}
    finally {busy.current = false; setUploading(false);}
  }
  function save() {
    if (busy.current) return;
    const value = feedId.trim(), draft = readWorkChannels();
    if (!value) return void Taro.showToast({title: "请填写视频ID", icon: "none"});
    if (!/^export\/\S{1,500}$/.test(value)) return void Taro.showToast({title: "视频ID有误", icon: "none"});
    if (!cover) return void Taro.showToast({title: "请上传视频封面", icon: "none"});
    if (!draft) return void Taro.showToast({title: "请从作品编辑页重新进入", icon: "none"});
    if (draft.videos.some(item => item.feedId === value)) return void Taro.showToast({title: "请勿重复添加视频", icon: "none"});
    addWorkChannel({feedId: value, cover});
    void Taro.navigateBack();
  }
  return <View className="work-channel-editor work-editor">
    <WorkHeader title="视频号视频" /><View style={{height: `${2 * (Taro.getWindowInfo().statusBarHeight || 0) + 90}rpx`}} />
    <View className="content-info">
      <View className="channel-id-row"><OriginalFieldRow title="视频ID" className="about-wrap" bordered hideArrow align="right" placeholder="输入以“export/”视频ID" value={feedId} onInput={setFeedId} maxLength={507} /><Image className="warn-icon" src="/static/common/warn-icon.png" onClick={() => setHelp(true)} /></View>
      <OriginalFieldRow title="视频封面" className="about-wrap" hideInput onClick={() => void chooseCover()}>{cover ? <Image className="sp-cover" mode="aspectFill" src={imageUrl(cover.url, 800)} /> : undefined}</OriginalFieldRow>
    </View>
    <View className="text-info">* 添加视频号视频，不限制视频大小，且不占用存储空间。</View>
    <View className="bottom-area"><View className="global-btn" onClick={save}>{uploading ? "上传中..." : "保存"}</View></View>
    {help && <WorkPopup onClose={() => setHelp(false)}><View className="title"><Image className="close-icon" src="/static/common/black-close.png" onClick={() => setHelp(false)} />获取视频ID</View><Image className="image" mode="widthFix" src="/packages/works/static/channel-id-guide.jpg" /><View className="txt">打开微信，进入视频号-找到要添加的视频，右上角...，点击复制视频ID，粘贴到此处。</View></WorkPopup>}
  </View>;
}
