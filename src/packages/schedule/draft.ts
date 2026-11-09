import {session} from "../../services/api";
let draft: {key: string; token: string; content: string; images: string[]} | null = null;
export function beginRemark(key: string, content: string, images: string[]) {draft={key,token:session()?.token||"",content,images:[...images]};}
export function readRemark(key: string) {return draft?.key===key&&draft.token===session()?.token?draft:null;}
export function saveRemark(key: string, content: string, images: string[]) {if(readRemark(key))draft={key,token:session()!.token,content,images:[...images]};}
export function clearRemark(key: string) {if(draft?.key===key)draft=null;}
