import { useState } from "react";
import { Input, Text, View } from "@tarojs/components";
import Taro, { useDidShow } from "@tarojs/taro";
import { Button } from "@nutui/nutui-react-taro";
import { readTemplate } from "../../services/home";
import {
  API_BASE_URL,
  getAccount,
  loginWithCode,
  logout,
  session,
  uploadWork,
  type Account,
  type LocalMediaFile,
} from "../../services/api";
const amount = (bytes: number) => (bytes / 1024 ** 3).toFixed(2) + " GB";
export default function Home() {
  const [account, setAccount] = useState<Account | null>(null),
    [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [workName, setWorkName] = useState("");
  async function refresh() {
    setError("");
    if (API_BASE_URL && session()) {
      try {
        const result = await getAccount();
        setAccount(result);
      } catch (e) {
        setError((e as Error).message);
        setAccount(null);
      }
    } else {
      setAccount(null);
    }
  }
  useDidShow(() => {
    void refresh();
  });
  async function login() {
    setBusy(true);
    setError("");
    try {
      await loginWithCode(code);
      setCode("");
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function handleLogout() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await logout();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAccount(null);
      setBusy(false);
    }
  }
  async function upload(kind: "image" | "video") {
    if (!workName.trim()) {
      setError("请先填写作品名称");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const chosen = await Taro.chooseMedia({
        count: 1,
        mediaType: [kind],
        sourceType: ["album"],
      });
      let file: {tempFilePath: string; size: number; thumbTempFilePath?: string} | undefined = chosen.tempFiles[0];
      // 开发工具的视频选择器可能成功返回空数组，保留官方单视频接口作为补选入口。
      if (!file && kind === "video") file = await Taro.chooseVideo({sourceType: ["album"], compressed: false});
      if (!file) throw new Error("未读取到所选媒体，请重新选择");
      const ext = file.tempFilePath.split(".").pop()?.toLowerCase(),
        mime =
          kind === "video"
            ? "video/mp4"
            : ext === "png"
              ? "image/png"
              : ext === "webp"
                ? "image/webp"
                : "image/jpeg";
      if (kind === "video" && ext !== "mp4")
        throw new Error("联调版请使用MP4视频");
      let cover: LocalMediaFile | undefined;
      if (kind === "video" && file.thumbTempFilePath) {
        const info = await Taro.getFileInfo({filePath: file.thumbTempFilePath});
        if (!("size" in info)) throw new Error("视频封面读取失败，请重新选择");
        cover = {path: file.thumbTempFilePath, size: info.size,
          mime: file.thumbTempFilePath.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg"};
      }
      await uploadWork(
        { path: file.tempFilePath, size: file.size, mime },
        workName.trim(),
        cover,
      );
      setWorkName("");
      await refresh();
      void Taro.showToast({ title: "作品已发布", icon: "success" });
    } catch (e) {
      const message =
        (e as Error).message || (e as { errMsg?: string }).errMsg || "上传失败";
      setError(/^choose(?:Media|Video):fail cancel$/.test(message) ? "已取消媒体选择" : message);
    } finally {
      setBusy(false);
    }
  }
  const homeId = account?.home.id || session()?.homeId || "demo";
  const selected = account?.home.templateId || readTemplate();
  return (
    <View className="workspace">
      <View className="page-title">媒体联调</View>
      <View className="workspace-intro">
        本机媒体上传与账户检查。
      </View>
      {!API_BASE_URL ? (
        <View className="demo-notice">当前为本地示例，选择仅保存在本机。</View>
      ) : (
        <View className="account-panel">
          {account ? (
            <>
              <View className="account-heading">{account.home.name}</View>
              <View className="account-meta">
                空间：{amount(account.quota.usedBytes)} /{" "}
                {amount(account.quota.totalBytes)} · 上传预占{" "}
                {amount(account.quota.reservedBytes)}
              </View>
              <View className="account-meta">
                {account.capabilities.localMock
                  ? "本地模拟媒体，不消耗腾讯云额度"
                  : account.capabilities.localCos
                    ? "本地联调：文件存腾讯COS，使用临时访问链接"
                    : account.capabilities.mediaConfigured
                      ? "媒体直传腾讯COS，展示走腾讯CDN"
                      : "COS/CDN尚未配置，上传暂不可用"}
              </View>
              <Input
                className="workspace-input"
                value={workName}
                maxlength={100}
                placeholder="作品名称"
                onInput={(event) => setWorkName(event.detail.value)}
              />
              <View className="upload-actions">
                <Button
                  disabled={busy || !account.capabilities.mediaConfigured}
                  onClick={() => void upload("image")}
                >
                  上传图片作品
                </Button>
                <Button
                  disabled={
                    busy ||
                    !account.capabilities.mediaConfigured ||
                    account.capabilities.videoMaxBytes === 0
                  }
                  onClick={() => void upload("video")}
                >
                  上传视频作品
                </Button>
              </View>
              <Text
                className="logout-link"
                onClick={() => void handleLogout()}
              >
                退出登录
              </Text>
            </>
          ) : (
            <>
              <View className="account-heading">连接工作室</View>
              <View className="account-meta">
                先用一次性联调口令连接工作室；正式微信登录尚未开通。
              </View>
              <Input
                className="workspace-input"
                password
                value={code}
                maxlength={100}
                placeholder="输入一次性联调口令"
                onInput={(event) => setCode(event.detail.value)}
              />
              <Button
                loading={busy}
                disabled={busy || !code.trim()}
                onClick={() => void login()}
              >
                登录
              </Button>
            </>
          )}
        </View>
      )}
      {error && <View className="workspace-error">{error}</View>}
      <View className="current-template">
        当前选择：模板{selected}{" "}
        <Text
          onClick={() =>
            void Taro.navigateTo({
              url: `/pages/portfolio/index?template=${selected}&home=${encodeURIComponent(homeId)}`,
            })
          }
        >
          查看主页 →
        </Text>
      </View>
      <Button onClick={() => void Taro.navigateTo({url: "/pages/templates/index"})}>主页模版</Button>
    </View>
  );
}
