import {useRef, useState} from "react";
import {Button, Image, View} from "@tarojs/components";
import Taro, {useShareAppMessage} from "@tarojs/taro";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {session} from "../../services/api";
import {getCollaboration, createCollaborationInvitation} from "../../services/collaboration";
import {profileFailure} from "../../services/profile";
import {collaborationPermissionNames as names, type CollaborationInfo, type CollaborationPermission} from "../../domain/collaboration";
import "./index.scss";

export default function PeopleManagement() {
  const [info,setInfo]=useState<CollaborationInfo|null>(null),[busy,setBusy]=useState(false);
  const choosing=useRef(false);
  const [invite,setInvite]=useState<{token:string;permission:CollaborationPermission}|null>(null);
  const [inviteOpen,setInviteOpen]=useState(false);
  useRefreshOnShow(["collaboration","account"],async()=>{try{setInfo(await getCollaboration());}catch{}},Boolean(session()));
  useShareAppMessage(()=>({title:inviteOpen&&invite?.permission==="limited"?"邀请你管理作品、套餐和档期":"邀请你一起管理",imageUrl:"/packages/collaboration/static/share-collaboration.png",path:inviteOpen&&invite?`/packages/collaboration/invite?token=${invite.token}`:"/packages/collaboration/index"}));
  async function choose() {
    if(choosing.current)return;
    if(!session())return void Taro.navigateTo({url:"/packages/account/login-select"}).catch(profileFailure);
    choosing.current=true;
    try {
      const current=info||await getCollaboration();setInfo(current);
      const itemList=["邀请成员（权限一致）","邀请成员（作品、套餐、档期）"];
      if(current.members.length||current.invitations.length)itemList.push("管理成员及邀请");
      const {tapIndex}=await Taro.showActionSheet({itemList});
      if(tapIndex===2)return void Taro.navigateTo({url:"/packages/collaboration/members"}).catch(profileFailure);
      if(!current.eligible){
        const {confirm}=await Taro.showModal({title:"高级版会员特权",content:"多人管理为高级版及以上会员功能，请升级后使用。",confirmText:"查看会员",cancelText:"取消"});
        if(confirm)await Taro.navigateTo({url:"/packages/membership/index"});
        return;
      }
      setBusy(true);
      setInvite(await createCollaborationInvitation(tapIndex===0?"full":"limited"));
      setInviteOpen(true);
      setInfo(await getCollaboration());
    }catch(failure){if(!/cancel/i.test((failure as {errMsg?:string}).errMsg||""))profileFailure(failure);}
    finally{setBusy(false);choosing.current=false;}
  }
  return <View className="people-management"><View className="people-intro">
    <Image className="people-img-1" mode="aspectFit" src="/packages/collaboration/static/intro-1.png" />
    <Image className="people-img-2" mode="aspectFit" src="/packages/collaboration/static/intro-2.png" />
    <Image className="people-img-3" mode="aspectFit" src="/packages/collaboration/static/intro-3.png" />
    <Image className="people-img-4" mode="aspectFit" src="/packages/collaboration/static/intro-4.png" />
    <Button className="people-invite-button" loading={busy} disabled={busy} onClick={()=>void choose()}>邀请成员管理</Button>
  </View><View className={`people-popup ${inviteOpen?"is-open":""}`} aria-hidden={!inviteOpen}>
    <View className="people-popup-mask" catchMove onClick={()=>setInviteOpen(false)} />
    <View className="people-popup-wrap"><View className="people-popup-title">邀请成员</View><View className="people-popup-content">{names[invite?.permission||"full"]}<View>{invite?.permission==="limited"?"仅可管理作品、套餐和档期。":"可管理全部业务，成员管理和账号身份设置仅主账号可操作。"}</View><View>对方使用自己的微信账号接受邀请，无需共用账号或密码。邀请7天内有效。</View></View><View className="people-popup-buttons"><Button className="people-popup-cancel" onClick={()=>setInviteOpen(false)}>取消</Button><Button openType="share">邀请成员</Button></View></View>
  </View></View>;
}
