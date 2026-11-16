import { useState } from "react";
import { Button, Text, View } from "@tarojs/components";
import Taro, { useLoad } from "@tarojs/taro";
import { api } from "../../services/api";
import { profileFailure } from "../../services/profile";
import "./tools.scss";
interface Downloads {
  version: string;
  items: { platform: string; name: string; url: string }[];
}
export default function Desktop() {
  const [downloads, setDownloads] = useState<Downloads | null>(null),
    [error, setError] = useState("");
  async function load() {
    setError("");
    try {
      setDownloads(await api<Downloads>("/v1/me/desktop-downloads"));
    } catch (failure) {
      setError((failure as Error).message);
    }
  }
  useLoad(() => {
    void load();
  });
  return (
    <View className="tools-page">
      <View className="tools-heading">电脑端</View>
      <View className="tools-subtitle">
        批量上传照片、管理选片项目，与小程序同步。
      </View>
      <View className="tools-card">
        <View className="tools-title">
          下载安装 {downloads ? `v${downloads.version}` : ""}
        </View>
        <Text>复制适合你电脑的安装包链接，在电脑浏览器中打开下载。</Text>
        {downloads?.items.map((item) => (
          <Button
            key={item.platform}
            onClick={() =>
              void Taro.setClipboardData({ data: item.url }).catch(
                profileFailure,
              )
            }
          >
            {item.name} · 复制下载链接
          </Button>
        ))}
        {error ? (
          <>
            <View className="tools-error">{error}</View>
            <Button onClick={() => void load()}>重新获取</Button>
          </>
        ) : (
          !downloads && <View>正在获取安装包…</View>
        )}
      </View>
      <View className="tools-card">
        <View className="tools-title">使用步骤</View>
        <View>1. 在电脑上安装并打开「片刻留光」。</View>
        <View>2. 选择扫码登录，用当前微信扫描登录码并确认。</View>
        <View>3. 新建选片项目，批量上传底片，切换为“待选片”。</View>
        <View>4. 分享选片码给客户，提交结果会同步回电脑端。</View>
        <View className="tools-subtitle">
          电脑端需使用服务器模式并登录同一账号。本地离线项目保存在电脑中。
        </View>
      </View>
      <Button
        className="tools-primary"
        onClick={() =>
          void Taro.navigateTo({ url: "/packages/selection/index" })
        }
      >
        查看在线选片项目
      </Button>
    </View>
  );
}
