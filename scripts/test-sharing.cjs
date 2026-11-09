const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const urls = {exports: {}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/domain/image-url.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, urls);
const context = {exports: {}, require: () => urls.exports};
vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/domain/sharing.ts", "utf8"), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, context);
const {homeShareImage, DEFAULT_HOME_SHARE_IMAGE} = context.exports;
test("分享封面优先于首张轮播，清空后依次回退首图和默认图", () => {
  const home = {shareCover: "https://media.example/share.jpg?signature=temporary", covers: ["https://media.example/first.jpg"]};
  assert.equal(homeShareImage(home), home.shareCover);
  assert.equal(homeShareImage({...home, shareCover: ""}), home.covers[0]);
  assert.equal(homeShareImage({covers: []}), DEFAULT_HOME_SHARE_IMAGE);
  assert.equal(homeShareImage(null), DEFAULT_HOME_SHARE_IMAGE);
});
test("分享封面沿用5比4处理参数并保留已有查询参数", () => {
  assert.equal(homeShareImage({covers: ["https://image.toshow.cc/cover.png"]}), "https://image.toshow.cc/cover.png?imageView2/1/w/500/h/400/q/85");
  const image = "https://image.toshow.cc/cover.png?width=500";
  assert.equal(homeShareImage({covers: [image]}), image + "&imageView2/1/w/500/h/400/q/85");
  assert.equal(homeShareImage({covers: ["https://image.toshow.cc/cover.png"]}, false), "https://image.toshow.cc/cover.png");
});
