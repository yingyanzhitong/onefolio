import Taro from "@tarojs/taro";
import type {LocalMediaFile} from "../../services/api";
import {coverFile} from "../../services/covers";

const MiB = 1024 ** 2;

async function compressPhoto(file: LocalMediaFile, limit: number) {
  const {width} = await Taro.getImageInfo({src: file.path});
  // Always start from the local original. The encoder may ignore quality for PNG.
  for (const [quality, scale] of [[95, 1], [90, 1], [85, 1], [85, 0.75], [85, 0.5]]) {
    const {tempFilePath} = await Taro.compressImage({
      src: file.path, quality,
      ...(scale < 1 ? {compressedWidth: Math.max(1, Math.floor(width * scale))} : {}),
    });
    const result = await coverFile(tempFilePath);
    if (result.size > 0 && result.size <= limit) return result;
  }
  throw Error("压缩后图片仍过大");
}

export async function prepareWorkImages(files: LocalMediaFile[], serverLimit?: number) {
  const limit = Math.min(serverLimit || 32 * MiB, 32 * MiB);
  const count = files.filter(file => file.size > limit).length;
  if (!count) return files;
  const size = Math.floor(limit / MiB);
  const {confirm} = await Taro.showModal({
    title: "图片上传失败",
    content: `${count} 张图片超过 ${size}MB，是否压缩后上传？仅上传压缩版，本地原图保留。` +
      (count < files.length ? "其他图片将正常上传。" : ""),
    confirmText: "压缩上传", cancelText: count < files.length ? "跳过" : "取消",
  });
  const ready: LocalMediaFile[] = [];
  let failed = 0;
  for (const file of files) {
    if (file.size <= limit) ready.push(file);
    else if (confirm) {
      try {ready.push(await compressPhoto(file, Math.min(30 * MiB, limit)));}
      catch {failed++;}
    }
  }
  if (failed) await Taro.showModal({
    title: "压缩失败", content: `${failed} 张图片未上传，请手动压缩至 ${size}MB 以内后重试。`, showCancel: false,
  });
  return ready;
}
