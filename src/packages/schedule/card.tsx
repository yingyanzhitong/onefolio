import {useEffect, useRef, useState} from "react";
import {Button, Canvas, Checkbox, Input, Picker, Switch, Text, Textarea, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import {session} from "../../services/api";
import {failure, notice, scheduleList, today, useScheduleData} from "./api";
import {cardNoteLines, cardRows, drawScheduleCard, type CardOptions} from "./card-poster";
import {statusLabel, timeLabel} from "./model";
import "./card.scss";

export default function ScheduleCard(){
  const {value,error,reload}=useScheduleData(scheduleList),[month,setMonth]=useState(today().slice(0,7)),[title,setTitle]=useState("我的档期"),[content,setContent]=useState(""),[options,setOptions]=useState<CardOptions>({location:false,contact:false,price:false}),[excluded,setExcluded]=useState<string[]>([]),[working,setWorking]=useState(false),[height,setHeight]=useState(800);
  const busy=useRef(false),mounted=useRef(true),token=useRef(session()?.token);
  useEffect(()=>()=>{mounted.current=false;},[]);
  const items=(value?.items||[]).filter(row=>!row.isPending&&row.startTime.slice(0,10)>=today()&&row.startTime.startsWith(month)).sort((a,b)=>a.startTime.localeCompare(b.startTime));
  const selected=items.filter(row=>!excluded.includes(String(row.id)));
  async function generate(){
    if(busy.current)return;if(!selected.length)return notice("请至少选择一条未来档期");if(selected.length>80)return notice("每张档期卡最多80条，请减少所选档期");
    if(token.current!==session()?.token)return notice("登录状态已变化，请重新打开");
    busy.current=true;setWorking(true);
    try{
      const lines=cardRows(selected,options),h=240+lines.reduce((sum,row)=>sum+row.length*36+30,0)+cardNoteLines(content).length*32;
      setHeight(h);await new Promise(resolve=>Taro.nextTick(resolve));
      const path=await drawScheduleCard(title||"我的档期",month,lines,content,h);
      if(!mounted.current||token.current!==session()?.token)return;
      await Taro.showShareImageMenu({path});
    }catch(reason){if(!/cancel/i.test(String((reason as {errMsg?:string}).errMsg||"")))failure(reason);}finally{busy.current=false;if(mounted.current)setWorking(false);}
  }
  if(!value)return <PageState error={error} retry={()=>void reload()}/>;
  return <View className="schedule-card-page">
    <View className="card-controls"><View className="card-heading">制作档期卡</View><View className="card-control"><Text>月份</Text><Picker mode="date" fields="month" value={month} onChange={event=>{setMonth(event.detail.value.slice(0,7));setExcluded([]);}}><View className="card-picker">{month}　更换</View></Picker></View>
      <View className="card-control"><Text>标题</Text><Input maxlength={24} value={title} placeholder="我的档期" onInput={event=>setTitle(event.detail.value)}/></View>
      {([{key:"location",label:"展示公司与地点"},{key:"contact",label:"展示联系人与电话"},{key:"price",label:"展示订单金额"}] as const).map(item=><View className="card-control" key={item.key}><Text>{item.label}</Text><Switch checked={options[item.key]} color="#3c72e2" onChange={event=>setOptions(current=>({...current,[item.key]:event.detail.value}))}/></View>)}
      <Textarea className="card-textarea" value={content} maxlength={80} placeholder="附上一句话（可选，最多80字）" onInput={event=>setContent(event.detail.value)}/>
      <View className="card-hint">仅包含未来档期。勾选需要展示的记录，生成后可预览、保存或分享图片。</View>
    </View>
    <View className="card-preview"><View className="card-preview-title">{title||"我的档期"}</View><View className="card-preview-month">{month} · {selected.length}条档期</View>
      {!items.length&&<View className="card-empty">本月暂无未来档期，请更换月份</View>}
      {items.map(row=><View className={`card-preview-row ${excluded.includes(String(row.id))?"excluded":""}`} key={row.id} onClick={()=>setExcluded(current=>current.includes(String(row.id))?current.filter(id=>id!==String(row.id)):[...current,String(row.id)])}>
        <Checkbox value={String(row.id)} checked={!excluded.includes(String(row.id))} color="#3c72e2"/><View className="card-preview-content"><View>{row.startTime.slice(5,10)}　{timeLabel(row)}{row.status!=="blocked"&&<Text className="card-preview-status">{statusLabel(row)}</Text>}</View>{options.location&&<View>{[row.company,row.servicePlace].filter(Boolean).join(" · ")}</View>}{options.contact&&<View>{[row.customerName,row.phone].filter(Boolean).join(" · ")}</View>}{options.price&&row.status!=="blocked"&&<View>¥{row.amount}</View>}</View>
      </View>)}{content&&<View className="card-preview-note">{content}</View>}
    </View>
    <View className="card-footer"><Button className="card-generate" loading={working} disabled={working||!selected.length} onClick={()=>void generate()}>生成档期卡</Button></View>
    <Canvas canvasId="scheduleCardCanvas" id="scheduleCardCanvas" className="card-canvas" style={{width:"750PX",height:`${height}PX`}}/>
  </View>;
}
