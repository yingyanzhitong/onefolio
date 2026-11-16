import {systemAsset} from "./system-assets";
import type { TemplateCatalogItem } from "../../src/types/template";

// 当前小程序实际模板截图，使用自有 AI 演示图片，保留顺序与会员限制。
export const templateCatalog: TemplateCatalogItem[] = [
  {
    "id": 2,
    "name": "星图",
    "imageUrl": systemAsset("template-2.jpg"),
    "memberLevelLimit": 0,
    "recommendedRatio": "1:1"
  },
  {
    "id": 1,
    "name": "拾梦",
    "imageUrl": systemAsset("template-1.jpg"),
    "memberLevelLimit": 1,
    "recommendedRatio": "9:16"
  },
  {
    "id": 3,
    "name": "远山",
    "imageUrl": systemAsset("template-3.jpg"),
    "memberLevelLimit": 1,
    "recommendedRatio": "1:1"
  },
  {
    "id": 5,
    "name": "初见",
    "imageUrl": systemAsset("template-5.jpg"),
    "memberLevelLimit": 1,
    "recommendedRatio": "3:4"
  },
  {
    "id": 8,
    "name": "摇曳",
    "imageUrl": systemAsset("template-8.jpg"),
    "memberLevelLimit": 1,
    "recommendedRatio": "3:2"
  },
  {
    "id": 4,
    "name": "牧野",
    "imageUrl": systemAsset("template-4.jpg"),
    "memberLevelLimit": 2,
    "recommendedRatio": "3:2"
  },
  {
    "id": 6,
    "name": "归尘",
    "imageUrl": systemAsset("template-6.jpg"),
    "memberLevelLimit": 2,
    "recommendedRatio": "9:16"
  },
  {
    "id": 7,
    "name": "云浮",
    "imageUrl": systemAsset("template-7.jpg"),
    "memberLevelLimit": 2,
    "recommendedRatio": "3:4"
  },
  {
    "id": 9,
    "name": "观雪",
    "imageUrl": systemAsset("template-9.jpg"),
    "memberLevelLimit": 2,
    "recommendedRatio": "无"
  },
  {
    "id": 10,
    "name": "迷失",
    "imageUrl": systemAsset("template-10.jpg"),
    "memberLevelLimit": 2,
    "recommendedRatio": "16:9"
  }
];
