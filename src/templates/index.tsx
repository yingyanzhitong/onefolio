import Taro from "@tarojs/taro";
import type { CSSProperties, ComponentType } from "react";
import { View } from "@tarojs/components";
import type { TemplateId, TemplateProps } from "../types/home";
import { homeCollection } from "../domain/collections";
import Template1 from "./Template1";
import Template2 from "./Template2";
import Template3 from "./Template3";
import Template5 from "./Template5";
import Template6 from "./Template6";
import Template7 from "./Template7";
import Template8 from "./Template8";
import Template9 from "./Template9";
import Template10 from "./Template10";
import "./styles/original.scss";
import "./styles/compat.scss";
import "../components/home/Template8Menu.scss";

export const templates: {
  id: TemplateId;
  name: string;
  description: string;
  component: ComponentType<TemplateProps>;
  source: number;
}[] = [
  {
    id: 1,
    name: "拾梦",
    description: "全屏轮播 / 即刻前往 / 暗色导航",
    component: Template1,
    source: 1,
  },
  {
    id: 2,
    name: "星图",
    description: "头像简介 / 联系方式 / 分类作品网格",
    component: Template2,
    source: 2,
  },
  {
    id: 3,
    name: "远山",
    description: "大图分类 / 装饰标题 / 服务套餐",
    component: Template3,
    source: 3,
  },
  {
    id: 4,
    name: "牧野",
    description: "双列分类 / 奇数补位 / 关于区域",
    component: Template3,
    source: 3,
  },
  {
    id: 5,
    name: "初见",
    description: "四项联系菜单 / 按分类展示作品",
    component: Template5,
    source: 5,
  },
  {
    id: 6,
    name: "归尘",
    description: "渐隐轮播 / 作品网格 / 品牌介绍",
    component: Template6,
    source: 6,
  },
  {
    id: 7,
    name: "云浮",
    description: "圆形分类导航 / 作品套餐 / 关于",
    component: Template7,
    source: 7,
  },
  {
    id: 8,
    name: "摇曳",
    description: "左侧抽屉 / 内部滚动 / 分类筛选",
    component: Template8,
    source: 8,
  },
  {
    id: 9,
    name: "观雪",
    description: "圆形分类 / 纵向作品网格 / 探索更多",
    component: Template9,
    source: 9,
  },
  {
    id: 10,
    name: "迷失",
    description: "全屏轮播 / 轨道指示 / 分类大图",
    component: Template10,
    source: 10,
  },
];
export function HomeTemplate(props: TemplateProps) {
  const Template = templates.find(
    (item) => item.id === props.templateId,
  )!.component;
  const safeTop =
    process.env.TARO_ENV === "weapp"
      ? Taro.getWindowInfo().statusBarHeight || 0
      : 0;
  const window = Taro.getWindowInfo();
  const safeBottom = Math.max(window.screenHeight - (window.safeArea?.bottom ?? window.screenHeight), 18);
  return (
    <View
      style={{ "--safe-top": `${safeTop}px`, "--original-nav-spacer": `${100 + 2 * safeBottom}rpx` } as CSSProperties}
      className={`home-template theme-${props.templateId}`}
    >
      <Template {...props} home={homeCollection(props.home)} />
    </View>
  );
}
