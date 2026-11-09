import {useEffect, useState} from "react";
import {Image, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {compositionPhotos, imageRatio, waterfallPhotos, type SizedWorkPhoto} from "../../domain/work-detail";
import {serviceImage} from "../../domain/service-detail";
import {workImage} from "../../domain/work-image";
import type {WorkMedia} from "../../types/home";

type MeasurePhoto = (photo: WorkMedia, width: string | number, height: string | number) => void;

export function DetailPhoto({photo, suffix, height, gap = 4, onClick, onMeasure, watermark}: {photo: WorkMedia; suffix: string; height: number; gap?: number; onClick: () => void; onMeasure?: MeasurePhoto; watermark?: string}) {
  const [loaded, setLoaded] = useState(false);
  return <View className="detail-image image-wrap" style={{width: "750rpx", height: `${height}rpx`, marginBottom: `${gap}rpx`}}>
    {!loaded && <View className="img-placeholder"><View className="placeholder-shimmer" /></View>}
    <Image src={workImage(photo.url, suffix, watermark)} mode="aspectFill" style={{opacity: loaded ? 1 : 0}} onLoad={event => {setLoaded(true); onMeasure?.(photo, event.detail.width, event.detail.height);}} onClick={onClick} />
  </View>;
}

export function usePhotoSizes(photos: WorkMedia[], layout: 0 | 1 | 2, single: boolean) {
  const [sizes, setSizes] = useState<Record<string, {width: number; height: number}>>({});
  const urls = photos.map(photo => photo.url).join("\n");
  const suffix = single ? "?imageMogr2/thumbnail/1400x10000/quality/80" : layout === 0 ? "?imageMogr2/thumbnail/1400x10000>/format/jpg" : layout === 1 ? "?imageView2/2/w/600/q/75" : "?imageMogr2/thumbnail/1280x/quality/80/fontsize/42";
  useEffect(() => {
    let active = true;
    for (const photo of photos) {
      const ratio = imageRatio(photo.aspectRatio), key = photo.url + suffix;
      if (sizes[key] || !single && layout !== 0 && ratio > 0 && ratio !== 1) continue;
      void Taro.getImageInfo({src: serviceImage(photo.url, suffix)}).then(value => {
      if (active && value.width > 0 && value.height > 0) setSizes(previous => ({...previous, [key]: {width: value.width, height: value.height}}));
      }).catch(() => {});
    }
    return () => {active = false;};
  }, [urls, suffix]);
  const measured = photos.map(photo => {
    const ratio = imageRatio(photo.aspectRatio) || 1;
    return {...photo, ...(sizes[photo.url + suffix] || {width: 1000 * ratio, height: 1000})};
  });
  function recordSize(photo: WorkMedia, rawWidth: string | number, rawHeight: string | number) {
    const width = Number(rawWidth), height = Number(rawHeight);
    const ratio = imageRatio(photo.aspectRatio), key = photo.url + suffix;
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0 || !single && layout !== 0 && ratio > 0 && ratio !== 1) return;
    setSizes(previous => previous[key] ? previous : {...previous, [key]: {width, height}});
  }
  return {photos: measured, recordSize};
}

export default function PhotoLayouts({photos, layout, onOpen, onMeasure, watermark}: {photos: SizedWorkPhoto[]; layout: 0 | 1 | 2; onOpen: (url: string) => void; onMeasure: MeasurePhoto; watermark?: string}) {
  if (layout === 0) return <>{photos.map(photo => <DetailPhoto key={photo.url} photo={photo} suffix="?imageMogr2/thumbnail/1400x10000>/format/webp" height={Math.floor(750 * photo.height / photo.width)} onClick={() => onOpen(photo.url)} onMeasure={onMeasure} watermark={watermark} />)}</>;
  if (layout === 1) return <View className="detail-waterfall waterfall">{waterfallPhotos(photos).map((column, index) => <View className="column" key={index}>{column.map(photo => <View key={photo.url} className="waterfall-item" style={{width: "375rpx", height: `${375 * photo.height / photo.width}rpx`, marginBottom: "2rpx"}} onClick={() => onOpen(photo.url)}><Image className="waterfall-image image-loaded" mode="aspectFill" src={workImage(photo.url, "?imageView2/2/w/600/q/75", watermark)} style={{width: "375rpx", height: `${375 * photo.height / photo.width}rpx`}} onLoad={event => onMeasure(photo, event.detail.width, event.detail.height)} /></View>)}</View>)}</View>;
  return <View className="detail-composition composition-img">{compositionPhotos(photos).map(row => {
    const ratio = row.reduce((sum, photo) => sum + photo.width / photo.height, 0);
    const first = row[0], suffix = "?imageMogr2/thumbnail/1280x/quality/80/fontsize/42";
    if (row.length === 1) return <View className="row row-single" key={first.url} style={{height: `${Math.round(750 / ratio)}rpx`}}>
      <Image className="img-cell img-single" mode="widthFix" src={workImage(first.url, suffix, watermark)} onClick={() => onOpen(first.url)} onLoad={event => onMeasure(first, event.detail.width, event.detail.height)} />
    </View>;
    return <View className="row row-double" key={row.map(photo => photo.url).join("|")} style={{height: `${Math.round(748 / ratio)}rpx`}}>{row.map((photo, index) =>
      <View className="double-cell" key={photo.url} style={{width: `${100 * photo.width / photo.height / ratio}%`, flexShrink: 0, marginRight: index === 0 ? "2rpx" : undefined}}>
        <Image className="img-cell img-vertical" mode="aspectFill" src={workImage(photo.url, suffix, watermark)} onClick={() => onOpen(photo.url)} onLoad={event => onMeasure(photo, event.detail.width, event.detail.height)} />
      </View>)}
    </View>;
  })}</View>;
}
