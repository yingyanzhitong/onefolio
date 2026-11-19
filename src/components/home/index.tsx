import { useContext, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { ImageProps } from "@tarojs/components";
import {
  Button,
  Image,
  Label,
  ScrollView,
  Swiper,
  SwiperItem,
  Text,
  Video,
  View,
} from "@tarojs/components";
import Taro, { useDidHide, useRouter } from "@tarojs/taro";
import "@nutui/icons-react-taro/dist/style_icon.css";
import { SocialContactPopup, WechatContactPopup } from "./ContactPopup";
import "./home-video.scss";
import "./public-schedule.scss";
import type { HomeMenu, HomePage, ServicePackage, Work } from "../../types/home";
import { workDisplay } from "../../domain/work-display";
import {imageUrl} from "../../domain/image-url";
import {APP_NAME} from "../../config/brand";
import {PortfolioFollowContext} from "./follow-action";
import {
  callPhone,
  notice,
  openDetail,
  openLocation,
  openSchedule,
  openWorks,
} from "./actions";
export const DEFAULT_WORK_COVER = "/static/reference/default-work-cover.jpg";

export function MediaImage({
  src,
  className = "",
  onClick,
  imageTransform = "",
  mode = "aspectFill",
  style,
}: {
  src: string;
  className?: string;
  onClick?: () => void;
  imageTransform?: string;
  mode?: ImageProps["mode"];
  style?: CSSProperties;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return failed || !src ? (
    <View className={`media-image media-error ${className}`} onClick={onClick} style={style}>
      图片暂不可用
    </View>
  ) : (
    <Image
      src={imageUrl(src, imageTransform)}
      style={style}
      className={`media-image ${className}`}
      mode={mode}
      onError={() => setFailed(true)}
      onClick={onClick}
    />
  );
}
export function BrandHeader({
  home,
  dark = false,
  overlay = false,
  title = home.name,
  hideBack,
  spacer = true,
  backIcon,
  onBack,
}: {
  home: HomePage;
  dark?: boolean;
  overlay?: boolean;
  title?: string;
  hideBack?: boolean;
  spacer?: boolean;
  backIcon?: string;
  onBack?: () => void;
}) {
  const params = useRouter().params;
  const hidden = hideBack ?? params.isShare === "1";
  const follow = useContext(PortfolioFollowContext);
  const window = Taro.getWindowInfo();
  const status = window.statusBarHeight || 0;
  const menu = Taro.getMenuButtonBoundingClientRect();
  const menuTop = menu.top ?? status + 7;
  const menuHeight = menu.height ?? 32;
  const headerHeight = status + 2 * Math.max(menuTop - status, 4) + menuHeight + 4;
  const menuCenter = menuTop + menuHeight / 2;
  const followRight = menu.left > 0 ? window.windowWidth - menu.left + 8 : 98;
  return (
    <>
      <View
        style={{height: `${headerHeight}px`, fontSize: "17px", fontWeight: 500}}
        className={`brand-header ${dark ? "is-dark" : ""} ${overlay ? "is-overlay" : ""}`}
      >
        {!hidden && (
          <Image
            className="brand-back"
            style={{top: `${menuCenter}px`}}
            src={
              backIcon || (dark
                ? "/static/common/back-white.png"
                : "/static/common/back-icon.png")
            }
            onClick={onBack || (() => void Taro.navigateBack())}
          />
        )}
        <Text className={`brand-title ${follow ? "with-follow" : ""}`} style={{top: `${menuCenter}px`, ...(follow ? {right: `${followRight + 76}px`} : {})}}>{title.length > 10 ? `${title.slice(0, 10)}...` : title}</Text>
        {follow && <Button className={`brand-follow ${follow.following ? "is-following" : ""}`}
          style={{top: `${menuCenter}px`, right: `${followRight}px`}} disabled={follow.busy}
          onClick={follow.toggle}>{follow.following ? "已关注" : "＋关注"}</Button>}
      </View>
      {!overlay && spacer && <View className="header-spacer" style={{height: `${headerHeight}px`}} />}
    </>
  );
}

export function Cover({
  home,
  className = "swiper",
  fade = false,
  interval = 3000,
  dots = false,
  track = false,
  shade = false,
}: {
  home: HomePage;
  className?: string;
  fade?: boolean;
  interval?: number;
  dots?: boolean;
  track?: boolean;
  shade?: boolean;
}) {
  const [current, setCurrent] = useState(0);
  const [previous, setPrevious] = useState(-1);
  const fadeCurrent = useRef(0);
  const covers = home.covers;
  useEffect(() => {
    if (!fade || covers.length < 2 || home.coverVideo) return;
    const timer = setInterval(
      () => {setPrevious(fadeCurrent.current);fadeCurrent.current=(fadeCurrent.current+1)%covers.length;setCurrent(fadeCurrent.current);},
      interval,
    );
    return () => clearInterval(timer);
  }, [fade, covers.length, interval, home.coverVideo]);
  useEffect(() => {setCurrent(0);setPrevious(-1);fadeCurrent.current=0;}, [covers]);
  if (home.coverVideo)
    return (
      <Video
        id="coverVideo"
        className={`video-item ${className}`}
        src={home.coverVideo}
        autoplay
        muted
        loop
        controls={false}
        showCenterPlayBtn={false}
        objectFit="cover"
      />
    );
  return (
    <>
      {fade ? (
        <View
          className={`fade-swiper ${className}`}
        >
          {covers.map((src, index) => (
            <View
              key={src}
              className={`fade-slide ${index === current ? "is-active" : ""} ${index === previous ? "is-leaving" : ""}`}
            >
              <MediaImage src={src} />
              <View className="fade-mask" />
            </View>
          ))}
        </View>
      ) : (
        <Swiper
          className={className}
          autoplay={covers.length > 1}
          interval={interval}
          onChange={(event) => setCurrent(event.detail.current)}
        >
          {covers.map((src, index) => (
            <SwiperItem className="swiper-item" key={`${src}-${index}`}>
              {shade && <View className="mask-item" />}
              <MediaImage src={src} imageTransform="?imageMogr2/thumbnail/1400x10000>/format/webp" />
            </SwiperItem>
          ))}
        </Swiper>
      )}
      {dots && !track && (
        <View className="indicator-dots">
          {covers.map((_, index) => (
            <View
              key={index}
              className={`inner-dot ${index === current ? "active" : ""}`}
            />
          ))}
        </View>
      )}
      {track && (
        <View
          className="dots"
          style={{
            width: Taro.pxTransform(Math.min(covers.length, 5) * 20 - 10),
          }}
        >
          <View
            className="dot-track"
            style={{
              transform: `translateX(-${Taro.pxTransform(Math.max(0, Math.min(current - 2, covers.length - 5)) * 20)})`,
            }}
          >
            {covers.map((_, index) => (
              <View
                key={index}
                className={`dot-item ${index === current ? "active" : ""}`}
              />
            ))}
          </View>
        </View>
      )}
      {!covers.length && <View className="cover-empty">尚未设置封面</View>}
    </>
  );
}
export function CategoryTabs({
  home,
  value,
  onChange,
  className = "classify-list",
  itemClass = "classify-item",
}: {
  home: HomePage;
  value: string;
  onChange: (id: string) => void;
  className?: string;
  itemClass?: string;
}) {
  return (
    <ScrollView className={`m-scroll ${className}`} scrollX scrollWithAnimation>
      {home.showAllCategories !== false && <View
        className={`${itemClass} ${value === "" ? "active" : ""}`}
        onClick={() => onChange("")}
      >
        全部
      </View>}
      {home.categories.map((category) => (
        <View
          key={category.id}
          className={`${itemClass} ${value === category.id ? "active" : ""}`}
          onClick={() => onChange(category.id)}
        >
          {category.name}
        </View>
      ))}
    </ScrollView>
  );
}
export function EmptyWorks() {
  return (
    <View className="work-empty">
      <Image className="media-image" src="/static/show/empty-icon.png" />
      <View className="empty-txt">暂无相关作品</View>
    </View>
  );
}
export function WorkItems({
  home,
  works = home.works,
  listClass = "work-list",
  itemClass = "work-item",
  nameClass = "name",
  horizontal = false,
  imageTransform = "?imageView2/2/w/600/q/85",
  imageStyle,
  useCutCover = false,
}: {
  home: HomePage;
  works?: Work[];
  listClass?: string;
  itemClass?: string;
  nameClass?: string;
  horizontal?: boolean;
  imageTransform?: string;
  imageStyle?: CSSProperties;
  useCutCover?: boolean;
}) {
  const titlePosition = workDisplay(home).opusShowPosition;
  // 原版初见横向列表只在位置1叠加，其余列表在隐藏名称时也保留top-title间距。
  const overlayTitle = titlePosition === 1 || (titlePosition === 2 && !horizontal);
  const items = works.map((work) => (
    <View
      className={`${itemClass}${overlayTitle ? " top-title" : ""}`}
      key={work.id}
      onClick={() => openDetail(work.id, "work", home.id)}
    >
      <MediaImage src={(useCutCover ? work.cutCover || work.cover : work.cover) || DEFAULT_WORK_COVER} imageTransform={imageTransform} style={imageStyle} />
      {titlePosition !== 2 && <View className={nameClass}>
        {horizontal && work.name.length > 10 ? `${work.name.slice(0, 10)}...` : work.name}
      </View>}
    </View>
  ));
  if (!works.length) return <EmptyWorks />;
  return horizontal ? (
    <View className={`m-scroll ${listClass}`}>
      {items}
    </View>
  ) : (
    <View className={listClass}>{items}</View>
  );
}
export function ServiceItems({
  home,
  services = home.services,
  listClass = "work-list",
  itemClass = "work-item",
  nameClass = "name",
  imageTransform = "?imageView2/2/w/600/q/85",
  coverFallback = "",
  imageStyle,
}: {
  home: HomePage;
  services?: ServicePackage[];
  listClass?: string;
  itemClass?: string;
  nameClass?: string;
  imageTransform?: string;
  coverFallback?: string;
  imageStyle?: CSSProperties;
}) {
  return (
    <View className={listClass}>
      {services.map((service) => (
        <View
          className={itemClass}
          key={service.id}
          onClick={() => openDetail(service.id, "service", home.id)}
        >
          <MediaImage src={service.cover || coverFallback} imageTransform={imageTransform} style={imageStyle} />
          <View className={nameClass}>{service.name}</View>
          <View className="price">
            {service.amount ? <><Label>￥</Label>{service.amount}</> : "价格面议"}
          </View>
        </View>
      ))}
    </View>
  );
}
export function SectionTitle({
  title,
  en,
  kind = "center",
  onClick,
}: {
  title: string;
  en?: string;
  kind?: "center" | "line" | "dark" | "gallery";
  onClick?: () => void;
}) {
  if (kind === "line")
    return (
      <View className="work-name" onClick={onClick}>
        <View className="line" />
        <View className="txt">{title}</View>
        {onClick && (
          <Image className="arrow-icon" src="/static/common/enter-icon.png" />
        )}
      </View>
    );
  if (kind === "dark")
    return (
      <View className="title work-mg" onClick={onClick}>
        <View className="title-text">{title}</View>
        {onClick && (
          <Image className="arrow-back" src="/static/index/jump-icon.png" />
        )}
      </View>
    );
  if (kind === "gallery")
    return (
      <View className="work-name">
        <View className="txt">{title}</View>
        <View className="label">{en}</View>
      </View>
    );
  return (
    <View className="classify-title">
      <View className="title">{title}</View>
      <View className="title-sub">
        <Text className="txt">{en}</Text>
      </View>
    </View>
  );
}
export function More({
  onClick = () => openWorks(),
  text = "查看更多",
  editorial = false,
  className = "",
}: {
  onClick?: () => void;
  text?: string;
  editorial?: boolean;
  className?: string;
}) {
  return editorial ? (
    <View className={`more ${className}`} onClick={onClick}>
      <Image
        className="media-image explore-icon"
        src="/static/common/expore-icon.png"
      />
      <Text>{text}</Text>
      <View className="enter-mul-wrap">
        <Image
          className="media-image enter-mul"
          src="/static/common/enter-mul.png"
        />
      </View>
    </View>
  ) : (
    <View className={`more-btn ${className}`} onClick={onClick}>
      {text}
    </View>
  );
}
export function HomeVideo({ home, dark = false, flush = false }: { home: HomePage; dark?: boolean; flush?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const context = useRef<ReturnType<typeof Taro.createVideoContext> | null>(null);
  useEffect(() => {
    context.current = Taro.createVideoContext("homeVideoSection");
    return () => {context.current?.pause(); context.current = null;};
  }, []);
  useDidHide(() => {context.current?.pause(); setPlaying(false);});
  return home.videoUrl ? (
    <View className={`source-home-video home-video-section ${dark ? "dark" : ""} ${flush ? "flush" : ""}`}>
      <View className="video-poster">
        <Video id="homeVideoSection" className="section-video" src={home.videoUrl} poster={imageUrl(home.videoPoster || "", 1200)} controls={false} initialTime={0.01} showCenterPlayBtn={false} objectFit="cover" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => setPlaying(false)} />
        <View className="video-control" onClick={() => playing ? context.current?.pause() : context.current?.play()}><Image className="play-icon" src="/static/common/video-pause.png" hidden={playing} /></View>
      </View>
    </View>
  ) : null;
}
export function Profile({
  home,
  background = false,
}: {
  home: HomePage;
  background?: boolean;
}) {
  return (
    <View className="about-userinfo">
      {background && (
        <Image src="/static/reference/profile-background.jpg" mode="aspectFill" className="userinfo-bg" />
      )}
      <View className="userinfo-content">
        <MediaImage src={home.logo} imageTransform="?imageView2/2/w/200/q/85" className="userinfo-avatar" />
        <View className="userinfo-intro">
          <View className="name">{home.name}</View>
          <View className="intro">{home.synopsis}</View>
        </View>
      </View>
    </View>
  );
}
export function Contact({
  home,
  dark = false,
  showSpace = false,
  showContact = true,
  singleTheme = false,
}: {
  home: HomePage;
  dark?: boolean;
  showSpace?: boolean;
  showContact?: boolean;
  singleTheme?: boolean;
}) {
  const [qr, setQr] = useState(false);
  const [socialQr, setSocialQr] = useState("");
  function showSocial(image?: string) {
    if (image) setSocialQr(image);
    else notice("未提供");
  }
  return (
    <>
      <View className={`source-contact ${dark ? "contact-dark" : ""} ${singleTheme ? "single-theme" : ""}`}>
        {showSpace && <View className="contact-space" />}
        <View className="contact-module">
          {home.scheduleVisible && <Button className="public-schedule-link" onClick={() => openSchedule(home.id)}>查看档期</Button>}
          {showContact && <View className="contact" style={home.covers[0] ? {backgroundImage: `url(${imageUrl(home.covers[0], 800)})`, backgroundColor: "rgba(1, 1, 1, 0.85)"} : undefined}>
            <View className="mask" />
            <View className="contact-wrap">
              <View className="contact-item">
                <Image
                  className="media-image contact-icon"
                  src="/static/common/contact-wx.png"
                />
                微信
                <Text className="contact-val">{home.wechat || "未提供"}</Text>
                {home.qrCode && <Text className="add-btn" onClick={() => setQr(true)}>添加</Text>}
              </View>
              <View
                className="contact-item phone-item"
              >
                <Image
                  className="media-image contact-icon"
                  src="/static/common/contact-phone.png"
                />
                电话
                <View className="contact-val">{home.phone ? home.phone.split(",").map(phone => phone.trim()).filter(Boolean).map(phone => <View key={phone}>{phone}</View>) : "未提供"}</View>
              </View>
              <View className="contact-item">
                <Image
                  className="media-image contact-icon"
                  src="/static/common/contact-area.png"
                />
                地区
                <Text className="contact-val">{home.district?.split(",").join("-") || "未提供"}</Text>
              </View>
              <View className="contact-item">
                <Image
                  className="media-image contact-icon"
                  src="/static/common/contact-address.png"
                />
                地址
                <Text className="contact-val">{home.address || "未提供"}</Text>
              </View>
            </View>
            <View className="socials">
              <View
                className="social-item dy-icon"
                onClick={() => callPhone(home)}
              >
                <Image className="media-image" src="/static/show/phone.png" />
              </View>
              <View className="social-item dy-icon" onClick={() => setQr(true)}>
                <Image className="media-image" src="/static/show/wx.png" />
              </View>
              <View
                className="social-item red-icon"
                onClick={() => showSocial(home.redbookQr)}
              >
                <Image
                  className="media-image"
                  src="/static/show/red-icon.png"
                />
              </View>
              <View
                className="social-item dy-icon"
                onClick={() => showSocial(home.douyinQr)}
              >
                <Image className="media-image" src="/static/show/douyin.png" />
              </View>
              <View
                className="social-item sph-icon"
                onClick={() => {
                  if (home.finderUserName)
                    void Taro.openChannelsUserProfile({
                      finderUserName: home.finderUserName,
                    }).catch((failure: {errMsg?: string; errCode?: number}) => {
                      if (!failure.errMsg?.includes("cancel") && failure.errCode !== -1) notice("视频号ID有误");
                    });
                  else notice("未提供");
                }}
              >
                <Image className="media-image" src="/static/show/sph.png" mode="aspectFill" />
              </View>
            </View>
          </View>}
          {home.memberStatus !== 6 && <View className="toshow" onClick={() => void Taro.redirectTo({url: "/pages/home/index"})}>
            <View className="toshow-txt">
              <Text className="theme1">{APP_NAME}小程序</Text>
              <Text className="theme2">{APP_NAME}</Text>
              <Image className="media-image arrow-icon" src="/static/show/gray-arrow.png" />
            </View>
            <View className="toshow-label">{APP_NAME}提供技术支持</View>
          </View>}
        </View>
      </View>
      <QrPopup home={home} visible={qr} onClose={() => setQr(false)} />
      <SocialContactPopup image={socialQr} onClose={() => setSocialQr("")} />
    </>
  );
}
export function QrPopup({
  home,
  visible,
  onClose,
}: {
  home: HomePage;
  visible: boolean;
  onClose: () => void;
}) {
  return <WechatContactPopup home={home} visible={visible} onClose={onClose} />;
}
export function ActionIcons({ home }: { home: HomePage }) {
  const [qr, setQr] = useState(false);
  return (
    <>
      <View className="action-items">
        <View className="action-item" onClick={() => callPhone(home)}>
          <Image className="media-image" src="/static/show/mobile-icon.png" />
        </View>
        <View className="action-item" onClick={() => setQr(true)}>
          <Image className="media-image" src="/static/show/wx-icon.png" />
        </View>
        <View className="action-item" onClick={() => openLocation(home)}>
          <Image
            className="media-image"
            src="/static/common/location-icon.png"
          />
        </View>
        <Button
          className="action-item share-btn"
          openType="share"
          onClick={() => {
            if (process.env.TARO_ENV === "h5")
              notice("请在微信小程序中分享主页");
          }}
        >
          <Image className="media-image" src="/static/show/share-icon.png" />
        </Button>
      </View>
      <QrPopup home={home} visible={qr} onClose={() => setQr(false)} />
    </>
  );
}
export function SiteNav({
  dark = false,
  home,
  active = "home",
  bordered = false,
}: {
  dark?: boolean;
  home: HomePage;
  active?: "home" | "works" | "services" | "about";
  bordered?: boolean;
}) {
  const { params } = useRouter();
  const window = Taro.getWindowInfo();
  const safeHeight = Math.max(window.screenHeight - (window.safeArea?.bottom ?? window.screenHeight), 0);
  const ipad = Taro.getDeviceInfo().model.toLowerCase().includes("ipad");
  const icons: Record<string, string> = {
    home: "/static/tabbar/index.png",
    works: "/static/tabbar/work.png",
    services: "/static/tabbar/combo.png",
    about: "/static/tabbar/msg.png",
  };
  const menus: HomeMenu[] = home.menus || [
    { kind: "home", name: "首页" },
    { kind: "works", name: "作品" },
    { kind: "services", name: "套餐" },
    { kind: "about", name: "关于" },
  ];
  const activeIndex = menus.findIndex(item => item.kind === active && (!params.menu || item.kind !== "works" || item.id === params.menu));
  function navigate(item: HomeMenu, index: number) {
    if (index === activeIndex) return;
    const {kind, jump} = item;
    const query = `home=${encodeURIComponent(home.id)}${params.template ? `&template=${encodeURIComponent(params.template)}` : ""}${params.isShare ? `&isShare=${encodeURIComponent(params.isShare)}` : ""}${params.ownerPreview === "1" ? "&ownerPreview=1" : ""}`;
    const url = kind === "works" || kind === "services"
      ? `/pages/${kind === "services" ? "services" : "works"}/index?kind=${kind}&${query}${item.id ? `&menu=${encodeURIComponent(item.id)}` : ""}${item.collectionId ? `&cid=${encodeURIComponent(item.collectionId)}` : ""}`
      : `/pages/${kind === "about" ? "about" : "portfolio"}/index?${query}`;
    if (jump) void Taro.navigateTo({url});
    else void Taro.redirectTo({url});
  }
  return (
    <View className={`site-nav ${dark ? "is-dark" : ""} ${bordered ? "bordered" : ""}`} style={dark ? undefined : {height: "100rpx", paddingBottom: `${ipad ? 0 : 2 * safeHeight}rpx`}}>
      {menus.map((item, index) => (
        <View
          className={`nav-item ${index === activeIndex ? "active" : ""}`}
          key={item.id || `${item.kind}-${index}`}
          onClick={() => navigate(item, index)}
        >
          {!dark && <Image className="nav-icon" src={index === activeIndex ? item.selectedIcon || icons[item.kind].replace(".png", "-checked.png") : item.icon || icons[item.kind]} />}
          <Text>{item.name}</Text>
        </View>
      ))}
    </View>
  );
}
