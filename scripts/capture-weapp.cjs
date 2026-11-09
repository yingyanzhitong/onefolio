// 仅连接已启用的官方自动化服务；不启动、关闭或激活开发者工具窗口。
const fs = require("node:fs/promises");
const path = require("node:path");
const net = require("node:net");
const assert = require("node:assert/strict");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");
const root = path.resolve(__dirname, "..");
const port = Number(process.argv[2] || 9420);
assert(Number.isInteger(port) && port > 0 && port < 65536);
const evidence = path.join(root, "evidence/taro-migration");
const result = {
  checkedAt: new Date().toISOString(),
  mode: "official-sdk-connect-only",
  backgroundOnly: true,
  launchExecuted: false,
  runtimeVerified: false,
  realDeviceVerified: false,
  screenshots: [],
};
const bounded = (promise, ms = 15000) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("操作超时")), ms); }),
  ]).finally(() => clearTimeout(timer));
};
async function portOpen() {
  return new Promise(resolve => {
    const socket = net.connect({host: "127.0.0.1", port});
    const done = value => { socket.destroy(); resolve(value); };
    socket.setTimeout(2000, () => done(false));
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
  });
}
async function main() {
  await fs.mkdir(evidence, {recursive: true});
  if (!await portOpen()) {
    result.status = "blocked";
    result.reason = "AUTOMATION_PORT_NOT_RUNNING";
    return;
  }
  let miniProgram;
  try {
    miniProgram = await bounded(automator.connect({wsEndpoint: `ws://127.0.0.1:${port}`}));
    const pages = await bounded(miniProgram.evaluate(() =>
      typeof __wxConfig === "undefined" ? [] : __wxConfig.pages));
    assert(Array.isArray(pages), "无法核对目标项目");
    for (const route of ["pages/home/index", "pages/portfolio/index", "pages/works/index", "pages/detail/index", "pages/about/index"])
      assert(pages.includes(route), "当前自动化服务不是预期片刻留光项目，停止操作");
    const response = await fetch("http://127.0.0.1:8787/v1/public/homes/demo", {signal: AbortSignal.timeout(5000)});
    assert(response.ok, "本地主页接口不可用");
    const home = await response.json();
    const directory = path.join(evidence, "runtime-" + Date.now());
    await fs.mkdir(directory, {recursive: true});
    const routes = [
      ["home", "/pages/home/index", ".original-workbench"],
      ...Array.from({length: 10}, (_, n) => [`template-${n+1}`, `/pages/portfolio/index?template=${n+1}&home=demo`, ".home-template"]),
      ["works", "/pages/works/index?home=demo", ".workspace"],
      ["about", "/pages/about/index?home=demo", ".about-page"],
      ...home.works.filter(work => work.videoUrl || work.images?.length).slice(0,2)
        .map((work, i) => [`detail-${i+1}`, `/pages/detail/index?home=demo&id=${encodeURIComponent(work.id)}`, ".detail-title"]),
    ];
    for (const [name, route, selector] of routes) {
      const page = await bounded(miniProgram.reLaunch(route));
      assert(page, "未取得页面");
      let ready = true;
      try { await bounded(page.waitFor(selector), 10000); } catch { ready = false; }
      const filename = path.join(directory, name + ".png");
      await bounded(miniProgram.screenshot({path: filename}));
      result.screenshots.push({route, file: path.relative(root, filename), expectedElementFound: ready});
      assert(ready, "页面未出现预期元素，已保留实际失败画面并停止");
    }
    result.status = "captured";
    result.note = "仅采集真实模拟器页面和元素就绪状态；不代表上传、视频播放、真机或全部交互已验收。";
  } finally {
    if (miniProgram) await miniProgram.disconnect();
  }
}
main().catch(error => {
  result.status = "failed";
  result.reason = String(error.message).replace(/https?:\/\/\S+/g, "[URL]");
}).finally(async () => {
  await fs.writeFile(path.join(evidence, "runtime-capture.json"), JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify(result));
  process.exitCode = result.status === "captured" ? 0 : 2;
});
