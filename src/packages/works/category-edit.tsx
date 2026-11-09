import {useEffect, useRef, useState} from "react";
import {View} from "@tarojs/components";
import Taro, {useRouter} from "@tarojs/taro";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import PageState from "../../components/PageState";
import {MediaImage} from "../../components/home";
import {api, uploadMedia} from "../../services/api";
import {chooseProfileImage, profileFailure, useAccount} from "../../services/profile";
import "./category-edit.scss";

export default function CategoryEditor() {
  const {params}=useRouter(), {account,error,retry}=useAccount();
  const [name,setName]=useState(''), [cover,setCover]=useState(''), [coverMediaId,setCoverMediaId]=useState<string>(), [busy,setBusy]=useState(false);
  const initialized=useRef(''), pending=useRef(false);
  useEffect(()=>{if(!account||initialized.current===account.home.id)return;initialized.current=account.home.id;const item=account.home.categories.find(value=>value.id===params.id);setName(item?.name||'');setCover(item?.cover||'');void Taro.setNavigationBarTitle({title:params.id?'编辑分类':'新建分类'});},[account?.home.id]);
  async function choose() {
    if(pending.current)return;pending.current=true;setBusy(true);
    try{const image=await chooseProfileImage();const uploaded=await uploadMedia(image,`category-${Date.now()}-${Math.random().toString(36).slice(2)}`);setCover(uploaded.url);setCoverMediaId(uploaded.id);}catch(failure){profileFailure(failure);}finally{pending.current=false;setBusy(false);}
  }
  async function save(remove=false) {
    if(pending.current)return;
    if(!remove&&!name.trim()){void Taro.showToast({title:'请输入分类名称',icon:'none'});return;}
    if(remove&&!(await Taro.showModal({title:'删除分类',content:'作品将保留，并移除此分类归属。是否继续？'})).confirm)return;
    pending.current=true;setBusy(true);
    try{await api(`/v1/me/categories${params.id?`/${encodeURIComponent(params.id)}`:''}`,remove?'DELETE':params.id?'PATCH':'POST',remove?undefined:{name:name.trim(),...(coverMediaId?{coverMediaId}:{})});void Taro.showToast({title:remove?'删除成功':'保存成功',icon:'none'});await Taro.navigateBack();}catch(failure){profileFailure(failure);}finally{pending.current=false;setBusy(false);}
  }
  if(!account)return <PageState error={error} retry={retry}/>;
  if(params.id&&!account.home.categories.some(item=>item.id===params.id))return <PageState error="分类不存在或已删除" retry={retry}/>;
  return <View className="work-category-editor p-newcreate">
    <OriginalFieldRow title="分类名称" className="category-name" required bordered align="right" value={name} maxLength={12} placeholder="请输入" hideArrow onInput={setName}/>
    <OriginalFieldRow title="封面" hideInput onClick={()=>void choose()}>{cover&&<MediaImage className="cover-img" src={cover} mode="aspectFill"/>}</OriginalFieldRow>
    <View className="btns-wrap">{params.id&&<View className="del-btn" onClick={()=>void save(true)}>删除</View>}<View className="global-btn" onClick={()=>void save()}>{busy?'处理中...':'保存'}</View></View>
  </View>;
}
