const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
function load(file, dependencies = {}) {
  const module = {exports: {}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText, {exports:module.exports,require:name=>dependencies[name]});
  return module.exports;
}
const urls=load('src/domain/image-url.ts');
const service=load('src/domain/service-detail.ts',{'./image-url':urls});
const {workImage}=load('src/domain/work-image.ts',{'./service-detail':service,'./image-url':urls});
const operation='watermark/2/text/UUE/fontsize/46/dissolve/25/gravity/center';

test('未配置水印时保持既有原版域名、自有CDN及私有签名处理',()=>{
  for(const url of ['https://image.toshow.cc/a.jpg','https://media.example.com/a.jpg','https://media.example.com/a.jpg?q-signature=fixture'])assert.equal(workImage(url,'?imageMogr2/format/webp'),service.serviceImage(url,'?imageMogr2/format/webp'));
});
test('原版图片处理链使用管道追加水印，保留缩放及格式参数',()=>{
  assert.equal(workImage('https://image.toshow.cc/a.jpg','?imageMogr2/format/webp',operation),'https://image.toshow.cc/a.jpg?imageMogr2/format/webp|'+operation);
});
test('真实COS签名链接保留原签名参数，水印作为下载时处理追加',()=>{
  const signed='https://media.example.com/a.png?q-signature=fixture&q-url-param-list=';
  assert.equal(workImage(signed,'?imageMogr2/format/webp',operation),signed+'&'+operation);
});
test('自有CDN无已有处理时使用查询参数，关闭水印恢复原地址',()=>{
  const url='https://media.example.com/a.png';assert.equal(workImage(url,'',operation),url+'?'+operation);assert.equal(workImage(url,'',''),url);
});
