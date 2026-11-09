import {useEffect, useRef, useState} from "react";
import {Image, ScrollView, View} from "@tarojs/components";
import Taro, {useRouter} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {MediaImage} from "../../components/home";
import {api} from "../../services/api";
import {profileFailure, useAccount} from "../../services/profile";
import type {Category} from "../../types/home";
import WorkHeader, {workHeaderMetrics} from "./WorkHeader";
import {readWorkCategories, changeWorkCategories} from "./category-draft";
import {workRecommendations} from "../../domain/work-recommendations";
import "./create.scss";
import "./categories.scss";

export default function WorkCategories() {
  const choosing = useRouter().params.origin === "1", {account, error, retry} = useAccount();
  const [editing, setEditing] = useState(false), [items, setItems] = useState<Category[]>([]), [selected, setSelected] = useState<string[]>(readWorkCategories()?.ids || []);
  const [drag, setDrag] = useState<{id:string; x:number; y:number} | null>(null), [saving, setSaving] = useState(false);
  const [recommendations,setRecommendations]=useState([...workRecommendations]),[showRecommendations,setShowRecommendations]=useState(!Taro.getStorageSync('yingji.workCategories.closeRecommendation'));
  const start = useRef({x:0,y:0}), moving = useRef<{id:string;x:number;y:number} | null>(null), busy=useRef(false), dragged=useRef(0);
  useEffect(() => {if (account) {setItems(account.home.categories); setSelected(previous => previous.filter(id => account.home.categories.some(item => item.id === id)));}}, [account?.version]);
  function back() {if (saving) return; if (editing) setEditing(false); else void Taro.navigateBack();}
  function choose(id:string) {
    if (!choosing) return;
    if (!selected.includes(id) && selected.length === 3) {void Taro.showToast({title:"最多选择3个分类",icon:"none"}); return;}
    setSelected(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous,id]);
  }
  async function addRecommendation(id:string) {
    if(busy.current)return;busy.current=true;setSaving(true);
    try{await api('/v1/me/categories','POST',{recommendationId:id});setRecommendations(previous=>previous.filter(item=>item.id!==id));retry();}
    catch(failure){profileFailure(failure);}finally{busy.current=false;setSaving(false);}
  }
  async function drop() {
    const current=moving.current; moving.current=null; setDrag(null); if(current)dragged.current=Date.now()+300;
    if (!current || busy.current) return;
    const from=items.findIndex(item=>item.id===current.id), to=Math.max(0,Math.min(items.length-1, Math.round((Math.floor(from/3)*119+current.y)/119)*3 + Math.max(0,Math.min(2,Math.round(((from%3)*119+current.x)/119)))));
    if (from===to) return;
    const ordered=[...items]; ordered.splice(to,0,ordered.splice(from,1)[0]); setItems(ordered); busy.current=true;setSaving(true);
    try {await api('/v1/me/categories/order','PATCH',{ids:ordered.map(item=>item.id)});void Taro.showToast({title:'排序成功',icon:'none'});retry();}
    catch (failure) {setItems(items);profileFailure(failure);} finally {busy.current=false;setSaving(false);}
  }
  if (!account) return <PageState error={error} retry={retry}/>;
  const height=workHeaderMetrics().height;
  return <View className="work-editor work-categories">
    <WorkHeader title={editing ? '编辑分类' : choosing ? '选择分类' : '作品分类'} onBack={back}/>
    <ScrollView className="scroll-view" scrollY={!drag}>
      <View className="p-worksort" style={{paddingTop:`${height}px`}}>
        {editing ? items.length ? <><View className="sort-txt">单击编辑分类或长按拖动排序</View><View className="drag-container" style={{width:'347px',height:`${Math.ceil(items.length/3)*119-10}px`}}>
          {items.map((item,index)=><View key={item.id} className={`drag-item ${drag?.id===item.id?'dragging':''}`} style={{width:'109px',height:'109px',transform:`translate(${index%3*119+(drag?.id===item.id?drag.x:0)}px,${Math.floor(index/3)*119+(drag?.id===item.id?drag.y:0)}px)`}}
            onTouchStart={event=>{const touch=(event as unknown as {touches:Array<{clientX:number;clientY:number}>}).touches[0];if(touch)start.current={x:touch.clientX,y:touch.clientY};}}
            onLongPress={()=>{if(saving)return;dragged.current=Infinity;moving.current={id:item.id,x:0,y:0};setDrag(moving.current);void Taro.vibrateShort({type:'light'});}}
            onTouchMove={event=>{if(moving.current?.id!==item.id)return;const touch=(event as unknown as {touches:Array<{clientX:number;clientY:number}>}).touches[0];if(touch){moving.current={id:item.id,x:touch.clientX-start.current.x,y:touch.clientY-start.current.y};setDrag(moving.current);}}}
            onTouchEnd={()=>void drop()} onTouchCancel={()=>{moving.current=null;setDrag(null);dragged.current=Date.now()+300;}}
            onClick={()=>{if(Date.now()<dragged.current)return;if(!moving.current&&!saving)void Taro.navigateTo({url:`/packages/works/category-edit?id=${encodeURIComponent(item.id)}`});}}>
            {item.cover&&<MediaImage className="drag-item-img" src={item.cover} mode="aspectFill"/>}<View className="name">{item.name}</View><Image className="corner-icon" src="/packages/works/static/edit-icon.png"/>
          </View>)}
        </View></> : <View className="p-workdetail__empty"><Image className="empty-icon" src="/packages/works/static/work-empty.png"/><View className="empty-txt">暂无分类</View><View className="create-btn" onClick={()=>void Taro.navigateTo({url:'/packages/works/category-edit'})}>新建分类</View></View> : <><View className="render-list">
          {items.map(item=><View key={item.id} className={`render-item ${selected.includes(item.id)?'selected':''}`} onClick={()=>choose(item.id)} onLongPress={()=>setEditing(true)}><View className="name">{item.name}</View></View>)}
          <View className="render-item create" onClick={()=>void Taro.navigateTo({url:'/packages/works/category-edit'})}>+</View>
        </View>{showRecommendations&&recommendations.length>0&&<View className="recom-section"><View className="recom-header"><View className="title">推荐分类</View><View className="close" onClick={()=>{setShowRecommendations(false);Taro.setStorageSync('yingji.workCategories.closeRecommendation',true);}}>关闭推荐</View></View><View className="recom-list">{recommendations.map(item=><View className="recom-item" key={item.id} onClick={()=>void addRecommendation(item.id)}>{item.name}+</View>)}</View></View>}</>}
      </View>
      {!editing&&<View className="btn-wrap">{choosing?<><View className="global-btn edit-btn white-btn" onClick={()=>setEditing(true)}>编辑分类</View><View className="global-btn edit-btn" onClick={()=>{changeWorkCategories(selected);void Taro.navigateBack();}}>确认</View></>:<View className="global-btn" onClick={()=>setEditing(true)}>编辑</View>}</View>}
    </ScrollView>
  </View>;
}
