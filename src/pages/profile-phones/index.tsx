import { useEffect, useState } from "react";
import { Image, Input, Label, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { BrandHeader } from "../../components/home";
import PageState from "../../components/PageState";
import { normalizeContactPhones } from "../../domain/profile";
import { profileFailure, updateProfile, useAccount } from "../../services/profile";
import "../../templates/styles/compat.scss";
import "../../components/OriginalForm.scss";
import "./original.scss";

export default function ProfilePhones() {
  const {account, error, retry} = useAccount();
  const [phones, setPhones] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => {if (account) setPhones(account.home.phone.split(",").map(value => value.trim()).filter(Boolean).slice(0, 3));}, [account?.home.id]);
  if (!account) return <PageState error={error} retry={retry} />;
  function add() {
    if (phones.length >= 3) return void Taro.showToast({title: "最多可添加3个手机号", icon: "none"});
    setPhones(values => [...values, ""]);
  }
  async function save() {
    if (saving) return;
    try {
      const phone = normalizeContactPhones(phones);
      setSaving(true);
      await updateProfile({phone});
      void Taro.showToast({title: "保存成功", icon: "success"});
      setTimeout(() => void Taro.navigateBack(), 600);
    } catch (failure) {profileFailure(failure); setSaving(false);}
  }
  return <View className="home-template original-form-page p-contact-mobile">
    <BrandHeader home={account.home} title="联系电话" hideBack={false} />
    <View className="phone-card"><View className={`add-row ${phones.length ? "bordered" : ""}`} onClick={add}><Image className="action-icon" src="/static/brand/add.png" /><Label>添加手机号</Label></View>
      {phones.map((phone, index) => <View className="phone-row" key={index}><Image className="action-icon" src="/static/brand/delete.png" onClick={() => setPhones(values => values.filter((_, position) => position !== index))} /><Input className="phone-input" type="number" value={phone} maxlength={11} placeholder="填写手机号" placeholderStyle="color: #bdbdbd" onInput={event => setPhones(values => values.map((value, position) => position === index ? event.detail.value : value))} /></View>)}
    </View><View className="limit-tip">最多可添加3个手机号</View><View className="button-wrap"><View className="global-btn" onClick={() => void save()}>保存</View></View>
  </View>;
}
