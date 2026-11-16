const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const tick = () => new Promise(setImmediate);

function editor(options = {}) {
  let cursor = 0, shown, owner = 'qa-owner', revision = 0;
  const slots = [], dependencies = [], effects = [], cleanups = [], calls = [], routes = [], notices = [];
  let menuSelection=0, manualResult={confirm:true,content:''};
  let categories = [{id:'wedding',name:'婚礼'},{id:'family',name:'亲子'}];
  const react = {
    createElement: (type, props, ...children) => ({type, props:{...props, children}}),
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
      return [slots[index], value => {slots[index] = typeof value === 'function' ? value(slots[index]) : value;}];
    },
    useRef(initial) {const index = cursor++; return slots[index] ||= {current:initial};},
    useEffect(effect, next) {
      const index = cursor++;
      if (!dependencies[index] || next.some((value,i) => value !== dependencies[index][i])) {
        dependencies[index] = next;
        effects.push(() => {cleanups[index]?.(); cleanups[index] = effect();});
      }
    },
  };
  const taro = {
    showActionSheet: async value => options.actionSheet ? options.actionSheet(value) : {tapIndex:menuSelection},
    showModal: async () => manualResult,
    chooseLocation: async value => {calls.push({location:value});return options.chooseLocation ? options.chooseLocation(value) : {name:'湖畔酒店',address:'湖滨路1号',latitude:0,longitude:120.5};},
    setNavigationBarTitle: async value => value,
    hideKeyboard: async () => {},
    showToast: async value => {notices.push(value.title);},
    navigateTo: async value => {routes.push(value.url);},
    navigateBack: async () => {routes.push('back');},
    reLaunch: async value => {routes.push(value.url);},
  };
  const services = {
    session: () => ({token:owner}),
    dataRevision: () => String(revision),
    getAccount: async () => ({home:{id:'qa',services:options.services || []}}),
    api: async (url, method = 'GET', data) => {
      calls.push({url,method,data});
      if (url.endsWith('/types')) return structuredClone(categories);
      if (method === 'GET') return structuredClone(options.row);
      return {id:'saved',...data};
    },
  };
  const modules = new Map();
  function load(file) {
    if (modules.has(file)) return modules.get(file);
    const exports = {};
    modules.set(file, exports);
    const code = ts.transpileModule(fs.readFileSync(file,'utf8'), {
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React},
    }).outputText;
    vm.runInNewContext(code, {
      exports, React:react, Date, Math, Map, console,
      require(name) {
        if (name === 'react') return react;
        if (name === '@tarojs/taro') return {__esModule:true,default:taro,useRouter:()=>({params:options.id?{id:options.id}:{}}),useDidShow:callback=>{shown=callback;}};
        if (name === '@tarojs/components') return Object.fromEntries(['View','Button','Input','Text','Image','Picker'].map(value=>[value,value]));
        if (name === '@nutui/icons-react-taro') return Object.fromEntries(['Home','Phone','User'].map(value=>[value,'Icon'+value]));
        if (name.endsWith('/services/api')) return services;
        if (name.endsWith('/use-refresh-on-show')) return {useRefreshOnShow(){}};
        if (name.endsWith('/PageState')) return {default:'PageState'};
        if (name === './DateSlotSheet') return {default:'DateSlotSheet'};
        if (name === './lunar-calendar') return require('../src/packages/schedule/lunar-calendar.js');
        if (name.endsWith('.scss')) return {};
        if (name.startsWith('.')) return load(path.resolve(path.dirname(file),name+'.ts'));
        throw Error(name);
      },
    });
    return exports;
  }
  const component = load(path.resolve('src/packages/schedule/edit.tsx')).default;
  function render() {cursor=0;const tree=component();effects.splice(0).forEach(effect=>effect());return tree;}
  render();
  return {
    render, calls, routes, notices,
    async manualPlace(value, confirm=true) {menuSelection=1;manualResult={confirm,content:value};nodes(render(),node=>(node.props.className||'').includes('manage-location-button'))[0].props.onClick();await tick();menuSelection=0;},
    start: async () => {shown?.();await tick();return render();},
    show: async () => {shown();await tick();return render();},
    changeCategories(value) {categories=value;revision++;},
    changeOwner(value) {owner=value;},
    unmount() {cleanups.forEach(cleanup=>cleanup?.());},
    writes: () => calls.filter(call=>call.method==='POST'||call.method==='PATCH'),
  };
}
function nodes(node, match) {
  if (Array.isArray(node)) return node.flatMap(child=>nodes(child,match));
  if (!node?.props) return [];
  return [...(match(node)?[node]:[]),...nodes(node.props.children,match)];
}
const byClass = (page, name) => nodes(page.render(), node=>(node.props.className||'').split(' ').includes(name));
const button = (page, label) => nodes(page.render(), node=>node.type==='Button'&&node.props.children.flat(Infinity).includes(label))[0];
const dateSheet = page => nodes(page.render(), node=>node.type==='DateSlotSheet')[0];
async function create(status = 'confirmed', options) {
  const page=editor(options);await page.start();
  button(page,status==='reserved'?'档期预留':'已定档期').props.onClick();
  dateSheet(page).props.onConfirm('2026-11-24','evening');
  return page;
}
const input = (page,name,value) => byClass(page,name)[0].props.onInput({detail:{value}});

test('创建先选择两种档期类型，确认日期后进入紧凑表单', async () => {
  const page=editor();await page.start();
  assert(button(page,'已定档期'));assert(button(page,'档期预留'));
  assert.equal(button(page,'不接单'),undefined);
  assert.equal(byClass(page,'schedule-company').length,0);
  button(page,'档期预留').props.onClick();assert(dateSheet(page));
  assert.equal(byClass(page,'schedule-company').length,0);
  dateSheet(page).props.onCancel();assert(button(page,'已定档期'));
  assert.equal(dateSheet(page),undefined);
  button(page,'档期预留').props.onClick();dateSheet(page).props.onConfirm('2026-11-24','noon');
  assert.equal(byClass(page,'manage-status').length,0);
  const rows=byClass(page,'manage-compact-row');assert.equal(rows.length,2);
  assert.equal(nodes(rows[0],node=>node.type==='Input').length,1);
  assert.equal(nodes(rows[0],node=>node.type==='Button'&&node.props['aria-label']==='选择档期地点').length,1);
  assert.equal(nodes(rows[1],node=>node.type==='Input').length,2);
  assert.equal(byClass(page,'manage-contact').length,0);
  assert(button(page,'＋添加联系人'));
  const price=byClass(page,'manage-price-row')[0];assert(price);
  assert.equal(nodes(price,node=>node.type==='Input').length,2);
  assert.equal(nodes(price,node=>node.props.className==='manage-settled').length,1);
});

test('联系人按需添加，单行价格与日期一并保存', async () => {
  const page=await create('reserved');
  input(page,'schedule-company','蓝色工作室');await page.manualPlace('湖畔酒店');
  input(page,'schedule-customerName','张先生');input(page,'schedule-phone','13800001111');
  input(page,'schedule-amount','1234.56');input(page,'schedule-paid','234.50');
  byClass(page,'manage-start-time-picker')[0].props.onChange({detail:{value:'08:35'}});
  button(page,'＋添加联系人').props.onClick();button(page,'助理').props.onClick();
  assert.equal(byClass(page,'manage-contact').length,1);
  input(page,'schedule-contact-name','小林');input(page,'schedule-contact-phone','13900002222');
  byClass(page,'manage-settled')[0].props.onClick();
  button(page,'保存').props.onClick();await tick();
  const saved=page.writes()[0].data;
  assert.equal(saved.status,'reserved');assert.equal(saved.reservedDays,3);
  assert.equal(saved.startTime,'2026-11-24 08:35:00');assert.equal(saved.timeSlot,'evening');
  assert.equal(saved.company,'蓝色工作室');assert.equal(saved.servicePlace,'湖畔酒店');
  assert.equal(saved.amount,1234.56);assert.equal(saved.paidAmount,234.5);assert.equal(saved.isSettle,1);
  assert.deepEqual(JSON.parse(JSON.stringify(saved.contacts)),[{role:'助理',name:'小林',phone:'13900002222'}]);
  assert.equal(page.routes.at(-1),'/pages/home/index?tab=schedule');
});

test('分类管理返回仅在分类变化时更新，并保留已填写字段', async () => {
  const page=await create();input(page,'schedule-company','保留公司');input(page,'schedule-amount','880.50');
  const count=()=>page.calls.filter(call=>call.url.endsWith('/types')).length;
  assert.equal(count(),1);await page.show();assert.equal(count(),1);
  byClass(page,'manage-category-picker')[0].props.onChange({detail:{value:1}});
  const picker=byClass(page,'manage-category-picker')[0];
  picker.props.onChange({detail:{value:picker.props.range.length-1}});
  assert.equal(page.routes.at(-1),'/packages/schedule/types');
  page.changeCategories([{id:'wedding',name:'婚礼拍摄'}]);await page.show();
  assert.equal(count(),2);assert.equal(byClass(page,'schedule-company')[0].props.value,'保留公司');
  assert.equal(byClass(page,'schedule-amount')[0].props.value,'880.50');
  assert.equal(byClass(page,'manage-option-text')[0].props.children[1],'婚礼拍摄');
});

test('日期待定和金额校验保持有效，额外联系人可以移除', async () => {
  const page=editor();await page.start();button(page,'已定档期').props.onClick();dateSheet(page).props.onPending();
  assert.equal(byClass(page,'manage-start-time-picker').length,0);
  button(page,'保存').props.onClick();await tick();assert.equal(page.writes().length,0);
  input(page,'schedule-customerName','待定客户');input(page,'schedule-amount','100');input(page,'schedule-paid','200');
  button(page,'保存').props.onClick();await tick();assert.equal(page.writes().length,0);
  input(page,'schedule-paid','20');button(page,'＋添加联系人').props.onClick();button(page,'新娘').props.onClick();
  byClass(page,'manage-remove')[0].props.onClick();assert.equal(byClass(page,'manage-contact').length,0);
  button(page,'保存').props.onClick();await tick();
  assert.equal(page.writes()[0].data.isPending,1);assert.equal(page.writes()[0].data.startTime,'');
});

test('编辑既有不接单记录直接进入表单并保留原状态', async () => {
  const row={id:'old',customerName:'',phone:'',company:'',servicePlace:'',lat:'',lon:'',startTime:'2026-11-24 00:00:00',isPending:0,amount:0,paidAmount:0,unpaidAmount:0,isSettle:0,remark:'当天休息',remarkImages:[],status:'blocked',timeSlot:'all-day',typeId:'',typeName:'',servicePackageId:'',servicePackageName:'',contacts:[],reservedDays:3};
  const page=editor({id:'old',row});await page.start();
  assert.equal(byClass(page,'schedule-create-type').length,0);assert.equal(byClass(page,'schedule-company').length,0);
  button(page,'保存').props.onClick();await tick();assert.equal(page.writes()[0].data.status,'blocked');
  assert.equal(page.writes()[0].method,'PATCH');assert.equal(page.routes.at(-1),'back');
});


test('新建分类默认未选择，套餐入口在未添加套餐时仍显示', async () => {
  const page=await create('reserved');
  const picker=byClass(page,'manage-category-picker')[0];
  assert.equal(picker.props.value,0);assert.equal(picker.props.range[0],'未选择');
  assert.equal(byClass(page,'manage-option-text')[0].props.children[1],'未选择');
  assert.equal(byClass(page,'manage-service-empty').length,1);
  byClass(page,'manage-service-empty')[0].props.onClick();
  assert.equal(page.notices.at(-1),'暂无套餐，请先到套餐管理添加');
  assert.equal(byClass(page,'manage-reserved-picker').length,0);
  button(page,'保存').props.onClick();await tick();
  const saved=page.writes()[0].data;
  assert.equal(saved.status,'reserved');assert.equal(saved.customerName,'');
  assert.equal(saved.company,'');assert.equal(saved.servicePlace,'');assert.equal(saved.phone,'');
  assert.equal(saved.typeId,'');assert.equal(saved.typeName,'');assert.equal(saved.servicePackageId,'');
  assert.equal(saved.amount,0);assert.equal(saved.paidAmount,0);assert.equal(saved.contacts.length,0);
});

test('已有套餐可选择并带入价格，选择未选择后清空套餐关联', async () => {
  const page=await create('reserved',{services:[{id:'set-a',name:'婚礼摄影',amount:1888}]});
  let picker=byClass(page,'manage-service-picker')[0];assert(picker);
  assert.deepEqual(Array.from(picker.props.range),['未选择','婚礼摄影']);
  picker.props.onChange({detail:{value:1}});
  assert.equal(byClass(page,'manage-option-text')[1].props.children[1],'婚礼摄影');
  assert.equal(byClass(page,'schedule-amount')[0].props.value,'1888');
  picker=byClass(page,'manage-service-picker')[0];picker.props.onChange({detail:{value:0}});
  button(page,'保存').props.onClick();await tick();
  assert.equal(page.writes()[0].data.servicePackageId,'');
  assert.equal(page.writes()[0].data.servicePackageName,'');
});

test('日期待定的预留也支持全部资料留空保存，四个字段使用同系列图标', async () => {
  const page=editor();await page.start();button(page,'档期预留').props.onClick();dateSheet(page).props.onPending();
  const fields=byClass(page,'manage-inline-field').slice(0,4);
  assert.deepEqual(fields.map(field=>nodes(field,node=>node.type==='Image')[0].props.src),
    ['home','location','user','phone'].map(name=>'/packages/schedule/static/field-'+name+'.svg'));
  button(page,'保存').props.onClick();await tick();
  assert.equal(page.writes()[0].data.isPending,1);assert.equal(page.writes()[0].data.startTime,'');
  assert.equal(page.writes()[0].data.customerName,'');
});


test('编辑已有预留保留分类、套餐和历史字段', async () => {
  const row={id:'reserved',customerName:'',phone:'',company:'',servicePlace:'',lat:'',lon:'',startTime:'2026-11-24 12:00:00',isPending:0,amount:1200,paidAmount:0,unpaidAmount:1200,isSettle:0,remark:'',remarkImages:[],status:'reserved',timeSlot:'noon',typeId:'family',typeName:'亲子',servicePackageId:'old-package',servicePackageName:'原套餐',contacts:[],reservedDays:14};
  const page=editor({id:'reserved',row});await page.start();
  assert.equal(byClass(page,'manage-category-picker')[0].props.value,2);
  assert.equal(byClass(page,'manage-option-text')[0].props.children[1],'亲子');
  assert.equal(byClass(page,'manage-option-text')[1].props.children[1],'原套餐');
  assert.equal(byClass(page,'manage-reserved-picker').length,0);
  button(page,'保存').props.onClick();await tick();
  assert.equal(page.writes()[0].data.typeId,'family');assert.equal(page.writes()[0].data.servicePackageId,'old-package');
  assert.equal(page.writes()[0].data.reservedDays,14);
});

test('地图选点回填地点与零纬度坐标，手动改地点清除旧坐标', async () => {
  const page=await create('reserved');
  await byClass(page,'manage-location-button')[0].props.onClick();await tick();
  assert.equal(byClass(page,'manage-place-label')[0].props.children[0],'湖畔酒店');
  button(page,'保存').props.onClick();await tick();
  assert.equal(page.writes()[0].data.lat,'0');assert.equal(page.writes()[0].data.lon,'120.5');
  await byClass(page,'manage-location-button')[0].props.onClick();await tick();
  assert.equal(page.calls.filter(call=>call.location).at(-1).location.latitude,0);
  await page.manualPlace('手填地点');button(page,'保存').props.onClick();await tick();
  assert.equal(page.writes().at(-1).data.lat,'');assert.equal(page.writes().at(-1).data.lon,'');
});

test('取消地图不报错且保留原地点，权限拒绝后仍可手填保存', async () => {
  for (const message of ['chooseLocation:fail cancel','chooseLocation:fail auth deny']) {
    const page=await create('reserved',{chooseLocation:async()=>{throw {errMsg:message};}});
    await page.manualPlace('保留地点');
    await byClass(page,'manage-location-button')[0].props.onClick();await tick();
    assert.equal(byClass(page,'manage-place-label')[0].props.children[0],'保留地点');
    if(message.includes('cancel'))assert.equal(page.notices.length,0);
    else assert.match(page.notices.at(-1),/权限未开启/);
    button(page,'保存').props.onClick();await tick();
    assert.equal(page.writes()[0].data.servicePlace,'保留地点');
  }
});

test('选点防重复打开，账号变化或页面卸载后丢弃旧结果', async () => {
  for (const leave of ['account','unmount']) {
    let resolve;
    const page=await create('reserved',{chooseLocation:()=>new Promise(done=>{resolve=done;})});
    await page.manualPlace('原地点');
    byClass(page,'manage-location-button')[0].props.onClick();
    byClass(page,'manage-location-button')[0].props.onClick();
    await tick();assert.equal(page.calls.filter(call=>call.location).length,1);
    if(leave==='account')page.changeOwner('another');else page.unmount();
    resolve({name:'不应回填',address:'',latitude:30,longitude:120});await tick();
    assert.equal(byClass(page,'manage-place-label')[0].props.children[0],'原地点');
    assert.equal(page.notices.length,0);
  }
});

test('手填取消保留原地点和坐标，原名称未变不清除定位，改为空则清除',async()=>{
  const page=await create('reserved');
  byClass(page,'manage-location-button')[0].props.onClick();await tick();
  await page.manualPlace('应当忽略',false);
  await page.manualPlace('湖畔酒店');
  button(page,'保存').props.onClick();await tick();
  assert.equal(page.writes()[0].data.servicePlace,'湖畔酒店');assert.equal(page.writes()[0].data.lat,'0');
  await page.manualPlace('');button(page,'保存').props.onClick();await tick();
  assert.equal(page.writes().at(-1).data.servicePlace,'');assert.equal(page.writes().at(-1).data.lat,'');
});

test('取消地点方式菜单不打开地图、不改资料或报错',async()=>{
  const page=await create('reserved',{actionSheet:async()=>{throw {errMsg:'showActionSheet:fail cancel'};}});
  byClass(page,'manage-location-button')[0].props.onClick();await tick();
  assert.equal(page.calls.filter(call=>call.location).length,0);assert.equal(page.notices.length,0);
});
