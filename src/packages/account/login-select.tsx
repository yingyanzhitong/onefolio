import {useRef, useState} from "react";
import {Button, Image, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import AccountHeader, {accountHeaderMetrics} from "./AccountHeader";
import Agreement from "./Agreement";
import {enterAccount} from "../../services/auth";
import {getAccount, loginWithWechat, type Account} from "../../services/api";
import WechatProfileSheet from "./WechatProfileSheet";
import {profileFailure} from "../../services/profile";
import {pendingInvitation} from "../../services/invitation-context";
import {features} from "../../config/features";
import "./common.scss";
import "./login-select.scss";

export default function LoginSelection() {
  const [accepted, setAccepted] = useState(false), [tips, setTips] = useState(false);
  const [profileAccount, setProfileAccount] = useState<Account | null>(null);
  const busy = useRef(false);
  async function authorize() {
    if (busy.current || !accepted) return;
    busy.current = true;
    try {
      await loginWithWechat();
      const account = await getAccount();
      if (!account.home.logo || !account.home.name.trim()) setProfileAccount(account);
      else await enterAccount();
    }
    catch (failure) {profileFailure(failure);}
    finally {busy.current = false;}
  }
  return <View className="account-page account-login-select"><AccountHeader title="登录" /><View className="p-login" style={{paddingTop: `${accountHeaderMetrics().height}px`}}>
    <Image className="logo-img" src="/packages/account/static/app-icon.png" mode="aspectFit" />
    {pendingInvitation() && <View style={{margin: "30rpx 48rpx", textAlign: "center", fontSize: "26rpx", color: "#315a76"}}>已记录好友邀请，新用户首次微信注册可领3天初级版会员</View>}
    <View className="global-btn"><Button className="login-btn" onClick={() => void authorize()}>一键登录</Button>{!accepted && <View className="login-mask" onClick={event => {event.stopPropagation(); setTips(true);}} />}</View>
    {features.alternativeLogin && <View className="other-btn global-btn" onClick={() => void Taro.navigateTo({url: "/packages/account/login"}).catch(profileFailure)}>其他登录方式</View>}
    <Agreement accepted={accepted} tips={tips} onChange={value => {setAccepted(value); if (value) setTips(false);}} />
    <View className="buttom-area"><Image src="/packages/account/static/bottom.png" /></View>
  </View>{profileAccount && <WechatProfileSheet key={profileAccount.home.id} account={profileAccount} onClose={() => void Taro.reLaunch({url: "/pages/home/index"}).catch(profileFailure)} onSaved={() => void Taro.reLaunch({url: "/pages/home/index"}).catch(profileFailure)} />}</View>;
}
