import Taro from "@tarojs/taro";
import {imageUrl} from "../../domain/image-url";

export interface HomePosterInput {cover: string; localCover: boolean; logo: string; name: string; synopsis: string; code: string;}
export const homePosterPixels = (n: number, width: number, ratio: number) => Math.sign(n) * Math.floor(Math.abs(n) * width * ratio / 750 + .0001);

function wrappedText(context: Taro.CanvasContext, text: string, width: number, rows: number) {
  if (context.measureText(text).width <= width) return [text];
  const lines: string[] = []; let line = "";
  for (let i = 0; i < text.length; i++) {
    line += text[i];
    if (context.measureText(line).width >= width) {
      if (lines.length + 1 === rows) {lines.push(i < text.length - 1 ? line.slice(0, -1) + "..." : line); break;}
      lines.push(line); line = "";
    } else if (i === text.length - 1) lines.push(line);
  }
  return lines;
}

export async function renderHomePoster(input: HomePosterInput, width: number, ratio: number) {
  const px = (n: number) => homePosterPixels(n, width, ratio), context = Taro.createCanvasContext("homeSharePoster");
  const images = await Promise.all([input.localCover ? Promise.resolve(null) : Taro.getImageInfo({src: imageUrl(input.cover, px(650))}),
    input.logo ? Taro.getImageInfo({src: imageUrl(input.logo, px(130))}) : Promise.resolve(null), Taro.getImageInfo({src: imageUrl(input.code, px(168))})]);
  function rounded(left: number, top: number, w: number, h: number, diameter: number) {
    const r = px(diameter / 2), x = px(left), y = px(top), a = px(w), b = px(h);
    context.beginPath(); context.arc(x+r,y+r,r,Math.PI,1.5*Math.PI);context.moveTo(x+r,y);context.lineTo(x+a-r,y);context.lineTo(x+a,y+r);
    context.arc(x+a-r,y+r,r,1.5*Math.PI,2*Math.PI);context.lineTo(x+a,y+b-r);context.lineTo(x+a-r,y+b);
    context.arc(x+a-r,y+b-r,r,0,.5*Math.PI);context.lineTo(x+r,y+b);context.lineTo(x,y+b-r);context.arc(x+r,y+b-r,r,.5*Math.PI,Math.PI);context.lineTo(x,y+r);context.lineTo(x+r,y);
  }
  function image(index: number, src: string, x: number, y: number, w: number, h: number, diameter = 0) {
    if (!src) return;
    context.save();
    if (diameter) {rounded(x,y,w,h,diameter);context.setStrokeStyle("rgba(0,0,0,0)");context.stroke();context.clip();}
    const info = images[index], a = px(w), b = px(h);
    if (!info) context.drawImage(src,px(x),px(y),a,b);
    else {
      const cropWidth = Math.min(info.width,info.height*a/b), cropHeight = Math.min(info.height,info.width*b/a);
      context.drawImage(info.path,(info.width-cropWidth)/2,(info.height-cropHeight)/2,cropWidth,cropHeight,px(x),px(y),a,b);
    }
    context.restore();
  }
  function text(value: string, x: number, y: number, size: number, color: string, w = 600, rows = 1, lineHeight = size) {
    context.save();context.beginPath();context.font=`normal normal ${px(size)}px sans-serif`;context.setFillStyle(color);context.setTextBaseline("normal");context.setTextAlign("left");
    wrappedText(context,value,px(w),rows).forEach((line,i)=>context.fillText(line,px(x),px(y+lineHeight*i)));context.restore();
  }
  context.clearRect(0,0,px(650),px(1140));context.save();context.setFillStyle("#fff");rounded(0,0,650,1140,20);context.fill();context.restore();
  image(0,input.cover,0,0,650,540);context.save();context.setFillStyle("#fff");rounded(54,470,140,140,140);context.fill();context.restore();
  image(1,input.logo,59,475,130,130,130);text(input.name,60,660,40,"#000");text(input.synopsis,60,730,26,"#999",530,2,36);
  context.setFillStyle("#e9e9e9");context.fillRect(px(60),px(858),px(530),px(2));text("微信扫描二维码查看我的主页",60,962,26,"#999",182,2,36);image(2,input.code,422,916,168,168);
  await new Promise<void>(resolve=>context.draw(false,()=>resolve()));
  return (await Taro.canvasToTempFilePath({canvasId:"homeSharePoster",x:0,y:0,fileType:"png",quality:1})).tempFilePath;
}
