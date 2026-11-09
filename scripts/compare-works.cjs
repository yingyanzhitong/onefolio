const fs=require('node:fs/promises');
const sharp=require('../backend/node_modules/sharp');
(async()=>{
 const capture=JSON.parse(await fs.readFile('evidence/visual-reference/works-capture.json','utf8'));
 const [a,b]=capture.captures;
 const ma=await sharp(a.screenshots[0]).metadata(),mb=await sharp(b.screenshots[0]).metadata();
 if(ma.width!==mb.width||ma.height!==mb.height)throw new Error('Screenshot dimensions differ');
 // 390×844 simulator; exclude only the system status bar and bottom home-indicator area.
 const scale=ma.width/390;
 const roi={left:0,top:Math.ceil(47*scale),width:ma.width,height:Math.floor(810*scale)-Math.ceil(47*scale)};
 const x=await sharp(a.screenshots[0]).extract(roi).removeAlpha().raw().toBuffer();
 const y=await sharp(b.screenshots[0]).extract(roi).removeAlpha().raw().toBuffer();
 const difference=Buffer.alloc(x.length);
 let changed=0,error=0,ssim=0,windows=0;
 const luma=(buffer,i)=>.299*buffer[i]+.587*buffer[i+1]+.114*buffer[i+2];
 for(let i=0;i<x.length;i+=3){let max=0;for(let c=0;c<3;c++){const d=Math.abs(x[i+c]-y[i+c]);max=Math.max(max,d);error+=d;difference[i+c]=Math.min(255,d*8)}if(max>12)changed++}
 for(let by=0;by<roi.height;by+=8)for(let bx=0;bx<roi.width;bx+=8){
  let sx=0,sy=0,sxx=0,syy=0,sxy=0,n=0;
  for(let dy=0;dy<8&&by+dy<roi.height;dy++)for(let dx=0;dx<8&&bx+dx<roi.width;dx++){
   const i=((by+dy)*roi.width+bx+dx)*3,u=luma(x,i),v=luma(y,i);sx+=u;sy+=v;sxx+=u*u;syy+=v*v;sxy+=u*v;n++;
  }
  const mx=sx/n,my=sy/n,vx=sxx/n-mx*mx,vy=syy/n-my*my,cov=sxy/n-mx*my;
  ssim+=((2*mx*my+6.5025)*(2*cov+58.5225))/((mx*mx+my*my+6.5025)*(vx+vy+58.5225));windows++;
 }
 const diff='evidence/visual-reference/works-difference.png';
 await sharp(difference,{raw:{width:roi.width,height:roi.height,channels:3}}).png().toFile(diff);
 const result={scope:'Work-list top screenshot business region only; other scroll positions and states not pixel-gated',referenceType:capture.referenceType,productionScreenshot:false,
  screenshotPixels:{width:ma.width,height:ma.height},roi,resized:false,mask:'No business mask; system status bar and home indicator excluded by crop',
  geometryMatches:JSON.stringify(a.geometry)===JSON.stringify(b.geometry),pixelThreshold:12,changedPixels:changed,pixels:roi.width*roi.height,
  changedRatio:changed/(roi.width*roi.height),meanAbsoluteChannelError:error/x.length,ssim:ssim/windows,
  ssimMethod:'Luminance, non-overlapping 8x8 local windows, population variance, K1=.01 K2=.03 L=255',differenceImage:diff,
  wholePageAccepted:false,knownIncomplete:['Same-content native production WeChat reference not yet captured; desktop locked during inspection','Search, likes, personal account and production visitor login are incomplete','Other list layouts and theme combinations remain unverified']};
 result.topFrameVisualThresholdsMet=result.ssim>=.99&&result.changedRatio<=.01;
 await fs.writeFile('evidence/visual-reference/works-comparison.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
})().catch(e=>{console.error(e.message);process.exitCode=1});
