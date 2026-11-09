import {useEffect, useState} from "react";
import {View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {getOfficialAccountPaths, type OfficialAccountPaths} from "../../services/official-account";
import {profileFailure} from "../../services/profile";
import PageState from "../../components/PageState";
import "./paths.scss";

export default function OfficialAccountPathList() {
  const [paths, setPaths] = useState<OfficialAccountPaths | null>(null), [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError("");
    void getOfficialAccountPaths().then(value => {if (active) setPaths(value);}).catch(failure => {if (active) setError(failure.message);});
    return () => {active = false;};
  }, [attempt]);
  async function copy(path: string) {
    try {await Taro.setClipboardData({data: path}); void Taro.showToast({title: "复制成功", icon: "none"});}
    catch (failure) {profileFailure(failure);}
  }
  if (!paths) return <PageState error={error} retry={() => setAttempt(value => value + 1)} />;
  return <View className="official-account-paths"><View className="title">小程序路径列表</View>
    <View className="path-wrapper">{paths.items.map(item => <View className="path-item" key={item.name}>
      <View className="path-label">{item.name}</View><View className="path-content">{item.path}</View><View className="path-copy" onClick={() => void copy(item.path)}>复制</View>
    </View>)}</View>
    <View className="path-item website"><View className="path-label">备用网址</View><View className="path-content">{paths.website}</View><View className="path-copy" onClick={() => void copy(paths.website)}>复制</View></View>
  </View>;
}
