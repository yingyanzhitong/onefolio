import {forwardRef, useEffect, useImperativeHandle, useRef, useState} from "react";
import Taro from "@tarojs/taro";
import {Image, MovableArea, MovableView, Swiper, SwiperItem, View} from "@tarojs/components";
import {originalImageUrl} from "../../domain/image-url";
import {workImage} from "../../domain/work-image";
import "./work-photo-viewer.scss";

export interface PhotoViewerHandle {open: (urls: string[], index: number) => void}
interface Props {watermark?: string; allowSave: boolean; top: number; bottom: number}
const previewSize = "imageView2/2/w/2048/h/2048/q/85";
type Stage = "previewLoading" | "previewFailed" | "preview" | "loading" | "loaded" | "failed";

export const WorkPhotoViewer = forwardRef<PhotoViewerHandle, Props>(function WorkPhotoViewer({watermark, allowSave, top, bottom}, ref) {
  const [urls, setUrls] = useState<string[]>([]);
  const [index, setIndex] = useState(0), [visible, setVisible] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [stage, setStage] = useState<Stage>("preview");
  const [progress, setProgress] = useState("0%"), [file, setFile] = useState("");
  const [preview, setPreview] = useState("");
  const download = useRef<Taro.DownloadTask | null>(null);
  const generation = useRef(0), session = useRef(0);
  const active = generation.current;
  function cancelDownload() {
    generation.current++;
    download.current?.abort();
    download.current = null;
  }
  useEffect(() => cancelDownload, []);
  async function load(url: string, original: boolean) {
    cancelDownload();
    const id = generation.current;
    if (stage === "previewLoading") setPreview("");
    setFile("");
    setProgress("0%");
    setStage(original ? "loading" : "previewLoading");
    try {
      const task = Taro.downloadFile({url});
      download.current = task;
      task.onProgressUpdate(({progress, totalBytesWritten, totalBytesExpectedToWrite}) => {
        if (download.current !== task) return;
        setProgress(totalBytesExpectedToWrite > 0 ? progress + "%" : (totalBytesWritten / 1048576).toFixed(1) + " MB");
      });
      const result = await task;
      if (generation.current !== id) return;
      if (result.statusCode !== 200 || !result.tempFilePath) return setStage(original ? "failed" : "previewFailed");
      setProgress("100%");
      if (original) setFile(result.tempFilePath);
      else setPreview(result.tempFilePath);
    } catch {
      if (generation.current === id) setStage(original ? "failed" : "previewFailed");
    } finally {
      if (generation.current === id) download.current = null;
    }
  }
  function select(next: number, list = urls) {
    setIndex(next);
    setZoomed(false);
    setPreview("");
    void load(workImage(list[next], previewSize, watermark), false);
  }
  useImperativeHandle(ref, () => ({
    open(list, current) {
      session.current++;
      setUrls(list);
      select(current, list);
      setVisible(true);
    },
  }));
  function close() {
    cancelDownload();
    setVisible(false);
  }
  // Keep the photo in place until the overlay has finished fading out.
  useEffect(() => {
    if (visible || !urls.length) return;
    const timer = setTimeout(() => {setStage("preview"); setPreview(""); setFile("");}, 180);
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
              src={workImage(url, "imageView2/2/w/600/q/75", watermark)} />
            {i === index && preview && <Image className="work-lightbox-photo" mode="aspectFit" showMenuByLongpress={allowSave}
              src={preview} style={{opacity: stage === "previewLoading" ? 0 : 1}}
              onLoad={() => {if (active === generation.current && stage === "previewLoading") setStage("preview");}}
              onError={() => {
                if (active !== generation.current || stage !== "previewLoading") return;
                setPreview(""); setStage("previewFailed");
              }} />}
            {i === index && file && <Image className="work-lightbox-photo" mode="aspectFit" showMenuByLongpress={allowSave}
              style={{opacity: stage === "loaded" ? 1 : 0}} src={file}
              onLoad={() => {if (active === generation.current) setStage("loaded");}}
              onError={() => {if (active === generation.current) {setFile(""); setStage("failed");}}} />}
          </MovableView>
        </MovableArea>}
      </SwiperItem>)}
    </Swiper>
    {stage === "previewLoading" && <View className="work-lightbox-status" role="status">大图加载中 {progress}</View>}
    {stage === "previewFailed" && <View className="work-lightbox-status" role="button" onClick={() => select(index)}>大图加载失败，重试</View>}
    <View className="work-lightbox-original" role="button" style={{bottom: `${bottom + 12}px`}}
      onClick={() => {if (visible && stage !== "loading" && stage !== "loaded") void load(full, true);}}>
      {stage === "loading" ? label + "加载中 " + progress : stage === "loaded" ? "已是" + label
        : stage === "failed" ? label + "加载失败，重试" : "查看" + label}
    </View>
  </View>;
});
