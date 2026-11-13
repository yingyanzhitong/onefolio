import {useRef,useState} from "react";
import {Button, Image, Input, Picker, Text, Textarea, View} from "@tarojs/components";
import Taro,{useRouter} from "@tarojs/taro";
import {api,session} from "../../services/api";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {failure} from "../schedule/api";
import {options,publicRoot,type Options} from "./api";
import "./booking.scss";
export default function CreateBooking(){
  const {params}=useRouter(),home=params.home||"";
  const [data,setData]=useState<Options|null>(null),[error,setError]=useState(""),[loginRequired,setLoginRequired]=useState(false),[name,setName]=useState(""),[phone,setPhone]=useState(""),[service,setService]=useState(params.service||""),[arrival,setArrival]=useState(""),[remarks,setRemarks]=useState(""),[success,setSuccess]=useState(false),[saving,setSaving]=useState(false);
  const busy=useRef(false),key=useRef(`booking-${Date.now()}-${Math.random().toString(36).slice(2)}`),token=useRef(session()?.token);
  async function load(){try{setData(await options(home));setError("");setLoginRequired(false);}catch(reason){setError((reason as Error).message);setLoginRequired((reason as {errorCode?:string}).errorCode==="VISITOR_LOGIN_REQUIRED");}}
  useRefreshOnShow(["bookings"],()=>{if(token.current!==session()?.token){token.current=session()?.token;key.current=`booking-${Date.now()}-${Math.random().toString(36).slice(2)}`;}return load();},true,home);
  async function submit(){
    if(busy.current)return;
    if(!session()){await Taro.navigateTo({url:"/packages/visitor/login"});return;}
    if(!name.trim())return void Taro.showToast({title:"请输入您的称呼",icon:"none"});
    if(!/^\d{6,20}$/.test(phone))return void Taro.showToast({title:"请填写正确的联系电话",icon:"none"});
    if(!arrival)return void Taro.showToast({title:"请选择预约时间",icon:"none"});
    busy.current=true;setSaving(true);const owner=session()?.token;
    try{await api(publicRoot(home)+"/bookings","POST",{visitorName:name.trim(),visitorPhone:phone,servicePackageId:service,arrivalTime:arrival,remarks,requestKey:key.current});if(owner===session()?.token){setSuccess(true);void Taro.setNavigationBarTitle({title:"预约成功"});}}
    catch(reason){failure(reason);}finally{busy.current=false;setSaving(false);}
  }
  function chooseTime(){void Taro.navigateTo({url:`/packages/booking/time?home=${encodeURIComponent(home)}&arrival=${encodeURIComponent(arrival)}`,events:{selected:(value:{arrivalTime:string})=>{setArrival(value.arrivalTime);}}}).catch(failure);}
  if(success)return <View className="booking-success"><Image src="/packages/booking/static/success-icon.png"/><View className="booking-success-title">预约成功</View><View className="booking-success-desc">您已成功提交预约，工作室将通过预留信息与您联系，请耐心等待。</View><Button onClick={()=>void Taro.redirectTo({url:`/packages/booking/my?home=${encodeURIComponent(home)}`})}>查看我的预约</Button></View>;
  if(error||!data)return <View className="booking-empty">{error||"加载中…"}{error&&(loginRequired?<Button onClick={()=>void Taro.navigateTo({url:"/packages/visitor/login"})}>微信授权登录</Button>:<Button onClick={()=>void load()}>重新加载</Button>)}</View>;
  const selected=data.services.find(item=>item.id===service);
  return <View className="booking-form"><View className="booking-form-body">
    <View className="booking-field-label">您的称呼</View><Input value={name} maxlength={15} placeholder="请填写您的称呼" onInput={event=>setName(event.detail.value)}/>
    <View className="booking-field-label">联系电话</View><Input type="number" value={phone} maxlength={20} placeholder="请填写联系电话" onInput={event=>setPhone(event.detail.value.replace(/\D/g,""))}/>
    <View className="booking-field-label">预约服务</View><Picker range={["不选择",...data.services.map(item=>item.name+(item.amount?`（￥${item.amount}）`:""))]} value={Math.max(0,data.services.findIndex(item=>item.id===service)+1)} onChange={event=>setService(data.services[Number(event.detail.value)-1]?.id||"")}><View className="booking-picker"><Text className={selected?"":"placeholder"}>{selected?.name||"请选择预约项目（选填）"}</Text><Image src="/static/common/jump-icon.png"/></View></Picker>
    <View className="booking-field-label">预约时间</View><Button className="booking-picker" onClick={chooseTime}><Text className={arrival?"":"placeholder"}>{arrival||"请选择预约时间"}</Text><Image src="/static/common/jump-icon.png"/></Button>
    <View className="booking-field-label">预约备注</View><Textarea value={remarks} maxlength={200} placeholder="其他备注信息（选填）" onInput={event=>setRemarks(event.detail.value)} adjustPosition/>
    </View><Button className="booking-submit" disabled={saving} loading={saving} onClick={()=>void submit()}>{session()?"立即预约":"登录后预约"}</Button></View>;
}
