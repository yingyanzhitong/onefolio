import {useEffect, useRef, useState} from "react";
import {Button, Image, View} from "@tarojs/components";
import Taro, {useShareAppMessage} from "@tarojs/taro";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {session} from "../../services/api";
import {getCollaboration} from "../../services/collaboration";
import {profileFailure} from "../../services/profile";
import {collaborationLoginPhone, type CollaborationInfo} from "../../domain/collaboration";
import "./index.scss";

export default function PeopleManagement() {
  const [popup, setPopup] = useState(false), [phone, setPhone] = useState("");
  const [rendered, setRendered] = useState(false);
  const status = useRef<{token: string; info: CollaborationInfo} | null>(null), busy = useRef(false), version = useRef(0);
  const activeToken = useRef<string>();
  useRefreshOnShow(["account", "collaboration"], () => {
    const current = ++version.current, owner = session();
    if (activeToken.current !== owner?.token) {setPopup(false); setPhone("");}
    activeToken.current = owner?.token; status.current = null;
    if (owner) return getCollaboration().then(info => {
      if (version.current === current && session()?.token === owner.token) status.current = {token: owner.token, info};
    }).catch(() => {});
  });
  useEffect(() => () => {version.current++;}, []);
  useEffect(() => {
    if (popup) {setRendered(true); return;}
    const timer = setTimeout(() => setRendered(false), 300);
    return () => clearTimeout(timer);
  }, [popup]);
  useShareAppMessage(() => ({title: "邀请你一起管理", imageUrl: "/packages/collaboration/static/share.jpg", path: session() ? "/pages/home/index" : "/packages/collaboration/index"}));
  async function invite() {
    const owner = session();
    if (!owner) return void Taro.navigateTo({url: "/packages/account/login-select"}).catch(profileFailure);
    const info = status.current?.token === owner.token ? status.current.info : await getCollaboration();
    if (session()?.token !== owner.token) return;
    status.current = {token: owner.token, info};
    if (!info.eligible) {
      const {confirm} = await Taro.showModal({title: "高级版会员特权", content: "多人管理为高级/专业版会员功能，请升级后使用", confirmText: "立即升级", cancelText: "取消"});
      if (confirm) void Taro.showToast({title: "会员中心尚未接通", icon: "none"});
      return;
    }
    if (!info.passwordPhones.length) {
      const {confirm} = await Taro.showModal({title: "提示", content: "当前尚未设置登录密码，请设置后邀请成员登录管理。", confirmText: "前往设置", cancelText: "取消"});
      if (confirm) void Taro.showToast({title: "密码设置尚未接通", icon: "none"});
      return;
    }
    const loginPhone = collaborationLoginPhone(info, owner.mobile);
    if (!loginPhone) return void Taro.navigateTo({url: "/packages/account/login-select"}).catch(profileFailure);
    setPhone(loginPhone); setPopup(true);
  }
  async function choose() {
    if (busy.current) return;
    busy.current = true;
    try {
      const {tapIndex} = await Taro.showActionSheet({itemList: ["多人共用同一个手机号", "添加不同岗位的员工"]});
      if (tapIndex === 0) await invite();
      else {
        const {confirm} = await Taro.showModal({title: "提示", content: "暂不支持，此功能需在App完成，点击【确定】下载App", confirmText: "确定", cancelText: "取消"});
        if (confirm) await Taro.navigateTo({url: `/pages/webview/index?url=${encodeURIComponent("https://mp.weixin.qq.com/s/-gA9urGurUXu0sEMqZgXFQ")}`});
      }
    } catch (failure) {
      if (!String((failure as {errMsg?: string}).errMsg || "").includes("cancel")) profileFailure(failure);
    } finally {busy.current = false;}
  }
  return <View className="people-management"><View className="container">
    <Image className="img-1" mode="widthFix" src="/packages/collaboration/static/intro-1.png" />
    <Image className="img-2" mode="widthFix" src="/packages/collaboration/static/intro-2.png" />
    <Image className="img-3" mode="widthFix" src="/packages/collaboration/static/intro-3.png" />
    <Image className="img-4" mode="widthFix" src="/packages/collaboration/static/intro-4.png" />
    <View className="global-btn" onClick={() => void choose()}>邀请成员管理</View>
  </View>{rendered && <View className={`people-popup slide-center__${popup ? "enter" : "leave"}`}>
    <View className="popup-mask" catchMove onClick={() => setPopup(false)} />
    <View className="m-popup__wrapper center"><View className="popup-wrap"><View className="title">提示</View><View className="content">请成员登录{phone}账号密码，支持多设备共用</View><View className="btns"><View className="btn border" onClick={() => setPopup(false)}>取消</View><Button className="btn" openType="share" onClick={() => setPopup(false)}>邀请成员</Button></View></View></View>
  </View>}</View>;
}
