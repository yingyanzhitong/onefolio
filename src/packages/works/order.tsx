import {useEffect,useRef,useState} from "react";
import {Image,View} from "@tarojs/components";
import Taro,{useRouter,useDidShow} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {MediaImage} from "../../components/home";
import {api} from "../../services/api";
import {profileFailure,useAccount} from "../../services/profile";
import {orderedWorks} from "../../domain/work-order";
import {workHeaderMetrics} from "./WorkHeader";
import {useWorkOrderDrag} from "./useWorkOrderDrag";
import WorkPopup from "./WorkPopup";
import "./order.scss";
export default function WorkOrder(){
  const {account,error,retry}=useAccount(),[category,setCategory]=useState(useRouter().params.category||""),[popup,setPopup]=useState(false),[busy,setBusy]=useState(false),[visible,setVisible]=useState(40);
  // 按原版每40件展开；离线基准使用异步响应，避免零延迟引起额外预取。
  const all=orderedWorks(account?.home.works.filter(item=>!category||(item.categoryIds||[item.categoryId]).includes(category))||[],category),items=all.slice(0,visible);
  const width=Taro.getWindowInfo().windowWidth/4,height=Math.floor(180*Taro.getWindowInfo().windowWidth/750);
  const drag=useWorkOrderDrag(items.map(item=>item.id),width,height,(ids,id)=>{
    const included=new Set(ids);setBusy(true);
    void api('/v1/me/works/order','PATCH',{ids:[...ids,...all.filter(item=>!included.has(item.id)).map(item=>item.id)],categoryId:category,draggedId:id}).then(()=>{retry();void Taro.showToast({title:'排序成功',icon:'none'});}).catch(failure=>{drag.reset();profileFailure(failure);}).finally(()=>setBusy(false));
  },busy);
  useDidShow(()=>{setVisible(40);drag.reset();void Taro.pageScrollTo({scrollTop:0,duration:0});});
  const pageInstance=useRef(Taro.getCurrentInstance().page);
  const pagination=useRef({total:all.length,dragging:Boolean(drag.drag)});
  pagination.current={total:all.length,dragging:Boolean(drag.drag)};
  useEffect(()=>{
    if(!account)return;
    let disposed=false,observer:Taro.IntersectionObserver|undefined;
    Taro.nextTick(()=>{
      if(disposed)return;
      observer=Taro.createIntersectionObserver(pageInstance.current!);
      observer.relativeToViewport({bottom:50}).observe('#indicator',entry=>{
        const state=pagination.current;
        if(entry.intersectionRatio&&!state.dragging)setVisible(count=>count>=state.total?count:Math.min(state.total,count+40));
      });
    });
    return()=>{disposed=true;observer?.disconnect();};
  },[account?.home.id,category]);
  const displayed=drag.ids.flatMap(id=>{const item=items.find(item=>item.id===id);return item?[item]:[];});
  async function pin(id:string){if(busy||!drag.allowClick())return;const item=items.find(value=>value.id===id)!;try{const selection=await Taro.showActionSheet({itemList:[item.pinned?'取消置顶':'置顶']});if(selection.tapIndex!==0)return;setBusy(true);await api('/v1/me/works/'+encodeURIComponent(id),'PATCH',{pinned:!item.pinned});retry();}catch(failure){if(!/cancel/.test((failure as {errMsg?:string}).errMsg||''))profileFailure(failure);}finally{setBusy(false);}}
  if(!account)return <PageState error={error} retry={retry}/>;
  const {status,height:header}=workHeaderMetrics();
  return <View className="work-sort-page"><View className="m-header" style={{paddingTop:`${2*status}rpx`,height:`${90+2*status}rpx`}}><Image className="back-icon" src="/static/common/back-icon.png" onClick={()=>void Taro.navigateBack()}/><View className="classify-name" onClick={()=>setPopup(true)}>{account.home.categories.find(item=>item.id===category)?.name||'全部'}<Image className="down-icon" src="/packages/works/static/order-down.png"/></View></View><View style={{height:`${header}px`}}/>
    <View className="sort-tip">长按拖动排序，点击置顶或取消；顶部可切换分类排序。</View>
    {items.length?<drag-scroll dragging={Boolean(drag.drag)}><View className={`work-sort-grid ${drag.drag?"is-dragging":""}`} style={{height:`${Math.ceil(items.length/4)*180}rpx`}}>{displayed.map((item,index)=><View className={`drag-item-wrap ${drag.drag?.id===item.id?'dragging':''}`} key={item.id} style={{width:`${width}px`,height:"180rpx",transform:`translate3d(${drag.drag?.id===item.id?drag.drag.x:index%4*width}px,${drag.drag?.id===item.id?drag.drag.y:Math.floor(index/4)*height}px,0)`}} onTouchStart={event=>drag.start(event)} onLongPress={()=>drag.hold(item.id)} onTouchMove={event=>drag.move(event)} onTouchEnd={drag.end} onTouchCancel={drag.cancel} onClick={()=>void pin(item.id)}><View className="tui-image__item">{item.pinned&&<Image className="top-tag" src="/packages/works/static/top-txt.png"/>}<View className="top-tag-text"><View className="top-tag-text-inner">{item.name}</View></View><MediaImage className="work-img" src={item.cover||'/static/reference/default-work-cover.jpg'} mode="aspectFill"/></View></View>)}</View></drag-scroll>:<View className="p-workdetail__empty"><Image className="empty-icon" src="/packages/works/static/work-empty.png"/><View className="empty-txt">暂无相关作品</View><View className="create-btn" onClick={()=>void Taro.navigateTo({url:'/packages/works/create'+(category?'?category='+encodeURIComponent(category):'')})}>新建作品</View></View>}
    
    <View id="indicator" className={`m-waterfall-indicator ${items.length>=all.length?"load-done":""}`}/>
    {popup&&<WorkPopup onClose={()=>setPopup(false)}><View className="popup-wrap classify-wrap"><View className="title">分类</View><View className="sort-actions"><View className="action-item">选择分类</View></View><View className="classify-content">{[{id:'',name:'全部'},...account.home.categories].map(item=><View key={item.id} className={`classify-item ${category===item.id?'active':''}`} onClick={()=>{drag.reset();setVisible(40);setCategory(item.id);setPopup(false);}}>{item.name}</View>)}</View></View></WorkPopup>}
  </View>;
}
