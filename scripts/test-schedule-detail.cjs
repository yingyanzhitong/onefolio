const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const tick=()=>new Promise(setImmediate);
const fixture={id:'schedule-a',customerName:'程心',phone:'13800000000',company:'三体',servicePlace:'4光年餐厅',lat:'30',lon:'120',startTime:'2026-11-13 12:00:00',isPending:0,amount:899,paidAmount:100,unpaidAmount:799,isSettle:0,status:'confirmed',timeSlot:'noon',typeName:'婚礼',servicePackageName:'摄影套餐',contacts:[{role:'新娘',name:'小林',phone:'13900000000'}],remark:'提前到场',remarkImages:['https://example.com/photo.jpg']};
function detail(change={},options={}) {
  const row={...fixture,...change}, requests=[],routes=[],modals=[],phones=[],previews=[],maps=[],notices=[];
  const slots=[];let cursor=0,reloads=0,confirm=true;
  const jsx={jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
  const react={useRef(value){const index=cursor++;return slots[index] ||= {current:value};},useState(value){const index=cursor++;if(!(index in slots))slots[index]=value;return [slots[index],next=>{slots[index]=next;}];}};
  const taro={showModal:async value=>{modals.push(value);return {confirm};},navigateBack:async()=>routes.push('back'),makePhoneCall:async value=>phones.push(value),previewImage:async value=>previews.push(value),openLocation:async value=>{maps.push(value);if(options.mapError)throw options.mapError;}};
  const imports={
    react,'react/jsx-runtime':jsx,
    '@tarojs/components':Object.fromEntries(['View','Button','Image','Text'].map(name=>[name,name])),
    '@tarojs/taro':{__esModule:true,default:taro,useRouter:()=>({params:{id:row.id}})},
    '../../components/PageState':{default:'PageState'},
    '../../domain/image-url':{imageUrl:value=>value},
    '../../services/api':{session:()=>({token:'owner'}),api:async(path,method,data)=>{requests.push({path,method,data});return data;}},
    './api':{root:'/v1/me/schedules',useScheduleData:()=>({value:row,reload:async()=>{reloads++;}}),notice:value=>notices.push(value),failure:error=>notices.push(error.message),go:route=>routes.push(route),phoneFailure:error=>notices.push(error.message)},
    './model':{dateInfo:()=>({lunar:'十月初五',week:'周五'}),money:value=>String(value),statusOf:row=>row.status,statusLabel:row=>({confirmed:'已定',reserved:'预留',blocked:'不接单'})[row.status],timeSlots:[{value:'noon',label:'中午'}]},
  };
  const locationExports={};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/packages/schedule/location.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:locationExports,require:name=>imports[name]||{}});
  imports['./location']=locationExports;
  const exports={};
  const code=ts.transpileModule(fs.readFileSync('src/packages/schedule/detail.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(code,{exports,require:name=>imports[name]||{}});
  return {render(){cursor=0;return exports.default();},requests,routes,modals,phones,previews,maps,notices,get reloads(){return reloads;},cancel(){confirm=false;}};
}
function nodes(tree){if(Array.isArray(tree))return tree.flatMap(nodes);if(!tree?.props)return [];return [tree,...nodes(tree.props.children)];}
const byClass=(page,name)=>nodes(page.render()).filter(node=>(node.props.className||'').split(' ').includes(name));
const text=tree=>Array.isArray(tree)?tree.map(text).join(''):tree?.props?text(tree.props.children):tree===null||tree===undefined||typeof tree==='boolean'?'':String(tree);

test('详情使用创建页的日期、双列资料、单行价格和备注布局，完整展示已有资料',()=>{
  const page=detail();assert.equal(byClass(page,'schedule-editor').length,1);assert.equal(byClass(page,'schedule-detail').length,1);
  assert.equal(byClass(page,'manage-compact-row').length,2);assert.equal(byClass(page,'manage-price-row').length,1);
  assert.equal(byClass(page,'manage-date-options').length,1);assert.equal(byClass(page,'manage-contact').length,1);
  assert.equal(nodes(page.render()).filter(node=>node.type==='Input').length,0);
  const content=text(page.render());for(const value of ['2026-11-13','中午','12:00','三体','4光年餐厅','程心','13800000000','婚礼','摄影套餐','899','100','提前到场','新娘','小林'])assert(content.includes(value),value);
});

test('详情保留电话、地图、图片预览、结清、编辑和删除操作，取消删除不保存',async()=>{
  const page=detail();byClass(page,'manage-call')[0].props.onClick();byClass(page,'manage-place-link')[0].props.onClick();
  nodes(byClass(page,'manage-images')[0]).find(node=>node.type==='Image').props.onClick();await tick();
  assert.equal(page.phones[0].phoneNumber,fixture.phone);assert.equal(page.maps[0].latitude,30);assert.equal(page.previews[0].current,fixture.remarkImages[0]);
  byClass(page,'manage-settled')[0].props.onClick();await tick();assert.equal(page.requests[0].data.isSettle,1);assert.equal(page.reloads,1);
  byClass(page,'schedule-edit')[0].props.onClick();assert.equal(page.routes.at(-1),'edit?id=schedule-a');
  page.cancel();byClass(page,'schedule-delete')[0].props.onClick();await tick();assert.equal(page.requests.length,1);
  const remove=detail();byClass(remove,'schedule-delete')[0].props.onClick();await tick();assert.equal(remove.requests[0].method,'DELETE');assert.equal(remove.routes.at(-1),'back');
});

test('空资料预留、日期待定和旧不接单记录详情可展示',()=>{
  const page=detail({status:'reserved',isPending:1,startTime:'',customerName:'',phone:'',company:'',servicePlace:'',lat:'',lon:'',contacts:[],remark:'',remarkImages:[],typeName:'',servicePackageName:''});
  assert.equal(byClass(page,'manage-start-time-picker').length,0);assert.equal(byClass(page,'manage-confirm').length,1);
  const content=text(page.render());for(const value of ['日期待定','预留','未选择','公司','地点','联系人','电话','档期备注'])assert(content.includes(value));
  assert(!content.includes('预留天数'));
  const blocked=detail({status:'blocked'});assert.equal(byClass(blocked,'manage-compact-row').length,0);assert.equal(byClass(blocked,'manage-price-row').length,0);assert(text(blocked.render()).includes('不接单'));assert.equal(byClass(blocked,'schedule-edit').length,1);
  const settled=detail({isSettle:1});assert.equal(byClass(settled,'manage-settled')[0].props.disabled,true);
});

test('详情地点本身可导航，零坐标有效，空白或非法坐标不提供导航',async()=>{
  const page=detail({lat:'0',lon:'0'});
  const link=byClass(page,'manage-place-link')[0];assert(link);assert.equal(byClass(page,'manage-place-icon').length,1);
  link.props.onClick();await tick();
  assert.equal(page.maps[0].latitude,0);assert.equal(page.maps[0].longitude,0);assert.equal(page.maps[0].name,fixture.servicePlace);
  for(const coordinates of [{lat:'',lon:'120'},{lat:' ',lon:'120'},{lat:'NaN',lon:'120'},{lat:'91',lon:'120'},{lat:'30',lon:'181'}]) {
    const plain=detail(coordinates);assert.equal(byClass(plain,'manage-place-link').length,0);assert(text(plain.render()).includes(fixture.servicePlace));
  }
});

test('关闭微信地图不报错，地图实际打开失败有提示',async()=>{
  const cancel=detail({}, {mapError:{errMsg:'openLocation:fail cancel'}});
  byClass(cancel,'manage-place-link')[0].props.onClick();await tick();assert.equal(cancel.notices.length,0);
  const failed=detail({}, {mapError:{errMsg:'openLocation:fail unavailable'}});
  byClass(failed,'manage-place-link')[0].props.onClick();await tick();assert.equal(failed.notices[0],'地图暂不可用，请稍后重试');
});
