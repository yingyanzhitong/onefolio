const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const dir='evidence/visual-reference/2026-11-05';
(async()=>{
 const source=JSON.parse(await fs.readFile(`${dir}/home-current-restored-capture.json`)),target=JSON.parse(await fs.readFile(`${dir}/home-current-migrated-capture.json`));
 assert(source.passed&&target.passed);assert.equal(target.metadata.length,8);
 const result={checkedAt:new Date().toISOString(),productionCompared:false,actualMessageSent:false,actualWechatFavoriteSaved:false,identityMapping:'source userId ↔ target home；访客ID分别由独立基准与新版生成，不做身份值相等假设',cases:[]};
 for(const a of source.metadata){
  const b=target.metadata.find(v=>v.template===a.template);assert(b);
  for(const kind of['share','timeline','favorite']){
   const x=a.values[kind],y=b.values[kind],px=new URLSearchParams((kind==='share'?x.path:x.query).split('?').pop()),py=new URLSearchParams((kind==='share'?y.path:y.query).split('?').pop());
   assert.equal(x.title,y.title);assert.equal(x.imageUrl,y.imageUrl);
   assert.equal(px.get('userId'),a.homeId);assert.equal(py.get('home'),b.homeId);
   assert.equal(px.has('template'),false);assert.equal(py.has('template'),false);
   assert.equal(px.has('isShare'),kind!=='favorite');assert.equal(py.has('isShare'),kind!=='favorite');
   if(kind==='favorite'){assert(px.get('visitorId'));assert(py.get('visitorId'));}
   result.cases.push({template:a.template,kind,titleEqual:true,imageUrlEqual:true,homeIdentityMapped:true,previewTemplateNotPinned:true,sharingContextMatches:true,passed:true});
  }
 }
 result.passed=result.cases.length===24;
 await fs.writeFile(`${dir}/home-share-metadata-comparison.json`,JSON.stringify(result,null,2)+'\n');console.log({cases:result.cases.length,passed:result.passed});
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
