const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const directory = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored/pages/common/photo-date';
const source = fs.readFileSync(`${directory}/index.js`, 'utf8');
const lunar = require(path.resolve(`${directory}/lunar-alendar.js`));
const moduleObject = {exports: {}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/packages/calendar/poster.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText, {exports: moduleObject.exports, require: name => name === './lunar-calendar' ? lunar : {}});
const {calendarDate, calendarPoster, centerCrop} = moduleObject.exports;
const plain = value => JSON.parse(JSON.stringify(value));

async function sourceGraph(now, name, quote, local = false) {
  const computed = [], refs = [], loads = [];
  let page;
  class SourceDate extends Date {constructor(...args) {super(...(args.length ? args : [now.getTime()]));}}
  const vendor = {
    ref: value => {const item = {value}; refs.push(item); return item;},
    computed$1: callback => {const item = {get value() {return callback();}}; computed.push(item); return item;},
    onLoad: callback => loads.push(callback),
    _export_sfc: page => page,
  };
  const context = {
    Date: SourceDate, wx: {createPage: value => {page = value;}},
    require: name => {
      if (name.includes('common/vendor')) return vendor;
      if (name.includes('store/index')) return {store: {state: {indexInfo: {indexName: nameForStore}, devicePixelRatio: 3}}};
      if (name.includes('lunar-alendar')) return lunar;
      if (name.includes('service/user')) return {fetchCardInfo: async () => ({data: {shareUrl: ''}}), fetchQueryShareText: async () => ({data: quote})};
      return {};
    },
  };
  const nameForStore = name;
  vm.runInNewContext(source, context);
  page.setup({});
  loads.forEach(callback => callback({shareUrlCover: 'https://media.example.com/calendar.jpg'}));
  await new Promise(resolve => setImmediate(resolve));
  if (local) {refs[0].value = 'wxfile://cropped'; refs[6].value = 'wxfile://blurred'; refs[7].value = 1; refs[8].value = 1;}
  return plain(computed[0].value);
}

test('海报绘制清单与原版执行结果一致，覆盖空文案、换行边界、长文案及本地图片', async () => {
  const now = new Date(2026, 10, 5, 8), date = calendarDate(now);
  for (const local of [false, true]) for (const quote of ['', '一'.repeat(8), '二'.repeat(9), '三'.repeat(16), '四'.repeat(17), '五'.repeat(40), '摄影📷与生活']) {
    const photo = local ? {src: 'wxfile://cropped', background: 'wxfile://blurred', local: true} : {src: 'https://media.example.com/calendar.jpg?imageView2/1/w/800/q/75', background: 'https://media.example.com/calendar.jpg?imageMogr2/thumbnail/325x579!/quality/100/blur/50x200', local: false};
    assert.deepEqual(plain(calendarPoster(photo, '摄影日历QA', quote, date, '')), await sourceGraph(now, '摄影日历QA', quote, local));
  }
});
test('农历沿用原版算法，闰日、春节和支持范围外显示保持', () => {
  for (const [year, month, day] of [[2024, 1, 10], [2024, 1, 29], [2026, 10, 5], [1899, 0, 1], [2101, 0, 1]]) {
    const now = new Date(year, month, day), expected = lunar.calendar.solar2lunar(year, month + 1, day);
    assert.equal(calendarDate(now).lunar, expected && expected.IMonthCn && expected.IDayCn ? expected.IMonthCn + expected.IDayCn : '农历日期');
  }
});
test('换图按原版中心裁剪，横图、竖图和相同比例均保留合法源区域', () => {
  for (const [width, height] of [[1200, 800], [800, 1200], [522, 784]]) {
    const crop = centerCrop(width, height, 522, 784);
    assert(crop.x >= 0 && crop.y >= 0 && crop.x + crop.width <= width + 1e-8 && crop.y + crop.height <= height + 1e-8);
    assert(Math.abs(crop.width / crop.height - 522 / 784) < 1e-8);
    assert(Math.abs(crop.x * 2 + crop.width - width) < 1e-8);
    assert(Math.abs(crop.y * 2 + crop.height - height) < 1e-8);
  }
});

test('海报正负坐标和画布尺寸遵循原版upx2px取整', () => {
  const vendor = fs.readFileSync(path.resolve(directory, '../../../common/vendor.js'), 'utf8');
  const expression = vendor.match(/const upx2px = ([\s\S]*?),\n  API_ADD_INTERCEPTOR/)[1];
  for (const width of [375, 390, 414]) {
    const context = {module: {exports: null}, defineSyncApi: (_, callback) => callback, API_UPX2PX: 'upx2px', Upx2pxProtocol: [], EPS: 1e-4, BASE_DEVICE_WIDTH: 750, deviceWidth: width, deviceDPR: 3, isIOS: true};
    vm.runInNewContext(`const upx2px=${expression};module.exports=upx2px;`, context);
    for (const value of [0, -30, 2, 16, 522, 650, 1140]) assert.equal(moduleObject.exports.posterPixels(value, width, 3), context.module.exports(value * 3));
  }
});

test('图片路由解码一次并保留已有转义和查询参数，格式错误使用账号封面', () => {
  const module = {exports: {}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/services/photo-calendar.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, {exports: module.exports, require: () => ({})});
  const {calendarCover} = module.exports;
  const url = 'https://media.example.com/a%20b.png?token=fixture&item=two';
  assert.equal(calendarCover(encodeURIComponent(url), 'fallback'), url);
  assert.equal(calendarCover(url, 'fallback'), url);
  assert.equal(calendarCover('%E0%A4%A', 'fallback'), 'fallback');
  assert.equal(calendarCover(undefined, 'fallback'), 'fallback');
});

test('原生裁剪或模糊导出失败时保留原版图片回退顺序', async () => {
  for (const fail of ['image', 'crop', 'blur']) {
    const module = {exports: {}};
    const context = {clearRect() {}, drawImage() {}, setGlobalAlpha() {}, draw(_, callback) {callback();}};
    const native = {
      getImageInfo: async () => {if (fail === 'image') throw Error('读取失败'); return {width: 1200, height: 800, path: 'wxfile://original'};},
      createCanvasContext: () => context,
      canvasToTempFilePath: async ({canvasId}) => {
        if (canvasId === (fail === 'crop' ? 'calendarCrop' : fail === 'blur' ? 'calendarBlur' : '')) throw Error('导出失败');
        return {tempFilePath: canvasId === 'calendarCrop' ? 'wxfile://cropped' : 'wxfile://blurred'};
      },
    };
    vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/packages/calendar/poster.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, {exports: module.exports, require: name => name === './lunar-calendar' ? lunar : {default: native}});
    const value = plain(await module.exports.prepareCalendarPhoto('wxfile://original'));
    assert.deepEqual(value, {src: fail === 'blur' ? 'wxfile://cropped' : 'wxfile://original', background: fail === 'blur' ? 'wxfile://cropped' : 'wxfile://blurred', local: true});
  }
});
