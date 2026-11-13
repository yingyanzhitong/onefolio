import {useRef, useState} from "react";
import {Button, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import Agreement from "../account/Agreement";
import {getAccount, loginWithWechat, type Account} from "../../services/api";
import WechatProfileSheet from "../account/WechatProfileSheet";
import {profileFailure} from "../../services/profile";
import "./settings.scss";

export default function VisitorLogin() {
  const [accepted, setAccepted] = useState(false), [tips, setTips] = useState(false), [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const [profileAccount, setProfileAccount] = useState<Account | null>(null);
  const returnToHome = () => Taro.navigateBack().catch(() => Taro.redirectTo({url: "/pages/home/index"})).catch(profileFailure);
  async function login() {
    if (busy.current) return;
    if (!accepted) {setTips(true); return;}
    busy.current = true; setLoading(true);
    try {
      await loginWithWechat();
      const account = await getAccount();
      if (!account.home.logo || !account.home.name.trim()) setProfileAccount(account);
      else await returnToHome();
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false; setLoading(false);}
  }
  return <View className="visitor-login">
    <View className="visitor-login-title">访客授权登录</View>
    <View className="visitor-login-description">此主页已开启访客授权登录，登录后可继续浏览。</View>
    <Button className="visitor-login-button" loading={loading} disabled={loading} onClick={() => void login()}>微信授权登录</Button>
    <Agreement accepted={accepted} tips={tips} onChange={value => {setAccepted(value); if (value) setTips(false);}} />
    {profileAccount && <WechatProfileSheet key={profileAccount.home.id} account={profileAccount} onClose={() => void returnToHome()} onSaved={() => void returnToHome()} />}
  </View>;
}
