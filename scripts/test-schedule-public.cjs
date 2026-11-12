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
  let cursor = 0, token = 'owner', value = initial;
  const slots = [], errors = [], modals = [], calls = [], routes = [];
  const react = {
    useMemo:fn => fn(),
    useRef(initial) {const index=cursor++;return slots[index] ||= {current:initial};},
    useState(initial) {
      const index=cursor++;
      if (!(index in slots)) slots[index]=initial;
      return [slots[index], next => {slots[index]=typeof next === 'function' ? next(slots[index]) : next;}];
    },
  };
  const component = compile('src/components/ScheduleCalendar.tsx', {
    react, 'react/jsx-runtime':jsx,
    '@tarojs/components':Object.fromEntries(['View','Text','Image','Button','Switch','Picker','ScrollView'].map(name => [name,name])),
    '@tarojs/taro':{default:{showModal:async value=>{modals.push(value);return options.modal ? options.modal(value) : {confirm:true};},makePhoneCall:async value=>{calls.push(value);}}, __esModule:true},
    './WorkbenchHeader':{workbenchContentTop:() => 91},
    '../services/api':{session:() => ({token}), api:request},
    '../packages/schedule/api':{
      root:'/v1/me/schedules', today:() => '2026-11-11', failure:error => errors.push(error.message), phoneFailure:error=>errors.push(error.message), go:path=>routes.push(path),
      useScheduleData:() => ({value, setValue:update => {value=update(value);}, reload:async () => {}}),
    },
    '../packages/schedule/model':{groupSchedules:items=>items.length?[{month:'2026-11',rows:items,amount:0}]:[], dateInfo:()=>({day:'13',week:'周五',lunar:'十月初五'}),statusOf:row=>row.status||'confirmed',statusLabel:()=> '已定',timeLabel:()=> '中午 12:00',money:value=>String(value)},
  }).default;
  return {
    render() {cursor=0;return component({active:true});},
    switch() {return nodes(this.render()).find(node => node.type === 'Switch');},
    switchAccount() {token='other';value=null;},
    errors, modals, calls, routes,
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
