export const guideImage = (name: string) =>
  `https://onefolio-dev-1319909213.cos.ap-shanghai.myqcloud.com/yingji/published/_guide/20261110/${name}`;

export const guideAssets = {
  steps: [
    [guideImage("brand.jpg"), guideImage("brand-name.jpg")],
    [guideImage("categories.gif"), guideImage("category-styles.gif")],
    [guideImage("create-work.gif")],
  ],
  finishedImages: [guideImage("home-2.jpg"), guideImage("home-7.jpg"), guideImage("home-9.jpg")],
  finishedIcon: guideImage("finished.png"),
  classifications: [
    {value: 0, name: "横向列表", image: guideImage("classification-0.jpg")},
    {value: 1, name: "左侧菜单", image: guideImage("classification-1.jpg")},
  ],
};
