const sharp=require('../backend/node_modules/sharp');
async function readCuePose(file){
 const {data,info}=await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const region={left:Math.floor(info.width*.44),right:Math.ceil(info.width*.56),top:Math.floor(info.height*.74),bottom:Math.ceil(info.height*.87)};
 let left=region.right,right=-1,top=region.bottom,bottom=-1,pixels=0;
 for(let y=region.top;y<region.bottom;y++)for(let x=region.left;x<region.right;x++){const i=(y*info.width+x)*info.channels;if(Math.min(data[i],data[i+1],data[i+2])<220)continue;pixels++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
 return {region,threshold:220,pixels,detected:pixels>0,bounds:pixels?{left,top,width:right-left+1,height:bottom-top+1}:null};
}
function matchCuePose(a,b){return Boolean(a?.detected&&b?.detected)&&['left','top','width','height'].every(key=>Math.abs(a.bounds[key]-b.bounds[key])<=1);}
module.exports={readCuePose,matchCuePose};
