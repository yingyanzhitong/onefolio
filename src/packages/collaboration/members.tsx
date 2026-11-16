import {useState} from "react";
import {Button, Image, Text, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {getCollaboration, changeCollaborationMember, removeCollaborationMember, revokeCollaborationInvitation} from "../../services/collaboration";
import {profileFailure} from "../../services/profile";
import {collaborationPermissionNames as names, type CollaborationInfo} from "../../domain/collaboration";
import PageState from "../../components/PageState";
import {imageUrl} from "../../domain/image-url";
import "./index.scss";

export default function CollaborationMembers() {
  const [info,setInfo]=useState<CollaborationInfo|null>(null),[error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function refresh() {try {setInfo(await getCollaboration());setError("");}catch(failure){setError((failure as Error).message);}}
  useRefreshOnShow(["collaboration","account"],refresh);
  async function memberAction(id:string,remove=false) {
    if(busy)return;
    try {
      if(remove) {
        const {confirm}=await Taro.showModal({title:"移除成员",content:"移除后，该账号将不能再管理此工作台。现有作品、套餐和档期会保留。",confirmText:"移除"});
        if(!confirm)return;
        setBusy(true);await removeCollaborationMember(id);
      } else {
        const {tapIndex}=await Taro.showActionSheet({itemList:["权限一致","仅作品、套餐和档期"]});
        setBusy(true);await changeCollaborationMember(id,tapIndex===0?"full":"limited");
      }
      await refresh();
    }catch(failure){if(!/cancel/i.test((failure as {errMsg?:string}).errMsg||""))profileFailure(failure);}finally{setBusy(false);}
  }
  async function revoke(id:string) {
    if(busy)return;
    const {confirm}=await Taro.showModal({title:"撤销邀请",content:"撤销后，之前发出的邀请链接将不能再使用。"});if(!confirm)return;
    setBusy(true);try{await revokeCollaborationInvitation(id);await refresh();}catch(failure){profileFailure(failure);}finally{setBusy(false);}
  }
  if(!info)return <PageState error={error} retry={()=>void refresh()}/>;
  return <View className="collaboration-page">
    <View className="collaboration-heading">管理成员</View>
    <View className="collaboration-note">只有主账号可以修改成员权限、移除成员或撤销邀请。</View>
    <View className="collaboration-section">管理成员 <Text>{info.members.length}</Text></View>
    {!info.members.length&&<View className="collaboration-empty">成员接受邀请后会显示在这里</View>}
    {info.members.map(member=><View className="collaboration-member" key={member.id}>
      <Image className="collaboration-avatar" mode="aspectFill" src={imageUrl(member.logo||"/static/reference/default-avatar.png",100)}/>
      <View className="collaboration-member-info"><View>{member.name||"未设置昵称"}</View><Text>{names[member.permission]}</Text></View>
      <Button className="collaboration-link" disabled={busy||!info.eligible} onClick={()=>void memberAction(member.id)}>权限</Button>
      <Button className="collaboration-link muted" disabled={busy} onClick={()=>void memberAction(member.id,true)}>移除</Button>
    </View>)}
    {info.invitations.length>0&&<><View className="collaboration-section">待接受邀请</View>{info.invitations.map(item=><View className="collaboration-member" key={item.id}><View className="collaboration-member-info"><View>{names[item.permission]}</View><Text>有效期至 {new Date(item.expiresAt*1000).toLocaleDateString()}</Text></View><Button className="collaboration-link muted" disabled={busy} onClick={()=>void revoke(item.id)}>撤销</Button></View>)}</>}
  </View>;
}
