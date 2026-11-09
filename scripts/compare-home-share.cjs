const fs=require('node:fs/promises'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {compare}=require('./compare-template-matrix.cjs'),dir='evidence/home-share/2026-11-06';
(async()=>{
  const source=JSON.parse(await fs.readFile(dir+'/original-capture.json')),target=JSON.parse(await fs.readFile(dir+'/runtime.json'));
  for(const result of [source,target]){assert(result.passed);assert(!result.failure);assert.deepEqual(result.exceptions,[]);assert.deepEqual(result.changedStorageKeys,[]);}
  assert(source.configRestored);assert.equal(source.screenshots.length,target.screenshots.length);
  const frames=[];
  for(const a of source.screenshots){
    const b=target.screenshots.find(x=>x.name===a.name);assert(b);
    assert.equal(a.name,b.name);assert.equal(a.codeImageSha256,b.codeImageSha256,'两端必须显示相同的微信码字节');
    for(const item of [a,b])assert.equal(createHash('sha256').update(await fs.readFile(item.file)).digest('hex'),item.sha256);
    const geometry=Object.entries(a.geometry).map(([selector,value])=>{const other=b.geometry[selector];assert(other,selector);return{selector,source:value,target:other,maxError:Math.max(...['left','top'].map(k=>Math.abs(value.offset[k]-other.offset[k])),...['width','height'].map(k=>Math.abs(value.size[k]-other.size[k])))}});
    assert(geometry.length>=2);const maximumMeasuredBoundaryCssPx=Math.max(...geometry.map(x=>x.maxError));
    const metrics=await compare(a.file,b.file,dir+'/difference-'+a.name+'.png',{cropTopPixels:47});
    const failures=[];if(!metrics.visualThresholdsMet)failures.push('像素门槛未通过');if(maximumMeasuredBoundaryCssPx>2)failures.push('已测边界超过2 CSS px');
    frames.push({name:a.name,source:a,target:b,pairKey:a.sha256+':'+b.sha256,...metrics,geometry,maximumMeasuredBoundaryCssPx,sameStateVerified:true,localGatePassed:failures.length===0,failures,originalOnlineCompared:false,comparison:dir+'/comparison.json',evidenceDate:'2026-11-06'});
  }
  await fs.writeFile(dir+'/comparison.json',JSON.stringify({checkedAt:new Date().toISOString(),sourceType:'独立还原分享与海报业务代码＋显式离线QA；分享样式修复无效body祖先，工具入口按用户范围移除；同资料和同一码图字节，品牌差异保留',wholeAppAccepted:false,frames},null,2)+'\n');
  console.log(JSON.stringify(frames.map(x=>({name:x.name,ssim:x.ssim,changed:x.changedRatio,box:x.maximumMeasuredBoundaryCssPx,passed:x.localGatePassed})),null,2));
})().catch(error=>{console.error(error.message);process.exitCode=1});
