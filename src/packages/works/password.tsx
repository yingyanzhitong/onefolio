import {useState} from "react";
import {Input, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import {readWorkPassword, changeWorkPassword} from "./password-draft";
import "./create.scss";

export default function WorkPassword() {
  const draft = readWorkPassword();
  const [enabled, setEnabled] = useState(Boolean(draft?.enabled)), [password, setPassword] = useState(draft?.password || "");
  if (!draft) return <View className="loading-page" onClick={() => void Taro.navigateBack()}>请从作品设置进入</View>;
  function save() {
    if (enabled && !password && !draft?.existing) {void Taro.showToast({title: "请输入密码", icon: "none"}); return;}
    changeWorkPassword(enabled, password); void Taro.navigateBack();
  }
  return <View className="work-editor work-password-settings">
    <OriginalFieldRow title="访问密码（开）" bordered hideInput hideArrow><View className={`work-switch ${enabled ? "on" : ""}`} onClick={() => setEnabled(!enabled)}><View /></View></OriginalFieldRow>
    <OriginalFieldRow title="设置密码" bordered hideInput hideArrow><Input className="password-input" maxlength={6} value={password} placeholder={draft.existing ? "已设置，留空保留" : "请输入访问密码"} onInput={event => setPassword(event.detail.value.replace(/[^a-zA-Z0-9]/g, ""))} /></OriginalFieldRow>
    <View className="password-tip">开启后，访客需要输入正常密码才可查看此作品</View>
    <View className="password-bottom"><View className="global-btn" onClick={save}>保存</View></View>
  </View>;
}
