const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const directory='evidence/visual-reference/2026-11-04';
(async()=>{
  const baseline=JSON.parse(await fs.readFile(`${directory}/visitor-personal-baseline-provenance.json`));
  const code=await fs.readFile('.reference-weapp/fixtures/visitor-personal.js','utf8');
  assert.equal(createHash('sha256').update(code).digest('hex'),baseline.fixtureSHA256);
  const first=code.split('\n')[0];assert(first.startsWith('const fixture='));
  const fixture=JSON.parse(first.slice('const fixture='.length,-1));
  const response=await fetch(`http://127.0.0.1:8787/v1/public/homes/${fixture.homeId}`);assert.equal(response.status,200);
  const home=await response.json(),info=fixture.snapshot.homeInfo;
  const fields={name:'name',logo:'logoUrl',phone:'contactMobile',wechat:'wechatNumber',qrCode:'wechatQrCodeUrl',address:'address',latitude:'lat',longitude:'lon'};
  for(const [target,source]of Object.entries(fields))assert.equal(home[target],info[source],target);
  assert.equal(home.memberStatus,fixture.snapshot.memberStatus);
  assert.equal(home.templateId,fixture.snapshot.useTemplateInfo.templateId);
  assert.equal(home.workDisplay.layoutType,Number(fixture.snapshot.htSysConfig.configValue));
  const workValues=fixture.works.map(({obj})=>({id:String(obj.id),name:obj.name,cover:obj.cutUrl||obj.coverUrl,tags:(obj.opusClassifyInfo||[]).map(item=>item.opusClassifyName)}));
  for(const value of workValues){
    const work=home.works.find(item=>item.id===value.id);assert(work);
    assert.deepEqual({id:work.id,name:work.name,cover:work.cutCover||work.cover,tags:work.categoryNames||[]},value);
  }
  const serviceValues=fixture.services.map(({obj})=>({id:String(obj.id),name:obj.name,amount:obj.amount,
    cover:obj.servicePackagePics.find(item=>item.isCover===1)?.url||obj.servicePackagePics.find(item=>item.isCover===0)?.url||''}));
  for(const value of serviceValues){
    const service=home.services.find(item=>item.id===value.id);assert(service);
    assert.deepEqual({id:service.id,name:service.name,amount:service.amount,cover:service.cover},value);
  }
  await fs.writeFile(`${directory}/visitor-content-verification.json`,JSON.stringify({checkedAt:new Date().toISOString(),passed:true,
    source:'恢复代码实际加载的fixture SHA256',target:'当前本机公开主页API',productionCompared:false,
    homeId:home.id,brandFieldsVerified:Object.keys(fields),templateVerified:true,layoutVerified:true,memberStatusVerified:true,
    works:workValues,services:serviceValues},null,2)+'\n');
  console.log({contentVerified:true,works:workValues.length,services:serviceValues.length});
})().catch(error=>{console.error(error.message);process.exitCode=1;});
