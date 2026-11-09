import {useEffect, useRef, useState} from "react";
import {Image, ScrollView, View} from "@tarojs/components";
import Taro, {useShareAppMessage, useShareTimeline} from "@tarojs/taro";
import {exampleImage, getExampleCategories, getExamples} from "../../services/examples";
import {profileFailure} from "../../services/profile";
import type {ExampleCategory, ExampleEntry} from "../../types/example";
import {APP_NAME} from "../../config/brand";
import "./index.scss";

export default function Examples() {
  const [categories, setCategories] = useState<ExampleCategory[]>([]), [category, setCategory] = useState("");
  const [items, setItems] = useState<ExampleEntry[]>([]);
  const request = useRef(0), busy = useRef(false), page = useRef(0), total = useRef(Infinity), selected = useRef("");
  useShareAppMessage(() => ({title: `他们都在用「${APP_NAME}」打造品牌主页。`, path: "/packages/examples/index"}));
  useShareTimeline(() => ({title: `他们都在用「${APP_NAME}」打造品牌主页。`}));
  useEffect(() => {
    let mounted = true;
    void getExampleCategories().then(value => {if (mounted) setCategories(value);}).catch(profileFailure);
    void load("", true);
    return () => {mounted = false; request.current++; if (busy.current) void Taro.hideLoading();};
  }, []);
  async function load(id: string, reset = false) {
    if (!reset && (busy.current || page.current * 10 >= total.current)) return;
    const version = reset ? ++request.current : request.current, next = reset ? 1 : page.current + 1;
    busy.current = true;
    if (reset) {selected.current = id; setCategory(id); page.current = 0; total.current = Infinity;}
    void Taro.showLoading({title: "加载中"});
    try {
      const result = await getExamples(id, next);
      if (request.current !== version) return;
      page.current = next; total.current = result.total;
      setItems(previous => next === 1 ? result.items : [...previous, ...result.items]);
    } catch (failure) {if (request.current === version) profileFailure(failure);}
    finally {if (request.current === version) {busy.current = false; void Taro.hideLoading();}}
  }
  return <View className="user-example">
    <ScrollView scrollY className="left-c">
      <View className={`classify-item ${category === "" ? "active" : ""}`} onClick={() => void load("", true)}>全部</View>
      {categories.map(item => <View className={`classify-item ${category === item.id ? "active" : ""}`} key={item.id} onClick={() => void load(item.id, true)}>{item.name}</View>)}
    </ScrollView>
    <ScrollView scrollY className="content" onScrollToLower={() => void load(selected.current)}>
      {items.length ? items.map(item => <View className="work-item" key={item.id} onClick={() => void Taro.navigateTo({url: `/pages/portfolio/index?home=${encodeURIComponent(item.homeId)}&isShare=1`}).catch(profileFailure)}>
        <Image className="cover-image" src={exampleImage(item.imageUrl)} mode="aspectFill" />
        <View className="user-name">{item.homeName}</View><View className="desc">{item.synopsis}</View>
      </View>) : <View className="work-empty"><Image src="/static/show/empty-icon.png" /><View className="empty-txt">暂无相关案例</View></View>}
    </ScrollView>
  </View>;
}
