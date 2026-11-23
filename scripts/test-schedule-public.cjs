const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const tick = () => new Promise(setImmediate);

function compile(file, imports) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions:{module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022, jsx:ts.JsxEmit.ReactJSX},
  }).outputText;
  vm.runInNewContext(code, {exports, Date, Map, require:name => imports[name] || {}});
  return exports;
}
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree?.props) return [];
  return [tree, ...nodes(tree.props.children)];
}
const jsx = {jsx:(type, props) => ({type, props}), jsxs:(type, props) => ({type, props})};
function calendar(initial, request, options = {}) {
  let cursor = 0, token = 'owner', value = initial, active=true;
  const dependencies=[],effects=[];
  const slots = [], errors = [], modals = [], calls = [], routes = [], maps = [];
  const react = {
    useMemo:fn => fn(),
    useEffect(fn,next) {const i=cursor++;if(!dependencies[i]||next.some((x,n)=>x!==dependencies[i][n])){dependencies[i]=next;effects.push(fn);}},
    useRef(initial) {const index=cursor++;return slots[index] ||= {current:initial};},
    useState(initial) {
      const index=cursor++;
      if (!(index in slots)) slots[index]=initial;
      return [slots[index], next => {slots[index]=typeof next === 'function' ? next(slots[index]) : next;}];
    },
  };
  const taro={showModal:async value=>{modals.push(value);return options.modal ? options.modal(value) : {confirm:true};},makePhoneCall:async value=>{calls.push(value);},openLocation:async value=>{maps.push(value);if(options.mapError)throw options.mapError;}};
  const location=compile('src/packages/schedule/location.ts',{'@tarojs/taro':{default:taro,__esModule:true},'./api':{notice:message=>errors.push(message)}});
  const swipe=compile('src/components/useScheduleSwipe.ts',{react});
  const component = compile('src/components/ScheduleCalendar.tsx', {
    react, 'react/jsx-runtime':jsx,
    '@tarojs/components':Object.fromEntries(['View','Text','Image','Button','Switch','Picker','ScrollView'].map(name => [name,name])),
    '@tarojs/taro':{default:taro,__esModule:true},
    '../packages/schedule/location':location,
    './useScheduleSwipe':swipe,
    './ScheduleSwipeGuide':{default:'ScheduleSwipeGuide'},
    './WorkbenchHeader':{workbenchContentTop:() => 91},
    '../services/api':{session:() => ({token}), api:request},
    '../packages/schedule/api':{
      root:'/v1/me/schedules', today:() => '2026-11-11', notice:message=>errors.push(message), failure:error => errors.push(error.message), phoneFailure:error=>errors.push(error.message), go:path=>routes.push(path),
      useScheduleData:() => ({value, setValue:update => {value=update(value);}, reload:async () => {}}),
    },
    '../packages/schedule/model':{groupSchedules:items=>items.length?[{month:'2026-11',rows:items,amount:0}]:[], dateInfo:()=>({day:'13',week:'周五',lunar:'十月初五'}),statusOf:row=>row.status||'confirmed',statusLabel:()=> '已定',timeLabel:()=> '中午 12:00',money:value=>String(value)},
  }).default;
  return {
    render() {cursor=0;const tree=component({active});effects.splice(0).forEach(fn=>fn());return tree;},
    setActive(next) {active=next;},
    get value(){return value;},
    switch() {return nodes(this.render()).find(node => node.type === 'Switch');},
    switchAccount() {token='other';value=null;},
    errors, modals, calls, routes, maps,
  };
}

test('公开档期默认关闭，加载前禁用，保存成功后更新受控开关', async () => {
  const loading=calendar(null);assert.equal(loading.switch().props.disabled,true);assert.equal(loading.switch().props.checked,false);
  const requests=[];
  let resolve;
  const page=calendar({items:[],settings:{}}, (path,method,data) => {
    requests.push({path,method,data});return new Promise(done => {resolve=done;});
  });
  assert.equal(page.switch().props.checked,false);
  page.switch().props.onChange({detail:{value:true}});
  page.switch().props.onChange({detail:{value:true}});
  assert.equal(requests.length,0);assert.equal(page.modals.length,1);await tick();
  assert.equal(requests.length,1);assert.equal(page.switch().props.disabled,true);assert.equal(page.switch().props.checked,true);
  assert.deepEqual(JSON.parse(JSON.stringify(requests[0])),{path:'/v1/me/schedules/settings',method:'PATCH',data:{isPublic:1}});
  resolve({isPublic:1});await tick();assert.equal(page.switch().props.checked,true);assert.equal(page.switch().props.disabled,false);
});

test('公开开关保存失败保持原值，切换账号后丢弃迟到结果', async () => {
  const failed=calendar({items:[],settings:{isPublic:0}}, async () => {throw Error('保存失败');});
  failed.switch().props.onChange({detail:{value:true}});await tick();assert.equal(failed.switch().props.checked,false);assert.deepEqual(failed.errors,['保存失败']);
  let resolve;
  const page=calendar({items:[],settings:{isPublic:0}}, () => new Promise(done => {resolve=done;}));
  page.switch().props.onChange({detail:{value:true}});await tick();page.switchAccount();resolve({isPublic:1});await tick();
  assert.equal(page.switch().props.checked,false);assert.equal(page.switch().props.disabled,true);
});

test('档期列表和详情拨号取消静默结束，实际拨号错误仍有反馈', () => {
  const messages=[];
  const {phoneFailure}=compile('src/packages/schedule/api.ts', {
    '@tarojs/taro':{__esModule:true,default:{showToast:options => messages.push(options.title)}},
  });
  for (const error of [{errMsg:'makePhoneCall:fail cancel'}, {message:'makePhoneCall:fail Cancel'}, {errMsg:'用户取消拨打'}, 'makePhoneCall:fail cancel']) phoneFailure(error);
  assert.deepEqual(messages,[]);
  phoneFailure({errMsg:'makePhoneCall:fail unavailable'});assert.deepEqual(messages,['操作失败，请重试']);
  for (const file of ['src/components/ScheduleCalendar.tsx','src/packages/schedule/detail.tsx']) assert.match(fs.readFileSync(file,'utf8'),/makePhoneCall\([\s\S]*?\.catch\(phoneFailure\)/);
});

test('共享主页和作品的档期入口由服务端公开标记控制，访客请求走公开接口', () => {
  const home=fs.readFileSync('src/components/home/index.tsx','utf8');
  const work=fs.readFileSync('src/packages/works/detail.tsx','utf8');
  assert.match(home,/home\.scheduleVisible && <Button className="public-schedule-link"/);
  assert.match(work,/home\.scheduleVisible && <View className="action-item"/);
  assert.match(fs.readFileSync('src/templates/Template1.tsx','utf8'),/home\.scheduleVisible && <View className="public-schedule-link"/);
  const publicPage=fs.readFileSync('src/packages/schedule/public.tsx','utf8');
  assert.match(publicPage,/\/v1\/public\/homes\/\$\{encodeURIComponent\(homeId\)\}\/schedules/);
  for (const field of ['customerName','phone','company','amount','remark','contacts']) assert.equal(publicPage.includes(field),false);
});


test('开启前展示隐私说明，取消时保持关闭且不发送保存请求，关闭时直接保存', async () => {
  const requests=[];
  const page=calendar({items:[],settings:{isPublic:0}},(...args)=>{requests.push(args);}, {modal:async()=>({confirm:false})});
  page.switch().props.onChange({detail:{value:true}});await tick();
  assert.equal(requests.length,0);assert.equal(page.switch().props.checked,false);assert.equal(page.switch().props.disabled,false);
  assert.equal(page.modals[0].confirmText,'开启公开');
  for(const label of ['可选时间','公司','地点','联系人','电话','金额','备注','保持私密'])assert(page.modals[0].content.includes(label));
  const close=calendar({items:[],settings:{isPublic:1}},async(path,method,data)=>{requests.push({path,method,data});return {isPublic:0};});
  close.switch().props.onChange({detail:{value:false}});await tick();
  assert.equal(close.modals.length,0);assert.equal(close.switch().props.checked,false);assert.equal(requests[0].data.isPublic,0);
});

test('隐私确认期间切换账号不会保存，联系人区域拨号会阻止进入详情', async () => {
  let resolve;
  const requests=[];
  const page=calendar({items:[],settings:{isPublic:0}},(...args)=>requests.push(args),{modal:()=>new Promise(done=>{resolve=done;})});
  page.switch().props.onChange({detail:{value:true}});page.switchAccount();resolve({confirm:true});await tick();assert.equal(requests.length,0);
  const row={id:'1',customerName:'程心',phone:'13800000000',company:'三体',servicePlace:'4光年餐厅',startTime:'2026-11-13 12:00:00'};
  const contactPage=calendar({items:[row],settings:{isPublic:0}});
  let stopped=0;
  const person=nodes(contactPage.render()).find(node=>node.props.className==='agenda-person');
  person.props.onClick({stopPropagation(){stopped++;}});await tick();
  assert.equal(stopped,1);assert.equal(contactPage.calls[0].phoneNumber,row.phone);assert.equal(contactPage.routes.length,0);
  const noPhone=calendar({items:[{...row,phone:''}],settings:{isPublic:0}});
  nodes(noPhone.render()).find(node=>node.props.className==='agenda-person').props.onClick({stopPropagation(){stopped++;}});
  assert.equal(noPhone.calls.length,0);assert.equal(stopped,1);
});

test('列表地点左侧定位图标与名称一起可点，打开微信地图且不会冒泡进入详情',async()=>{
  const row={id:'1',customerName:'程心',phone:'',company:'三体',servicePlace:'中海·文锦国际',lat:'30.5',lon:'120.8',startTime:'2026-11-13 12:00:00'};
  const page=calendar({items:[row],settings:{isPublic:0}});
  const link=nodes(page.render()).find(node=>node.props.className==='agenda-place-link');assert(link);
  assert(nodes(link).some(node=>node.props.className==='agenda-location-icon'));
  let stopped=false;link.props.onClick({stopPropagation(){stopped=true;}});await tick();
  assert(stopped);assert.equal(page.routes.length,0);assert.equal(page.maps[0].name,row.servicePlace);assert.equal(page.maps[0].latitude,30.5);
  nodes(page.render()).find(node=>(node.props.className||'').startsWith('agenda-row ')).props.onClick();
  assert.equal(page.routes[0],'detail?id=1');
  const plain=calendar({items:[{...row,lat:'',lon:''}],settings:{isPublic:0}});
  assert(!nodes(plain.render()).some(node=>node.props.className==='agenda-place-link'));
});

const swipeRow={id:'a',customerName:'程心',phone:'13800000000',company:'三体',servicePlace:'湖畔酒店',lat:'30',lon:'120',startTime:'2026-11-13 12:00:00'};
const rowNode=(page,id='a')=>nodes(page.render()).find(node=>node.props['data-id']===id);
const action=(page,name,index=0)=>nodes(page.render()).filter(node=>(node.props.className||'').split(' ').includes(name))[index];
const touch=(x,y)=>({touches:[{clientX:x,clientY:y}],preventDefault(){this.prevented=true;}});
function left(page,id='a') {rowNode(page,id).props.onTouchStart(touch(220,50));rowNode(page,id).props.onTouchMove(touch(70,52));rowNode(page,id).props.onTouchEnd();}

test('地点下方展示结清和新建标记，最近编辑及不接单记录不会触发 NEW',()=>{
  const now=Date.now(), oneHour=60*60*1000;
  const recent=new Date(now-oneHour).toISOString();
  const expired=new Date(now-24*oneHour).toISOString();
  const future=new Date(now+oneHour).toISOString();
  const items=[
    {...swipeRow,id:'settled',isSettle:1,createTime:recent},
    {...swipeRow,id:'open',isSettle:0,createTime:recent},
    {...swipeRow,id:'old',isSettle:1,createTime:expired,updateTime:recent},
    {...swipeRow,id:'legacy',isSettle:0,updateTime:recent},
    {...swipeRow,id:'future',isSettle:0,createTime:future},
    {...swipeRow,id:'blocked',status:'blocked',isSettle:0,createTime:recent},
  ];
  const page=calendar({items,settings:{}});
  const marks=id=>nodes(nodes(rowNode(page,id)).find(node=>node.props.className==='agenda-meta'))
    .filter(node=>['agenda-settled','agenda-new'].includes(node.props.className))
    .map(node=>node.props.children);
  assert.deepEqual(marks('settled'),['已结清','NEW']);
  assert.equal(nodes(rowNode(page,'settled')).find(node=>node.props.className==='agenda-date-main').props.children.length,2);
  assert.deepEqual(marks('open'),['NEW']);
  assert.deepEqual(marks('old'),['已结清']);
  for(const id of ['legacy','future','blocked']) assert.deepEqual(marks(id),[]);
});

test('左滑展开编辑删除，纵向滚动、短滑、右滑和触摸取消不会误操作',()=>{
  const page=calendar({items:[swipeRow],settings:{}});
  assert.equal(action(page,'agenda-row-edit').props.disabled,true);
  rowNode(page).props.onTouchStart(touch(200,100));const vertical=touch(194,40);rowNode(page).props.onTouchMove(vertical);rowNode(page).props.onTouchEnd();
  assert(!vertical.prevented);assert.equal(action(page,'agenda-row-edit').props.disabled,true);
  rowNode(page).props.onTouchStart(touch(200,50));rowNode(page).props.onTouchMove(touch(180,50));rowNode(page).props.onTouchEnd();
  assert.equal(rowNode(page).props.style.transform,'translateX(0px)');
  left(page);assert.equal(rowNode(page).props.style.transform,'translateX(-144px)');assert.equal(action(page,'agenda-row-edit').props.disabled,false);
  rowNode(page).props.onTouchStart(touch(70,50));rowNode(page).props.onTouchMove(touch(220,50));rowNode(page).props.onTouchEnd();
  assert.equal(rowNode(page).props.style.transform,'translateX(0px)');
  left(page);rowNode(page).props.onTouchCancel();assert.equal(action(page,'agenda-row-delete').props.disabled,true);
  assert.equal(page.routes.length,0);assert.equal(page.calls.length,0);assert.equal(page.maps.length,0);
  const more=calendar({items:[swipeRow,{...swipeRow,id:'b'}],settings:{}});
  let stopped=0;
  action(more,'agenda-more').props.onClick({stopPropagation(){stopped++;}});
  assert.equal(rowNode(more).props.style.transform,'translateX(-144px)');assert.equal(more.routes.length,0);
  action(more,'agenda-more',1).props.onClick({stopPropagation(){stopped++;}});
  assert.equal(rowNode(more).props.style.transform,'translateX(0px)');assert.equal(rowNode(more,'b').props.style.transform,'translateX(-144px)');
  action(more,'agenda-more',1).props.onClick({stopPropagation(){stopped++;}});
  assert.equal(rowNode(more,'b').props.style.transform,'translateX(0px)');assert.equal(stopped,3);
});

test('一次只展开一条，滑动结束的点击不会触发详情、导航或电话，编辑直达编辑页',()=>{
  const page=calendar({items:[swipeRow,{...swipeRow,id:'b'}],settings:{}});
  left(page);left(page,'b');
  assert.equal(rowNode(page).props.style.transform,'translateX(0px)');assert.equal(rowNode(page,'b').props.style.transform,'translateX(-144px)');
  rowNode(page,'b').props.onClick();
  nodes(page.render()).find(node=>node.props.className==='agenda-place-link').props.onClick({stopPropagation(){}});
  nodes(page.render()).find(node=>node.props.className==='agenda-person').props.onClick({stopPropagation(){}});
  assert.equal(page.routes.length,0);assert.equal(page.calls.length,0);assert.equal(page.maps.length,0);
  left(page);action(page,'agenda-row-edit').props.onClick();assert.equal(page.routes[0],'edit?id=a');
  assert.equal(rowNode(page).props.style.transform,'translateX(0px)');
});

test('列表删除需要再次确认，取消和失败保留数据，成功移除最后一条并展示空态',async()=>{
  const requests=[];
  const cancel=calendar({items:[swipeRow],settings:{}},(...args)=>requests.push(args),{modal:async()=>({confirm:false})});
  left(cancel);action(cancel,'agenda-row-delete').props.onClick();await tick();
  assert.equal(cancel.modals[0].title,'删除档期');assert(cancel.modals[0].content.includes('无法恢复'));
  assert.equal(requests.length,0);assert.equal(cancel.value.items.length,1);
  const failed=calendar({items:[swipeRow],settings:{}},async()=>{throw Error('删除失败');});
  left(failed);action(failed,'agenda-row-delete').props.onClick();await tick();assert.equal(failed.value.items.length,1);assert.equal(failed.errors[0],'删除失败');
  const success=calendar({items:[swipeRow],settings:{}},async(...args)=>{requests.push(args);});
  left(success);action(success,'agenda-row-delete').props.onClick();await tick();
  assert.equal(requests.length,1);assert.equal(requests[0][0],'/v1/me/schedules/a');assert.equal(requests[0][1],'DELETE');
  assert.equal(success.value.items.length,0);assert(nodes(success.render()).some(node=>node.props.className==='agenda-empty'));
});

test('删除确认防重复点击，确认期间切换账号不发送请求，纵向滚动会关闭操作栏',async()=>{
  let resolve;const requests=[];
  const page=calendar({items:[swipeRow],settings:{}},(...args)=>requests.push(args),{modal:()=>new Promise(done=>{resolve=done;})});
  left(page);const button=action(page,'agenda-row-delete');button.props.onClick();button.props.onClick();assert.equal(page.modals.length,1);
  page.switchAccount();resolve({confirm:true});await tick();assert.equal(requests.length,0);assert.equal(page.value,null);
  const scrolling=calendar({items:[swipeRow],settings:{}});left(scrolling);
  nodes(scrolling.render()).find(node=>node.props.className==='agenda-scroll').props.onScroll();
  assert.equal(rowNode(scrolling).props.style.transform,'translateX(0px)');
});
