const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript');
const options={module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX};
const compile=file=>ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:options}).outputText;
const flags={exports:{}};vm.runInNewContext(compile('src/config/features.ts'),{exports:flags.exports});
const urls={exports:{}};vm.runInNewContext(compile('src/domain/image-url.ts'),{exports:urls.exports});
const domain={exports:{}};vm.runInNewContext(compile('src/domain/service-detail.ts'),{exports:domain.exports,require:()=>urls.exports});
const value=domain.exports;
test('普通和旧套餐缺失参数时不产生详情参数行',()=>{
  for(const service of [{},{serviceParameters:{type:0}},{serviceParameters:{}}])assert.equal(value.serviceParameterRows(service).length,0);
});
test('摄影参数沿用原片、精修、服装及化妆条件',()=>{
  const rows=value.serviceParameterRows({serviceParameters:{type:1,shootTime:'2小时',ypTotal:100,jxTotal:20,finishWay:'网盘',dressNumber:2,makeup:1}});
  assert.deepEqual(JSON.parse(JSON.stringify(rows.map(row=>[row.name,row.value]))),[['拍摄时长','2小时'],['原片张数','100张'],['精修张数','20张'],['产品交付','网盘'],['服装数量','2套'],['化妆跟妆','提供化妆']]);
});
test('摄像参数保留机位与分钟，化妆条件按源码只用于摄影',()=>{
  const rows=value.serviceParameterRows({serviceParameters:{type:2,takePosition:'双机位',timeTotal:5,makeup:1}});
  assert.equal(rows.find(row=>row.name==='拍摄机位').value,'双机位');assert.equal(rows.find(row=>row.name==='成片时长').value,'5min');assert(!rows.some(row=>row.name==='化妆跟妆'));
});
test('礼服款式保留男女顺序及空列表兼容',()=>{
  const rows=value.serviceParameterRows({serviceParameters:{type:3,brand:'品牌',choseManList:[0,4],choseWoManList:[0,5]}});
  assert.equal(rows.map(row=>row.value).join(','),'品牌,西装,男士中式,主纱,妈妈装');
  assert.equal(value.serviceParameterRows({serviceParameters:{type:3,choseManList:null,choseWoManList:null}}).length,1);
});
test('正文按资源地址排除封面，保留重复正文和原版处理参数',()=>{
  const images=value.serviceBodyImages({cover:'https://example.com/cover.jpg?s=1',images:['https://example.com/cover.jpg?s=2','a.jpg','a.jpg']});
  assert.equal(images.join(','),'a.jpg,a.jpg');
  assert.equal(value.serviceImage('https://imageqr.toshow.cc/a.jpg','?resize'),'https://imageqr.toshow.cc/a.jpg?resize');
  const signed='https://vhome-test-1304556156.cos.ap-shanghai.myqcloud.com/a.jpg?q-signature=example';
  assert.equal(value.serviceImage(signed,'?resize'),signed+'&resize');
});

let currentHome,share,preview,contactOptions;
const component={exports:{}};
const params={home:'fixture',id:'service',ownerPreview:'1'};
vm.runInNewContext(compile('src/packages/services/detail.tsx'),{exports:component.exports,require(name){
  if(name==='react/jsx-runtime')return require(name);
  if(name==='react')return {useEffect(){},useState:value=>[value,()=>{}],useRef:value=>({current:value})};
  if(name==='@tarojs/components')return {Button:'Button',Image:'Image',Label:'Label',View:'View'};
  if(name==='@tarojs/taro')return {__esModule:true,default:{getWindowInfo:()=>({screenHeight:844,safeArea:{bottom:810}}),getMenuButtonBoundingClientRect:()=>({top:51,height:32}),previewImage:async value=>{preview=value;},showActionSheet:async options=>{contactOptions=options;throw {errMsg:'showActionSheet:fail cancel'};}},useDidShow(){},useRouter:()=>({params}),useShareAppMessage:callback=>{share=callback;},useShareTimeline(){}};
  if(name==='../../components/PageState')return {default:'PageState'};
  if(name==='../../components/home')return {MediaImage:'MediaImage'};
  if(name==='../../components/home/actions')return {notice(){}};
  if(name==='../../config/features')return flags.exports;
  if(name==='../../domain/service-detail')return value;
  if(name==='../../domain/image-url')return urls.exports;
  if(name==='../../services/home')return {useHome:()=>({home:currentHome})};
  if(name==='../../services/api')return {session:()=>null};
  if(name==='../../services/use-refresh-on-show')return {useRefreshOnShow(){}};
  if(name==='../../services/likes'||name.endsWith('.scss'))return {};
  throw new Error(name);
}});
function nodes(node,className){if(Array.isArray(node))return node.flatMap(item=>nodes(item,className));if(!node?.props)return [];return [...(node.props.className===className?[node]:[]),...nodes(node.props.children,className)];}
function text(node){if(Array.isArray(node))return node.map(text).join('');if(node?.props)return text(node.props.children);return typeof node==='string'||typeof node==='number'?String(node):'';}
function render(amount,deposit){currentHome={id:'fixture',services:[{id:'service',name:'套餐',cover:'https://example.com/cover.jpg',images:['https://example.com/cover.jpg','https://example.com/body.jpg'],amount,deposit,description:'详情',tips:'提示'}]};return component.exports.default();}
test('金额、定金与面议按原版真值条件展示，分享不泄漏管理者预览标记',()=>{
  for(const amount of [null,0,100]){const tree=render(amount,0);assert.equal(text(nodes(tree,'amount')[0]),amount?'￥100':'价格面议');assert.equal(nodes(tree,'deposit').length,amount?1:0);}
  const tree=render(100,99);assert.equal(text(nodes(tree,'deposit')[0]),'定金￥99');assert(share().path.startsWith('/packages/services/detail?'));assert(!share().path.includes('ownerPreview'));
});
test('详情正文图片使用widthFix，封面预览指向列表中实际链接',async()=>{
  const tree=render(100,null),body=nodes(tree,'img-item')[0].props.children;assert.equal(body.props.mode,'widthFix');
  const header=nodes(tree,'section')[0].props.children[0];await header.props.onClick();
  assert.equal(preview.current,currentHome.services[0].cover);assert.equal(preview.urls.length,2);assert.equal(preview.showmenu,false);
});

test('线上预约隐藏后，旧主页预约开关仍为开启时可正常联系',async()=>{
  render(100,0);currentHome.bookingEnabled=true;currentHome.phone='18800001105';
  const tree=component.exports.default(),button=nodes(tree,'action-item rounded-btn')[0];
  assert.equal(text(button),'联系我们');
  contactOptions=undefined;button.props.onClick();await new Promise(setImmediate);
  assert(contactOptions.itemList.includes('电话联系'));
});
