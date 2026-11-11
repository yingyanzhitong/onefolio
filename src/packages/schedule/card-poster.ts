import Taro from "@tarojs/taro";
import type {Schedule} from "./api";
import {money, statusLabel, statusOf, timeLabel} from "./model";
export type CardOptions = {location:boolean;contact:boolean;price:boolean};
export function cardRows(items:Schedule[],options:CardOptions){
  return items.map(row=>[
    `${row.startTime.slice(5,10)}  ${timeLabel(row)}${statusOf(row)==="blocked"?"":`  ·  ${statusLabel(row)}`}`,
    ...(options.location?[[row.company,row.servicePlace].filter(Boolean).join(" · ")]:[]),
    ...(options.contact?[[row.customerName,row.phone].filter(Boolean).join(" · ")]:[]),
    ...(options.price&&statusOf(row)!=="blocked"?[`¥${money(row.amount)}`]:[]),
  ].filter(Boolean));
}
export function cardNoteLines(content: string): string[] {
  if (!content) return [];
  const lines: string[] = [];
  for (const paragraph of content.split(/\r?\n/)) {
    const characters = Array.from(paragraph);
    if (!characters.length) lines.push("");
    for (let offset = 0; offset < characters.length; offset += 28) {
      lines.push(characters.slice(offset, offset + 28).join(""));
    }
  }
  return lines;
}
export async function drawScheduleCard(title:string,month:string,rows:string[][],content:string,height:number){
  const context=Taro.createCanvasContext("scheduleCardCanvas");
  context.setFillStyle("#ffffff");context.fillRect(0,0,750,height);
  context.setFillStyle("#3c72e2");context.fillRect(0,0,750,12);
  context.setFillStyle("#263142");context.setFontSize(38);
  const titleWidth = context.measureText(title).width;
  if (titleWidth > 666) context.setFontSize(38 * 666 / titleWidth);
  context.fillText(title,42,78);
  context.setFillStyle("#657082");context.setFontSize(25);context.fillText(`${month} · ${rows.length}条档期`,42,124);
  let y=178;
  function text(value:string,maxWidth=666){
    let line="";for(const char of value){if(context.measureText(line+char).width>maxWidth){line=Array.from(line).slice(0,-1).join("")+"…";break;}line+=char;}context.fillText(line,42,y);
  }
  for(const row of rows){for(let index=0;index<row.length;index++){context.setFillStyle(index===0?"#263142":"#657082");context.setFontSize(index===0?28:23);text(row[index]);y+=36;}context.setStrokeStyle("#edf0f5");context.beginPath();context.moveTo(42,y-12);context.lineTo(708,y-12);context.stroke();y+=30;}
  if(content){context.setFillStyle("#657082");context.setFontSize(23);for(const line of cardNoteLines(content)){text(line);y+=32;}}
  await new Promise<void>(resolve=>context.draw(false,()=>resolve()));
  return (await Taro.canvasToTempFilePath({canvasId:"scheduleCardCanvas",x:0,y:0,width:750,height,destWidth:750,destHeight:height,fileType:"png"})).tempFilePath;
}
