import { useEffect, useState } from "react";
import { Input, Label, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { BrandHeader } from "../../components/home";
import PageState from "../../components/PageState";
import { profileFailure, updateProfile, useAccount } from "../../services/profile";
import "../../templates/styles/compat.scss";
import "../../components/OriginalForm.scss";
import "./original.scss";

export default function ProfileName() {
  const {account, error, retry} = useAccount();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {if (account) setName(account.home.name);}, [account?.home.id]);
  if (!account) return <PageState error={error} retry={retry} />;
  async function save() {
    if (!name.trim()) return void Taro.showToast({title: "请输入主页名称", icon: "none"});
    if (saving) return;
    setSaving(true);
    try {
      await updateProfile({name: name.trim()});
      void Taro.showToast({title: "保存成功", icon: "success"});
      setTimeout(() => void Taro.navigateBack(), 600);
    } catch (failure) {profileFailure(failure); setSaving(false);}
  }
  return <View className="home-template original-form-page p-index-name">
    <BrandHeader home={account.home} title="主页名称" hideBack={false} />
    <View className="input-card"><Input className="name-input" value={name} maxlength={12} placeholder="输入主页名称" placeholderStyle="color: #bdbdbd" onInput={event => setName(event.detail.value)} /><Label className="counter">{name.length}/12</Label></View>
    <View className="tips"><View>·主页名称显示在小程序主页内，可随时编辑修改；</View><View>·如需更换小程序Logo名称，请前往<Label className="link" onClick={() => void Taro.showToast({title: "暂不可用", icon: "none"})}>专属小程序</Label></View></View>
    <View className="button-wrap"><View className="global-btn" onClick={() => void save()}>保存</View></View>
  </View>;
}
