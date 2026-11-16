import { ApiError } from "./types";
const manifestUrl =
  "https://gitee.com/masongzhi1/onefolio-pc-releases/raw/main/release/latest.json";
let cached: { expires: number; value: unknown } | undefined;
export async function desktopDownloads() {
  if (cached && cached.expires > Date.now()) return cached.value;
  try {
    const response = await fetch(manifestUrl, {
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
    });
    const manifest = (await response.json()) as {
      version: string;
      installers: Record<string, { url: string } | string>;
    };
    const labels: Record<string, string> = {
      "darwin-aarch64": "macOS · Apple 芯片",
      "darwin-x86_64": "macOS · Intel 芯片",
      "windows-x86_64": "Windows · 64位",
    };
    const items = Object.entries(labels).flatMap(([platform, name]) => {
      const installer = manifest.installers?.[platform];
      const url = typeof installer === "string" ? installer : installer?.url;
      return url?.startsWith(
        "https://gitee.com/masongzhi1/onefolio-pc-releases/releases/download/",
      )
        ? [{ platform, name, url }]
        : [];
    });
    if (
      !response.ok ||
      !items.length ||
      !/^\d+\.\d+\.\d+/.test(manifest.version)
    )
      throw new Error();
    const value = { version: manifest.version, items };
    cached = { value, expires: Date.now() + 600000 };
    return value;
  } catch {
    throw new ApiError(
      503,
      "DESKTOP_DOWNLOAD_UNAVAILABLE",
      "安装包信息暂时无法获取，请稍后重试",
    );
  }
}
