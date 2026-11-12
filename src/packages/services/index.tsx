import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import { useEffect, useRef, useState } from "react";
import { Image, Input, Label, ScrollView, View } from "@tarojs/components";
import Taro, { useReachBottom, useShareAppMessage } from "@tarojs/taro";
import PageState from "../../components/PageState";
import { navigationMenus } from "../../domain/navigation";
import { profileFailure, useAccount } from "../../services/profile";
import { getServices, setServiceSort, type ServiceList } from "../../services/service-packages";
import {session} from "../../services/api";
import ServiceRows from "./ServiceRows";
import "./index.scss";

const sorts = ["创建时间", "价格从低到高", "价格从高到低", "自定义排序"];
export default function ServiceManagement() {
  const {account, error, retry} = useAccount();
  const [list, setList] = useState<ServiceList | null>(null), [sortPopup, setSortPopup] = useState(false);
  const [listError, setListError] = useState("");
  const page = useRef(1), busy = useRef(false), generation = useRef(0);
  const identity = useRef(session()?.token);
  async function load(reset = false) {
    const token = session()?.token;
    if (identity.current !== token) {identity.current = token; generation.current++; setList(null);}
    if (!reset && (busy.current || !list || list.items.length >= list.total)) return;
    const current = reset ? ++generation.current : generation.current;
    const nextPage = reset ? 1 : page.current + 1;
    busy.current = true; setListError("");
    try {
      const response = await getServices(nextPage);
      if (current !== generation.current || token !== session()?.token) return;
      page.current = nextPage;
      setList(previous => ({...response, items: reset ? response.items : [...previous?.items || [], ...response.items]}));
    } catch (failure) {if (current === generation.current) setListError((failure as Error).message);}
    finally {if (current === generation.current) busy.current = false;}
  }
  useRefreshOnShow(["services", "service-settings"], () => load(true), true, "");
  useEffect(() => () => {generation.current++;}, []);
  useReachBottom(() => {void load();});
  useShareAppMessage(event => {
    const id = (event.target as {dataset?: {id?: string}})?.dataset?.id;
    const item = list?.items.find(item => item.id === id);
    if (event.from !== "button" || !item) return {};
    return {title: item.name, imageUrl: item.cover,
      path: `/packages/services/detail?home=${encodeURIComponent(account?.home.id || "")}&id=${encodeURIComponent(item.id)}&isShare=1`};
  });
  async function sort(value: ServiceList["sort"]) {
    try {
      await setServiceSort(value); setSortPopup(false); await load(true);
      if (value === 3) await Taro.navigateTo({url: "/packages/services/sort"});
    } catch (failure) {profileFailure(failure);}
  }
  if (!account || !list) return <PageState error={error || listError} retry={() => {retry(); void load(true);}} />;
  const menuEnabled = navigationMenus(account.home).some(menu => menu.kind === "services" && menu.enabled !== false);
  const notice = !menuEnabled && <View className="not-open">当前套餐菜单未启用，将不在主页中显示，您可以前往导航菜单中开启<Label className="to-view" onClick={() => void Taro.navigateTo({url: "/pages/navigation/index"})}>前往查看</Label></View>;
  return <View className="service-page">
    <View className="search-combo"><View className="m-input" onClick={() => void Taro.navigateTo({url: "/packages/services/search"})}><Image className="search-icon" src="/static/common/search-icon.png" /><Input disabled placeholder="搜索套餐名称" /></View><View className="sort" onClick={() => setSortPopup(true)}><Image className="sort-icon" src="/static/index/service-sort.png" />排序</View></View>
    {list.items.length ? <ScrollView className="combo-body" scrollY onScrollToLower={() => void load()}>{notice}<ServiceRows items={list.items} homeId={account.home.id} onDeleted={() => void load(true)} /></ScrollView> : <View className="combo-body">{notice}<View className="empty-wrap"><Image className="empty-icon" src="/static/show/empty-icon.png" /><View className="empty-txt">暂无相关套餐</View></View></View>}
    {listError && <View className="service-error" onClick={() => void load(true)}>{listError}</View>}
    <View className="w__add-btn" onClick={() => void Taro.navigateTo({url: "/packages/services/edit"})}><Image src="/static/worklist/add-icon.png" /></View>
    {sortPopup && <View className="service-sort-popup"><View className="popup-mask" onClick={() => setSortPopup(false)} catchMove /><View className="m-popup__wrapper bottom"><View className="popup-wrap"><View className="title">排序</View>{sorts.map((label, index) => <View className="sort-item" key={label} onClick={() => void sort(index as ServiceList["sort"])}>{label}{list.sort === index && <Image src="/static/worklist/checked-icon.png" />}</View>)}</View></View></View>}
  </View>;
}
