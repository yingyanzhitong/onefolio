import { defineConfig, type UserConfigExport } from "@tarojs/cli";
import {existsSync, readFileSync, writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {APP_NAME, APP_NAME_EN} from "../src/config/brand";

// JSON项目文件不能直接引用常量，每次构建时只同步名称及公开描述。
for (const filename of ["project.config.json", "project.private.config.json"]) {
  const path = resolve(__dirname, "..", filename);
  if (!existsSync(path)) continue;
  const previous = readFileSync(path, "utf8"), project = JSON.parse(previous);
  project.projectname = APP_NAME;
  if (filename === "project.config.json") project.description = `${APP_NAME} · Taro 4 + React 18 + NutUI`;
  const next = JSON.stringify(project, null, 2) + "\n";
  if (next !== previous) writeFileSync(path, next);
}

const outputRoot = process.env.ONEFOLIO_WEAPP_OUTPUT_ROOT || "dist";
const config: UserConfigExport = {
  projectName: APP_NAME_EN,
  date: "2026-11-03",
  designWidth: 750,
  deviceRatio: { 640: 1.17, 750: 1, 828: 0.905 },
  sourceRoot: "src",
  outputRoot,
  framework: "react",
  compiler: { type: "webpack5", prebundle: { enable: false } },
  defineConstants: {
    "process.env.TARO_APP_VERSION": JSON.stringify(
      JSON.parse(readFileSync(resolve(__dirname, "..", "package.json"), "utf8")).version,
    ),
    "process.env.TARO_APP_API_BASE_URL": JSON.stringify(
      process.env.TARO_APP_API_BASE_URL ?? "https://live-raven-d3g1uj3v29f48b29d-1319909213.ap-shanghai.app.tcloudbase.com",
    ),
    "process.env.TARO_APP_LOCAL_API_BASE_URL": JSON.stringify(
      process.env.TARO_APP_LOCAL_API_BASE_URL ??
        (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8787" : ""),
    ),
  },
  plugins: ["@tarojs/plugin-platform-weapp"],
  copy: {
    patterns: [
      { from: "src/packages/booking/success-icon.png", to: `${outputRoot}/packages/booking/static/success-icon.png` },
      { from: "src/assets/original/reference/personal-background.jpg", to: `${outputRoot}/packages/visitor/static/personal-background.jpg` },
      { from: "src/assets/original/reference/service-detail", to: `${outputRoot}/packages/services/static/detail` },
      { from: "src/packages/schedule/assets/add.png", to: `${outputRoot}/static/schedule-add.png` },
      { from: "src/packages/schedule/assets/search.png", to: `${outputRoot}/static/schedule-search.png` },
      { from: "src/packages/schedule/assets", to: `${outputRoot}/packages/schedule/static` },
      { from: "src/assets/original", to: `${outputRoot}/static`, ignore: ["**/index/work-sort.png", "**/index/download.png", "**/reference/official-account.png", "**/index/uni-num.png", "**/index/xcx2.png", "**/index/date.png", "**/index/xcx.png", "**/customer.png", "**/index/new-guide.png", "**/msg/epsa-icon.png", "**/index/xcx13.png", "**/reference/visitors-background.png", "**/reference/service-detail/**", "**/reference/personal-background.jpg", "**/reference/message-notice.png", "**/reference/workbench-support.png", "**/reference/publish-work.png", "**/reference/publish-home.png", "**/reference/publish-close.png", "**/common/vip-bg.png", "**/tabbar/work-checked.png", "**/tabbar/combo-checked.png", "**/tabbar/index-checked.png", "**/tabbar/msg-checked.png", "**/tabbar/msg-selected.png", "**/index/xcx3.png", "**/index/xcx4.png", "**/index/xcx5.png", "**/index/xcx16.png", "**/index/xcx17.png", "**/index/xcx11.png", "**/index/xcx21.png", "**/index/index-video.png", "**/index/wx-admin.png", "**/navigator/menu1.png", "**/navigator/menu2.png", "**/navigator/menu3.png", "**/navigator/menu1-active.png", "**/navigator/menu2-active.png", "**/navigator/menu3-active.png"] },
      { from: "src/assets/demo", to: `${outputRoot}/demo` },
      { from: "src/packages/membership/assets", to: `${outputRoot}/packages/membership/static` },
      { from: "src/packages/media/assets", to: `${outputRoot}/packages/media/static` },
      { from: "src/packages/account/assets", to: `${outputRoot}/packages/account/static` },
      { from: "src/packages/works/assets", to: `${outputRoot}/packages/works/static` },
      { from: "src/packages/collaboration/assets", to: `${outputRoot}/packages/collaboration/static` },
    ],
    options: {},
  },
  mini: {
    postcss: {
      pxtransform: { enable: true },
      url: { enable: false },
      cssModules: { enable: false },
    },
  },
};
export default defineConfig(config);
