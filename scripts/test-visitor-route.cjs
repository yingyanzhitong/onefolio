const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
const value = {exports: {}};
const source = ts.transpileModule(fs.readFileSync('src/domain/visitor-route.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
vm.runInNewContext(source, {exports: value.exports, Uint8Array, require: () => ({default: {base64ToArrayBuffer: input => Uint8Array.from(Buffer.from(input, 'base64')).buffer}})});
const {visitorHomeId} = value.exports;
const encode = value => Buffer.from(value).toString('base64');

test('公众号三条入口解析自有homeId，uid与当前登录账号无关', () => {
  for (const home of ['demo', 'qa-profile-20261104', 'abc_DEF-123', 'a'.repeat(80)]) assert.equal(visitorHomeId({uid: encode(home), isShare: '1'}), home);
});
test('保留现有home参数优先级及userId旧参数，无参数继续默认规则', () => {
  assert.equal(visitorHomeId({home: 'owner', uid: encode('other'), userId: 'third'}), 'owner');
  assert.equal(visitorHomeId({userId: 'legacy'}), 'legacy');
  assert.equal(visitorHomeId({}), undefined);
  assert.equal(visitorHomeId({home: '', uid: encode('other')}), '');
});
test('兼容Taro路由读到的无填充及部分填充Base64，恢复正确主页', () => {
  for (const home of ['a', 'ab', 'qa-profile-20261104', 'a'.repeat(80)]) {
    const uid = encode(home);
    assert.equal(visitorHomeId({uid: uid.replace(/=+$/, '')}), home);
    assert.equal(visitorHomeId({uid: uid.endsWith('==') ? uid.slice(0, -1) : uid}), home);
  }
});
test('非法、超长、非ASCII及非法标识不回退到当前账号', () => {
  for (const uid of ['', '%%%', 'abc', '!!!!', encode('../other'), encode('中文'), encode('a'.repeat(81)), 'A'.repeat(112)])
    assert.equal(visitorHomeId({uid, userId: 'other'}), '');
});
