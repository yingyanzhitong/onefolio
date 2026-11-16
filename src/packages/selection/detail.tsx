import { imageUrl } from "../../domain/image-url";
import { useEffect, useRef, useState } from "react";
import { Button, Image, Text, View } from "@tarojs/components";
import Taro, { useRouter, useShareAppMessage } from "@tarojs/taro";
import { api, session } from "../../services/api";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import { profileFailure } from "../../services/profile";
import { getProject, type Project, statusNames } from "./model";
import "./selection.scss";
interface Share {
  imageUrl: string;
  imageBase64: string;
  contentType: string;
  shareUrl: string;
  path: string;
  expiresAt: number;
  imageError?: string;
}
export default function SelectionDetail() {
  const id = useRouter().params.id || "";
  const [project, setProject] = useState<Project | null>(null),
    [share, setShare] = useState<Share | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [selectedOnly, setSelectedOnly] = useState(false);
  const locked = useRef(false);
  const sequence = useRef(0), owner = useRef(session()?.token);
  async function load() {
    const request = ++sequence.current, token = session()?.token;
    if (owner.current !== token) {owner.current = token; setProject(null); setShare(null);}
    try {
      const value = await getProject(id);
      if (request !== sequence.current || token !== session()?.token) return;
      setProject(value);
      setError("");
    } catch (failure) {
      if (request === sequence.current) setError((failure as Error).message);
    }
  }
  useRefreshOnShow(["selections"], load, !!id, id);
  useEffect(() => () => {sequence.current++;}, []);
  useShareAppMessage(() => ({
    title: project?.name || "在线选片",
    path: share?.path ? "/" + share.path : "/pages/home/index",
  }));
  async function change(status: number) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      const answer = await Taro.showModal({
        title: `切换为${statusNames[status]}`,
        content:
          status === 2
            ? "客户可以选择和提交照片，已提交的项目将重新开放选片。"
            : `确认将项目切换为${statusNames[status]}？`,
      });
      if (!answer.confirm) return;
      await api(`/v1/me/selections/${id}/status`, "PATCH", { status });
      await load();
    } catch (failure) {
      profileFailure(failure);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  async function generate() {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      setShare(
        await api<Share>(`/v1/me/selections/${id}/share`, "POST", {}),
      );
    } catch (failure) {
      profileFailure(failure);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  async function saveCode() {
    if (!share?.imageBase64) return;
    try {
      const path = `${Taro.env.USER_DATA_PATH}/selection-${id}.${share.contentType === "image/png" ? "png" : "jpg"}`;
      await new Promise<void>((resolve, reject) =>
        Taro.getFileSystemManager().writeFile({
          filePath: path,
          data: share.imageBase64,
          encoding: "base64",
          success: () => resolve(),
          fail: reject,
        }),
      );
      await Taro.saveImageToPhotosAlbum({ filePath: path });
      void Taro.showToast({ title: "已保存选片码" });
    } catch (failure) {
      profileFailure(failure);
    }
  }
  const photos =
    project?.photos.filter((photo) => !selectedOnly || photo.selected) || [];
  return (
    <View className="selection-page">
      {error && (
        <View className="selection-card">
          <Text>{error}</Text>
          <Button onClick={() => void load()}>重试</Button>
        </View>
      )}
      {project && (
        <>
          <View className="selection-heading">{project.name}</View>
          <View className="selection-row">
            <Text className="selection-status">
              {statusNames[project.status]}
            </Text>
            <Button
              size="mini"
              onClick={() =>
                void Taro.navigateTo({
                  url: `/packages/selection/edit?id=${id}`,
                })
              }
            >
              项目设置
            </Button>
          </View>
          <View className="selection-card">
            <View>
              底片 {project.originalTotal}　已选 {project.selectedTotal}　精修{" "}
              {project.retouchedTotal}
            </View>
            <View>
              可选 {project.optionalTotal || "不限"} 张 · 加片 ¥
              {project.addPhotoAmount}/张
            </View>
            <View className="selection-muted">
              {project.remarks || "请在电脑端上传、管理和导出照片。"}
            </View>
            <Button
              onClick={() =>
                void Taro.navigateTo({ url: "/packages/tools/desktop" })
              }
            >
              电脑端上传与管理
            </Button>
          </View>
          <View className="selection-card">
            <View className="selection-title">项目进度</View>
            <View className="selection-status-buttons">
              {statusNames.slice(1).map((name, index) => (
                <Button
                  key={name}
                  size="mini"
                  disabled={busy || project.status === index + 1}
                  onClick={() => void change(index + 1)}
                >
                  {name}
                </Button>
              ))}
            </View>
          </View>
          <Button
            className="selection-primary"
            disabled={busy || project.status < 2}
            loading={busy}
            onClick={() => void generate()}
          >
            生成客户选片码
          </Button>
          {share && (
            <View className="selection-card selection-share">
              {share.imageUrl ? <Image src={share.imageUrl} mode="aspectFit" /> : <View className="selection-muted">{share.imageError || "选片码暂不可用，可复制电脑选片链接分享。"}</View>}
              <View>
                有效期至{" "}
                {new Date(share.expiresAt * 1000).toLocaleDateString("zh-CN")}
              </View>
              {project.passwordRequired && (
                <View>访问密码 {project.password}</View>
              )}
              <Button openType="share">发送给微信好友</Button>
              <Button disabled={!share.imageUrl} onClick={() => void saveCode()}>保存选片码</Button>
              {share.shareUrl ? (
                <Button
                  onClick={() =>
                    void Taro.setClipboardData({
                      data: `${share.shareUrl}${project.passwordRequired ? `\n密码 ${project.password}` : ""}`,
                    })
                  }
                >
                  复制选片链接
                </Button>
              ) : (
                <View className="selection-muted">
                  当前可通过小程序卡片或选片码分享。
                </View>
              )}
            </View>
          )}
          <View className="selection-row">
            <Text className="selection-title">照片</Text>
            <Button size="mini" onClick={() => setSelectedOnly(!selectedOnly)}>
              {selectedOnly ? "查看全部" : "只看已选"}
            </Button>
          </View>
          <View className="selection-grid">
            {photos.map((photo) => (
              <View className="selection-photo" key={photo.id}>
                <Image
                  src={imageUrl(photo.url, 600)}
                  mode="aspectFill"
                  lazyLoad
                  onClick={() =>
                    void Taro.previewImage({
                      current: photo.url,
                      urls: photos.map((item) => item.url),
                    })
                  }
                />
                <View>
                  {photo.selected ? "✓ " : ""}
                  {photo.name}
                </View>
                {photo.note && <View>{photo.note}</View>}
                {photo.labels.length > 0 && (
                  <View>{photo.labels.join(" · ")}</View>
                )}
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}
