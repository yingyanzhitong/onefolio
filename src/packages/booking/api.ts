import {api} from "../../services/api";
export interface Booking {id:string;status:number;visitorName:string;visitorPhone:string;servicePackageId:string;servicePackageName:string;arrivalTime:string;remarks:string;createTime:string;scheduleId:string;}
export interface Options {name:string;hasSessions:boolean;services:{id:string;name:string;amount:number|null}[];days:{date:string;available:boolean;sessions:string[]}[];}
export const publicRoot=(home:string)=>`/v1/public/homes/${encodeURIComponent(home)}`;
export const options=(home:string,month?:string)=>api<Options>(publicRoot(home)+"/booking-options"+(month?"?month="+encodeURIComponent(month):""),"GET",undefined,false);
