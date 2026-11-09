import { useEffect, useState } from "react";
import { Image, Input, Label, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import { beginBrandDraft, brandDraftPatch, profileFailure, readBrandDraft, updateProfile, useAccount } from "../../services/profile";
import "./original.scss";

export default function SocialSettings() {
  const {account, error, retry} = useAccount();
  const [visible, setVisible] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [finder, setFinder] = useState("");
  const [saving, setSaving] = useState(false);
  const [, refreshDraft] = useState(0);
  useEffect(() => {
    if (visible) {setRendered(true); return;}
    const timer = setTimeout(() => setRendered(false), 300);
    return () => clearTimeout(timer);
  }, [visible]);
  if (!account) return <PageState error={error} retry={retry} />;
  const home = account.home, draft = readBrandDraft(home);
  function openFinder() {setFinder(draft.finderUserName); setVisible(true);}
  async function saveFinder() {
    if (saving) return;
    if (finder && !finder.startsWith("sph")) return void Taro.showToast({title: "视频号格式有误", icon: "none"});
    setSaving(true);
    try {
      const saved = await updateProfile({...brandDraftPatch(home), finderUserName: finder});
      beginBrandDraft(saved.home);
      refreshDraft(value => value + 1);
      void Taro.showToast({title: "已设置", icon: "success"});
      setVisible(false);
    } catch (failure) {profileFailure(failure);}
    finally {setSaving(false);}
  }
  return <View className="p-social source-social-page">
    <View className="social-item" onClick={() => void Taro.navigateTo({url: "/pages/social/xhs"})}><View className="social-item__left">小红书</View><View className="social-item__right"><Label className={draft.redbookQr ? "value" : "placeholder"}>{draft.redbookQr ? "已设置" : "上传小红书二维码"}</Label><Image className="jump-icon" src="/static/common/jump-icon.png" /></View></View>
    <View className="social-item" onClick={() => void Taro.navigateTo({url: "/pages/social/douyin"})}><View className="social-item__left">抖音</View><View className="social-item__right"><Label className={draft.douyinQr ? "value" : "placeholder"}>{draft.douyinQr ? "已设置" : "上传抖音二维码"}</Label><Image className="jump-icon" src="/static/common/jump-icon.png" /></View></View>
    <View className="social-item" onClick={openFinder}><View className="social-item__left">视频号</View><View className="social-item__right"><Label className={draft.finderUserName ? "value" : "placeholder"}>{draft.finderUserName ? "已设置" : "填写视频号ID"}</Label><Image className="jump-icon" src="/static/common/jump-icon.png" /></View></View>
    <View className="social-txt">填写社交媒体后，访客可通过小程序主页查看</View>
    {rendered && <View className={`slide-bottom__${visible ? "enter" : "leave"}`}>
      <View className="popup-mask" onClick={() => !saving && setVisible(false)} catchMove />
      <View className="m-popup__wrapper bottom"><View className="social-popup">
        <View className="social-popup__title"><Label className="left" onClick={() => !saving && setVisible(false)}>取消</Label><View className="center">视频号</View><View className="right" onClick={() => void saveFinder()}>保存</View></View>
        <View className="social-popup__content"><Input className="finder-input" value={finder} maxlength={140} disabled={saving} placeholder="请输入视频号ID" placeholderStyle="color: #999" onInput={event => setFinder(event.detail.value)} /></View>
        <View className="copy-txt">打开微信，进入「我-视频号-右上角...-点击头像」-查看ID</View>
      </View></View>
    </View>}
  </View>;
}
