import { Image, View } from "@tarojs/components";
import { useRouter } from "@tarojs/taro";
import type { TemplateProps } from "../types/home";
import {
  BrandHeader,
  Contact,
  Cover,
  HomeVideo,
  MediaImage,
  More,
  Profile,
  ServiceItems,
  SiteNav,
} from "../components/home";
import { openWorks } from "../components/home/actions";
function GalleryTitle({
  title,
  label,
  decorated,
}: {
  title: string;
  label: string;
  decorated: boolean;
}) {
  return (
    <View className={`work-name ${decorated ? "decorated" : ""}`}>
      <View className="txt">{title}</View>
      {decorated ? <Image className={`media-image ${label === "Service" ? "combo" : label === "Videos" ? "video" : ""}`} src={label === "Works" ? "/static/reference/works-heading.png" : label === "Service" ? "/static/reference/services-heading.png" : "/static/brand/brand-video.png"} /> : <View className="label">{label}</View>}
    </View>
  );
}
export default function Template3({ home, templateId }: TemplateProps) {
  const { params } = useRouter();
  const four = templateId === 4;
  const categories = home.categories.length
    ? home.categories
    : [{ id: "", name: "全部", cover: home.covers[0] || "" }];
  return (
    <>
      <BrandHeader home={home} hideBack={params.isShare === "1"} />
      <View className={four ? "template-4" : "template-3"}>
        <View className="cover-wrap">
          <Cover home={home} dots />
        </View>
        <GalleryTitle title={home.workTitle} label="Works" decorated={!four} />
        <View className="classify-items">
          {categories.map((category) => (
            <View
              className="classify-item"
              key={category.id}
              onClick={() => openWorks(category.id, false, home.id)}
            >
              <MediaImage src={category.cover} imageTransform={four ? "?imageView2/2/w/500/q/85" : "?imageView2/2/w/1400/q/85"} />
              <View className="classify-mask" />
              <View className="classify-content">
                <View className="name">{category.name}</View>
              </View>
            </View>
          ))}
          {four && categories.length % 2 === 1 && (
            <View
              className="classify-item look-more"
              onClick={() => openWorks("", false, home.id)}
            >
              查看更多
            </View>
          )}
        </View>
        {home.services.length > 0 && (
          <>
            {four && <View className="split" />}
            <GalleryTitle
              title={home.serviceTitle}
              label="Service"
              decorated={!four}
            />
            <ServiceItems home={home} services={home.services.slice(0, 6)} imageTransform="?imageView2/2/w/600/q/75" />
            <More onClick={() => openWorks("", true, home.id)} />
          </>
        )}
        {home.videoUrl && (
          <>
            {four && <View className="split" />}
            <GalleryTitle title="视频" label="Videos" decorated={!four} />
            <View style={{marginTop: "60rpx", marginBottom: "84rpx"}}><HomeVideo home={home} /></View>
          </>
        )}
      </View>
      {four && (
        <>
          <View className="about-area">
            <View className="about-title">关于</View>
            <View className="about-label">About</View>
          </View>
          <Profile home={home} background />
        </>
      )}
      <Contact home={home} showSpace={!four} />
      <SiteNav home={home} bordered />
      <View className="nav-spacer" />
    </>
  );
}
