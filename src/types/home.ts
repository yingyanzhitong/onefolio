import type {WatermarkSettings} from "./watermark";
export type TemplateId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export interface Category {
  collectionId?: string;
  id: string;
  name: string;
  cover: string;
  children?: Category[];
}
export interface Work {
  accessPasswordEnabled?: boolean;
  locked?: boolean;
  published?: boolean;
  pinned?: boolean;
  categoryOrder?: Record<string, number>;
  requestKey?: string;
  detail?: {
    layout: 0 | 1 | 2;
    showHeader: boolean;
    imageSavingAllowed: boolean;
    showCreatedAt: boolean;
    showViewCount: boolean;
    viewCount: number;
    shareHomeVisible: boolean;
    videoCover?: string;
    media: WorkMedia[];
  };
  date?: string;
  updatedAt?: string;
  collectionId?: string;
  categoryIds?: string[];
  categoryNames?: string[];
  picTotal?: number;
  onlyHaveVideo?: boolean;
  cutCover?: string;
  headerImage?: string;
  coverAspectRatio?: number | string;
  videoUrl?: string;
  id: string;
  name: string;
  cover: string;
  images: string[];
  categoryId: string;
  description: string;
}
export interface WorkMedia {
  id: string;
  type: 0 | 1 | 2;
  url: string;
  aspectRatio?: number | string;
  isCover?: boolean;
  poster?: string;
  feedId?: string;
}
export interface ServicePackage {
  serviceParameters?: ServiceParameters;
  imageSavingAllowed?: boolean;
  images?: string[];
  tips?: string;
  deposit?: number | null;
  published?: boolean;
  createdAt?: number;
  categoryId?: string;
  categoryIds?: string[];
  id: string;
  name: string;
  cover: string;
  amount: number | null;
  description: string;
}
export interface ServiceParameters {
  type: 0 | 1 | 2 | 3;
  shootTime?: string | number | null;
  ypTotal?: string | number | null;
  jxTotal?: string | number | null;
  takePosition?: string | number | null;
  timeTotal?: string | number | null;
  finishWay?: string | null;
  dressNumber?: string | number | null;
  makeup?: string | number | null;
  brand?: string | null;
  choseManList?: (string | number)[] | null;
  choseWoManList?: (string | number)[] | null;
}
export interface HomeMenu {
  enabled?: boolean;
  orderNumber?: number;
  fixed?: boolean;
  id?: string;
  collectionId?: string;
  icon?: string;
  selectedIcon?: string;
  kind: "home" | "works" | "services" | "about";
  name: string;
  jump?: boolean;
}
export interface WorkDisplay {
  classifyStyle: 0 | 1;
  layoutType: 0 | 1 | 2 | 3 | 4;
  opusShowPosition: 0 | 1 | 2;
  hideAll: boolean;
  showHeaders?: boolean;
}
export interface HomePage {
  scheduleVisible?: boolean;
  worksPaged?: boolean;
  workCollectionId?: string;
  workDefaults?: Pick<NonNullable<Work["detail"]>, "imageSavingAllowed" | "showCreatedAt" | "showViewCount" | "shareHomeVisible">;
  watermark?: WatermarkSettings;
  watermarkSuffix?: string;
  serviceSort?: 0 | 1 | 2 | 3;
  visitorAnalyticsEnabled?: boolean;
  serviceCategories?: Category[];
  bookingEnabled?: boolean;
  showAllCategories?: boolean;
  previewWorkLimit?: number;
  workListMemberActive?: boolean;
  servicePackagesEnabled?: boolean;
  workDisplay?: WorkDisplay;
  /** 已归一化的原版VIPLEVELIDMAP值0至6，不是原版会员接口的原始memberStatus。 */
  memberStatus?: number;
  membershipExpiresAt?: string;
  brandIntroduction?: {cover: string; title: string; subtitle: string; synopsis?: string; textAlign?: "left" | "center" | "right"; images?: string[]; videoUrl?: string};
  menus?: HomeMenu[];
  id: string;
  name: string;
  synopsis: string;
  logo: string;
  covers: string[];
  shareCover?: string;
  coverVideo: string;
  videoUrl: string;
  videoPoster?: string;
  phone: string;
  wechat: string;
  qrCode: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  district?: string;
  douyinQr?: string;
  redbookQr?: string;
  finderUserName?: string;
  templateId: TemplateId;
  categories: Category[];
  works: Work[];
  services: ServicePackage[];
  showWorkNames: boolean;
  workTitle: string;
  serviceTitle: string;
}
export interface TemplateProps {
  home: HomePage;
  templateId: TemplateId;
  onContentScroll?: (top: number) => void;
}
