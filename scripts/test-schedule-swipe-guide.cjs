const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript');
function guide(options={}) {
  const slots=[],dependencies=[],effects=[],cleanups=[],storage=new Map(),targets=[],timers=new Map(),pending=[];
  let cursor=0,now=0,nextTimer=0,props={eligible:false,owner:'a',onChange:target=>targets.push(target)};
  const row={id:'agenda-swipe-a',left:16,top:258,width:343,height:84,bottom:342};
  const react={useRef(value){const i=cursor++;return slots[i] ||= {current:value};},useState(initial){const i=cursor++;if(!(i in slots))slots[i]=initial;return[slots[i],v=>{slots[i]=v;}];},useEffect(fn,next){const i=cursor++;if(!dependencies[i]||next.some((v,n)=>v!==dependencies[i][n])){dependencies[i]=next;effects.push(()=>{cleanups[i]?.();cleanups[i]=fn();});}}};
  const jsx={jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})},exports={};
  const code=ts.transpileModule(fs.readFileSync('src/components/ScheduleSwipeGuide.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  const taro={getStorageSync:key=>storage.get(key),setStorageSync:(key,value)=>storage.set(key,value),nextTick:fn=>fn(),getWindowInfo:()=>({windowHeight:options.height||812}),createSelectorQuery(){const query={select:()=>query,selectAll:()=>query,boundingClientRect:()=>query,exec:fn=>{const run=()=>fn([{top:200,bottom:650},options.rows??[row]]);if(options.deferred)pending.push(run);else run();}};return query;}};
  const imports={react,'react/jsx-runtime':jsx,'@tarojs/components':{View:'View',Text:'Text',Button:'Button'},'@tarojs/taro':{__esModule:true,default:taro}};
  vm.runInNewContext(code,{exports,require:name=>imports[name],setTimeout:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,at:now+delay});return id;},clearTimeout:id=>timers.delete(id)});
  function render(){cursor=0;const tree=exports.default(props);effects.splice(0).forEach(fn=>fn());return tree;}
  const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n?.props?[n,...nodes(n.props.children)]:[];
  return{storage,targets,render,set(next){props={...props,...next};render();return render();},open(){return render().props['aria-hidden']===false;},dismiss(){nodes(render()).find(n=>n.props.className==='sg-confirm').props.onClick();},flushMeasure(){pending.splice(0).forEach(fn=>fn());},advance(ms){now+=ms;for(const[id,timer]of[...timers])if(timer.at<=now){timers.delete(id);timer.fn();}},unmount(){cleanups.forEach(fn=>fn?.());},find(name){return nodes(render()).find(n=>n.props.className?.split(' ').includes(name));}};
}
test('无档期不展示，测量真实档期后高亮，确认后同账号不再展示',()=>{
  const page=guide();page.render();assert(!page.open());assert.equal(page.storage.size,0);
  page.set({eligible:true});assert(page.open());
  assert.equal(page.find('sg-spot').props.style.top,'258px');assert.equal(page.find('sg-spot').props.style.height,'84px');
  assert.equal(page.find('sg-tip').props.style.top,'358px');
  page.dismiss();assert(!page.open());page.advance(550);assert.equal(page.targets.at(-1).id,'');
  page.set({eligible:false});page.set({eligible:true});assert(!page.open());assert.equal(page.storage.size,1);
});
test('实际档期按时左滑露出操作，再回原位；关闭取消尚未执行的演示',()=>{
  const page=guide();page.set({eligible:true});assert.equal(page.targets.at(-1).offset,0);
  page.advance(500);assert.equal(page.targets.at(-1).id,'a');assert.equal(page.targets.at(-1).offset,-144);
  page.advance(1600);assert.equal(page.targets.at(-1).offset,0);
  const early=guide();early.set({eligible:true});early.dismiss();early.advance(2500);
  assert(!early.targets.some(t=>t.offset<0));assert.equal(early.targets.at(-1).id,'');
});
test('账号隔离、旧版确认不跳过新版引导，迟到测量及卸载后的动画均丢弃',()=>{
  const page=guide();page.storage.set('yingji.schedule-swipe-guide.v1.a',true);page.set({eligible:true});assert(page.open());page.dismiss();
  page.set({owner:'b'});assert(page.open());page.set({eligible:false});assert(!page.open());page.set({eligible:true});assert(page.open());
  page.set({owner:'a'});assert(!page.open());page.set({owner:''});assert(!page.open());
  const late=guide({deferred:true});late.set({eligible:true});late.set({eligible:false});late.flushMeasure();assert(!late.open());assert(!late.targets.some(t=>t.id==='a'));
  const leaving=guide();leaving.set({eligible:true});leaving.unmount();leaving.advance(2500);assert.equal(leaving.targets.at(-1).id,'');
});
test('没有完整可见档期不画错位高亮，底部档期的tooltip显示在上方',()=>{
  const empty=guide({rows:[]});empty.set({eligible:true});empty.advance(500);assert(!empty.open());assert.equal(empty.storage.size,0);
  const below=guide({height:500});below.set({eligible:true});assert(below.find('sg-tip').props.className.includes('is-above'));assert(Number.parseFloat(below.find('sg-tip').props.style.top)<258);
});
