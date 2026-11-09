const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const calls = [];
let authenticatedHome = 'a';
const options = {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020};
const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions: options}).outputText;
const cover = {exports: {}};
vm.runInNewContext(compile('src/services/covers.ts'), {exports: cover.exports, require(name) {
  if (name === '@tarojs/taro') return {};
  if (name === './api') return {};
  throw new Error(name);
}});
const service = {exports: {}};
vm.runInNewContext(compile('src/services/service-packages.ts'), {exports: service.exports, require(name) {
  if (name === './covers') return cover.exports;
  if (name === './api') return {session: () => ({homeId: authenticatedHome}), api: async (...args) => {calls.push(args); return {};}};
  throw new Error(name);
}});
const api = service.exports;
test('旧套餐封面和缺失字段可编辑，草稿切换账号时重建', () => {
  const value = api.beginServiceDraft('a', {id: 'old', name: '旧套餐', cover: 'https://example.com/a.jpg', description: '说明', amount: 0});
  assert.equal(value.amount, '0'); assert.equal(value.deposit, ''); assert.equal(value.published, true);
  assert.equal(value.images[0].reference.url, 'https://example.com/a.jpg');
  api.changeServiceDraft({...value, tips: '提示'}); assert.equal(api.readServiceDraft().tips, '提示');
  api.beginServiceDraft('b'); assert.equal(api.readServiceDraft().homeId, 'b'); assert.equal(api.readServiceDraft().name, '');
  api.clearServiceDraft(); assert.equal(api.readServiceDraft(), null);
});
test('保存新套餐复用同一请求标识，空金额为面议、零金额保留', async () => {
  const value = api.beginServiceDraft('a');
  await api.saveServiceDraft({...value, name: '套餐', amount: '', deposit: '0'});
  const [path, method, data] = calls.at(-1);
  assert.equal(path, '/v1/me/services'); assert.equal(method, 'POST');
  assert.equal(data.amount, null); assert.equal(data.deposit, 0); assert.equal(data.requestKey, value.requestKey);
  await api.saveServiceDraft({...value, amount: '12.30'}); assert.equal(calls.at(-1)[2].amount, 12.3);
  assert.equal(calls.at(-1)[2].requestKey, value.requestKey);
});
test('无效金额在序列化前拒绝，避免NaN被转换成面议', () => {
  const value = api.beginServiceDraft('a'); const count = calls.length;
  for (const amount of ['.', 'abc', '-1', '1.234', 'Infinity', '1e3']) assert.throws(() => api.saveServiceDraft({...value, amount}), /金额/);
  assert.equal(calls.length, count);
});
test('编辑提交已确认媒体引用与原有图片引用，保留补充说明', async () => {
  const value = api.beginServiceDraft('a', {id: 'old', name: '套餐', cover: 'https://example.com/old.jpg', amount: 100});
  await api.saveServiceDraft({...value, tips: '提示', images: [...value.images, {key: 'new', url: 'https://example.com/new.jpg', reference: {mediaId: 'confirmed'}}]});
  const [path, method, data] = calls.at(-1);
  assert.equal(path, '/v1/me/services/old'); assert.equal(method, 'PATCH'); assert.equal(data.requestKey, undefined);
  assert.equal(data.images[0].url, 'https://example.com/old.jpg'); assert.equal(data.images[1].mediaId, 'confirmed'); assert.equal(data.tips, '提示');
});

test('账号切换后拒绝保存旧账号草稿，避免同名套餐ID跨账号写入', () => {
  const value = api.beginServiceDraft('a'); const count = calls.length;
  authenticatedHome = 'b';
  try {assert.throws(() => api.saveServiceDraft(value), /账号已切换/); assert.equal(calls.length, count);}
  finally {authenticatedHome = 'a';}
});
