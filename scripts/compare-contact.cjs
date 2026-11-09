const fs=require('node:fs/promises');
const sharp=require('../backend/node_modules/sharp');
(async()=>{
 const capture=JSON.parse(await fs.readFile('evidence/visual-reference/contact-capture.json','utf8'));
 const [a,b]=capture.captures;
 const meta=await sharp(a.screenshots[0]).metadata();
 const scale=meta.width/a.windowWidth;
 const g=a.contactGeometry;
 if(JSON.stringify(g)!==JSON.stringify(b.contactGeometry))throw new Error('Contact geometry differs; do not align away a layout error');
 const roi={left:Math.round(g.offset.left*scale),top:Math.round(g.offset.top*scale),width:Math.round(g.size.width*scale),height:Math.round(g.size.height*scale)};
 const read=async file=>sharp(file).extract(roi).removeAlpha().raw().toBuffer();
 const x=await read(a.screenshots[0]),y=await read(b.screenshots[0]);
 let changed=0,sumError=0,ssim=0,windows=0;
 const diff=Buffer.alloc(x.length),luma=(data,i)=>.299*data[i]+.587*data[i+1]+.114*data[i+2];
 for(let i=0;i<x.length;i+=3){
  let max=0;
  for(let c=0;c<3;c++){const d=Math.abs(x[i+c]-y[i+c]);max=Math.max(max,d);sumError+=d;diff[i+c]=Math.min(255,d*8);}
  if(max>12)changed++;
 }
 for(let by=0;by<roi.height;by+=8)for(let bx=0;bx<roi.width;bx+=8){
  let sx=0,sy=0,sxx=0,syy=0,sxy=0,n=0;
  for(let dy=0;dy<8&&by+dy<roi.height;dy++)for(let dx=0;dx<8&&bx+dx<roi.width;dx++){
   const i=((by+dy)*roi.width+bx+dx)*3,u=luma(x,i),v=luma(y,i);
   sx+=u;sy+=v;sxx+=u*u;syy+=v*v;sxy+=u*v;n++;
  }
  const mx=sx/n,my=sy/n,vx=sxx/n-mx*mx,vy=syy/n-my*my,cov=sxy/n-mx*my;
  ssim+=((2*mx*my+6.5025)*(2*cov+58.5225))/((mx*mx+my*my+6.5025)*(vx+vy+58.5225));windows++;
 }
 const output='evidence/visual-reference/contact-difference.png';
 await sharp(diff,{raw:{width:roi.width,height:roi.height,channels:3}}).png().toFile(output);
 const result={scope:'Only .contact component, not whole page or template',referenceType:capture.referenceType,productionScreenshot:false,
  capture:'evidence/visual-reference/contact-capture.json',roi,mask:'none',resized:false,
  pixelThreshold:12,changedPixels:changed,pixels:roi.width*roi.height,changedRatio:changed/(roi.width*roi.height),meanAbsoluteChannelError:sumError/x.length,
  ssim:ssim/windows,ssimMethod:'Luminance, non-overlapping 8x8 local windows, population variance, K1=.01 K2=.03 L=255',differenceImage:output,
  wholePageAccepted:false};
 await fs.writeFile('evidence/visual-reference/contact-comparison.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
})().catch(e=>{console.error(e.message);process.exitCode=1});
