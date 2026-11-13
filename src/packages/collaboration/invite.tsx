import {useState} from "react";
import {Button, Image, View} from "@tarojs/components";
import Taro, {useRouter} from "@tarojs/taro";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {getCollaborationInvitation, acceptCollaborationInvitation} from "../../services/collaboration";
import {loginWithWechat, session} from "../../services/api";
import {profileFailure} from "../../services/profile";
import {collaborationPermissionNames as names, type CollaborationInvitation} from "../../domain/collaboration";
import {imageUrl} from "../../domain/image-url";
import Agreement from "../account/Agreement";
import PageState from "../../components/PageState";
import "./index.scss";
export default function CollaborationInvite() {
  const token=useRouter().params.token||"";
  const [info,setInfo]=useState<CollaborationInvitation|null>(null),[error,setError]=useState("");
  const [busy,setBusy]=useState(false),[accepted,setAccepted]=useState(false);
  async function refresh(){try{if(!/^[a-f0-9]{64}$/.test(token))throw new Error("邀请链接无效，请主账号重新发送");setInfo(await getCollaborationInvitation(token));setError("");}catch(failure){setError((failure as Error).message);}}
  useRefreshOnShow(["collaboration"],refresh,true,token);
  async function join(){
    if(busy||!info||info.accepted)return;
    if(!session()&&!accepted){void Taro.showToast({title:"请先阅读并同意用户条款和隐私政策",icon:"none"});return;}
    setBusy(true);
    try{if(!session())await loginWithWechat();await acceptCollaborationInvitation(token);await Taro.reLaunch({url:"/pages/home/index"});}
    catch(failure){profileFailure(failure);}finally{setBusy(false);}
  }
  if(!info)return <PageState error={error} retry={()=>void refresh()}/>;
  return <View className="collaboration-page collaboration-invite-page">
    <Image className="collaboration-invite-avatar" mode="aspectFill" src={imageUrl(info.logo||"/static/reference/default-avatar.png",200)}/>
    <View className="collaboration-heading">{info.name||"片刻留光用户"}邀请你一起管理</View>
    <View className="collaboration-permission selected"><View className="collaboration-permission-title">{names[info.permission]}</View><View className="collaboration-note">{info.permission==="limited"?"加入后仅可操作作品管理、套餐管理和档期管理。":"加入后可管理主页、作品、套餐、档期等全部业务。成员管理和主账号身份设置仅主账号可操作。"}</View></View>
    <View className="collaboration-note">使用你自己的微信账号加入。个人资料保持独立，接受后可在左侧菜单切换空间。</View>
    {!session()&&<View className="collaboration-agreement"><Agreement accepted={accepted} tips={false} onChange={setAccepted}/></View>}
    <Button className="collaboration-primary" disabled={busy||info.accepted} loading={busy} onClick={()=>void join()}>{info.accepted?"邀请已接受":session()?"接受邀请并进入工作台":"微信登录并接受邀请"}</Button>
    <Button className="collaboration-link" onClick={()=>void Taro.reLaunch({url:"/pages/home/index"}).catch(profileFailure)}>返回工作台</Button>
  </View>;
}
