import {forwardRef, useEffect, useImperativeHandle, useRef, useState} from "react";
import {Image, MovableArea, MovableView, Swiper, SwiperItem, View} from "@tarojs/components";
import {originalImageUrl} from "../../domain/image-url";
import {workImage} from "../../domain/work-image";
import "./work-photo-viewer.scss";

export interface PhotoViewerHandle {open: (urls: string[], index: number) => void}
interface Props {watermark?: string; allowSave: boolean; top: number; bottom: number}
const previewSize = "imageView2/2/w/2048/h/2048/q/85";

export const WorkPhotoViewer = forwardRef<PhotoViewerHandle, Props>(function WorkPhotoViewer({watermark, allowSave, top, bottom}, ref) {
  const [urls, setUrls] = useState<string[]>([]);
  const [index, setIndex] = useState(0), [visible, setVisible] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [original, setOriginal] = useState<"preview" | "loading" | "loaded" | "failed">("preview");
  const generation = useRef(0), session = useRef(0);
  const active = generation.current;
  function select(next: number) {
    generation.current++;
    setIndex(next);
    setZoomed(false);
    setOriginal("preview");
  }
  useImperativeHandle(ref, () => ({
    open(list, current) {
      session.current++;
      setUrls(list);
      select(current);
      setVisible(true);
    },
  }));
  function close() {
    generation.current++;
    setVisible(false);
  }
  // Keep the photo in place until the overlay has finished fading out.
  useEffect(() => {
    if (visible || !urls.length) return;
    const timer = setTimeout(() => setOriginal("preview"), 180);
    return () => clearTimeout(timer);
  }, [visible, urls]);
  const full = urls[index] && workImage(originalImageUrl(urls[index]), "", watermark);
  const label = /\.preview\.jpg\?/.test(full) && full.includes("watermark/") ? "高清图" : "原图";
  return <View className={`work-lightbox${visible ? " is-open" : ""}`} aria-hidden={!visible} catchMove>
    <View className="work-lightbox-bar" style={{top: `${top}px`}}>
      <View className="work-lightbox-close" role="button" aria-label="关闭大图" onClick={close}>×</View>
      {index + 1} / {urls.length}
    </View>
    <Swiper key={session.current} className="work-lightbox-pages" current={index} disableTouch={zoomed} duration={220}
      onChange={event => {if (visible && event.detail.current !== index) select(event.detail.current);}}>
      {urls.map((url, i) => <SwiperItem key={url}>
        {Math.abs(i - index) <= 1 && <MovableArea className="work-lightbox-area" scaleArea>
          <MovableView className="work-lightbox-zoom" direction={zoomed && i === index ? "all" : "none"}
            scale scaleMin={1} scaleMax={6} scaleValue={1} key={i === index ? "current" : "idle"}
            onScale={event => {if (i === index) setZoomed(event.detail.scale > 1.01);}}
            onClick={() => {if (!zoomed) close();}}>
            <Image className="work-lightbox-photo" mode="aspectFit" showMenuByLongpress={allowSave}
              src={workImage(url, previewSize, watermark)} />
            {i === index && (original === "loading" || original === "loaded") &&
              <Image className="work-lightbox-photo" mode="aspectFit" showMenuByLongpress={allowSave}
                style={{opacity: original === "loaded" ? 1 : 0}}
                src={full}
                onLoad={() => {if (active === generation.current) setOriginal("loaded");}}
                onError={() => {if (active === generation.current) setOriginal("failed");}} />}
          </MovableView>
        </MovableArea>}
      </SwiperItem>)}
    </Swiper>
    <View className="work-lightbox-original" role="button" style={{bottom: `${bottom + 12}px`}}
      onClick={() => {if (original === "preview" || original === "failed") setOriginal("loading");}}>
      {{preview: "查看" + label, loading: label + "加载中…", loaded: "已是" + label, failed: label + "加载失败，重试"}[original]}
    </View>
  </View>;
});
