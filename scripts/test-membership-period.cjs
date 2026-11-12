const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const exportsObject={};
const code=ts.transpileModule(fs.readFileSync('src/domain/membership-period.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
vm.runInNewContext(code,{exports:exportsObject,Date,Math,Number});
const {addMembershipMonths,remainingMembershipMonths}=exportsObject;
const stamp=value=>Date.parse(value);

test('一年按12个自然月开通，跨闰年保留日历日期，月底正确对齐',()=>{
  for(const [start,months,end] of [
    ['2026-11-12T00:27:00+08:00',12,'2027-11-12T00:27:00+08:00'],
    ['2023-03-01T00:27:00+08:00',12,'2024-03-01T00:27:00+08:00'],
    ['2024-02-29T00:27:00+08:00',12,'2025-02-28T00:27:00+08:00'],
    ['2024-01-31T12:30:25.123+08:00',1,'2024-02-29T12:30:25.123+08:00'],
    ['2025-01-31T00:27:00+08:00',1,'2025-02-28T00:27:00+08:00'],
    ['2026-12-31T12:30:00+08:00',2,'2027-02-28T12:30:00+08:00'],
  ])assert.equal(addMembershipMonths(stamp(start),months),stamp(end),start);
});

test('扩容按剩余自然月估算，365天和366天的一年均为12个月',()=>{
  for(const [now,expiry,expected] of [
    ['2026-11-12T00:27:00+08:00','2027-11-12T00:27:00+08:00',12],
    ['2023-03-01T00:27:00+08:00','2024-03-01T00:27:00+08:00',12],
    ['2026-11-12T00:27:00+08:00','2027-11-08T23:59:59+08:00',12],
    ['2026-11-12T00:27:00+08:00','2027-11-12T23:59:59+08:00',12],
    ['2026-11-12T00:27:00+08:00','2027-11-13T00:00:00+08:00',13],
    ['2026-11-12T00:27:00+08:00','2028-11-12T23:59:59+08:00',24],
    ['2024-02-29T00:27:00+08:00','2025-02-28T23:59:59+08:00',12],
    ['2024-01-31T00:27:00+08:00','2024-02-29T23:59:59+08:00',1],
    ['2025-01-31T00:27:00+08:00','2025-02-28T23:59:59+08:00',1],
    ['2026-02-01T00:10:00+08:00','2026-03-01T23:59:59+08:00',1],
    ['2026-11-12T00:27:00+08:00','2026-12-11T23:59:59+08:00',1],
    ['2026-11-12T00:27:00+08:00','2026-12-13T00:00:00+08:00',2],
    ['2026-11-12T00:27:00+08:00','2026-11-12T23:59:59+08:00',1],
  ])assert.equal(remainingMembershipMonths(expiry,stamp(now)),expected,now+' → '+expiry);
  assert.equal(6*remainingMembershipMonths('2027-11-08T23:59:59+08:00',stamp('2026-11-12T00:27:00+08:00')),72);
});

test('到期、缺失及无效期限返回未知，前后端采用同一自然月规则',()=>{
  const now=stamp('2026-11-12T00:27:00+08:00');
  for(const expiry of [undefined,'','无效日期','2026-11-12T00:27:00+08:00','2026-11-11T23:59:59+08:00'])assert.equal(remainingMembershipMonths(expiry,now),null);
  assert.match(fs.readFileSync('backend/src/storage.ts','utf8'),/remainingMembershipMonths\(membershipHome\(tenant\)\.membershipExpiresAt\)/);
  assert.match(fs.readFileSync('src/packages/tools/accounts.tsx','utf8'),/addMembershipMonths\(Date\.now\(\), 12\)/);
  const view=fs.readFileSync('src/packages/membership/storage.tsx','utf8');assert(view.includes('一年套餐为12个月'));assert(!view.includes('每30天'));
});
