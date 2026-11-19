import {useRef, useState} from "react";
import {Button, View} from "@tarojs/components";
import Taro, {useRouter} from "@tarojs/taro";
import Agreement from "../account/Agreement";
import {loginWithWechat} from "../../services/api";
import {profileFailure} from "../../services/profile";
import "./settings.scss";

export default function VisitorLogin() {
  const follow = useRouter().params.intent === "follow";
  const [accepted, setAccepted] = useState(false), [tips, setTips] = useState(false), [loading, setLoading] = useState(false);
  const busy = useRef(false);
  async function login() {
    if (busy.current) return;
    if (!accepted) {setTips(true); return;}
    busy.current = true; setLoading(true);
    try {
      await loginWithWechat();
      await Taro.navigateBack().catch(() => Taro.redirectTo({url: "/pages/home/index"}));
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false; setLoading(false);}
  }
  return <View className="visitor-login">
    <View className="visitor-login-title">访客授权登录</View>
    <View className="visitor-login-description">{follow ? "登录后即可关注此主页，并接收新作品通知。" : "此主页已开启访客授权登录，登录后可继续浏览。"}</View>
    <Button className="visitor-login-button" loading={loading} disabled={loading} onClick={() => void login()}>微信授权登录</Button>
    <Agreement accepted={accepted} tips={tips} onChange={value => {setAccepted(value); if (value) setTips(false);}} />
  </View>;
}
