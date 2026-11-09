import { View } from "@tarojs/components";
import { Button } from "@nutui/nutui-react-taro";
export default function PageState({
  error,
  retry,
}: {
  error: string;
  retry: () => void;
}) {
  return (
    <View className="loading-page">
      <View>{error || "正在加载…"}</View>
      {error && <Button onClick={retry}>重试</Button>}
    </View>
  );
}
