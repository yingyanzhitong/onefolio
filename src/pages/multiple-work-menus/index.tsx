import { useEffect, useState } from "react";
import { View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import type { NavigationMenu } from "../../domain/navigation";
import { getNavigation } from "../../services/navigation";
import "./original.scss";

export default function MultipleWorkMenus() {
  const [menus, setMenus] = useState<NavigationMenu[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setError("");
    void getNavigation().then(result => {if (current) setMenus(result.items.filter(menu => menu.kind === "works" && !menu.fixed));})
      .catch((failure: Error) => {if (current) setError(failure.message);});
    return () => {current = false;};
  }, [attempt]);
  if (!menus) return <PageState error={error} retry={() => setAttempt(value => value + 1)} />;
  async function add() {
    const choice = await Taro.showModal({title: "提示", content: "暂不支持，此功能需在App完成，点击【确定】下载App"});
    if (choice.confirm) void Taro.navigateTo({url: "/pages/webview/index?url=" + encodeURIComponent("https://mp.weixin.qq.com/s/-gA9urGurUXu0sEMqZgXFQ")});
  }
  return <View className="multiple-work-menus">
    <View className="container">{menus.map(menu => <View className="item border" key={menu.id}>{menu.name}</View>)}<View className="item add-btn" onClick={() => void add()}>添加作品菜单</View></View>
    <View className="txt">*最多可添加3个作品菜单</View>
    <View className="link" onClick={() => void Taro.navigateTo({url: "/pages/multiple-work-menus/intro"})}>*什么是多作品菜单？</View>
  </View>;
}
