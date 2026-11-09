import {useEffect,useState} from "react";
import {Image,View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import {api} from "../../services/api";
import {profileFailure,useAccount} from "../../services/profile";
import "./create.scss";
import "./settings.scss";
const options=[['imageSavingAllowed','图片下载权限','开启后，访客将允许下载所有作品图片'],['showCreatedAt','显示创建时间','开启后，所有作品将显示创建时间'],['showViewCount','显示浏览量','开启后，所有作品将显示浏览量'],['shareHomeVisible','显示“查看更多”','开启后，单独分享的作品显示左上角小房子']] as const;
type Key=typeof options[number][0];
export default function WorkSettings(){
 const {account,error,retry}=useAccount(),[values,setValues]=useState<Record<Key,boolean>>({imageSavingAllowed:true,showCreatedAt:true,showViewCount:true,shareHomeVisible:true}),[busy,setBusy]=useState(false);
 useEffect(()=>{if(account)setValues({imageSavingAllowed:true,showCreatedAt:true,showViewCount:true,shareHomeVisible:true,...account.home.workDefaults});},[account?.version]);
 async function toggle(key:Key){if(busy)return;const before=values;setValues({...values,[key]:!values[key]});setBusy(true);try{await api('/v1/me/work-settings','PATCH',{[key]:!values[key]});retry();void Taro.showToast({title:values[key]?'已关闭':'已开启',icon:'none'});}catch(failure){setValues(before);profileFailure(failure);}finally{setBusy(false);}}
 if(!account)return <PageState error={error} retry={retry}/>;
 return <View className="work-editor work-general"><View className="border"/>{options.map(([key,title,label])=><View className="line-item has-border" key={key}><View className="line-item__left"><View className="title">{title}</View><View className="label">{label}</View></View><View className={`work-switch ${values[key]?'on':''}`} onClick={()=>void toggle(key)}><View/></View></View>)}<View className="line-item has-border" onClick={()=>void Taro.navigateTo({url:'/packages/watermark/index'})}><View className="line-item__left"><View className="title">作品水印设置</View><View className="label">开启水印后，将对所有作品图片生效</View></View><Image className="jump-icon" src="/static/common/jump-icon.png"/></View></View>;
}
