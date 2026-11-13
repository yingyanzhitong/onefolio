import {useState} from "react";
import {Button,Image,Text,View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {getCollaborationWorkspaces,switchCollaborationWorkspace} from "../../services/collaboration";
import {session} from "../../services/api";
import {profileFailure} from "../../services/profile";
import {imageUrl} from "../../domain/image-url";
import {collaborationPermissionNames as names,type CollaborationWorkspace} from "../../domain/collaboration";
import PageState from "../../components/PageState";
import "./index.scss";
export default function CollaborationWorkspaces(){
  const [items,setItems]=useState<CollaborationWorkspace[]|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState("");
  async function refresh(){try{setItems((await getCollaborationWorkspaces()).items);setError("");}catch(failure){setError((failure as Error).message);}}
  useRefreshOnShow(["collaboration","account"],refresh);
  async function select(item:CollaborationWorkspace){if(busy||!item.available)return;setBusy(item.id);try{await switchCollaborationWorkspace(item.id);await Taro.reLaunch({url:"/pages/home/index"});}catch(failure){profileFailure(failure);}finally{setBusy("");}}
  if(!items)return <PageState error={error} retry={()=>void refresh()}/>;
  return <View className="collaboration-page"><View className="collaboration-heading">切换空间</View><View className="collaboration-note">使用自己的微信账号，选择要管理的空间。</View>{items.map(item=><View className="collaboration-member workspace-row" key={item.id}>
    <Image className="collaboration-avatar" mode="aspectFill" src={imageUrl(item.logo||"/static/reference/default-avatar.png",100)}/>
    <View className="collaboration-member-info"><View>{item.permission==="owner"?"个人空间":item.name||"协作空间"}</View><Text>{item.available?item.permission==="owner"?item.name||"我的账号":names[item.permission]:"主账号会员已到期，暂不可用"}</Text></View>
    <Button className="collaboration-link" loading={busy===item.id} disabled={Boolean(busy)||!item.available} onClick={()=>void select(item)}>{session()?.homeId===item.id?"当前":"进入"}</Button>
  </View>)}</View>;
}
