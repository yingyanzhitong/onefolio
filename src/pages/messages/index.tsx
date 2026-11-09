import Taro, {useLoad} from "@tarojs/taro";
import {profileFailure} from "../../services/profile";
export default function MessagesEntry() {
  useLoad(() => {void Taro.redirectTo({url: "/packages/account/notifications"}).catch(profileFailure);});
  return null;
}
