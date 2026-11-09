import {useRef, useState} from "react";
export function useGridDrag(ids:string[], width:number, height:number, columns:number, fixed:number, onDrop:(from:number,to:number,id:string)=>void, disabled=false) {
  const [drag,setDrag]=useState<{id:string;x:number;y:number}|null>(null), moving=useRef<typeof drag>(null), start=useRef({x:0,y:0}), blocked=useRef(0);
  const touch=(event:unknown)=>(event as {touches?:Array<{clientX:number;clientY:number}>}).touches?.[0];
  function finish(cancel=false){const value=moving.current;moving.current=null;setDrag(null);if(!value)return;blocked.current=Date.now()+300;if(cancel)return;const from=ids.indexOf(value.id),position=from+fixed;const cell=Math.round((Math.floor(position/columns)*height+value.y)/height)*columns+Math.max(0,Math.min(columns-1,Math.round(((position%columns)*width+value.x)/width)));const to=Math.max(0,Math.min(ids.length-1,cell-fixed));if(from>=0&&from!==to)onDrop(from,to,value.id);}
  return {drag,allowClick:()=>Date.now()>blocked.current&&!moving.current,start:(id:string,event:unknown)=>{const point=touch(event);if(point)start.current={x:point.clientX,y:point.clientY};},
    hold:(id:string)=>{if(disabled)return;blocked.current=Infinity;moving.current={id,x:0,y:0};setDrag(moving.current);},
    move:(id:string,event:unknown)=>{if(moving.current?.id!==id)return;const point=touch(event);if(point){moving.current={id,x:point.clientX-start.current.x,y:point.clientY-start.current.y};setDrag(moving.current);}},
    end:()=>finish(),cancel:()=>finish(true)};
}
