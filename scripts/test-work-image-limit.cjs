const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");
const source = ts.transpileModule(fs.readFileSync("src/packages/works/prepare-images.ts", "utf8"), {
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},
}).outputText;
const MiB = 1024 ** 2;
const small = {path:"small.jpg", size:32 * MiB, mime:"image/jpeg"};
const large = {...small, path:"large.jpg", size:small.size + 1};
function setup(confirm, sizes = []) {
  const prompts = [], calls = [];
  const taro = {
    showModal: async options => {prompts.push(options); return {confirm};},
    getImageInfo: async () => ({width:6000}),
    compressImage: async options => {calls.push(options);return {tempFilePath:"result.jpg"};},
  };
  const context = {exports:{},require:name=>name==="@tarojs/taro" ? {default:taro}
    : {coverFile:async path=>({...small,path,size:sizes.shift() ?? 40*MiB})}};
  vm.runInNewContext(source,context);
  return {prepare:context.exports.prepareWorkImages,prompts,calls};
}
test("恰好32MB直接上传，超限批量取消时只跳过大图",async()=>{
  const s=setup(false);
  assert.equal((await s.prepare([small]))[0],small);
  assert.equal(s.prompts.length,0);
  const files=await s.prepare([large,small,large],100*MiB);
  assert.equal(files.length,1);
  assert.equal(files[0],small);
  assert.equal(s.prompts.length,1);
  assert.match(s.prompts[0].content,/2 张图片超过 32MB/);
  assert.equal(s.calls.length,0);
});
test("同意后从原文件压缩、逐次验大小并保留顺序",async()=>{
  const s=setup(true,[34*MiB,27*MiB]);
  const files=await s.prepare([large,small]);
  assert.deepEqual(s.calls.map(call=>call.src),[large.path,large.path]);
  assert.equal(files[0].path,"result.jpg");
  assert.equal(files[1],small);
  assert.equal(large.size,32*MiB+1);
});
test("压缩后仍超限时不上传原图，其他文件可继续",async()=>{
  const s=setup(true);
  const files=await s.prepare([small,large]);
  assert.equal(files.length,1);
  assert.equal(files[0],small);
  assert.equal(s.prompts.at(-1).title,"压缩失败");
});
