import {useEffect, useState} from "react";
import {Button, Image, Input, ScrollView, View} from "@tarojs/components";
import Taro, {usePullDownRefresh, useShareAppMessage} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {MediaImage} from "../../components/home";
import {api} from "../../services/api";
import {profileFailure, useAccount} from "../../services/profile";
import type {Work} from "../../types/home";
import WorkHeader, {workHeaderMetrics} from "./WorkHeader";
import {orderedWorks, recentlyUpdatedWorks} from "../../domain/work-order";
import {APP_NAME} from "../../config/brand";
import WorkPopup from "./WorkPopup";
import "./manage.scss";

export default function WorkManagement() {
  const {account, error, retry} = useAccount();
  const [category, setCategory] = useState(""), [child,setChild]=useState(""), [sort, setSort] = useState(0), [attribute, setAttribute] = useState(0), [menu, setMenu] = useState("");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false), [popup,setPopup] = useState<"sort"|"attribute"|null>(null),[sharing,setSharing]=useState(false);
  const [guideStep,setGuideStep]=useState(()=>Taro.getStorageSync('yingji.workManagement.guide.complete')?0:1);
  useEffect(() => {if (account && category && !account.home.categories.some(item => item.id === category)) setCategory("");}, [account?.version]);
  useEffect(()=>{if(account&&child&&!account.home.categories.find(item=>item.id===category)?.children?.some(item=>item.id===child))setChild("");},[account?.version,category]);
  usePullDownRefresh(() => {retry(); void Taro.stopPullDownRefresh();});
  useShareAppMessage(event => {
    if (!account?.published) return {title:APP_NAME,path:"/pages/home/index"};
    if ((event.target as {dataset?: {kind?: string}})?.dataset?.kind === "list") return {title: account.home.name || "作品", imageUrl: account.home.covers[0], path: `/pages/works/index?home=${encodeURIComponent(account.home.id)}&category=${encodeURIComponent(category)}&isShare=1`};
    const work = account.home.works.find(item => item.id === (event.target as {dataset?: {id?: string}})?.dataset?.id);
    return work && work.published !== false ? {title:work.name,imageUrl:work.accessPasswordEnabled?undefined:work.cover,path:`/packages/works/detail?home=${encodeURIComponent(account.home.id)}&id=${encodeURIComponent(work.id)}&isShare=1`} : {title:account.home.name,path:`/pages/portfolio/index?home=${encodeURIComponent(account.home.id)}&isShare=1`};
  });
  async function prepareShare(work?:Work) {
    if (sharing) return;
    if (work?.published === false) {await Taro.showModal({title:"作品未公开",content:"请先在作品设置中开启公开后再分享",showCancel:false});return;}
    if (account?.published) return;
    setSharing(true);
    try {if((await Taro.showModal({title:"公开主页",content:"主页尚未公开，是否公开后分享？"})).confirm){await api("/v1/me/home","PATCH",{published:true});retry();void Taro.showToast({title:"已公开，请再次点击分享",icon:"none"});}}
    catch(failure){profileFailure(failure);}finally{setSharing(false);}
  }
  async function settings() {
    try {const {tapIndex}=await Taro.showActionSheet({itemList:["作品排序","展示布局","通用设置"]});await Taro.navigateTo({url:[`/packages/works/order${category?'?category='+encodeURIComponent(category):''}`,"/pages/work-display/index","/packages/works/settings"][tapIndex]});}catch{}
  }
  async function change(work: Work, operation: "pin" | "delete") {
    setMenu("");
    if (operation === "delete" && !(await Taro.showModal({title: "删除作品", content: "删除后，作品将无法恢复，是否确认删除？", showCancel: true, cancelText: "取消", confirmText: "确定"})).confirm) return;
    try {await api(`/v1/me/works/${encodeURIComponent(work.id)}`, operation === "delete" ? "DELETE" : "PATCH", operation === "pin" ? {pinned: !work.pinned} : undefined); if (operation === "pin") void Taro.showToast({title: work.pinned ? "已取消置顶" : "已置顶", icon: "none"}); retry();}
    catch (failure) {profileFailure(failure);}
  }
  function advanceGuide() {
    if(guideStep===3){try{Taro.setStorageSync('yingji.workManagement.guide.complete',true);}catch{}}
    setGuideStep(guideStep===3?0:guideStep+1);
  }
  if (!account) return <PageState error={error} retry={retry} />;
  const {status, menu: capsule} = workHeaderMetrics(), unit = Taro.getWindowInfo().windowWidth / 750;
  const categoryTop = Math.floor((2 * status + 80) * unit), toolbarTop = Math.floor((2 * status + 175) * unit);
  const children=account.home.categories.find(item=>item.id===category)?.children||[],selected=child||category;
  const filtered = orderedWorks(account.home.works,selected).filter(work => (!selected || work.categoryId === selected || work.categoryIds?.includes(selected)) && (!query || work.name.includes(query)) && (!attribute || (attribute === 1 ? work.published !== false : work.published === false)));
  const items = sort === 1 ? recentlyUpdatedWorks(filtered) : sort === 2 ? filtered.sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned)) || (b.detail?.viewCount || 0)-(a.detail?.viewCount || 0)) : filtered;
  return <View className="work-management">
    <View className="p-work" style={{paddingTop: `${toolbarTop}px`}}>
      <View className="fixed" style={{height: `${toolbarTop}px`, backgroundImage: "url(/packages/works/static/management-background.png)"}}>
        <WorkHeader transparent><View className="header-container" style={{top: `${capsule.top}px`, height: `${capsule.height}px`}}><View className="back-box" style={{width: `${capsule.height}px`, height: `${capsule.height}px`}} onClick={() => void Taro.navigateBack()}><Image className="back-icon" src="/static/common/back-icon.png" /></View><View className="work-set">作品集<Image className="enter-icon" mode="widthFix" src="/static/common/arrow-right-icon.png" /></View><View className="search-icon-wrap" style={{left: `${capsule.left - 40}px`}} onClick={() => setSearching(!searching)}><Image className="search-icon" src="/static/navigator/search-icon.png" /></View></View></WorkHeader>
        <View className="sort-module" style={{top: `${categoryTop}px`}}><ScrollView className="sort-content" scrollX><View className={`sort-item ${!category ? "active" : ""}`} onClick={() => {setCategory("");setChild(""); setQuery("");}}>全部</View>{account.home.categories.map(item => <View key={item.id} className={`sort-item ${category === item.id ? "active" : ""}`} onClick={() => {setCategory(item.id);setChild("");}}>{item.name}</View>)}</ScrollView><Image className="search-shadow" src="/packages/works/static/manager-search-shadow.png" />{account.home.categories.length > 0 && <Button className="category-share" data-kind="list" openType={account.published?"share":undefined} disabled={sharing} onClick={()=>{if(!account.published)void prepareShare();}}><Image className="sort-add2" src="/packages/works/static/sharetype.png" /></Button>}<Image className="sort-add" src="/packages/works/static/sort-add.png" onClick={() => void Taro.navigateTo({url: "/packages/works/categories"})} /></View>
      </View>
      <View className="operate-do" style={{top: `${toolbarTop}px`}}><View className="operate-item" onClick={() => setPopup("sort")}>{["自定义", "更新时间", "浏览量"][sort]}<Image className="down-icon" src="/static/common/down-icon.png" /></View><View className="operate-item" onClick={() => setPopup("attribute")}>{["全部属性", "公开作品", "非公开作品"][attribute]}<Image className="down-icon" src="/static/common/down-icon.png" /></View><View className="operate-item sort" onClick={() => void settings()}>作品设置<Image className="sort-icon" src="/packages/works/static/setup.png" /></View></View>
      {searching && <Input className="work-search-input" placeholder="搜索作品名称" value={query} onInput={event => setQuery(event.detail.value)} />}
      <View className="work-list">{children.length>0&&<View className="childlist"><View className={`child-item ${!child?"active":""}`} onClick={()=>setChild("")}>全部</View>{children.map(item=><View className={`child-item ${child===item.id?"active":""}`} key={item.id} onClick={()=>setChild(item.id)}>{item.name}</View>)}</View>}{items.length ? items.map(work => <View className="work-item" key={work.id}>
        <View onClick={() => void Taro.navigateTo({url: `/packages/works/detail?home=${encodeURIComponent(account.home.id)}&id=${encodeURIComponent(work.id)}&ownerPreview=1`})}><View className="img-wrapper"><MediaImage className="work-img" src={work.cover || "/static/reference/default-work-cover.jpg"} mode="aspectFill" /><View className="mask" />{work.pinned && <View className="is-top">置顶</View>}<View className="view-wrap">{Boolean(work.detail?.viewCount)&&<Image className="eye-icon" src="/packages/works/static/manager-eye.png"/>}{work.detail?.viewCount || ''}{work.published === false && <Image className="lock-icon" src="/static/index/lock-icon.png" />}</View></View><View className="work-name">{work.name}</View></View>
        <View className="work-date">{work.detail?.viewCount || 0}次浏览<View className="dots" onClick={() => setMenu(work.id)}>{[0, 1, 2].map(index => <View className="dot" key={index} />)}</View></View>
        {menu === work.id && <View className="work-do"><Image className="close" src="/static/common/del-icon.png" onClick={() => setMenu("")} /><Button className="do-item" openType={account.published&&work.published!==false?"share":undefined} disabled={sharing} onClick={()=>{if(!account.published||work.published===false)void prepareShare(work);}} data-id={work.id}>分享作品</Button><View className="do-item" onClick={() => void Taro.navigateTo({url: `/packages/works/create?id=${encodeURIComponent(work.id)}`})}>编辑作品</View><View className="do-item" onClick={() => void change(work, "pin")}>{work.pinned ? "取消置顶" : "置顶作品"}</View><View className="do-item" onClick={() => void change(work, "delete")}>删除作品</View></View>}
      </View>) : <View className="empty"><Image src="/packages/works/static/work-empty.png" /><View className="txt">暂无相关作品</View></View>}</View>
    </View>
    <View className="w__add-btn" onClick={() => void Taro.navigateTo({url: "/packages/works/create"})}><Image src="/static/worklist/add-icon.png" /></View>
    {popup&&<WorkPopup onClose={()=>setPopup(null)}><View className="popup-wrap"><View className="title">{popup==="sort"?"排序":"属性"}</View>{(popup==="sort"?["自定义","更新时间","浏览量"]:["全部属性","公开作品","非公开作品"]).map((label,index)=><View className="sort-item" key={label} onClick={()=>{if(popup==="sort")setSort(index);else setAttribute(index);setPopup(null);}}>{label}{index===(popup==="sort"?sort:attribute)&&<Image src="/packages/works/static/checked-icon.png"/>}</View>)}</View></WorkPopup>}
    <Button className="w__share-btn" openType={account.published?"share":undefined} disabled={sharing} onClick={()=>{if(!account.published)void prepareShare();}} data-kind="list"><Image src="/packages/works/static/share-icon.png" /></Button>
    {guideStep>0&&<View className="new-guide"><Image className={`guide-${guideStep+3}`} src={`/packages/works/static/manager-guide-${guideStep+3}.png`} style={guideStep===2?{top:`${2*status+88}rpx`}:guideStep===3?{top:`${2*status+190}rpx`}:undefined} onClick={advanceGuide}/></View>}
  </View>;
}
