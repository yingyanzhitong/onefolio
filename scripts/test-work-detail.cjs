const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
function load(file, dependencies = {}) {
  const value = {exports: {}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}}).outputText, {exports: value.exports, require: name => dependencies[name]});
  return value.exports;
}
const display = load('src/domain/work-display.ts');
const detail = load('src/domain/work-detail.ts', {'./work-display': display});
const images = load('src/domain/service-detail.ts', {'./image-url': load('src/domain/image-url.ts')});
const plain = value => JSON.parse(JSON.stringify(value));
function work(patch = {}) {return {id: 'fixture', name: '作品', cover: 'https://media.example/cover.jpg', images: [], description: '', categoryId: '', ...patch};}
const home = {showWorkNames: true};

test('新旧作品参数映射到同一详情标识', () => {
  assert.deepEqual(plain(detail.workDetailRoute({id: 'a', home: 'owner', isShare: '1'})), {homeId: 'owner', workId: 'a', shared: true});
  assert.deepEqual(plain(detail.workDetailRoute({workId: 'a', userId: 'owner'})), {homeId: 'owner', workId: 'a', shared: false});
});
test('二维码scene按原版优先级覆盖其他参数并进入分享状态', () => {
  const value = detail.workDetailRoute({scene: 'u%3Dvisitor-home%26i%3Dphoto', id: 'other', home: 'other'});
  assert.deepEqual(plain(value), {homeId: 'visitor-home', workId: 'photo', shared: true});
});
test('二维码原始未编码scene和无效转义保留原版容错', () => {
  assert.equal(detail.workDetailRoute({scene: 'u=owner&i=photo'}).workId, 'photo');
  assert.equal(detail.workDetailRoute({scene: 'u=owner%ZZ&i=photo'}).homeId, 'owner%ZZ');
});

test('旧数据封面和正文签名不同仍按资源地址去重', () => {
  const result = detail.workPhotos(work({cover: 'https://media.example/a.jpg?signature=cover', images: ['https://media.example/a.jpg?signature=body', 'https://media.example/b.jpg']}), home);
  assert(result.showHeader); assert.deepEqual(plain(result.body.map(item => item.url)), ['https://media.example/b.jpg']);
});
test('隐藏头图保留原图并去掉重复资源', () => {
  const result = detail.workPhotos(work({images: ['https://media.example/cover.jpg', 'https://media.example/cover.jpg?token=old']}), {showWorkNames: true, workDisplay: {showHeaders: false}});
  assert(!result.showHeader); assert.equal(result.body.length, 1);
});
test('纯视频旧数据的封面作为海报，保持视频媒体类型', () => {
  const media = detail.workMedia(work({videoUrl: 'https://media.example/movie.mp4'}));
  assert.equal(media.length, 1); assert.equal(media[0].type, 1); assert.equal(media[0].poster, 'https://media.example/cover.jpg');
});
test('原版详情元数据优先，图片原顺序和封面标记保留', () => {
  const media = [{id: 'a', type: 0, url: 'a', isCover: false}, {id: 'b', type: 0, url: 'b', isCover: true}, {id: 'c', type: 0, url: 'c'}];
  const value = work({detail: {media, showHeader: true}});
  assert.equal(detail.workMedia(value), media); const result = detail.workPhotos(value, home);
  assert.equal(result.cover.url, 'b'); assert.deepEqual(plain(result.body.map(item => item.url)), ['a', 'c']);
});
test('独立置顶图用于详情顶部，保留封面和其余正文，避免重复渲染置顶图', () => {
  const media = [{id: 'cover', type: 0, url: 'cover.jpg', isCover: true}, {id: 'body', type: 0, url: 'body.jpg?signature=body', aspectRatio: 2}];
  const value = work({cover: 'cover.jpg', headerImage: 'header.jpg', detail: {media, showHeader: true}});
  const separate = detail.workPhotos(value, home);
  assert.equal(separate.cover.url, 'header.jpg');
  assert.equal(value.cover, 'cover.jpg');
  assert.deepEqual(plain(separate.body.map(item => item.id)), ['cover', 'body']);

  value.headerImage = 'body.jpg?signature=header';
  const reused = detail.workPhotos(value, home);
  assert.equal(reused.cover.aspectRatio, 2);
  assert.deepEqual(plain(reused.body.map(item => item.id)), ['cover']);
  value.detail.showHeader = false;
  assert.equal(detail.workPhotos(value, home).body.length, 2);
});
test('单作品头图开关覆盖主页默认而不修改其他作品', () => {
  const first = work({detail: {media: [{id: 'a', type: 0, url: 'a'}], showHeader: false}});
  assert(!detail.workPhotos(first, home).showHeader);
  assert(detail.workPhotos(work({images: ['photo']}), home).showHeader);
  assert.equal(home.workDisplay, undefined);
});
test('比例支持原版数值和冒号格式，拒绝无效比例', () => {
  assert.equal(detail.imageRatio('3:2'), 1.5); assert.equal(detail.imageRatio('0.75'), .75);
  for (const value of [null, '', 0, -1, 'bad', '3:0', Infinity]) assert.equal(detail.imageRatio(value), 0);
});
test('瀑布流按375rpx列宽及2rpx间距放入较短列，相同时先左列', () => {
  const photos = [1, 2, 3, 4].map((id, index) => ({id, width: 100, height: index === 0 ? 200 : 100}));
  const columns = detail.waterfallPhotos(photos);
  assert.deepEqual(plain(columns.map(column => column.map(item => item.id))), [[1, 4], [2, 3]]);
});
test('组合排版只将相邻竖图配对，保留横图与顺序', () => {
  const photos = [[1, 100, 200], [2, 100, 150], [3, 200, 100], [4, 100, 200], [5, 200, 100]].map(([id, width, height]) => ({id, width, height}));
  assert.deepEqual(plain(detail.compositionPhotos(photos).map(row => row.map(item => item.id))), [[1, 2], [3], [4], [5]]);
});
test('分页沿用11张首屏、单列11张增量及其他布局20张增量', () => {
  assert.equal(detail.nextWorkPhotoLimit(11, 24, 0), 22);
  assert.equal(detail.nextWorkPhotoLimit(22, 24, 0), 24);
  assert.equal(detail.nextWorkPhotoLimit(24, 24, 0), 24);
  assert.equal(detail.nextWorkPhotoLimit(11, 44, 1), 31);
  assert.equal(detail.nextWorkPhotoLimit(31, 44, 2), 44);
});
test('原版500张渲染上限按整批停止，剩余不足一批可加载到500', () => {
  assert.equal(detail.nextWorkPhotoLimit(495, 501, 0), 495);
  assert.equal(detail.nextWorkPhotoLimit(491, 501, 1), 491);
  assert.equal(detail.nextWorkPhotoLimit(495, 500, 0), 500);
  assert.equal(detail.nextWorkPhotoLimit(500, 500, 2), 500);
});
test('产品COS签名地址保留签名并追加图片处理参数', () => {
  const suffix = '?imageMogr2/format/webp';
  for (const url of ['https://product.cos.ap-shanghai.myqcloud.com/a.jpg?q-signature=fixture', 'https://vhome-test-1304556156.cos.ap-shanghai.myqcloud.com/a.jpg?q-signature=fixture']) assert.equal(images.serviceImage(url, suffix), url + '&' + suffix.slice(1));
  assert.equal(images.serviceImage('https://image.toshow.cc/a.jpg', suffix), 'https://image.toshow.cc/a.jpg' + suffix);
});
