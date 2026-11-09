import {useRef, useState} from "react";
import {Button, Input, View} from "@tarojs/components";
import Taro, {useLoad} from "@tarojs/taro";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import PageState from "../../components/PageState";
import {logoutLocal} from "../../services/api";
import {changeAccountPassword, getAccountSecurity, type AccountSecurity} from "../../services/account-security";
import {profileFailure} from "../../services/profile";
import "./settings.scss";

export default function PasswordSettings() {
  const [security, setSecurity] = useState<AccountSecurity | null>(null);
  const [first, setFirst] = useState(""), [second, setSecond] = useState("");
  const [error, setError] = useState(""), [saving, setSaving] = useState(false);
  const busy = useRef(false);
  async function load() {
    setError("");
    try {
      const value = await getAccountSecurity();
      setSecurity(value);
      await Taro.setNavigationBarTitle({title: value.hasPassword ? "修改密码" : "设置密码"});
    } catch (failure) {setError((failure as Error).message);}
  }
  useLoad(() => {void load();});
  async function save() {
    if (!security || busy.current) return;
    if (first.length < 6 || second.length < 6) return profileFailure(Error("密码长度不能低于6位"));
    if (!security.hasPassword && first !== second) return profileFailure(Error("两次输入的密码不一致"));
    busy.current = true; setSaving(true);
    try {
      await changeAccountPassword(security.mobile, security.hasPassword ? second : first, security.hasPassword ? first : undefined);
      logoutLocal();
      await Taro.showModal({title: "密码已修改", content: "请使用新密码重新登录。", showCancel: false});
      await Taro.reLaunch({url: "/packages/account/login-select"});
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false; setSaving(false);}
  }
  if (!security) return <PageState error={error} retry={() => void load()} />;
  return <View className="settings-page password-settings">
    <OriginalFieldRow title={security.hasPassword ? "旧密码" : "设置密码"}>
      <Input className="settings-input" password value={first} maxlength={100} placeholder={security.hasPassword ? "请输入旧密码" : "请输入登录密码"} onInput={event => setFirst(event.detail.value)} />
    </OriginalFieldRow>
    <OriginalFieldRow title={security.hasPassword ? "新密码" : "确认密码"}>
      <Input className="settings-input" password value={second} maxlength={100} placeholder={security.hasPassword ? "请输入新密码" : "重新输入登录密码"} onInput={event => setSecond(event.detail.value)} />
    </OriginalFieldRow>
    {security.hasPassword && <View className="settings-gap"><OriginalFieldRow title="忘记密码" hideInput onClick={() => void Taro.navigateTo({url: "/packages/account/forget-password"}).catch(profileFailure)} /></View>}
    {!security.mobile && <View className="settings-note">请先在账号管理中绑定登录手机号。当前短信服务尚未开通，你可以继续使用微信一键登录。</View>}
    <Button className="settings-button" disabled={!first || !second || !security.mobile || saving} loading={saving} onClick={() => void save()}>保存</Button>
  </View>;
}
