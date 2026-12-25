const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");

for (const file of ["src/domain/image-url.ts", "../onefolio-pc/src/adapters/image-url.ts"]) {
  const context = {exports: {}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020},
  }).outputText, context);
  const {imageUrl, originalImageUrl} = context.exports;
  const cos = "https://onefolio-dev-1319909213.cos.ap-shanghai.myqcloud.com/yingji/published/demo/image.jpg";
  const signed = cos + "?q-signature=abc123&q-sign-time=10%3B20&q-url-param-list=";

  test(`${file} 自有COS、CDN和旧域名按指定尺寸请求`, () => {
    for (const source of [cos, "https://media.one-folio.cloud/photo.jpg", "https://custom-cdn.example/yingji/published/demo/photo.jpg", "https://image.toshow.cc/photo.jpg"])
      assert.equal(imageUrl(source, 200), source + "?imageView2/2/w/200/q/85");
  });
  test(`${file} 签名参数与fragment完整保留，已有尺寸不会叠加`, () => {
    const thumbnail = signed + "&imageView2/2/w/200/q/85";
    assert.equal(imageUrl(signed, 200), thumbnail);
    assert.equal(imageUrl(signed + "#photo", 200), thumbnail + "#photo");
    assert.equal(imageUrl(thumbnail), thumbnail);
    assert.equal(imageUrl(thumbnail, 600), signed + "&imageView2/2/w/600/q/85");
  });
  test(`${file} 修复桌面端第二个问号且不破坏签名`, () => {
    assert.equal(imageUrl(signed + "?imageView2/2/w/400/q/85"), signed + "&imageView2/2/w/400/q/85");
    assert.equal(imageUrl(signed + "&imageView2%2F2%2Fw%2F400%2Fq%2F85=", 200), signed + "&imageView2/2/w/200/q/85");
  });
  test(`${file} 原图预览去掉缩略及压缩操作并保留水印`, () => {
    const watermark = "watermark/2/text/dGVzdA/fontsize/40";
    const source = signed + "&imageMogr2/thumbnail/600x/quality/75|" + watermark;
    assert.equal(originalImageUrl(source), signed + "&" + watermark);
    assert.equal(imageUrl(source, 200), signed + "&imageView2/2/w/200/q/85|imageMogr2/quality/75|" + watermark);
    assert.equal(imageUrl(imageUrl(signed, 200), watermark), signed + "&imageView2/2/w/200/q/85|" + watermark);
    assert.equal(originalImageUrl(imageUrl(signed, 200)), signed);
  });
  test(`${file} 大图按尺寸切换签名，保留水印和原图入口`, () => {
    const thumb = "b".repeat(32), preview = "c".repeat(32);
    const source = cos + "?sign=original&t=123&of_thumb=" + thumb + "&of_preview=" + preview;
    const small = cos + ".thumb.jpg?sign=" + thumb + "&t=123";
    const large = cos + ".preview.jpg?sign=" + preview + "&t=123";
    assert.equal(imageUrl(source, 150), small + "&imageView2/2/w/150/q/85");
    assert.equal(imageUrl(source + "?imageView2/2/w/400/q/85&format=webp"), small + "&format=webp&imageView2/2/w/400/q/85");
    assert.equal(imageUrl(source, 1200), large + "&imageView2/2/w/1200/q/85");
    const resize = "imageView2/2/w/2048/h/2048/q/85";
    assert.equal(imageUrl(source, resize), large + "&" + resize);
    assert.equal(originalImageUrl(source), source);
    const mark = "watermark/2/text/dGVzdA";
    assert.equal(imageUrl(source + "&" + mark, resize), large + "&" + resize + "|" + mark);
    assert.equal(imageUrl(originalImageUrl(source), mark), large + "&" + mark);
    assert.equal(imageUrl(source + "&" + mark, 400), small + "&imageView2/2/w/400/q/85|" + mark);
    assert.equal(originalImageUrl(source + "?imageView2/2/w/400/q/85"), source);
  });
  test(`${file} 本地文件、data、blob和外部头像保持可访问`, () => {
    for (const source of ["", "/static/a.png", "wxfile://tmp/a.png", "data:image/png;base64,abc", "blob:https://example.com/id", "https://wx.qlogo.cn/avatar/0"])
      assert.equal(imageUrl(source, 200), source);
  });
}
