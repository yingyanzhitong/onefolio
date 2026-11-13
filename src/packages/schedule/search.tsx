import {useEffect, useRef, useState} from "react";
import {Button, Input, Text, View} from "@tarojs/components";
import {useDidShow} from "@tarojs/taro";
import {dataRevision, session} from "../../services/api";
import {go, scheduleList, type Schedule} from "./api";
import {statusLabel, timeLabel} from "./model";
import "./search.scss";

export default function ScheduleSearch(){
  const [query,setQuery]=useState(""),[items,setItems]=useState<Schedule[]>([]),[error,setError]=useState(""),[loading,setLoading]=useState(false),[searched,setSearched]=useState(false),[attempt,setAttempt]=useState(0),version=useRef(0),owner=useRef(session()?.token);
  const revision=useRef(dataRevision("schedules"));
  useDidShow(()=>{if(owner.current!==session()?.token||revision.current!==dataRevision("schedules")){owner.current=session()?.token;revision.current=dataRevision("schedules");setItems([]);setAttempt(value=>value+1);}});
  useEffect(()=>{
    const current=++version.current,token=session()?.token;setError("");setItems([]);setSearched(false);setLoading(!!query.trim());
    if(!query.trim())return;
    let active=true;const timer=setTimeout(()=>{
      void scheduleList("?keyword="+encodeURIComponent(query.trim())).then(result=>{if(active&&current===version.current&&token===session()?.token){setItems(result.items.slice().sort((a,b)=>a.startTime.localeCompare(b.startTime)));setSearched(true);}}).catch(reason=>{if(active&&token===session()?.token)setError(reason.message);}).finally(()=>{if(active)setLoading(false);});
    },200);
    return()=>{active=false;clearTimeout(timer);};
  },[query,attempt]);
  return <View className="schedule-search-page"><View className="search-input-wrap"><Input className="schedule-search" placeholder="搜索姓名、电话、公司或地点" value={query} focus onInput={event=>setQuery(event.detail.value)}/>{query&&<Button className="search-clear" onClick={()=>setQuery("")}>清空</Button>}</View>
    {loading?<View className="search-state">搜索中…</View>:error?<View className="search-state">{error}<Button onClick={()=>setAttempt(value=>value+1)}>重试</Button></View>:items.length?<View className="search-results">{items.map(row=><View className="search-result" key={row.id} role="button" onClick={()=>go(`detail?id=${encodeURIComponent(String(row.id))}`)}><View className="search-result-top"><Text>{row.isPending?"日期待定":row.startTime.slice(0,10)}　{timeLabel(row)}</Text><Text className="search-result-status">{statusLabel(row)}</Text></View><View className="search-result-place">{row.servicePlace||row.company||"地点待确认"}</View><View className="search-result-contact">{[row.company,row.customerName,row.phone].filter(Boolean).join(" · ")}</View></View>)}</View>:<View className="search-state">{searched?"没有找到相关档期":"输入关键词，查找你的档期"}</View>}
  </View>;
}
