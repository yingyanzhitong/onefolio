import {imageUrl} from "../../domain/image-url";
import { Image, View } from "@tarojs/components";
import Taro, { useRouter, useShareAppMessage } from "@tarojs/taro";
import { BrandHeader, HomeVideo } from "../../components/home";
import PageState from "../../components/PageState";
import { useHome } from "../../services/home";
import "../../templates/styles/compat.scss";
import "./index.scss";

export default function BrandArticle() {
  const {params} = useRouter(), {home, error, retry} = useHome(params.home);
  useShareAppMessage(() => ({title: home?.brandIntroduction?.title || "品牌介绍", path: `/pages/brand-article/index?home=${encodeURIComponent(home?.id || "demo")}&isShare=1`}));
  if (!home) return <PageState error={error} retry={retry} />;
  const article = home.brandIntroduction, images = article?.images || [];
  return <View className="home-template brand-article">
    <BrandHeader home={home} title={article?.title || "品牌介绍"} hideBack={false} />
    <View className="article-body" style={{textAlign: article?.textAlign || "left"}}><View className="article-title">{article?.title || "品牌介绍"}</View>{article?.subtitle && <View className="article-subtitle">{article.subtitle}</View>}{article?.synopsis && <View className="article-text">{article.synopsis}</View>}</View>
    {images.map((src, index) => <Image className="article-image" key={`${index}-${src}`} src={imageUrl(src, 1200)} mode="widthFix" onClick={() => void Taro.previewImage({current: src, urls: images})} />)}
    {article?.videoUrl && <HomeVideo home={{...home, videoUrl: article.videoUrl, videoPoster: ""}} />}
  </View>;
}
