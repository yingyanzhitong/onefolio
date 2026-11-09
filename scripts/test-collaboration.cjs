const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const ts = require('typescript');
const moduleValue = {exports: {}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/domain/collaboration.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, {exports: moduleValue.exports});
const {collaborationLoginPhone} = moduleValue.exports;

test('多人共用使用当前登录手机号，号码必须属于本账号启用密码列表', () => {
  const info = {eligible: true, passwordPhones: ['18800001104', '18800001105']};
  assert.equal(collaborationLoginPhone(info, '18800001105'), '18800001105');
  assert.equal(collaborationLoginPhone(info, '18800001106'), '');
});
test('旧会话只有一个密码手机号时可复用，多个号码不擅自选取', () => {
  assert.equal(collaborationLoginPhone({eligible: true, passwordPhones: ['18800001104']}), '18800001104');
  assert.equal(collaborationLoginPhone({eligible: true, passwordPhones: ['18800001104', '18800001105']}), '');
});
test('未设置密码时没有可邀请手机号', () => {
  assert.equal(collaborationLoginPhone({eligible: true, passwordPhones: []}, '18800001104'), '');
});
test('插图与原版分享图按实际下载字节保留，全部进入当前分包', () => {
  const manifest = JSON.parse(fs.readFileSync('evidence/visual-reference/2026-11-05/collaboration-assets.json'));
  assert.equal(manifest.files.length, 5);
  for (const item of manifest.files) {
    const bytes = fs.readFileSync(item.file);
    assert.equal(bytes.length, item.bytes); assert.equal(createHash('sha256').update(bytes).digest('hex'), item.sha256);
    assert(item.file.startsWith('src/packages/collaboration/assets/'));
  }
});
test('会员及密码提示与原版原文对应，邀请回调不携带手机号或密码', () => {
  const source = fs.readFileSync('../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored/pages/sub-index/people-manage/index.js', 'utf8');
  const target = fs.readFileSync('src/packages/collaboration/index.tsx', 'utf8');
  for (const text of ['多人共用同一个手机号', '添加不同岗位的员工', '多人管理为高级/专业版会员功能，请升级后使用', '当前尚未设置登录密码，请设置后邀请成员登录管理。', '暂不支持，此功能需在App完成，点击【确定】下载App', '邀请你一起管理']) {assert(source.includes(text)); assert(target.includes(text));}
  const callback = target.match(/useShareAppMessage\(\(\) => \((.*?)\)\);/)?.[1]; assert(callback);
  assert(!callback.includes('phone')); assert(!callback.includes('password'));
});
