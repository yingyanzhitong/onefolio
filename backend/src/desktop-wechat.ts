import {desktopCode} from "./home-code";
import {createDesktopTicket,scanDesktopTicket,approveDesktopTicket,pollDesktopTicket,cancelDesktopTicket,denyDesktopTicket} from "./auth-store";
import {ApiError,requireValue,type Env,type Tenant} from "./types";

export async function createDesktopLogin(request: Request, env: Env, input: Record<string,unknown>, codeService=desktopCode) {
  requireValue(Object.keys(input).every(key=>key==='agreementAccepted') && input.agreementAccepted===true,"请同意用户协议和隐私政策");
  if(!env.WECHAT_APP_ID || !env.WECHAT_APP_SECRET) throw new ApiError(503,"WECHAT_NOT_CONFIGURED","微信登录服务尚未配置");
  const ticket=await createDesktopTicket(env.STATE,request.headers.get("x-client-ip") || "local");
  try {
    const image=await codeService(env,{id:ticket.id});
    return {...ticket,imageUrl:`data:${image.contentType};base64,${image.imageBase64}`,envVersion:image.envVersion};
  } catch(error) {
    await env.STATE.consume("desktop-login",ticket.id);
    throw error;
  }
}
export function scanDesktopLogin(env: Env, id: string) {return scanDesktopTicket(env.DB,env.STATE,id);}
export async function decideDesktopLogin(env: Env, tenant: Tenant, id: string, input: Record<string,unknown>) {
  requireValue(Object.keys(input).every(key=>['approve','agreementAccepted','verificationCode'].includes(key)) && typeof input.approve==='boolean',"确认参数无效");
  if(input.approve) requireValue(input.agreementAccepted===true,"请同意用户协议和隐私政策");
  return approveDesktopTicket(env.DB,env.STATE,id,tenant.id,input.approve);
}
function pollSecret(input: Record<string,unknown>) {
  requireValue(Object.keys(input).length===1 && typeof input.secret==='string' && /^[a-f0-9]{64}$/.test(input.secret),"登录凭证无效");
  return input.secret;
}
export function pollDesktopLogin(env: Env, id: string, input: Record<string,unknown>) {
  return pollDesktopTicket(env.DB,env.STATE,id,pollSecret(input));
}
export function cancelDesktopLogin(env: Env, id: string, input: Record<string,unknown>) {
  return cancelDesktopTicket(env.DB,env.STATE,id,pollSecret(input));
}
export function denyDesktopLogin(env: Env, id: string) {return denyDesktopTicket(env.DB,env.STATE,id);}
