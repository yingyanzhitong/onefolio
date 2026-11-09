import {imageUrl} from "../../domain/image-url";
import { useEffect, useState } from "react";
import { Image, Label, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import { api, getAccount, session, updateTemplate, type Account } from "../../services/api";
import { readTemplate, saveTemplate } from "../../services/home";
import type { TemplateCatalogItem } from "../../types/template";
import type { TemplateId } from "../../types/home";
import "./original.scss";

export default function TemplateSelection() {
  const [catalog, setCatalog] = useState<TemplateCatalogItem[]>([]);
  const [account, setAccount] = useState<Account | null>(null);
  const [selected, setSelected] = useState<TemplateId>(readTemplate);
  const [current, setCurrent] = useState<TemplateId>(readTemplate);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError("");
    Promise.all([
      api<TemplateCatalogItem[]>("/v1/public/templates", "GET", undefined, false),
      session() ? getAccount() : Promise.resolve(null),
    ]).then(([items, owner]) => {
      if (!active) return;
      setCatalog(items);
      setAccount(owner);
      const id = owner?.home.templateId || readTemplate();
      setCurrent(id);
      setSelected(id);
    }).catch((failure: Error) => {if (active) setError(failure.message);});
    return () => {active = false;};
  }, [attempt]);
  if (!catalog.length) return <PageState error={error} retry={() => setAttempt(value => value + 1)} />;
  const item = catalog.find(template => template.id === selected)!;
  async function apply() {
    if (saving) return;
    if (!account) return void Taro.navigateTo({url: "/packages/account/login-select"});
    const level = account.home.memberStatus ?? {basic: 1, advanced: 2, professional: 3, team: 4}[account.plan] ?? 0;
    if (item.memberLevelLimit > 0 && (![1, 2, 3, 4].includes(level) || level < item.memberLevelLimit)) {
      const advancedOnly = [4, 6, 7, 9, 10].includes(selected);
      const {confirm} = await Taro.showModal({title: advancedOnly ? "高级版专享模版" : "开通会员", content: advancedOnly ? "此模版为高级版及以上会员专享，请升级会员后使用" : "此模板为会员专享，请开通会员后使用", cancelText: "取消", confirmText: "立即开通"});
      if (confirm) await Taro.navigateTo({url: `/packages/membership/index?type=${Number(advancedOnly)}`});
      return;
    }
    setSaving(true);
    try {
      await updateTemplate(selected);
      saveTemplate(selected);
      setCurrent(selected);
      void Taro.showToast({title: "切换成功", icon: "none"});
    } catch (failure) {
      void Taro.showToast({title: (failure as Error).message, icon: "none"});
    } finally {
      setSaving(false);
    }
  }
  function preview() {
    void Taro.navigateTo({url: `/pages/portfolio/index?home=${encodeURIComponent(account?.home.id || "demo")}&template=${current}&ownerPreview=1`});
  }
  return <View className="p-module">
    <View className="module-list">
      {catalog.map(template => <View key={template.id} className={`module-item ${selected === template.id ? "select" : ""}`} onClick={() => {if (!saving) setSelected(template.id);}}>
        <Image className="swiper-img" src={imageUrl(template.imageUrl, 600)} mode="aspectFill" />
        <View className="name"><Image src={`/static/common/check-${selected === template.id ? "on" : "off"}.png`} /><Label>{template.name}</Label></View>
      </View>)}
    </View>
    <View className="action-btns">
      {selected === current ? <View className="action-btn used" onClick={preview}><Image className="icon" src="/static/index/check-icon.png" />使用中(预览)</View> : <View className="action-btn go-use" onClick={() => void apply()}>
        {item.memberLevelLimit > 0 && <Image className="vip-icon" src={`/static/reference/vip-${item.memberLevelLimit === 1 ? "basic" : "advanced"}.png`} />}使用模版
      </View>}
      <View className="action-btn view-case" onClick={() => void Taro.navigateTo({url: `/pages/portfolio/index?home=reference-${selected}&template=${selected}&isShare=1`})}>查看案例</View>
    </View>
  </View>;
}
