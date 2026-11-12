import test from "node:test";
import assert from "node:assert/strict";
import {startDesktopFixture} from "./desktop-fixture.mjs";

test("预留档期支持空资料，转为已定时仍校验联系人", async t => {
  const s=await startDesktopFixture();t.after(()=>s.close());
  await s.seed({profile:{name:"预留测试"},tables:{opusClassify:[],opus:[],servicePackage:[]},settings:{}});
  async function call(path,method,data,status=200){
    const response=await fetch(s.url+'/v1/me/schedules'+path,{method,headers:{'content-type':'application/json',authorization:'Bearer '+s.token},...(data?{body:JSON.stringify(data)}:{})});
    assert.equal(response.status,status,await response.clone().text());return response.json();
  }
  for(const date of [{startTime:'2026-11-24 12:00:00',isPending:0},{startTime:'',isPending:1}]){
    const row=await call('','POST',{status:'reserved',isSettle:0,...date});
    assert.equal(row.customerName,'');assert.equal(row.amount,0);assert.deepEqual(row.contacts,[]);
    await call('/'+row.id,'PATCH',{remark:'保留预留'});
    await call('/'+row.id,'PATCH',{status:'confirmed'},400);
    assert.equal((await call('/'+row.id,'GET')).status,'reserved');
    assert.equal((await call('/'+row.id,'PATCH',{status:'confirmed',customerName:'客户'})).status,'confirmed');
  }
});
