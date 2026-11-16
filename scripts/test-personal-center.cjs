const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const jsx={jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
function compile(file,imports){
  const exports={};
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(code,{exports,require:name=>imports[name]||{}});return exports.default;
}
function nodes(tree){if(Array.isArray(tree))return tree.flatMap(nodes);if(!tree?.props)return [];return [tree,...nodes(tree.props.children)];}
function overview(account){
  const routes=[];
  const Component=compile('src/packages/media/overview.tsx',{
    react:{useEffect(){},useState:value=>[value,()=>{}]},'react/jsx-runtime':jsx,
    '@tarojs/components':Object.fromEntries(['Image','Label','ScrollView','Video','View'].map(name=>[name,name])),
    '@tarojs/taro':{__esModule:true,default:{getWindowInfo:()=>({statusBarHeight:47}),getMenuButtonBoundingClientRect:()=>({top:55,height:32}),navigateTo:async value=>routes.push(value.url)}},
    '../../services/profile':{useAccount:()=>({account})},
    '../../components/OriginalFieldRow':{default:'OriginalFieldRow'},'../../components/PageState':{default:'PageState'},'../../components/home':{MediaImage:'MediaImage'},
  });
  return {tree:Component(),routes};
}
const account={plan:'basic',home:{id:'owner / one',name:'智',covers:[],categories:[],works:[],memberStatus:1}};

test('个人中心命名明确，账号管理位于资料区域下方并打开本人账号页',()=>{
  const page=overview(account),all=nodes(page.tree);
  assert(all.some(node=>node.props.className==='title'&&node.props.children==='个人中心'));
  const entry=all.find(node=>node.type==='OriginalFieldRow'&&node.props.title==='账号管理');assert(entry);
  entry.props.onClick();assert.equal(page.routes[0],'/packages/account/manage');
  const children=page.tree.props.children.props.children;
  const infoIndex=children.findIndex(node=>node?.props?.className==='user-info');
  const accountIndex=children.findIndex(node=>node?.props?.className==='personal-account-entry');
  assert.equal(accountIndex,infoIndex+1);
  assert(!JSON.stringify(page.tree).includes('主页概览'));
  assert(fs.readFileSync('src/packages/media/overview.config.ts','utf8').includes('navigationBarTitleText: "个人中心"'));
});

test('个人中心保留展示主页、模板及资料编辑入口，加载期间不展示账号操作',()=>{
  const page=overview(account),buttons=nodes(page.tree).filter(node=>node.props.className?.startsWith('btn-item'));
  assert.equal(buttons.length,3);buttons.forEach(button=>button.props.onClick());
  assert.equal(page.routes[0],'/pages/portfolio/index?home=owner%20%2F%20one&ownerPreview=1');
  assert.equal(page.routes[1],'/pages/templates/index');assert.equal(page.routes[2],'/pages/home-manage/index');
  const loading=overview(null);assert.equal(loading.tree.type,'PageState');assert.equal(loading.routes.length,0);
});

test('侧栏菜单移除个人中心行，头像和工作台入口可进入个人中心',()=>{
  const actions=[];
  const Drawer=compile('src/components/WorkbenchDrawer.tsx',{
    react:{useEffect(){},useState:value=>[value,()=>{}]},'react/jsx-runtime':jsx,
    '@tarojs/components':{Image:'Image',View:'View'},'../services/api':{session:()=>({token:'owner'})},
    '../domain/image-url':{imageUrl:value=>value},'../domain/membership':{membershipLabel:()=>''},'../config/brand':{APP_NAME:'片刻留光'},
  });
  const tree=Drawer({visible:true,account,onClose(){},onAction:value=>actions.push(value)}),all=nodes(tree);
  assert(!JSON.stringify(tree).includes('账号管理'));
  assert(!JSON.stringify(tree).includes('个人中心'));
  all.find(node=>node.props.className==='user-baseinfo').props.onClick();assert.equal(actions[0],'overview');
  assert(all.some(node=>node.props.className==='horitical-item'&&JSON.stringify(node).includes('帮助中心')));
  const workbench=fs.readFileSync('src/components/Workbench.tsx','utf8');
  assert(workbench.includes('account ? "个人中心"'));assert(workbench.includes('>我的主页</View>'));
});
