const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {build}=require('../backend/node_modules/esbuild'),{JSDOM}=require('../node_modules/jsdom');
test('客户表单真实接口提交→管理端确认→客户查看；重复切换及取消拨打保持正常',{skip:!process.env.PG_TEST_CONFIG},async t=>{
 const {nativeContext}=await import('../backend/test/native-context.mjs'),c=await nativeContext();t.after(()=>c.dispose());
 let r=await c.request('/v1/me/schedules/settings',{method:'PATCH',data:{onlineBooking:1},token:c.tokens.a});assert.equal(r.status,200);
 const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'https://test.example/'});global.window=dom.window;global.document=dom.window.document;global.IS_REACT_ACT_ENVIRONMENT=true;
 const React=require('../node_modules/react'),{createRoot}=require('../node_modules/react-dom/client');
 const temp=fs.mkdtempSync(path.resolve(__dirname,'../.booking-ui-'));
 const probe=global.__bookingUi={token:c.tokens.b,params:{home:'a'},navigation:[],toasts:[],errors:[],modals:[],api:async(path,method='GET',data)=>{
  const response=await c.request(path,{method,data,token:probe.token});const value=await response.json();if(!response.ok)throw Object.assign(Error(value.error?.message||'接口失败'),{errorCode:value.error?.code});return value;
 }};
 fs.writeFileSync(path.join(temp,'components.js'),`import React from 'react';export const View=({children,catchMove,...p})=>React.createElement('div',p,children);export const Text=({children,...p})=>React.createElement('span',p,children);export const Image=({mode,...p})=>React.createElement('img',p);export const Button=({children,loading,...p})=>React.createElement('button',p,children);export const Input=({onInput,onConfirm,confirmType,maxlength,...p})=>React.createElement('input',{...p,maxLength:maxlength,onInput:e=>onInput?.({detail:{value:e.target.value}}),onKeyDown:e=>{if(e.key==='Enter')onConfirm?.({detail:{value:e.target.value}})}});export const Textarea=({onInput,adjustPosition,maxlength,...p})=>React.createElement('textarea',{...p,maxLength:maxlength,onInput:e=>onInput?.({detail:{value:e.target.value}})});export const Picker=({children,range,value,onChange})=>React.createElement('div',null,children,React.createElement('select',{value,onChange:e=>onChange({detail:{value:e.target.value}})},range.map((v,i)=>React.createElement('option',{value:i,key:i},v))));`);
 fs.writeFileSync(path.join(temp,'api.js'),`export const api=(...args)=>global.__bookingUi.api(...args);export const session=()=>({token:global.__bookingUi.token});`);
 fs.writeFileSync(path.join(temp,'refresh.js'),`import {useEffect} from 'react';export const useRefreshOnShow=(resources,load,enabled,key)=>useEffect(()=>{if(enabled)void load();},[enabled,key,global.__bookingUi.token]);`);
 fs.writeFileSync(path.join(temp,'taro.js'),`export const useRouter=()=>({params:global.__bookingUi.params});export const usePullDownRefresh=()=>{};export const useReachBottom=()=>{};export default {getMenuButtonBoundingClientRect:()=>({top:26,height:32,width:87}),navigateTo:async o=>global.__bookingUi.navigation.push(o),redirectTo:async o=>global.__bookingUi.navigation.push(o),navigateBack:async()=>{},setNavigationBarTitle:async()=>{},showToast:async o=>global.__bookingUi.toasts.push(o.title),showModal:async o=>{global.__bookingUi.modals.push(o);return {confirm:true};},makePhoneCall:async()=>{throw {errMsg:'makePhoneCall:fail cancel'};}};`);
 fs.writeFileSync(path.join(temp,'schedule.js'),`export const failure=e=>global.__bookingUi.errors.push(e.message);export const phoneFailure=e=>{if(!/cancel/.test(e.errMsg||''))failure(e)};`);
 let root;
 try{
  for(const [name,file]of [['form','create.tsx'],['list','BookingList.tsx']])await build({entryPoints:[path.resolve(__dirname,'../src/packages/booking',file)],outfile:path.join(temp,name+'.cjs'),platform:'node',format:'cjs',packages:'external',bundle:true,jsx:'automatic',loader:{'.scss':'empty'},alias:{'@tarojs/components':path.join(temp,'components.js'),'@tarojs/taro':path.join(temp,'taro.js')},plugins:[{name:'io',setup(b){b.onResolve({filter:/^react$/},()=>({path:'react',external:true}));for(const [pattern,file]of [[/services\/api$/,'api.js'],[/services\/use-refresh-on-show$/,'refresh.js'],[/schedule\/api$/,'schedule.js']])b.onResolve({filter:pattern},()=>({path:path.join(temp,file)}));}}]});
  const Form=require(path.join(temp,'form.cjs')).default,List=require(path.join(temp,'list.cjs')).default;root=createRoot(document.getElementById('root'));
  const settle=async predicate=>{for(let n=0;n<100;n++){await React.act(async()=>{await new Promise(r=>setTimeout(r,10))});if(predicate())return;}assert.fail('界面未更新');};
  const click=async selector=>React.act(async()=>document.querySelector(selector).click());
  const input=async(selector,value)=>React.act(async()=>{const e=document.querySelector(selector);Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(e,value);e.dispatchEvent(new dom.window.Event('input',{bubbles:true}));});
  await React.act(async()=>root.render(React.createElement(Form)));await settle(()=>document.querySelector('.booking-form'));
  await click('.booking-submit');assert.equal(probe.toasts.at(-1),'请输入您的称呼');
  await input('input[placeholder="请填写您的称呼"]','客户甲');await input('input[placeholder="请填写联系电话"]','13800001111');
  await click('button.booking-picker');const date=new Date(Date.now()+20*86400000).toISOString().slice(0,10);
  await React.act(async()=>probe.navigation.at(-1).events.selected({arrivalTime:date}));await click('.booking-submit');await settle(()=>document.querySelector('.booking-success'));
  assert(document.body.textContent.includes('预约成功'));await click('.booking-success button');assert(probe.navigation.at(-1).url.includes('/booking/my?home=a'));
  probe.token=c.tokens.a;await React.act(async()=>root.render(React.createElement(List,{manager:true,key:'manager'})));await settle(()=>document.querySelector('.booking-card'));
  assert(document.body.textContent.includes('客户甲'));await click('.booking-person button');assert.deepEqual(probe.errors,[]);
  await click('.booking-tabs button');assert(document.querySelector('.booking-card'),'重复点击当前tab不能清空后卡住');
  await click('.booking-buttons .primary');await settle(()=>probe.modals.some(x=>x.title.includes('创建档期')));
  assert(probe.navigation.at(-1).url.includes('/schedule/edit?appointId='));
  const result=await probe.api('/v1/me/bookings?status=1');assert.equal(result.total,1);
  probe.token=c.tokens.b;await React.act(async()=>root.render(React.createElement(List,{key:'client'})));await settle(()=>document.body.textContent.includes('暂无预约单'));
  await React.act(async()=>document.querySelectorAll('.booking-tabs button')[1].click());await settle(()=>document.querySelector('.booking-card'));
  assert(document.body.textContent.includes('预约成功'));assert(!document.body.textContent.includes('取消预约'),'已确认预约不可由客户取消');assert.deepEqual(probe.errors,[]);
  const visitorSetting=await c.request('/v1/me/visitor-settings',{method:'PATCH',data:{loginRequired:true},token:c.tokens.a});assert.equal(visitorSetting.status,200);
  probe.token='';await React.act(async()=>root.render(React.createElement(Form,{key:'guest-direct-link'})));await settle(()=>document.body.textContent.includes('微信授权登录'));
  await click('.booking-empty button');assert.equal(probe.navigation.at(-1).url,'/packages/visitor/login');
 }finally{if(root)await React.act(async()=>root.unmount());dom.window.close();delete global.__bookingUi;fs.rmSync(temp,{recursive:true,force:true});}
});
