import { useRef, useState } from "react";
import { Image, Input, ScrollView, View } from "@tarojs/components";
import Taro, { useDidShow, useReachBottom, useShareAppMessage } from "@tarojs/taro";
import {dataRevision, session} from "../../services/api";
import ServiceRows from "./ServiceRows";
import { profileFailure, useAccount } from "../../services/profile";
import { getServices, type ServiceList } from "../../services/service-packages";
import "./index.scss";

export default function ServiceSearch() {
  const {account} = useAccount();
  const [keyword, setKeyword] = useState(""), [list, setList] = useState<ServiceList | null>(null);
  const query = useRef(""), page = useRef(1), busy = useRef(false), generation = useRef(0);
  const revision = useRef(dataRevision("services", "service-settings")), owner = useRef(session()?.token);
  async function search(reset = false, keywordToSearch = keyword) {
    if (!reset && (busy.current || !list || list.items.length >= list.total)) return;
    const current = reset ? ++generation.current : generation.current;
    if (reset) {query.current = keywordToSearch; revision.current = dataRevision("services", "service-settings");}
    const token = session()?.token;
    const nextPage = reset ? 1 : page.current + 1;
    busy.current = true;
    try {
      const value = await getServices(nextPage, query.current);
      if (current !== generation.current || token !== session()?.token) return;
      page.current = nextPage;
      setList(previous => ({...value, items: reset ? value.items : [...previous?.items || [], ...value.items]}));
    } catch (failure) {if (current === generation.current) profileFailure(failure);}
    finally {if (current === generation.current) busy.current = false;}
  }
  useDidShow(() => {
    if (owner.current !== session()?.token) {owner.current = session()?.token; generation.current++; setList(null); return;}
    if (list && revision.current !== dataRevision("services", "service-settings")) void search(true, query.current);
  });
  useReachBottom(() => void search());
  useShareAppMessage(event => {
    const id = (event.target as {dataset?: {id?: string}})?.dataset?.id;
    const item = list?.items.find(item => item.id === id);
    if (event.from !== "button" || !item) return {};
    return {title: item.name, imageUrl: item.cover, path: `/packages/services/detail?home=${encodeURIComponent(account?.home.id || "")}&id=${encodeURIComponent(item.id)}&isShare=1`};
  });
  return <View className="service-page">
    <View className="search-combo"><View className="m-input"><Image className="search-icon" src="/static/common/search-icon.png" /><Input focus value={keyword} placeholder="搜索套餐名称" confirmType="search" onInput={event => setKeyword(event.detail.value)} onConfirm={() => void search(true)} /></View><View className="sort" onClick={() => void search(true)}>搜索</View></View>
    {list && (list.items.length ? <ScrollView className="combo-body" scrollY onScrollToLower={() => void search()}><ServiceRows items={list.items} homeId={account?.home.id || ""} onDeleted={() => void search(true)} /></ScrollView> : <View className="empty-wrap"><Image className="empty-icon" src="/static/show/empty-icon.png" /><View className="empty-txt">暂无相关套餐</View></View>)}
  </View>;
}
