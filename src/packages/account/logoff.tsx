import {useRef, useState} from "react";
import {Button, Image, View} from "@tarojs/components";
import Taro, {useLoad} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {logoutLocal} from "../../services/api";
import {getAccountSecurity, requestAccountClosure, type AccountSecurity} from "../../services/account-security";
import {profileFailure} from "../../services/profile";
import "./settings.scss";

export default function CloseAccount() {
  const [security, setSecurity] = useState<AccountSecurity | null>(null);
  const [error, setError] = useState(""), [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  async function load() {
    setError("");
    try {setSecurity(await getAccountSecurity());}
    catch (failure) {setError((failure as Error).message);}
  }
  useLoad(() => {void load();});
  async function submit() {
    if (!security?.closure.eligible || busy.current) return;
    busy.current = true;
    try {
      const answer = await Taro.showModal({title: "确认申请注销账号？", content: "提交后将退出登录并暂停展示主页。注销期间重新登录会取消申请，注销完成后无法恢复。", confirmText: "申请注销", confirmColor: "#ec2e2e"});
      if (!answer.confirm) return;
      setSubmitting(true);
      await requestAccountClosure();
      logoutLocal();
      await Taro.showModal({title: "提交成功", content: "将在3个工作日后处理注销，周末顺延。注销期间若再次登录，将自动取消注销。", showCancel: false});
      await Taro.reLaunch({url: "/packages/account/login-select"});
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false; setSubmitting(false);}
  }
  if (!security) return <PageState error={error} retry={() => void load()} />;
  return <View className="settings-page logoff-page">
    <Image className="warn-icon" src="/static/common/warn-icon.png" />
    <View className="logoff-title">申请注销账号</View>
    <View className="logoff-info">账号一旦注销，将无法恢复。请务必谨慎思考、谨慎操作。注销完成后将无法继续使用该账号，主页和作品将停止展示。请先保存需要保留的内容。</View>
    <View className="logoff-condition">在注销账号之前，将进行以下验证，以确保你的账号和财产安全。</View>
    <View className="logoff-condition">1、30天内未修改过密码{security.closure.notEditPassword ? "" : "（当前不满足）"}</View>
    <View className="logoff-condition">2、不在VIP有效期内{security.closure.isNotMember ? "" : "（当前不满足）"}</View>
    <Button className="settings-button" disabled={!security.closure.eligible || submitting} loading={submitting} onClick={() => void submit()}>提交注销</Button>
  </View>;
}
