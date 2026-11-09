const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
const original = process.env.ORIGINAL_MINIPROGRAM_SOURCE || path.resolve(root, "../wechat-replica/wxc53e069917cafc6a/restored");
const code = fs.readFileSync(path.join(root, "src/pages/works/waterfall.ts"), "utf8");
const migrated = {exports: {}};
vm.runInNewContext(ts.transpileModule(code, {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, {exports: migrated.exports});
const api = migrated.exports;
const plain = value => JSON.parse(JSON.stringify(value));

// Execute the extracted component, preserving its actual batch and measurement logic.
async function legacyWaterfall(works, vertical, gap) {
  const refs = [], hooks = [], boxes = new Map();
  let component, model, props;
  const vendor = {
    defineComponent: value => value,
    getCurrentInstance: () => ({}),
    ref: value => {const ref = {value}; refs.push(ref); return ref;},
    watch: (read, callback) => hooks.push(callback),
    nextTick: callback => Promise.resolve().then(callback),
    _export_sfc: component => component,
    index: {
      getSystemInfoSync: () => ({windowWidth: 390}),
      createSelectorQuery: () => {
        let selector, callback;
        const query = {in: () => query, select: value => {selector = value; return query;}, selectAll: value => {selector = value; return query;}, boundingClientRect: fn => {callback = fn; return query;}, exec: () => {
          if (selector === ".waterfall-container") return callback({width: vertical ? 294 : 390});
          callback(model.columns.value.flat().map(work => {
            const image = Number.parseFloat(model.getImageStyle(work).height);
            const measured = image + (Number(work.id) % 3) * 35;
            const height = measured * 390 / 750;
            boxes.set(work.id, height * (750 / 390));
            return {height, dataset: {itemKey: work.id}};
          }));
        }};
        return query;
      },
    },
  };
  vm.runInNewContext(fs.readFileSync(path.join(original, "components/m-waterfall/m-waterfall.js"), "utf8"), {
    require: name => {assert(name.endsWith("common/vendor.js")); return vendor;},
    wx: {createComponent: value => {component = value;}},
  });
  props = Object.fromEntries(Object.entries(component.props).map(([key, value]) => [key, typeof value.default === "function" ? value.default() : value.default]));
  Object.assign(props, {list: works, gap, paddingHorizontal: 10, aspectRatioKey: "coverAspectRatio", isLimit: true, minHeight: vertical ? 200 : 244, maxHeight: vertical ? 414 : 540});
  model = component.setup(props, {emit: () => {}});
  async function update(items) {
    props.list = items; await hooks[0](items.length);
    await new Promise(setImmediate);
  }
  await update(works);
  return {model, boxes, update, snapshot: () => ({columns: plain(model.columns.value), heights: plain(refs[1].value), width: model.columnWidth.value})};
}

for (const vertical of [false, true]) for (const gap of [10, 20]) test(`源码瀑布流对照：${vertical ? "竖分类" : "横分类"}、间距${gap}、15→30→37项`, async () => {
  const all = Array.from({length: 37}, (_, i) => ({id: String(i), coverAspectRatio: i % 2 ? 0.67 : 4}));
  const legacy = await legacyWaterfall(all.slice(0, 15), vertical, gap);
  let columns = api.appendWaterfall([[], []], all.slice(0, 15), [0, 0]);
  for (const count of [15, 30, 37]) {
    const snapshot = legacy.snapshot();
    assert.deepEqual(plain(columns), snapshot.columns);
    assert.deepEqual(plain(api.waterfallColumnHeights(columns, snapshot.width, vertical, gap, legacy.boxes)), snapshot.heights);
    for (const work of all.slice(0, count)) assert.equal(api.waterfallImageHeight(work, snapshot.width, vertical), Number.parseFloat(legacy.model.getImageStyle(work).height));
    if (count === 37) break;
    const nextCount = count === 15 ? 30 : 37;
    columns = api.appendWaterfall(columns, all.slice(count, nextCount), snapshot.heights);
    await legacy.update(all.slice(0, nextCount));
  }
  assert.equal(columns.flat().length, 37);
});

test("自适应单列高度直接对照原版函数：空比值、数值、16:9、上下限", () => {
  const source = fs.readFileSync(path.join(original, "components/work-list/index.js"), "utf8");
  const start = source.indexOf("function ue(e) {");
  const end = source.indexOf("function le()", start);
  assert(start >= 0 && end > start);
  for (const vertical of [false, true]) for (const value of [undefined, null, "", 0, -1, "bad", "16:9", "0:3", "1:0", 0.2, 0.67, 2, "1.5"]) {
    const width = vertical ? 545 : 702;
    const legacy = vm.runInNewContext(`${source.slice(start, end)}; ue`, {q: {value: vertical ? 1 : 0}, U: {value: width}});
    assert.equal(`${api.autoImageHeight({coverAspectRatio: value}, width, vertical)}rpx`, legacy(value));
  }
});
