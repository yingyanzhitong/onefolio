import { useEffect, useState } from "react";
import { Image, Input, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import type { NavigationMenu } from "../../domain/navigation";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import PageState from "../../components/PageState";
import { getNavigation, updateNavigation } from "../../services/navigation";
import { profileFailure, useAccount } from "../../services/profile";
import "./original.scss";

const titles = {home: "首页菜单", works: "作品菜单", about: "关于菜单", services: "套餐菜单"};

export default function NavigationSettings() {
  const {account, error: accountError, retry: retryAccount} = useAccount();
  const [menus, setMenus] = useState<NavigationMenu[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState<NavigationMenu | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let current = true;
    setError("");
    void getNavigation().then(result => {if (current) setMenus(result.items);})
      .catch((failure: Error) => {if (current) setError(failure.message);});
    return () => {current = false;};
  }, [attempt]);
  if (!account || !menus) return <PageState error={accountError || error} retry={() => {retryAccount(); setAttempt(value => value + 1);}} />;
  const enabled = menus.filter(menu => menu.enabled), disabled = menus.filter(menu => !menu.enabled);
  async function toggle(menu: NavigationMenu) {
    if (saving || menu.fixed) return;
    if (!menu.enabled && enabled.length >= 5) return void Taro.showToast({title: "最多启用5个菜单", icon: "none"});
    if (!menu.enabled && menu.kind === "services" && account!.plan === "basic") {
      const choice = await Taro.showModal({title: "高级版特权", content: "套餐功能为高级版及以上会员权益，请开通后启用", cancelText: "取消", confirmText: "立即开通"});
      if (choice.confirm) void Taro.showToast({title: "会员中心尚未接入", icon: "none"});
      return;
    }
    setSaving(true);
    try {setMenus((await updateNavigation(menu.id, {enabled: !menu.enabled})).items);}
    catch (failure) {profileFailure(failure);}
    finally {setSaving(false);}
  }
  function edit(menu: NavigationMenu) {setName(menu.name); setEditing(menu);}
  async function save() {
    if (!editing || saving) return;
    if (!name.trim()) return void Taro.showToast({title: "请输入菜单名称", icon: "none"});
    setSaving(true);
    try {setMenus((await updateNavigation(editing.id, {name})).items); setEditing(null);}
    catch (failure) {profileFailure(failure);}
    finally {setSaving(false);}
  }
  function list(items: NavigationMenu[]) {
    return <View className="navigator-list">{items.map(menu => <View className="navigator-item" key={menu.id} id={`navigation-menu-${menu.id}`}>
      <Image className="navigator-item-icon" src={menu.enabled ? menu.fixed ? "/static/navigator/disable-edit.png" : "/static/navigator/delete-icon.png" : "/static/navigator/add-icon.png"} onClick={() => void toggle(menu)} />
      <View className="navigator-item-name">{menu.name}</View>
      <Image className="navigator-eidt-icon" src="/static/common/edit.png" onClick={() => edit(menu)} />
    </View>)}</View>;
  }
  return <View className="navigation-settings">
    {list(enabled)}
    {disabled.length > 0 && <><View className="disable-name">未启用</View>{list(disabled)}</>}
    <View className="navigation-extra"><OriginalFieldRow className="about-wrap" title="多作品菜单" hideInput onClick={() => void Taro.navigateTo({url: "/pages/multiple-work-menus/index"})} /></View>
    <View className="txt-wrap"><View className="txt">·可自定义导航菜单名称，修改后自动同步至主页</View><View className="txt">·未启用菜单将不对外展示；</View></View>
    {editing && <View className="menu-popup slide-bottom__enter">
      <View className="popup-mask" onClick={() => !saving && setEditing(null)} catchMove />
      <View className="m-popup__wrapper bottom"><View className="popup-wrap">
        <View className="popup-title"><View className="cancel" onClick={() => !saving && setEditing(null)}>取消</View><View className="title">{titles[editing.kind]}</View><View className="save" onClick={() => void save()}>保存</View></View>
        <View className="menu-name">菜单名称</View>
        <View className="input-wrap"><View className="m-input"><Input className="menu-name-input" maxlength={5} value={name} disabled={saving} placeholder="请输入菜单名称" placeholderStyle="color: #bdbdbd" onInput={event => setName(event.detail.value)} /><View className="len-limit">{name.length}/5</View></View></View>
        {editing.kind === "services" && <View className="content">工作台-套餐中可创建套餐内容，用于展示服务价格</View>}
        {editing.kind === "works" && <View className="content">工作台-作品管理中可创建作品，用于展示图片案例</View>}
      </View></View>
    </View>}
  </View>;
}
