import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {useEffect, useRef, useState} from "react";
import {Button, View} from "@tarojs/components";
import Taro, {useDidShow} from "@tarojs/taro";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import PageState from "../../components/PageState";
import {session} from "../../services/api";
import {getVisitorSettings, saveVisitorSettings, type VisitorSettings} from "../../services/visitors";
import {profileFailure} from "../../services/profile";
import "./settings.scss";

export default function VisitorSettingsPage() {
  const [settings, setSettings] = useState<VisitorSettings | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const sequence = useRef(0), identity = useRef(""), busy = useRef(false);
  async function load() {
    const request = ++sequence.current, token = session()?.token || "";
    if (identity.current !== token) {identity.current = token; setSettings(null);}
    setError("");
    try {
      const value = await getVisitorSettings();
      if (request === sequence.current && token === session()?.token) setSettings(value);
    } catch (failure) {if (request === sequence.current) setError((failure as Error).message);}
  }
  useRefreshOnShow(["visitor-settings"], load, true, "");
  useEffect(() => () => {sequence.current++;}, []);
  async function toggleLogin() {
    if (!settings || busy.current) return;
    busy.current = true; setSaving(true);
    const request = ++sequence.current, token = session()?.token;
    try {
      const value = await saveVisitorSettings(!settings.loginRequired);
      if (request !== sequence.current || token !== session()?.token) return;
      setSettings(value); setError("");
      void Taro.showToast({title: "修改成功", icon: "none"});
    } catch (failure) {if (request === sequence.current) profileFailure(failure);}
    finally {busy.current = false; setSaving(false);}
  }
  if (!settings) return <PageState error={error} retry={() => void load()} />;
  return <View className="visitor-settings-page">
    {error && <View className="visitor-setting-error" onClick={() => void load()}>{error}，点击重试</View>}
    <OriginalFieldRow title="访客授权登录" hideInput hideArrow bordered>
      <Button className={`visitor-setting-switch ${settings.loginRequired ? "is-on" : ""}`} aria-label={`访客授权登录，${settings.loginRequired ? "已开启" : "已关闭"}`} disabled={saving} onClick={() => void toggleLogin()}><View /></Button>
    </OriginalFieldRow>
    <View className="visitor-setting-info">*开启后，访客需登录才能访问展示小程序；可能降低访问量。<View />*未登录的访客以匿名身份显示。</View>
    <OriginalFieldRow title="访客手机验证" hideInput hideArrow bordered>
      <Button className="visitor-setting-switch" aria-label="访客手机验证，未开启" onClick={() => void Taro.showModal({title: "提示", content: "该功能仅支持企业身份的专属小程序。当前使用通用小程序，暂未开放。", showCancel: false})}><View /></Button>
    </OriginalFieldRow>
    <View className="visitor-setting-info">*开启后，在必要环节可获取访客手机号，如点赞作品。<View />*该功能仅支持企业身份的专属小程序</View>
    <OriginalFieldRow title="黑名单" hideInput bordered onClick={() => void Taro.navigateTo({url: "/packages/visitor/blacklist"}).catch(profileFailure)} />
  </View>;
}
