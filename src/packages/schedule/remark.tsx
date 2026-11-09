import {imageUrl} from "../../domain/image-url";
import {useRef,useState} from "react";
import {Image,Textarea,View,type ITouchEvent,type CommonEvent} from "@tarojs/components";
import Taro,{useRouter} from "@tarojs/taro";
import {getAccount,uploadMedia} from "../../services/api";
import {readRemark,saveRemark} from "./draft";
import {failure,notice} from "./api";
import "./remark.scss";

const previewSize=80,columns=4,gap=10,maxCount=9;
type Drag={url:string;startX:number;startY:number;originX:number;originY:number};
export default function ScheduleRemark(){
  const {params}=useRouter(),key=params.draft||"",draft=readRemark(key);
  const [content,setContent]=useState(draft?.content||""),[images,setImages]=useState(draft?.images||[]),[uploading,setUploading]=useState(false),[dragged,setDragged]=useState<{url:string;x:number;y:number}|null>(null);
  const busy=useRef(false),drag=useRef<Drag|null>(null);
  async function upload(){
    if(busy.current||images.length>=maxCount)return;
    if(!readRemark(key))return notice("编辑状态已失效，请重新打开");
    busy.current=true;setUploading(true);
    try{
      const account=await getAccount();
      if([0,5].includes(account.home.memberStatus??1)){
        if((await Taro.showModal({title:"提示",content:"上传图片为VIP特权，请开通VIP后使用",confirmText:"立即开通"})).confirm)await Taro.navigateTo({url:"/packages/membership/index"});
        return;
      }
      const result=await Taro.chooseImage({count:maxCount-images.length,sizeType:["original"],sourceType:["album","camera"]});
      for(const file of result.tempFiles){
        if(!readRemark(key))break;
        if(file.size>20*1024**2){notice("图片大小请勿超过20M");continue;}
        const mime=/\.jpe?g(?:$|\?)/i.test(file.path)?"image/jpeg":/\.webp(?:$|\?)/i.test(file.path)?"image/webp":"image/png";
        const uploaded=await uploadMedia({path:file.path,size:file.size,mime},`schedule-${Date.now()}-${Math.random().toString(36).slice(2)}`);
        if(readRemark(key))setImages(value=>[...value,uploaded.url]);
      }
    }catch(error){if(!/cancel/.test((error as {errMsg?:string}).errMsg||""))failure(error)}
    finally{busy.current=false;setUploading(false)}
  }
  function startDrag(event:CommonEvent,url:string,index:number){
    const touch=(event as ITouchEvent).touches?.[0];if(busy.current||!touch)return;
    const originX=index%columns*(previewSize+gap),originY=Math.floor(index/columns)*(previewSize+gap);
    drag.current={url,startX:touch.clientX,startY:touch.clientY,originX,originY};
    setDragged({url,x:originX,y:originY});
    void Taro.vibrateShort().catch(()=>{});
  }
  function move(event:CommonEvent){
    const active=drag.current,touch=(event as ITouchEvent).touches?.[0];if(!active||!touch)return;
    const x=active.originX+touch.clientX-active.startX,y=active.originY+touch.clientY-active.startY;
    setDragged({url:active.url,x,y});
    setImages(value=>{
      const column=Math.max(0,Math.min(columns-1,Math.round(x/previewSize))),row=Math.max(0,Math.min(Math.ceil(value.length/columns)-1,Math.round(y/previewSize)));
      const destination=Math.min(value.length-1,row*columns+column),current=value.indexOf(active.url);
      if(current<0||current===destination)return value;
      const next=[...value];next.splice(destination,0,next.splice(current,1)[0]);return next;
    });
  }
  function finishDrag(){drag.current=null;setDragged(null)}
  function save(){
    if(busy.current||drag.current)return;
    if(!readRemark(key))return notice("编辑状态已失效，请重新打开");
    saveRemark(key,content,images);notice("保存成功");void Taro.navigateBack();
  }
  const total=images.length===maxCount?images.length:images.length+1,rows=Math.ceil(total/columns);
  const position=(index:number)=>`translate(${index%columns*(previewSize+gap)}px, ${Math.floor(index/columns)*(previewSize+gap)}px)`;
  return <><View className="border"><View className="schedule-textarea-wrap"><Textarea className="schedule-remark-text" value={content} maxlength={300} placeholder="点击输入备注信息" placeholderStyle="color:#bdbdbd" onInput={event=>setContent(event.detail.value)}/><View className="schedule-textarea-footer"><View/><View className="schedule-remark-count">{content.length}/300</View></View></View></View>
    <View className="img-wrap schedule-remark-grid"><View className="schedule-remark-drag" style={{width:columns*previewSize+(columns-1)*gap+"px",height:rows*previewSize+(rows-1)*gap+"px"}}>
      {images.map((url,index)=>{const active=dragged?.url===url;return <View className="remark-image" key={url} style={{width:previewSize+"px",height:previewSize+"px",transform:active?`translate(${dragged.x}px, ${dragged.y}px)`:position(index),zIndex:active?100:0}} onLongPress={event=>startDrag(event,url,index)} onTouchMove={move} onTouchEnd={finishDrag} onTouchCancel={finishDrag}>
        <Image className="remark-preview" src={imageUrl(url,250)} mode="aspectFill" onClick={()=>{if(!drag.current)void Taro.previewImage({current:url,urls:images})}}/>
        <View className="remove-image" onClick={event=>{event.stopPropagation();if(busy.current)return;finishDrag();setImages(value=>value.filter((_,i)=>i!==index))}}><Image src="/static/common/del-icon.png"/></View>
      </View>})}
      {images.length<maxCount&&<View className="remark-add" style={{width:previewSize+"px",height:previewSize+"px",transform:position(images.length)}} onClick={()=>void upload()}>{uploading?"上传中…":<Image src="/static/index/plus-icon.png"/>}</View>}
    </View></View><View className="btn-wrap"><View className="global-btn" onClick={save}>保存</View></View></>;
}
