import { useRef, useState } from "react";
import { Image, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import type { CommonEvent, ITouchEvent } from "@tarojs/components";
import { MediaImage } from "../../components/home";
import type { CoverImage } from "../../services/covers";
import "../../components/SortGrid.scss";

export default function CoverGrid({id, images, maximum, disabled, onAdd, onRemove, onChange, onDragging, firstCover = false}: {
  id: string; images: CoverImage[]; maximum: number; disabled: boolean;
  onAdd: () => void; onRemove: (index: number) => void;
  onChange: (images: CoverImage[]) => void; onDragging: (dragging: boolean) => void;
  firstCover?: boolean;
}) {
  const [drag, setDrag] = useState<{key: string; x: number; y: number} | null>(null);
  const gesture = useRef<{key: string; left: number; top: number} | null>(null);
  const rows = Math.ceil((images.length === maximum ? images.length : images.length + 1) / 4);
  function move(event: CommonEvent) {
    const active = gesture.current, touch = (event as ITouchEvent).touches?.[0];
    if (!active || !touch) return;
    const x = touch.pageX - 40 - active.left, y = touch.pageY - 40 - active.top;
    setDrag({key: active.key, x, y});
    const column = Math.max(0, Math.min(3, Math.round(x / 80)));
    const row = Math.max(0, Math.min(Math.ceil(images.length / 4) - 1, Math.round(y / 80)));
    const target = Math.min(images.length - 1, row * 4 + column), current = images.findIndex(image => image.key === active.key);
    if (current < 0 || current === target) return;
    const next = [...images]; next.splice(target, 0, next.splice(current, 1)[0]); onChange(next);
  }
  function start(event: CommonEvent, image: CoverImage, index: number) {
    if (disabled) return;
    const touch = (event as ITouchEvent).touches?.[0];
    Taro.createSelectorQuery().select(`#${id}`).boundingClientRect().exec(values => {
      const rect = values[0];
      if (!rect) return;
      gesture.current = {key: image.key, left: rect.left, top: rect.top};
      setDrag({key: image.key, x: touch ? touch.pageX - 40 - rect.left : index % 4 * 90, y: touch ? touch.pageY - 40 - rect.top : Math.floor(index / 4) * 90});
      onDragging(true);
    });
  }
  function end() {gesture.current = null; setDrag(null); onDragging(false);}
  return <View id={id} className="source-image-sort drag-container" style={{width: "350px", height: `${rows * 80 + (rows - 1) * 10}px`}}>
    {images.map((image, index) => <View key={image.key} className="drag-item drag-item-transition" data-cover-key={image.key}
      style={{width: "80px", height: "80px", zIndex: drag?.key === image.key ? 10 : 1, transform: `translate(${drag?.key === image.key ? drag.x : index % 4 * 90}px, ${drag?.key === image.key ? drag.y : Math.floor(index / 4) * 90}px)`}}
      onLongPress={event => start(event, image, index)} onTouchMove={move} onTouchEnd={end} onTouchCancel={end}>
      <MediaImage src={image.url} style={{width: "80px", height: "80px"}} imageTransform="?imageView2/1/w/250/q/85" />
      <View className="name" />
      {firstCover && index === 0 && <View className="mask-bottom">封面</View>}
      <View className="del-image" onClick={event => {event.stopPropagation(); if (!disabled) onRemove(index);}}><Image src="/static/common/del-icon.png" /></View>
    </View>)}
    {images.length < maximum && <View className="add-img" style={{transform: `translate(${images.length % 4 * 90}px, ${Math.floor(images.length / 4) * 90}px)`, width: "80px", height: "80px"}} onClick={() => !disabled && onAdd()}><Image src="/static/index/plus-icon.png" /></View>}
  </View>;
}
