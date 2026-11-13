import {imageUrl} from "../../domain/image-url";
import { useState } from "react";
import { Image, Input, Label, View } from "@tarojs/components";
import Taro, { useReachBottom, useRouter } from "@tarojs/taro";
import { BrandHeader, MediaImage } from "../../components/home";
import { openDetail } from "../../components/home/actions";
import PageState from "../../components/PageState";
import { useHome, useWorkPages } from "../../services/home";
import { useResourceLikes } from "../../services/likes";
import "../../templates/styles/original.scss";
import "../../templates/styles/compat.scss";
import "./original.scss";

export default function Search() {
  const {params} = useRouter();
  const {home, error, retry} = useHome(params.home);
  const likes = useResourceLikes(home?.id || params.home || "demo");
  const [keyword, setKeyword] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [limit, setLimit] = useState(20);
  const pages=useWorkPages(submitted===null?null:home,"",submitted || "");
  useReachBottom(() => {setLimit(value => value + 20);if(pages.remote)void pages.more();});
  if (!home) return <PageState error={error} retry={retry} />;
  if(pages.loading)return <PageState error="" retry={pages.retry} />;
  if(pages.error && !pages.items.length)return <PageState error={pages.error} retry={pages.retry} />;
  const services = params.kind === "services";
  const window = Taro.getWindowInfo(), capsule = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0;
  const headerHeight = status + 2 * Math.max(capsule.top - status, 4) + capsule.height + 4;
  const query = (submitted ?? "").toLocaleLowerCase();
  const works = services ? [] : pages.remote?pages.items:home.works.filter(item => item.name.toLocaleLowerCase().includes(query));
  const packages = services ? home.services.filter(item => item.name.toLocaleLowerCase().includes(query)) : [];
  const count = services ? packages.length : works.length;
  function submit() {
    setSubmitted(keyword);
    setLimit(20);
    void Taro.pageScrollTo({scrollTop: 0, duration: 0});
  }
  return <View className="home-template source-search-page">
    <BrandHeader home={home} title="" hideBack={false} spacer={false} />
    <View className="search-content">
      <View className="m-search__wrap" style={{top: `${headerHeight}px`}}>
        <View className="m-search">
          <Image className="search-icon" src="/static/show/search.png" />
          <Input focus className="m-input" type="text" value={keyword} placeholder="请输入关键词" placeholderStyle="color: #999" confirmType="search" onInput={event => setKeyword(event.detail.value)} onConfirm={submit} />
        </View>
      </View>
      {submitted !== null && (count ? <View className="list" style={{paddingTop: `${headerHeight + 172}px`}}>
        {services ? packages.slice(0, limit).map(item => <View className="combo-item" key={item.id} onClick={() => openDetail(item.id, "service", home.id)}>
          <MediaImage src={item.cover} imageTransform="?imageView2/1/w/800/q/75" style={{height: "340rpx", width: "100%", borderRadius: "10rpx"}} />
          <View className="shadow" /><View className="combo-name">{item.name}</View>
          <View className="combo-price"><Label className="unit">￥</Label>{item.amount || "价格面议"}</View>
        </View>) : works.slice(0, limit).map(work => <View className="list-item" key={work.id}>
          <View className="img-count">{work.picTotal ?? work.images.length}图</View>
          <Image className="work-image" src={imageUrl(work.cover, 600)} mode="aspectFill" onClick={() => openDetail(work.id, "work", home.id)} />
          <View className="work-name">{work.name}<Image src={likes.works.includes(work.id) ? "/static/show/liked-icon.png" : "/static/show/gray-like.png"} onClick={() => void likes.toggle(work.id)} /></View>
        </View>)}
      </View> : <View className="work-empty"><Image src="/static/show/empty-icon.png" /><View className="empty-txt">暂无相关作品</View></View>)}
    </View>
  </View>;
}
