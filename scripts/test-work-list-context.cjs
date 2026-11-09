const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const output={};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/domain/work-list.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:output});
test('列表会员优先使用服务端判断，旧数据仍兼容未开通与过期',()=>{
  for(const[level,expected]of[[undefined,true],[0,false],[5,false],[1,true],[2,true],[3,true],[4,true],[6,true]])assert.equal(output.workListMember({memberStatus:level}),expected);
  assert.equal(output.workListMember({memberStatus:2,workListMemberActive:false}),false);
  assert.equal(output.workListMember({memberStatus:0,workListMemberActive:true}),true);
});
test('独立及普通作品分享保留分类、作品集与模板，访问账号由当前主页决定',()=>{
  const home={id:'qa-visit',name:'作品分享'};
  for(const standalone of[false,true]){
    const value=output.workListShare(home,'7&x=1',{home:'other-owner',menu:'m / 1',cid:'c&2',template:'1'},standalone);
    const url=new URL(value.path,'https://local.example');
    assert.equal(url.pathname,standalone?'/packages/works/list':'/pages/works/index');
    assert.equal(url.searchParams.get('home'),home.id);assert.equal(url.searchParams.get(standalone?'tabId':'category'),'7&x=1');
    assert.equal(url.searchParams.get('isShare'),'1');assert.equal(url.searchParams.get('menu'),'m / 1');assert.equal(url.searchParams.get('cid'),'c&2');assert.equal(url.searchParams.get('template'),'1');
    assert.equal(value.query,url.search.slice(1));
  }
});
