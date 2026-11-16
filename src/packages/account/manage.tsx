import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {useRef, useState} from "react";
import {Button, View} from "@tarojs/components";
import Taro, {useDidShow} from "@tarojs/taro";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import PageState from "../../components/PageState";
import {logout} from "../../services/api";
import {getAccountSecurity, type AccountSecurity} from "../../services/account-security";
import {profileFailure} from "../../services/profile";
import {features} from "../../config/features";
import "./settings.scss";

export default function AccountManagement() {
  const [security, setSecurity] = useState<AccountSecurity | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const leaving = useRef(false);
  async function load() {
    setError("");
    try {setSecurity(await getAccountSecurity());}
    catch (failure) {setError((failure as Error).message);}
  }
  useRefreshOnShow(["account"], load, true, "");
  function open(path: string) {
    void Taro.navigateTo({url: `/packages/account/${path}`}).catch(profileFailure);
  }
  async function changeMobile() {
    if (!security) return;
    const answer = await Taro.showModal({
      title: security.mobile ? "更换已绑定的手机号？" : "绑定登录手机号",
      content: security.mobile ? `当前绑定的手机号码为 ${security.mobile}` : "登录手机号用于密码登录，与主页联系电话分别管理。",
      confirmText: security.mobile ? "更换" : "去绑定",
    });
    if (answer.confirm) open("change-mobile");
  }
  async function signOut() {
    if (leaving.current) return;
    leaving.current = true;
    try {
      const answer = await Taro.showModal({title: "确定要退出登录吗？"});
      if (!answer.confirm) return;
      setBusy(true);
      await logout().catch(profileFailure);
      await Taro.reLaunch({url: "/pages/home/index"});
    } catch (failure) {profileFailure(failure);}
    finally {leaving.current = false; setBusy(false);}
  }
  if (!security) return <PageState error={error} retry={() => void load()} />;
  return <View className="settings-page account-management">
    {error && <View className="settings-note inline-error">{error}</View>}
    {features.alternativeLogin && <><OriginalFieldRow title="手机号" hideInput bordered onClick={() => void changeMobile().catch(profileFailure)}><View className="phone">{security.mobile || "未绑定"}</View></OriginalFieldRow>
    <OriginalFieldRow title="登录密码" hideInput bordered onClick={() => open("password")} /></>}
    <View className="settings-gap"><OriginalFieldRow title="账号注销" hideInput onClick={() => open("logoff")} /></View>
    <Button className="settings-button logout-button" disabled={busy} loading={busy} onClick={() => void signOut()}>退出登录</Button>
  </View>;
}
