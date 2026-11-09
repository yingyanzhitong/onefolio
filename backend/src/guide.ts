const image = (name: string) => `https://image.toshow.cc/1/homeCover/${name}`;

export const guideAssets = {
  steps: [
    [image("bc54e41fb5994725951b59c44c393892.png"), image("3e841caf6c1e44f49c6d8f54fae9c592.png")],
    [image("b9464ffe843644c79f17c4692730e5c3.gif"), image("3b45ad48e230425b88659108fe55e25f.gif")],
    [image("6d0057d668814f078889be5b1929c0c6.gif")],
  ],
  finishedImages: [image("e790602c7cd245d28703efe74c71cb63.png"), image("8c893ff916d048b0bfbede8ef4b2bded.png"), image("3c5b6fb11d5a4bc8b924f069624bd434.png")],
  finishedIcon: image("1cc3123baead46549a5c1c102ab1309f.png"),
  classifications: [
    {value: 0, name: "横向列表", image: "https://image.toshow.cc/qiniu/v_home/1/homeCover/db78770bbd87472a8dca9213070f026b.png"},
    {value: 1, name: "左侧菜单", image: "https://image.toshow.cc/qiniu/v_home/1/homeCover/91317baaf0c64b1d808dca1f30637926.png"},
  ],
};
