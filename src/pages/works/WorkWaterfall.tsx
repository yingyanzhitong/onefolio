import { useEffect, useRef, useState, type ReactNode } from "react";
import { Image, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import type { Work } from "../../types/home";
import { appendWaterfall, waterfallImageHeight, waterfallColumnHeights } from "./waterfall";

export default function WorkWaterfall({works, width, vertical, gap, cover, mask, labels, onOpen}: {works: Work[]; width: number; vertical: boolean; gap: number; cover: (work: Work) => string; mask: (work: Work) => ReactNode; labels: (work: Work) => ReactNode; onOpen: (work: Work) => void}) {
  const [columns, setColumns] = useState<Work[][]>([[], []]);
  const current = useRef<Work[][]>([[], []]);
  const heights = useRef([0, 0]);
  useEffect(() => {
    let count = current.current[0].length + current.current[1].length;
    if (works.length < count) {
      current.current = [[], []]; heights.current = [0, 0]; count = 0;
    }
    if (works.length === count) return;
    const next = appendWaterfall(current.current, works.slice(count), heights.current);
    current.current = next;
    setColumns(next);
  }, [works]);
  useEffect(() => {
    let cancelled = false;
    Taro.nextTick(() => {
      if (cancelled) return;
      Taro.createSelectorQuery().selectAll(".waterfall-item").boundingClientRect(rectangles => {
        if (cancelled || !Array.isArray(rectangles) || !rectangles.length) return;
        const scale = 750 / Taro.getWindowInfo().windowWidth;
        const measured = new Map(rectangles.map(rect => [String(rect.dataset.itemKey), rect.height * scale]));
        // Preserve the source component's image + measured-item accounting for the next batch.
        heights.current = waterfallColumnHeights(columns, width, vertical, gap, measured);
      }).exec();
    });
    return () => {cancelled = true;};
  }, [columns, width, vertical, gap]);
  return <View className="waterfall-container" style={{columnGap: "10rpx", padding: "0 10rpx"}}>
    {columns.map((items, index) => <View className="waterfall-column" key={index} style={{width: `${width}rpx`}}>{items.map(work => <View className="waterfall-item" data-item-key={work.id} key={work.id} style={{marginBottom: `${gap}rpx`}} onClick={() => onOpen(work)}>
      <View className="image-wrap"><Image className="waterfall-image" src={cover(work)} mode="aspectFill" lazyLoad style={{height: `${waterfallImageHeight(work, width, vertical)}rpx`, borderRadius: `${vertical ? 4 : 6}rpx ${vertical ? 4 : 6}rpx 0 0`}} />{mask(work)}</View>{labels(work)}
    </View>)}</View>)}
  </View>;
}
