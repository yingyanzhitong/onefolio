import { useEffect, useState } from "react";
import { Textarea, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import { beginBrandDraft, brandDraftPatch, changeBrandDraft, profileFailure, readBrandDraft, updateProfile, useAccount } from "../../services/profile";
import "../../components/OriginalForm.scss";
import "./original.scss";

export default function ProfileIntro() {
  const {account, error, retry} = useAccount();
  const [intro, setIntro] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {if (account) setIntro(readBrandDraft(account.home).synopsis || "用温柔的笔触描绘爱意，在夏花盛放中遇见矢志不渝，于光影下演绎跳跃的浪漫。");}, [account?.home.id]);
  if (!account) return <PageState error={error} retry={retry} />;
  const home = account.home;
  async function save() {
    if (saving) return;
    setSaving(true);
    try {
      const saved = await updateProfile({...brandDraftPatch(home), synopsis: intro});
      beginBrandDraft(saved.home);
      void Taro.showToast({title: "保存成功", icon: "success"});
      setTimeout(() => void Taro.navigateBack(), 1500);
    } catch (failure) {profileFailure(failure); setSaving(false);}
  }
  return <View className="original-form-page p-indexintro">
    <View className="m-textarea"><Textarea className="textarea" value={intro} maxlength={800} placeholder="点击输入简介～" placeholderStyle="color: #bdbdbd" onInput={event => {setIntro(event.detail.value); changeBrandDraft(home, {synopsis: event.detail.value});}} /><View className="textarea-footer"><View className="footer-left" /><View className="limit">{intro.length}/800</View></View></View>
    <View className="button-wrap"><View className="global-btn" onClick={() => void save()}>保存</View></View>
  </View>;
}
