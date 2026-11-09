const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash, randomUUID} = require('node:crypto');
const sharp = require('../backend/node_modules/sharp');

(async () => {
  const owner=JSON.parse(await fs.readFile('backend/.tmp/watermark-qa-session.json'));
  const request=async(path,method='GET',data)=>{
    const response=await fetch('http://127.0.0.1:8787'+path,{method,headers:{Authorization:`Bearer ${owner.token}`,'content-type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});
    assert(response.ok,`HTTP ${response.status}`);return response.json();
  };
  const current=await request('/v1/me');
  try {
    const previous=JSON.parse(await fs.readFile('backend/.tmp/watermark-media.json'));
    if(current.home.works.some(work=>work.id===previous.workId)){console.log({reusedExistingQaMedia:true,workId:previous.workId});return;}
  } catch(error){if(error.code!=='ENOENT')throw error;}
  const bytes=await sharp({create:{width:1200,height:800,channels:3,background:'#203c58'}}).png().toBuffer();
  await fs.writeFile('backend/.tmp/watermark-fixture.png',bytes,{mode:0o600});
  const ticket=await request('/v1/me/uploads','POST',{requestKey:randomUUID(),name:'watermark-fixture.png',size:bytes.length,mime:'image/png'});
  const form=new FormData();for(const[key,value]of Object.entries(ticket.upload.formData))form.set(key,value);
  form.set('file',new Blob([bytes],{type:'image/png'}),'watermark-fixture.png');
  const response=await fetch(ticket.upload.url,{method:'POST',body:form});assert.equal(response.status,204);
  await request(`/v1/me/uploads/${ticket.id}/complete`,'POST',{});
  const created=await request('/v1/me/works','POST',{name:'水印真实COS验证',mediaIds:[ticket.id],description:'水印联调使用的1200×800纯色QA图片'});
  const record={preparedAt:new Date().toISOString(),workId:created.work.id,mediaId:ticket.id,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),width:1200,height:800,fixtureUpload:'HTTP API真实COS',nativeFilePickerUsed:false,newUploads:1};
  await fs.writeFile('backend/.tmp/watermark-media.json',JSON.stringify(record,null,2)+'\n',{mode:0o600});
  await fs.writeFile('evidence/visual-reference/2026-11-05/watermark-media-fixture.json',JSON.stringify(record,null,2)+'\n');console.log(record);
})().catch(error=>{console.error(error.message);process.exitCode=1;});
