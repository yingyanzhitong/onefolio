const test=require('node:test'),assert=require('node:assert/strict');
const {build}=require('../backend/node_modules/esbuild');
const {JSDOM}=require('../node_modules/jsdom');
const {mkdtempSync,writeFileSync,rmSync}=require('node:fs'),path=require('node:path');

test('两类邀请与取消保持有效；两个切换图标仅多空间显示，换账号后重新判断；Web与选片弹窗复制、关闭保留节点',async()=>{
 const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'https://test.example/'});
 global.window=dom.window;global.document=dom.window.document;global.HTMLElement=dom.window.HTMLElement;global.IS_REACT_ACT_ENVIRONMENT=true;
 const React=require('../node_modules/react'),{createRoot}=require('../node_modules/react-dom/client');
 const temporary=mkdtempSync(path.resolve(__dirname,'../.collaboration-ui-test-'));
 const probe=global.__collaborationTest={info:{eligible:true,members:[],invitations:[]},selection:0,permissions:[],actions:[],errors:[],token:'a'.repeat(64),session:{token:'test',homeId:'owner'},spaces:[{id:'owner'}],apiPaths:[],copies:[],toasts:[],webUrl:'https://web.example/configured/'};
 writeFileSync(path.join(temporary,'components.js'),`import React from 'react';export const View=({children,catchMove,...p})=>React.createElement('div',p,children);export const Label=({children,...p})=>React.createElement('label',p,children);export const Text=({children,...p})=>React.createElement('span',p,children);export const ScrollView=({children,scrollY,onScroll,...p})=>React.createElement('div',p,children);export const Image=({mode,...p})=>React.createElement('img',p);export const Button=({children,loading,openType,...p})=>React.createElement('button',p,children);`);
 writeFileSync(path.join(temporary,'services.js'),`import React from 'react';export const session=()=>global.__collaborationTest.session;export const useAccount=()=>[global.__collaborationTest.account,()=>{}];export const api=async path=>{global.__collaborationTest.apiPaths.push(path);return path==='/v1/me/web-client'?{url:global.__collaborationTest.webUrl}:{};};export const getAccount=async()=>global.__collaborationTest.account;export const loginWithWechat=async()=>{};export const getCollaborationWorkspaces=async()=>({items:global.__collaborationTest.spaces});export const getCollaboration=async()=>global.__collaborationTest.info;export const createCollaborationInvitation=async permission=>{global.__collaborationTest.permissions.push(permission);return {token:global.__collaborationTest.token,permission};};export const useRefreshOnShow=(resources,refresh,enabled=true,key='')=>React.useEffect(()=>{if(enabled)void refresh()},[enabled,key]);export const profileFailure=e=>global.__collaborationTest.errors.push(e.message);`);
 writeFileSync(path.join(temporary,'taro.js'),`export const useLoad=()=>{};export const useDidHide=()=>{};export const useShareAppMessage=callback=>{global.__collaborationTest.share=callback};export default {getDeviceInfo:()=>({platform:'devtools'}),getStorageSync:()=>null,getWindowInfo:()=>({windowWidth:375,statusBarHeight:20}),getMenuButtonBoundingClientRect:()=>({top:24,height:32,left:270,width:85,bottom:56}),showActionSheet:async options=>{global.__collaborationTest.options=options.itemList;return {tapIndex:global.__collaborationTest.selection};},navigateTo:async options=>global.__collaborationTest.actions.push(options.url),setClipboardData:async options=>global.__collaborationTest.copies.push(options.data),showToast:async options=>global.__collaborationTest.toasts.push(options.title),showModal:async()=>({confirm:true})};`);
 let root;
 try {
  for(const[name,entry]of [['people','src/packages/collaboration/index.tsx'],['drawer','src/components/WorkbenchDrawer.tsx'],['workbench','src/components/Workbench.tsx']])await build({entryPoints:[path.resolve(__dirname,'..',entry)],outfile:path.join(temporary,name+'.cjs'),bundle:true,platform:'node',format:'cjs',packages:'external',jsx:'automatic',loader:{'.scss':'empty'},alias:{'@tarojs/components':path.join(temporary,'components.js'),'@tarojs/taro':path.join(temporary,'taro.js')},plugins:[{name:'io',setup(builder){builder.onResolve({filter:/^react$/},()=>({path:"react",external:true}));builder.onResolve({filter:/\/WorkbenchHeader$/},()=>({path:'header',namespace:'stub'}));builder.onResolve({filter:/\/(WorkbenchTabbar|ScheduleCalendar|WorkbenchShare|WechatProfileSheet)$/},()=>({path:'empty',namespace:'stub'}));builder.onLoad({filter:/.*/,namespace:'stub'},args=>({contents:args.path==='header'?`import React from 'react';export const workbenchContentTop=()=>88;export default ({hasMultipleSpaces})=>React.createElement('div',{'data-spaces':String(hasMultipleSpaces)});`:'export default ()=>null;'}));builder.onResolve({filter:/(?:services\/(api|profile|collaboration|use-refresh-on-show|use-account)|^\.\/api)$/},()=>({path:path.join(temporary,'services.js')}));}}]});
  const People=require(path.join(temporary,'people.cjs')).default,Drawer=require(path.join(temporary,'drawer.cjs')).default;
  root=createRoot(document.getElementById('root'));
  await React.act(async()=>root.render(React.createElement(People)));
  assert.equal(document.querySelectorAll('.people-intro img').length,4);
  const illustrations=[...document.querySelectorAll('.people-intro img')];
  await React.act(async()=>document.querySelector('.people-invite-button').click());
  assert.equal(probe.options.length,2);assert.deepEqual(probe.permissions,['full']);
  const share=[...document.querySelectorAll('button')].find(x=>x.textContent==='邀请成员');
  await React.act(async()=>share.click());
  assert.equal(probe.share().path,'/packages/collaboration/invite?token='+probe.token);
  await React.act(async()=>document.querySelector('.people-popup-cancel').click());
  assert.equal(document.querySelector('.people-popup').getAttribute('aria-hidden'),'true');
  assert.deepEqual([...document.querySelectorAll('.people-intro img')],illustrations);
  assert.equal(probe.share().path,'/packages/collaboration/index');
  probe.selection=1;
  await React.act(async()=>document.querySelector('.people-invite-button').click());
  assert.deepEqual(probe.permissions,['full','limited']);assert(document.querySelector('.people-popup-content').textContent.includes('仅可管理作品、套餐和档期'));
  await React.act(async()=>document.querySelector('.people-popup-cancel').click());
  probe.info={...probe.info,members:[{id:'member'}]};
  // Remount so the simulated refresh sees the newly accepted member.
  await React.act(async()=>root.render(React.createElement(People,{key:'with-member'})));
  probe.selection=2;
  await React.act(async()=>document.querySelector('.people-invite-button').click());
  assert.equal(probe.actions.at(-1),'/packages/collaboration/members');assert.equal(probe.permissions.length,2);
  probe.info={eligible:false,members:[],invitations:[]};probe.selection=0;
  await React.act(async()=>root.render(React.createElement(People,{key:'ineligible'})));
  await React.act(async()=>document.querySelector('.people-invite-button').click());
  assert.equal(probe.actions.at(-1),'/packages/membership/index');assert.equal(probe.permissions.length,2);
  const account={home:{id:'owner',name:'智',memberStatus:2},plan:'advanced',workspace:{permission:'limited'}};
  await React.act(async()=>root.render(React.createElement(Drawer,{visible:true,account,hasMultipleSpaces:true,onClose:()=>{},onAction:action=>probe.actions.push(action)})));
  const count=probe.actions.length;
  await React.act(async()=>document.querySelector('.drawer-switch-space').click());
  assert.deepEqual(probe.actions.slice(count),['spaces']);
  await React.act(async()=>root.render(React.createElement(Drawer,{visible:true,account,hasMultipleSpaces:false,onClose:()=>{},onAction:()=>{}})));
  assert.equal(document.querySelector('.drawer-switch-space'),null);
  const Workbench=require(path.join(temporary,'workbench.cjs')).default;
  const owner={...account,workspace:{permission:'owner'},home:{...account.home,logo:'avatar.png',covers:[],works:[],services:[],categories:[]}};
  const ownerSession=probe.session;
  const peopleEntry=()=>[...document.querySelectorAll('.action-item')].find(item=>item.textContent==='多人管理');
  let previousVisible=false;
  for(const [identity,status,expiresAt,permission,visible,legacyPlan] of [
    [null,2,undefined,'owner',false],
    [ownerSession,0,undefined,'owner',false],
    [ownerSession,5,undefined,'owner',false],
    [ownerSession,2,'2000-01-01T00:00:00Z','owner',false],
    [ownerSession,2,undefined,'full',false],
    [ownerSession,1,'2999-01-01T00:00:00Z','owner',true],
    [ownerSession,6,'2999-01-01T00:00:00Z','owner',true],
    [ownerSession,undefined,undefined,'owner',false,''],
    [ownerSession,undefined,undefined,'owner',true,'advanced'],
    [ownerSession,0,undefined,'owner',false],
    [ownerSession,2,undefined,'owner',true],
  ]){
    probe.session=identity;
    probe.account={...owner,plan:legacyPlan??(status<=1?'basic':'advanced'),workspace:{permission},home:{...owner.home,memberStatus:status,membershipExpiresAt:expiresAt}};
    const requests=probe.apiPaths.length;
    await React.act(async()=>root.render(React.createElement(Workbench,{key:'vip-entries'})));
    assert.equal(Boolean(peopleEntry()),visible,'有效 VIP 主账号可进入多人管理');
    assert.equal(document.querySelectorAll('.follow-entry').length,visible?2:0);
    assert.equal(probe.apiPaths.slice(requests).includes('/v1/me/follows/summary'),visible&&!previousVisible);
    previousVisible=visible;
  }
  await React.act(async()=>peopleEntry().click());
  assert.equal(probe.actions.at(-1),'/packages/collaboration/index');
  for(const [index,kind] of ['following','followers'].entries()){
    await React.act(async()=>document.querySelectorAll('.follow-entry')[index].click());
    assert.equal(probe.actions.at(-1),`/packages/account/follows?kind=${kind}`);
  }
  probe.account=owner;
  await React.act(async()=>root.render(React.createElement(Workbench,{key:'one-space'})));
  assert.equal(document.querySelector('.user-switch-space'),null);assert.equal(document.querySelector('[data-spaces]').getAttribute('data-spaces'),'false');
  probe.spaces=[{id:'owner'},{id:'team'}];
  await React.act(async()=>root.render(React.createElement(Workbench,{key:'two-spaces'})));
  const switcher=document.querySelector('.user-switch-space');assert(switcher);assert.equal(switcher.textContent,'');assert.equal(switcher.getAttribute('aria-label'),'切换空间');
  assert.equal(document.querySelector('[data-spaces]').getAttribute('data-spaces'),'true');
  const previous=probe.actions.length;await React.act(async()=>switcher.click());assert.deepEqual(probe.actions.slice(previous),['/packages/collaboration/workspaces']);
  const selectedNavigationCount=probe.actions.length;
  const selection=[...document.querySelectorAll('.action-item')].find(x=>x.textContent==='在线选片');assert(selection);
  await React.act(async()=>selection.click());
  assert.equal(probe.actions.length,selectedNavigationCount,'选片入口应弹窗，不跳转二级页面');
  assert.equal(probe.apiPaths.at(-1),'/v1/me/web-client');
  assert(document.querySelector('.selection-guide-layer.is-open'));
  await React.act(async()=>document.querySelector('.selection-guide-copy').click());
  assert.equal(probe.copies.at(-1),probe.webUrl+'#/home/select');assert.equal(probe.toasts.at(-1),'复制成功');
  assert(document.querySelector('.selection-guide-layer'),'复制链接不应关闭弹窗');
  await React.act(async()=>document.querySelector('.selection-guide-close').click());
  const layer=document.querySelector('.selection-guide-layer'),illustration=layer.querySelector('img'),background=document.querySelector('.workbench-scroll');
  assert.equal(layer.getAttribute('aria-hidden'),'true');assert(!layer.classList.contains('is-open'));
  for(const name of ['Web端','在线选片','Web端']){
   const navigationCount=probe.actions.length;
   await React.act(async()=>[...document.querySelectorAll('.action-item')].find(x=>x.textContent===name).click());
   assert.equal(probe.actions.length,navigationCount);assert.equal(document.querySelector('.selection-guide-layer'),layer);
   assert(layer.classList.contains('is-open'));assert.equal(layer.querySelector('img'),illustration);
   await React.act(async()=>layer.querySelector('.selection-guide-copy').click());
   assert.equal(probe.copies.at(-1),name==='在线选片'?probe.webUrl+'#/home/select':probe.webUrl);assert.equal(probe.toasts.at(-1),'复制成功');
   await React.act(async()=>name==='在线选片'?layer.click():layer.querySelector('.selection-guide-close').click());
   assert.equal(layer.getAttribute('aria-hidden'),'true');assert.equal(document.querySelector('.workbench-scroll'),background);
   assert.equal(layer.querySelector('img'),illustration);
  }
  probe.session={token:'another-account',homeId:'other'};probe.spaces=[{id:'other'}];
  await React.act(async()=>root.render(React.createElement(Workbench,{key:'two-spaces'})));
  assert.equal(document.querySelector('.user-switch-space'),null);assert.equal(document.querySelector('[data-spaces]').getAttribute('data-spaces'),'false');
  assert.deepEqual(probe.errors,[]);
 }finally{
  if(root)await React.act(async()=>root.unmount());dom.window.close();delete global.__collaborationTest;rmSync(temporary,{recursive:true,force:true});
 }
});
