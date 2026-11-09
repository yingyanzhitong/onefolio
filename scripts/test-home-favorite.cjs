const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const urls={exports:{}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/domain/image-url.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,urls);
const output={};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/domain/sharing.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:output,require:()=>urls.exports});
function originalFavorite(userInfo,showUserInfo){
 let component,favorite;
 const vendor={defineComponent:value=>value,ref:value=>({value}),computed$1:fn=>({get value(){return fn();}}),onBeforeMount(){},onShow(){},onLoad(){},onPullDownRefresh(){},onPageScroll(){},onShareTimeline(){},onShareAppMessage(){},onAddToFavorites(fn){favorite=fn;},_export_sfc:value=>value,index:{getMenuButtonBoundingClientRect:()=>({top:55,height:32})}};
 const store={state:{userId:'source-home',showInfo:{homeInfo:{name:'测试主页'},homeCoverVideoVo:{homeCoverInfos:[{url:'https://example.test/cover.jpg'}]}},userInfo,showUserInfo},getters:{}};
 vm.runInNewContext(fs.readFileSync('../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored/pages/tab-page/pageIndex.js','utf8'),{require:name=>name.includes('common/vendor')?vendor:name.includes('store/index')?{store}:name.includes('uselogin')?{useLogin:()=>({loginRef:{value:null},goToShowLogin(){}})}:{},wx:{createPage:value=>{component=value;}}});
 component.setup({});return favorite();
}
test('执行原版收藏回调：收藏不是分享入口，身份优先商家其次访客',()=>{
 for(const [merchant,visitor,expected]of[['merchant','visitor','merchant'],['','visitor','visitor']]){
  const source=originalFavorite({uuid:merchant},{uuid:visitor}),sourceQuery=new URLSearchParams(source.query);
  const target=new URLSearchParams(output.homeFavoriteQuery('target-home',merchant||visitor));
  assert.equal(sourceQuery.has('isShare'),false);assert.equal(target.has('isShare'),false);
  assert.equal(sourceQuery.get('visitorId'),expected);assert.equal(target.get('visitorId'),expected);
  assert.equal(target.get('home'),'target-home');assert.equal(target.has('template'),false);assert.equal(sourceQuery.has('template'),false);
  assert.equal(output.homeFavoriteImage({shareCover:'https://example.test/custom.jpg',covers:[source.imageUrl]}),source.imageUrl);
 }
});
test('收藏参数安全编码，缺少身份时不拼接undefined，分享入口仍独立',()=>{
 const q=new URLSearchParams(output.homeFavoriteQuery('h&name=wrong','v +/?'));
 assert.equal(q.get('home'),'h&name=wrong');assert.equal(q.get('visitorId'),'v +/?');assert.equal(q.get('name'),null);
 assert.equal(new URLSearchParams(output.homeFavoriteQuery('home','')).has('visitorId'),false);
});
