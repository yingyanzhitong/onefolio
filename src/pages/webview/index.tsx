import { View, WebView } from "@tarojs/components";
import { useRouter } from "@tarojs/taro";

export default function OfficialArticle() {
  const {params} = useRouter();
  const url = params.url || "";
  if (url !== "https://mp.weixin.qq.com/s/-gA9urGurUXu0sEMqZgXFQ")
    return <View className="loading-page">此链接暂不支持</View>;
  return <WebView src={url} />;
}
