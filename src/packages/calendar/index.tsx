import {imageUrl} from "../../domain/image-url";
import {useEffect, useRef, useState} from "react";
import {Button, Canvas, Image, View} from "@tarojs/components";
import Taro, {useDidShow, useRouter} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {session} from "../../services/api";
import {calendarCover, getPhotoCalendar, type CalendarInfo} from "../../services/photo-calendar";
import {profileFailure} from "../../services/profile";
import {serviceImage} from "../../domain/service-detail";
import {calendarDate, calendarPoster, posterPixels, prepareCalendarPhoto, renderCalendarPoster, type CalendarPhoto} from "./poster";
import "./index.scss";

export default function PhotoCalendarPage() {
  const {params} = useRouter();
  const [info, setInfo] = useState<CalendarInfo | null>(null), [photo, setPhoto] = useState<CalendarPhoto | null>(null);
  const [error, setError] = useState(""), [attempt, setAttempt] = useState(0);
  const [date] = useState(() => calendarDate(new Date()));
  const ownerToken = useRef<string>(), active = useRef(true), busy = useRef(false), operation = useRef(0), generated = useRef("");
  const window = Taro.getWindowInfo();
  useEffect(() => {
    let mounted = true;
    const token = session()?.token;
    ownerToken.current = token; setError("");
    void getPhotoCalendar().then(value => {
      if (!mounted || session()?.token !== token) return;
      const cover = calendarCover(params.shareUrlCover, value.cover);
      setInfo(value);
      setPhoto({src: serviceImage(cover, "?imageView2/1/w/800/q/75"), background: serviceImage(cover, "?imageMogr2/thumbnail/325x579!/quality/100/blur/50x200"), local: false});
    }).catch(failure => {if (mounted && session()?.token === token) setError(failure.message);});
    return () => {mounted = false;};
  }, [attempt, params.shareUrlCover]);
  useDidShow(() => {
    if (ownerToken.current === session()?.token) return;
    operation.current++; generated.current = ""; setInfo(null); setPhoto(null); setAttempt(value => value + 1);
  });
  useEffect(() => () => {active.current = false; operation.current++; if (busy.current) void Taro.hideLoading();}, []);
  async function changePhoto() {
    if (busy.current || ownerToken.current !== session()?.token) return;
    const version = ++operation.current, token = session()?.token;
    busy.current = true;
    try {
      const selected = await Taro.chooseImage({count: 1, sizeType: ["compressed"], sourceType: ["album", "camera"]});
      const next = await prepareCalendarPhoto(selected.tempFilePaths[0]);
      if (active.current && version === operation.current && token === session()?.token) {setPhoto(next); generated.current = "";}
    } catch (failure) {
      if (active.current && version === operation.current && !/cancel/.test(String((failure as {errMsg?: string}).errMsg || (failure as Error).message))) profileFailure(failure);
    } finally {busy.current = false;}
  }
  async function generate() {
    if (busy.current || !photo || !info || ownerToken.current !== session()?.token) return;
    busy.current = true;
    const version = ++operation.current, token = session()?.token;
    void Taro.showLoading({title: "生成海报中"});
    try {
      const path = generated.current || await renderCalendarPoster(calendarPoster(photo, info.name, info.quote, date, info.shareCodeUrl), window.windowWidth, window.pixelRatio);
      if (!active.current || version !== operation.current || token !== session()?.token) return;
      generated.current = path;
      await Taro.hideLoading();
      void Taro.showShareImageMenu({path}).catch(failure => {
        const message = String(failure.errMsg || failure.message || "");
        if (active.current && token === session()?.token && !message.includes("cancel")) void Taro.showToast({title: "图片分享失败，请重试", icon: "none"});
      });
    } catch {
      if (active.current && version === operation.current) void Taro.showToast({title: "图片分享失败，请重试", icon: "none"});
    } finally {if (active.current) void Taro.hideLoading(); busy.current = false;}
  }
  if (!info || !photo) return <PageState error={error} retry={() => setAttempt(value => value + 1)} />;
  return <View className="photo-calendar page">
    <View className="content-wrap"><View className="card" style={{backgroundImage: `url(${imageUrl(photo.src, 800)})`}}><View className="card-bg" /><View className="card-content">
      <View className="image-wrap"><Image className="hero-image" mode="aspectFill" src={imageUrl(photo.src, 800)} /><View className="overlay"><Button className="change-btn" onClick={() => void changePhoto()}>更换图片</Button></View><View className="user-name">{info.name}</View></View>
      <View className="info-wrap"><View className="left"><View className="day">{date.day}</View><View className="date">{date.date}</View><View className="date">{date.weekday}</View><View className="date">{date.lunar}</View></View><View className="center"><View className="desc">{info.quote}</View></View><View className="right">{info.shareCodeUrl && <Image className="qr" src={imageUrl(info.shareCodeUrl, 600)} />}</View></View>
    </View></View></View>
    <View className="generate-wrap"><Button className="generate-btn" onClick={() => void generate()}>生成海报</Button></View>
    <Canvas canvasId="calendarCrop" id="calendarCrop" className="calendar-canvas" style={{width: "522PX", height: "784PX"}} />
    <Canvas canvasId="calendarBlur" id="calendarBlur" className="calendar-canvas" style={{width: "325PX", height: "576PX"}} />
    <Canvas canvasId="calendarPoster" id="calendarPoster" className="calendar-canvas" style={{width: `${posterPixels(650, window.windowWidth, window.pixelRatio)}PX`, height: `${posterPixels(1140, window.windowWidth, window.pixelRatio)}PX`}} />
  </View>;
}
