const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const exportsObject = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/domain/home-completion.ts','utf8'), {
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
}).outputText, {exports:exportsObject});
const {homeCompletion} = exportsObject;
const empty = () => ({logo:'',name:'',phone:'',wechat:'',qrCode:'',district:'',address:'',synopsis:'',covers:[],coverVideo:'',works:[],services:[]});

test('空主页和默认模板导航不计分，空白字符串不计分', () => {
  assert.equal(homeCompletion({...empty(),name:'  ',covers:[' '],templateId:1,menus:[{kind:'home',name:'首页'}],brandIntroduction:{title:'品牌介绍',cover:'',subtitle:''}}),0);
});
test('十项已保存内容全部填写得到100%，删除作品后回落', () => {
  const home={...empty(),logo:'logo.jpg',name:'摄影',phone:'123',wechat:'wx-id',address:'酒店',synopsis:'摄影工作室',covers:['cover.jpg'],brandIntroduction:{synopsis:'介绍'},works:[{published:true}],services:[{published:true}]};
  assert.equal(homeCompletion(home),100);
  assert.equal(homeCompletion({...home,works:[]}),90);
  assert.equal(homeCompletion({...home,works:[{published:false}]}),90);
});
test('同项替代资料不重复计分，二维码、地区、视频均可完成对应项', () => {
  const home={...empty(),wechat:'wx-id',qrCode:'qr.jpg',district:'广东,深圳',address:'深圳',coverVideo:'cover.mp4',brandIntroduction:{images:['intro.jpg'],videoUrl:'intro.mp4'}};
  assert.equal(homeCompletion(home),40);
  assert.equal(homeCompletion({...home,wechat:'',address:''}),40);
  assert.equal(homeCompletion({...empty(),services:[{published:false}]}),0);
});
test('没有发布状态字段的历史作品和套餐仍计分', () => {
  assert.equal(homeCompletion({...empty(),works:[{}],services:[{}]}),20);
});
