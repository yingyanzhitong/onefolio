import {guideImage} from "./guide";

export const workDisplayOptions = {
  layouts: [
    {name: "单列适应", value: 4, imageUrl: guideImage("layout-4.jpg")},
    {name: "双列适应", value: 3, imageUrl: guideImage("layout-3.jpg")},
    {name: "双列竖图", value: 2, imageUrl: guideImage("layout-2.jpg")},
    {name: "单列横图", value: 0, imageUrl: guideImage("layout-0.jpg")},
    {name: "双列横图", value: 1, imageUrl: guideImage("layout-1.jpg")},
  ],
  classifications: [
    {name: "顶部菜单", value: 0, imageUrl: guideImage("classification-0.jpg")},
    {name: "左侧菜单", value: 1, imageUrl: guideImage("classification-1.jpg")},
  ],
  headers: [
    {name: "显示头图", value: true, imageUrl: guideImage("header-true.jpg")},
    {name: "隐藏头图", value: false, imageUrl: guideImage("header-false.jpg")},
  ],
  // 该动态目录的鉴权响应尚未取得，保留空列表，不生成推测文案或预览图。
  namePositions: [] as {name: string; value: number; imageUrl: string}[],
  helpImage: guideImage("display-help.jpg"),
};
