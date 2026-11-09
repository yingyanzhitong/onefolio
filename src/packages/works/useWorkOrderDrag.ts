import {useEffect, useRef, useState} from "react";
import Taro, {usePageScroll} from "@tarojs/taro";

type Point = {clientX: number; clientY: number; pageY?: number};
type Moving = {id: string; ids: string[]; x: number; y: number; gridTop: number};
export function useWorkOrderDrag(ids: string[], width: number, height: number, onDrop: (ids: string[], id: string) => void, disabled: boolean) {
  const [view, setView] = useState<{ids: string[]; moving: Moving | null} | null>(null);
  const active = useRef<Moving | null>(null), point = useRef<Point | null>(null), gridTop = useRef<number | null>(null), scroll = useRef(0), blocked = useRef(0);
  usePageScroll(event => {scroll.current = event.scrollTop;});
  const key = ids.join("|");
  useEffect(() => {if (!active.current) setView(null);}, [key]);
  function reset() {if (active.current) blocked.current = Date.now() + 300; active.current = null; setView(null);}
  function start(event: unknown) {
    point.current = (event as {touches?: Point[]}).touches?.[0] || null;
    gridTop.current = null;
    Taro.createSelectorQuery().select(".work-sort-grid").boundingClientRect(rect => {
      if (rect && !Array.isArray(rect)) gridTop.current = rect.top + scroll.current;
    }).exec();
  }
  function hold(id: string) {
    const p = point.current;
    if (disabled || !p || gridTop.current === null) return;
    blocked.current = Infinity;
    active.current = {id, ids: [...(view?.ids || ids)], gridTop: gridTop.current, x: p.clientX - width / 2, y: (p.pageY ?? p.clientY + scroll.current) - height / 2 - gridTop.current};
    setView({ids: active.current.ids, moving: {...active.current}});
  }
  function move(event: unknown) {
    const value = active.current, p = (event as {touches?: Point[]}).touches?.[0];
    if (!value || !p) return;
    const pageY = p.pageY ?? p.clientY + scroll.current, windowHeight = Taro.getWindowInfo().windowHeight;
    value.x = p.clientX - width / 2; value.y = pageY - height / 2 - value.gridTop;
    // 原版WXS只在触点移动时滚动，以一行高度作为上下边缘，不另设持续滚动计时器。
    if (p.clientY > windowHeight - height) void Taro.pageScrollTo({scrollTop: Math.max(0, pageY + height - windowHeight), duration: 0});
    else if (p.clientY < height) void Taro.pageScrollTo({scrollTop: Math.max(0, pageY - height), duration: 0});
    const column = Math.round(value.x / width), row = Math.round(value.y / height), to = row * 4 + column, from = value.ids.indexOf(value.id);
    if (column >= 0 && column < 4 && row >= 0 && to < value.ids.length && from !== to) {
      value.ids = [...value.ids]; value.ids.splice(to, 0, value.ids.splice(from, 1)[0]);
    }
    setView({ids: value.ids, moving: {...value}});
  }
  function end(cancel = false) {
    const value = active.current;
    active.current = null;
    if (!value) return;
    blocked.current = Date.now() + 300;
    if (cancel) {setView(null); return;}
    setView({ids: value.ids, moving: null});
    onDrop(value.ids, value.id);
  }
  return {ids: view?.ids || ids, drag: view?.moving, start, hold, move, end: () => end(), cancel: () => end(true), reset, allowClick: () => !active.current && Date.now() > blocked.current};
}
