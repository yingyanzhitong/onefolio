import {useEffect, useRef, useState} from "react";
import {Button, Image, Input, Text, View} from "@tarojs/components";
import Taro, {usePullDownRefresh, useReachBottom, useRouter} from "@tarojs/taro";
import {api, session} from "../../services/api";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {failure, phoneFailure} from "../schedule/api";
import {publicRoot, type Booking} from "./api";
import "./booking.scss";
interface Page {items:Booking[];total:number;hasNext:boolean;contactPhone?:string;}
const labels=["待确认","已确认","已拒绝","已取消"];
export default function BookingList({manager=false}:{manager?:boolean}) {
  const {params}=useRouter(),home=params.home||"";
  const [status,setStatus]=useState(0),[keyword,setKeyword]=useState(""),[search,setSearch]=useState("");
  const [rows,setRows]=useState<Booking[]>([]),[ready,setReady]=useState(false),[error,setError]=useState(""),[more,setMore]=useState(false),[busy,setBusy]=useState("");
  const page=useRef(1),sequence=useRef(0),owner=useRef(session()?.token),loading=useRef(false),mutation=useRef(false),phone=useRef("");
  const endpoint=manager?"/v1/me/bookings":publicRoot(home)+"/bookings";
  async function load(append=false) {
    if(append&&loading.current)return;
    const version=++sequence.current,token=session()?.token;
    if(!token){setReady(true);setRows([]);return;}
    if(owner.current!==token){owner.current=token;setRows([]);setReady(false);}
    loading.current=true;setError("");
    try {
      const next=append?page.current+1:1;
      const result=await api<Page>(endpoint+`?status=${status}&page=${next}&keyword=${encodeURIComponent(search)}`);
      if(version!==sequence.current||token!==session()?.token)return;
      setRows(current=>append?[...current,...result.items]:result.items);setMore(result.hasNext);phone.current=result.contactPhone||"";page.current=next;setReady(true);
    }catch(reason){if(version===sequence.current)setError((reason as Error).message);}
    finally{if(version===sequence.current)loading.current=false;}
  }
  useRefreshOnShow(["bookings","schedules"],()=>load(),true,`${status}:${search}:${home}`);
  useEffect(()=>()=>{sequence.current++;},[]);
  usePullDownRefresh(()=>{void load().finally(()=>Taro.stopPullDownRefresh());});
  useReachBottom(()=>{if(more)void load(true);});
  const edit=(row:Booking)=>void Taro.navigateTo({url:row.scheduleId?`/packages/schedule/detail?id=${encodeURIComponent(row.scheduleId)}`:`/packages/schedule/edit?appointId=${encodeURIComponent(row.id)}`}).catch(failure);
  async function update(row:Booking,next:number) {
    if(mutation.current)return;mutation.current=true;setBusy(row.id);
    const token=session()?.token;
    try {
      if(next===2||next===3){const result=await Taro.showModal({title:next===2?"拒绝前建议联系客户说明情况，是否确认拒绝？":"是否确认取消预约？",confirmText:next===2?"确认拒绝":"确认取消",cancelText:"考虑一下"});if(!result.confirm)return;}
      await api(endpoint+"/"+encodeURIComponent(row.id),"PATCH",{status:next});
      if(token!==session()?.token)return;
      await load();
      if(manager&&next===1){const result=await Taro.showModal({title:"已确认，是否创建档期计划？",confirmText:"创建档期",cancelText:"再等等"});if(result.confirm&&token===session()?.token)edit(row);}
      else void Taro.showToast({title:next===2?"已拒绝":"已取消",icon:"none"});
    }catch(reason){failure(reason);}finally{mutation.current=false;setBusy("");}
  }
  const menu=Taro.getMenuButtonBoundingClientRect();
  return <View className="booking-list">
    <View className="booking-sticky"><View className="booking-header" style={{paddingTop:`${menu.top}px`,height:`${menu.height}px`,paddingRight:`${menu.width+24}px`}}>
      <Button className="booking-back" aria-label="返回" onClick={()=>void Taro.navigateBack().catch(()=>Taro.redirectTo({url:"/pages/home/index"}))}><Image src="/static/common/back-icon.png"/></Button>
      {manager?<View className="booking-search"><Image src="/static/common/search-icon.png"/><Input value={keyword} placeholder="搜索客户名称、电话" confirmType="search" maxlength={100} onInput={event=>{setKeyword(event.detail.value);if(!event.detail.value)setSearch("");}} onConfirm={()=>setSearch(keyword.trim())}/></View>:<Text className="booking-header-title">我的预约</Text>}
    </View><View className="booking-tabs">{labels.map((label,index)=><Button key={label} className={status===index?"active":""} onClick={()=>{if(index!==status){setStatus(index);setRows([]);setReady(false);}}}>{!manager&&index===1?"预约成功":label}</Button>)}</View></View>
    {!session()?<View className="booking-empty"><Text>登录后查看预约</Text><Button onClick={()=>void Taro.navigateTo({url:"/packages/visitor/login"})}>微信登录</Button></View>:error?<View className="booking-empty"><Text>{error}</Text><Button onClick={()=>void load()}>重新加载</Button></View>:(!ready||owner.current!==session()?.token)?<View className="booking-empty">加载中…</View>:!rows.length?<View className="booking-empty"><Image src="/static/show/empty-icon.png"/><Text>暂无预约单</Text></View>:<View className="booking-cards">{rows.map(row=><View className="booking-card" key={row.id}>
      <View className="booking-card-header"><Text>{manager?`id：${row.id.slice(-8)}`:row.createTime.replace('T',' ').slice(0,16)}</Text><Text>{manager?row.createTime.replace('T',' ').slice(0,16):row.status===1?"预约成功":labels[row.status]}</Text></View>
      {manager&&<View className="booking-person"><Text>{row.visitorName}</Text><Button onClick={()=>void Taro.makePhoneCall({phoneNumber:row.visitorPhone}).catch(phoneFailure)}>{row.visitorPhone}<Text>联系</Text></Button></View>}
      {row.servicePackageName&&<View className="booking-info"><Text>预约服务：</Text><Text>{row.servicePackageName}</Text></View>}
      {!manager&&<><View className="booking-info"><Text>您的称呼：</Text><Text>{row.visitorName}</Text></View><View className="booking-info"><Text>联系电话：</Text><Text>{row.visitorPhone}</Text></View></>}
      <View className="booking-info"><Text>预约时间：</Text><Text>{row.arrivalTime||"待定"}</Text></View>
      {row.remarks&&<View className="booking-info"><Text>预约备注：</Text><Text>{row.remarks}</Text></View>}
      <View className="booking-card-footer">{manager&&<Text className={row.status>1?"closed":""}>{labels[row.status]}</Text>}<View className="booking-buttons">
        {row.status===0&&<Button disabled={!!busy} onClick={()=>void update(row,manager?2:3)}>{manager?"拒绝":"取消预约"}</Button>}
        {manager&&row.status===0&&<Button className="primary" disabled={!!busy} loading={busy===row.id} onClick={()=>void update(row,1)}>确认</Button>}
        {manager&&row.status===1&&<Button className={row.scheduleId?"":"primary"} onClick={()=>edit(row)}>{row.scheduleId?"查看档期":"创建档期"}</Button>}
        {!manager&&row.status<2&&<Button className="primary" onClick={()=>phone.current?void Taro.makePhoneCall({phoneNumber:phone.current.split(',')[0]}).catch(phoneFailure):void Taro.showToast({title:"工作室未提供联系电话",icon:"none"})}>联系客服</Button>}
      </View></View>
    </View>)}{more&&<Button className="booking-more" onClick={()=>void load(true)}>加载更多</Button>}</View>}
  </View>;
}
