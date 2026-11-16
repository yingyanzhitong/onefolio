import {useEffect,useRef,useState} from "react";
import {Button,Text,View} from "@tarojs/components";
import Taro,{useRouter} from "@tarojs/taro";
import {options,type Options} from "./api";
import "./booking.scss";
export default function BookingTime(){
  const {params}=useRouter(),current=new Date(),today=`${current.getFullYear()}-${String(current.getMonth()+1).padStart(2,'0')}-${String(current.getDate()).padStart(2,'0')}`;
  const [month,setMonth]=useState(params.arrival?.slice(0,7)||today.slice(0,7)),[data,setData]=useState<Options|null>(null),[day,setDay]=useState(params.arrival?.slice(0,10)||""),[time,setTime]=useState(params.arrival?.slice(11)||""),[error,setError]=useState(""),[attempt,setAttempt]=useState(0);
  const sequence=useRef(0);
  useEffect(()=>{let active=true;const version=++sequence.current;setData(null);setError("");void options(params.home||"",month).then(result=>{if(active&&version===sequence.current)setData(result);}).catch(reason=>{if(active)setError(reason.message);});return()=>{active=false;};},[month,attempt]);
  const selected=data?.days.find(item=>item.date===day),offset=new Date(month+'-01T00:00:00').getDay();
  function move(delta:number){const date=new Date(Number(month.slice(0,4)),Number(month.slice(5))-1+delta,1);setMonth(`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`);setDay("");setTime("");}
  function confirm(){
    if(!selected?.available)return void Taro.showToast({title:"请选择可预约日期",icon:"none"});
    if(data?.hasSessions&&!selected.sessions.includes(time))return void Taro.showToast({title:"请选择时间场次",icon:"none"});
    Taro.getCurrentInstance().page?.getOpenerEventChannel?.()?.emit('selected',{arrivalTime:day+(data?.hasSessions?' '+time:'')});void Taro.navigateBack();
  }
  return <View className="booking-calendar"><View className="booking-month"><Button aria-label="上个月" disabled={month<=today.slice(0,7)} onClick={()=>move(-1)}>‹</Button><Text>{month.slice(0,4)}年{Number(month.slice(5))}月</Text><Button aria-label="下个月" onClick={()=>move(1)}>›</Button></View>
    <View className="booking-week">{"日一二三四五六".split('').map(label=><Text key={label}>{label}</Text>)}</View>
    {error?<View className="booking-empty">{error}<Button onClick={()=>setAttempt(v=>v+1)}>重新加载</Button></View>:!data?<View className="booking-empty">加载中…</View>:<><View className="booking-days">{Array.from({length:offset},(_,index)=><View key={`empty${index}`}/>)}{data.days.map(item=><Button className={day===item.date?'selected':''} key={item.date} disabled={!item.available} onClick={()=>{setDay(item.date);setTime("");}}>{Number(item.date.slice(8))}</Button>)}</View>
    {selected&&data.hasSessions&&<View className="booking-sessions">{selected.sessions.length?selected.sessions.map(value=><Button key={value} className={time===value?'selected':''} onClick={()=>setTime(value)}>{value}</Button>):<Text>当日场次已约满</Text>}</View>}</>}
    <Button className="booking-submit" disabled={!selected?.available} onClick={confirm}>确定</Button>
  </View>;
}
