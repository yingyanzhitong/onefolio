import {useEffect, useRef, useState} from "react";
import type {CommonEvent, ITouchEvent} from "@tarojs/components";

export const scheduleActionWidth = 144;
const closed = {id:"", offset:0, dragging:false};

export function useScheduleSwipe(active: boolean, owner: string, filter: string) {
  const [swipe, setSwipe] = useState(closed);
  const current = useRef(closed), suppressUntil = useRef(0);
  const touch = useRef<{id:string; x:number; y:number; offset:number; axis:"" | "x" | "y"} | null>(null);
  function update(value: typeof closed) {current.current=value;setSwipe(value);}
  function close() {update(closed);}
  useEffect(() => {touch.current=null;close();}, [active, owner, filter]);
  function cancel() {touch.current=null;suppressUntil.current=Date.now()+350;close();}
  function start(id: string, event: CommonEvent) {
    const {touches}=event as ITouchEvent;
    if (touches.length !== 1) return cancel();
    const point = touches[0];
    const offset = current.current.id === id ? current.current.offset : 0;
    if (current.current.id !== id) {
      if(current.current.offset)suppressUntil.current=Date.now()+350;
      close();
    }
    touch.current={id,x:point.clientX,y:point.clientY,offset,axis:""};
  }
  function move(event: CommonEvent) {
    const gesture=touch.current;
    if (!gesture) return;
    const {touches}=event as ITouchEvent;
    if (touches.length !== 1) return cancel();
    const dx=touches[0].clientX-gesture.x, dy=touches[0].clientY-gesture.y;
    if (!gesture.axis && Math.max(Math.abs(dx),Math.abs(dy)) < 8) return;
    if (!gesture.axis) gesture.axis=Math.abs(dx)>Math.abs(dy)*1.2 ? "x" : "y";
    suppressUntil.current=Date.now()+350;
    if (gesture.axis === "y") return close();
    event.preventDefault();
    update({id:gesture.id,offset:Math.max(-scheduleActionWidth,Math.min(0,gesture.offset+dx)),dragging:true});
  }
  function end() {
    const gesture=touch.current;touch.current=null;
    if (gesture?.axis === "x") {
      suppressUntil.current=Date.now()+350;
      update(current.current.offset < -50 ? {id:gesture.id,offset:-scheduleActionWidth,dragging:false} : closed);
    }
  }
  function allowTap() {
    if (Date.now() < suppressUntil.current || current.current.offset !== 0) {close();return false;}
    return true;
  }
  function toggle(id: string) {
    update(current.current.id===id && current.current.offset ? closed : {id,offset:-scheduleActionWidth,dragging:false});
  }
  return {swipe,start,move,end,cancel,close,allowTap,toggle,scroll:() => {if(touch.current?.axis!=="x")close();}};
}
