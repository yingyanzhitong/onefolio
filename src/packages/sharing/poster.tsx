import {imageUrl} from "../../domain/image-url";
import {useEffect, useRef, useState} from "react";
import {Canvas, Image, Label, View} from "@tarojs/components";
import Taro, {useDidHide, useDidShow} from "@tarojs/taro";
import {BrandHeader} from "../../components/home";
import PageState from "../../components/PageState";
import {homeShareImage} from "../../domain/sharing";
import {useHomeCode} from "../../services/home-code";
import {profileFailure, useAccount} from "../../services/profile";
import {renderHomePoster, homePosterPixels} from "./poster-draw";
import "../../templates/styles/compat.scss";
import "./poster.scss";

export default function HomePoster() {
  const {account, error, retry} = useAccount();
  const {image: code, error: codeError, retry: retryCode} = useHomeCode(account?.home.id);
  const [cover, setCover] = useState("");
  const localCover = useRef(false), busy = useRef(false), exported = useRef(""), visible = useRef(true);
  useDidHide(() => {visible.current = false;});
  useDidShow(() => {visible.current = true;});
  useEffect(() => {if (account) {setCover(homeShareImage(account.home, false)); localCover.current = false;}}, [account?.home.id]);
  useEffect(() => {exported.current = "";}, [cover, code, account?.home.name, account?.home.synopsis]);
  const info = Taro.getWindowInfo();
  const px = (n: number) => homePosterPixels(n, info.windowWidth, info.pixelRatio);
  if (!account) return <PageState error={error} retry={retry} />;
  async function chooseCover() {
    if (busy.current) return;
    try {
      const picked = await Taro.chooseImage({count: 1, sizeType: ["compressed"], sourceType: ["album", "camera"]});
      const cropped = await Taro.cropImage({src: picked.tempFilePaths[0], cropScale: "5:4"});
      if (cropped.tempFilePath) {localCover.current = true; setCover(cropped.tempFilePath);}
    } catch (failure) {if (!/cancel/.test((failure as {errMsg?: string}).errMsg || "")) profileFailure(failure);}
  }
  async function generate() {
    if (busy.current) return;
    if (!code) return void Taro.showToast({title: codeError || "小程序码加载中", icon: "none"});
    busy.current = true;
    try {
      if (!exported.current) {
        void Taro.showLoading({title: "生成海报中"});
        exported.current = await renderHomePoster({cover, localCover: localCover.current, logo: account!.home.logo, name: account!.home.name,
          synopsis: account!.home.synopsis, code}, info.windowWidth, info.pixelRatio);
        void Taro.hideLoading();
      }
      if (visible.current) await Taro.showShareImageMenu({path: exported.current});
    } catch (failure) {void Taro.hideLoading(); if (visible.current) profileFailure(failure);}
    finally {busy.current = false;}
  }
  return <View className="home-template home-poster">
    <BrandHeader home={account.home} title="朋友圈海报" hideBack={false} />
    <View className="content"><View className="content-item"><Image className="cover" mode="aspectFill" src={imageUrl(cover, 1200)} /><Label className="cover-edit" onClick={() => void chooseCover()}>换封面</Label><View className="avatar-wrap" /><Image className="avatar-img" src={imageUrl(account.home.logo, 200)} /><View className="name">{account.home.name}</View><View className="desc">{account.home.synopsis}</View><View className="line" /><View className="poster-label">微信扫描二维码查看我的主页</View>{code ? <Image className="qrcode" src={imageUrl(code, 600)} /> : <View className="qrcode code-state" onClick={() => {if (codeError) retryCode();}}>{codeError || "小程序码加载中"}</View>}</View></View>
    <View className="global-btn" onClick={() => void generate()}>生成海报</View>
    <Canvas canvasId="homeSharePoster" id="homeSharePoster" className="poster-canvas" style={{width: `${px(650)}px`, height: `${px(1140)}px`}} />
  </View>;
}
