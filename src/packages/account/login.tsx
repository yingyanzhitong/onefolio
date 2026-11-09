import {useEffect, useRef, useState} from "react";
import {Image, Input, Label, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import AccountHeader, {accountHeaderMetrics} from "./AccountHeader";
import Agreement from "./Agreement";
import {isAccountPhone} from "../../domain/auth";
import {enterAccount, loginWithPassword, loginWithSms, sendLoginSms} from "../../services/auth";
import {profileFailure} from "../../services/profile";
import "./common.scss";
import "./login.scss";

export default function AccountLogin() {
  const [mode, setMode] = useState<0 | 1>(0), [phone, setPhone] = useState(""), [sms, setSms] = useState(""), [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false), [accepted, setAccepted] = useState(false), [tips, setTips] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null), [requested, setRequested] = useState(false);
  const busy = useRef(false), counting = useRef(false), timer = useRef<ReturnType<typeof setInterval>>();
  useEffect(() => () => {if (timer.current) clearInterval(timer.current);}, []);
  const valid = isAccountPhone(phone) && Boolean(mode === 0 ? sms : password);
  async function sendCode() {
    if (counting.current) return;
    if (!isAccountPhone(phone)) return void Taro.showToast({title: "无效手机号", icon: "none"});
    counting.current = true; setRequested(true); setSeconds(60);
    let remaining = 60;
    timer.current = setInterval(() => {
      remaining--;
      if (remaining < 0) {clearInterval(timer.current); counting.current = false; setSeconds(null);}
      else setSeconds(remaining);
    }, 1000);
    try {await sendLoginSms(phone);} catch (failure) {profileFailure(failure);}
  }
  async function login() {
    if (!valid || busy.current) return;
    if (!accepted) {setTips(true); return;}
    busy.current = true;
    try {
      if (mode === 0) await loginWithSms(phone, sms); else await loginWithPassword(phone, password);
      await enterAccount();
    } catch (failure) {profileFailure(failure); busy.current = false;}
  }
  return <View className="account-page account-login"><AccountHeader /><View className="p-login" style={{paddingTop: `${accountHeaderMetrics().height}px`}}>
    <View className="login-title">{mode === 0 ? "验证码登录/注册" : "账户密码登录"}</View>
    <View className="form-content"><View className="m-input"><Input type="number" value={phone} maxlength={100} placeholder="输入手机号" placeholderStyle="color: #bdbdbd" onInput={event => setPhone(event.detail.value.replace(/\D/g, ""))} /></View>
      {mode === 0 ? <View className="m-input"><Input type="number" value={sms} maxlength={100} placeholder="输入验证码" placeholderStyle="color: #bdbdbd" onInput={event => setSms(event.detail.value.replace(/\D/g, ""))} /><Label className={`get-code ${seconds !== null ? "read-second" : ""}`} onClick={() => void sendCode()}>{seconds !== null ? `${seconds}S` : requested ? "重新获取" : "获取验证码"}</Label></View> : <View className="m-input"><Input type="text" password={!visible} value={password} maxlength={100} placeholder="输入密码" placeholderStyle="color: #bdbdbd" onInput={event => setPassword(event.detail.value)} /><Image className={visible ? "pwd-icon_hide" : "pwd-icon_show"} src={visible ? "/packages/account/static/hide.png" : "/packages/account/static/show.png"} onClick={() => setVisible(value => !value)} /></View>}
    </View>
    <Agreement accepted={accepted} tips={tips} onChange={value => {setAccepted(value); if (value) setTips(false);}} />
    <View className={`global-btn ${valid ? "" : "disabled"}`} onClick={() => void login()}>登录</View>
    <View className="switch-login" onClick={() => setMode(value => value === 0 ? 1 : 0)}>{mode === 0 ? "账户密码登录" : "验证码登录"}</View>
    <View className="buttom-area"><Image src="/packages/account/static/bottom.png" /></View>
  </View></View>;
}
