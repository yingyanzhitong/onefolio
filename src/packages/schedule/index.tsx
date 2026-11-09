import Taro, {useLoad} from "@tarojs/taro";
import {profileFailure} from "../../services/profile";

export default function ScheduleEntry() {
  useLoad(() => {
    void Taro.redirectTo({url: "/pages/home/index?tab=schedule"}).catch(profileFailure);
  });
  return null;
}
