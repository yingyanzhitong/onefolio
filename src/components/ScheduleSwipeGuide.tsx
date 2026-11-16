import {useEffect, useRef, useState} from "react";
import {Button, View} from "@tarojs/components";
import Taro from "@tarojs/taro";

type Target = {id:string; offset:number};
type Rect = {id:string; left:number; top:number; width:number; height:number; bottom:number};
export default function ScheduleSwipeGuide({eligible, owner, onChange}: {eligible: boolean; owner: string; onChange:(target:Target)=>void}) {
  const [spot,setSpot]=useState<{key:string;rect:Rect;tipTop:number;tipLeft:number;above:boolean} | null>(null);
  const [visible,setVisible]=useState("");
  const timers=useRef<ReturnType<typeof setTimeout>[]>([]);
  const key=`yingji.schedule-swipe-guide.v2.${owner}`;
  function stop() {timers.current.forEach(clearTimeout);timers.current=[];}
  useEffect(()=>{
    let cancelled=false, attempts=0;
    setVisible("");onChange({id:"",offset:0});
    let seen=false;try {seen=Boolean(Taro.getStorageSync(key));} catch { /* 存储失败仍可学习。 */ }
    function measure() {
      if(cancelled)return;
      const query=Taro.createSelectorQuery();
      query.select(".agenda-scroll").boundingClientRect();query.selectAll(".agenda-swipe").boundingClientRect();
      query.exec(([scroll,rows]: [Rect,Rect[]])=>{
        if(cancelled)return;
        const row=scroll && rows?.find(item=>item.height>0 && item.top>=scroll.top && item.bottom<=scroll.bottom);
        if(!row){if(++attempts<3)timers.current.push(setTimeout(measure,120));return;}
        const height=Taro.getWindowInfo().windowHeight, above=row.bottom+188>height;
        setSpot({key,rect:row,above,tipTop:above?Math.max(12,row.top-174):row.bottom+16,tipLeft:row.left+Math.max(0,(row.width-260)/2)});
        const id=row.id.replace("agenda-swipe-","");
        onChange({id,offset:0});setVisible(key);
        timers.current.push(setTimeout(()=>onChange({id,offset:-144}),500),setTimeout(()=>onChange({id,offset:0}),2100));
      });
    }
    if(eligible && owner && !seen)void Taro.nextTick(measure);
    return()=>{cancelled=true;stop();onChange({id:"",offset:0});};
  },[eligible,key,onChange]);
  const open=eligible && Boolean(owner) && visible===key && spot?.key===key;
  function dismiss() {
    stop();setVisible("");
    if(spot)onChange({id:spot.rect.id.replace("agenda-swipe-",""),offset:0});
    timers.current.push(setTimeout(()=>onChange({id:"",offset:0}),550));
    try {Taro.setStorageSync(key,true);} catch { /* 本次仍可关闭，存储恢复后再记住。 */ }
  }
  return <View className={`sg-mask ${open ? "is-open" : ""}`} aria-hidden={!open} catchMove>
    <View className="sg-spot" style={spot ? {left:`${spot.rect.left}px`,top:`${spot.rect.top}px`,width:`${spot.rect.width}px`,height:`${spot.rect.height}px`} : undefined}/>
    <View className={`sg-tip ${spot?.above ? "is-above" : ""}`} role="dialog" aria-label="档期左滑操作提示" style={spot ? {left:`${spot.tipLeft}px`,top:`${spot.tipTop}px`} : undefined}>
      <View className="sg-title">向左滑动档期</View>
      <View className="sg-text">也可点击右侧 ⋮ 展开操作。</View>
      <Button className="sg-confirm" disabled={!open} onClick={dismiss}>我知道了</Button>
    </View>
  </View>;
}
