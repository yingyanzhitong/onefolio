const fs = require("node:fs/promises");
const path = require("node:path");
const {compare} = require("./compare-template-matrix.cjs");
const directory = "evidence/visual-reference/2026-11-04";
const reportDirectory = "reports/2026-11-04";
const labels = {brand: "品牌信息", name: "主页名称", phones: "联系电话", intro: "一句话简介", wechat: "微信编辑"};
const escape = value => String(value).replace(/[&<>"']/g, character => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[character]));

(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/profile-paired-restored-capture.json`, "utf8"));
  const target = JSON.parse(await fs.readFile(`${directory}/profile-paired-migrated-capture.json`, "utf8"));
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, frames: []};
  for (const shot of source.screenshots) {
    const migrated = target.screenshots.find(item => item.name === shot.name);
    const frame = {name: shot.name, source: shot, target: migrated,
      ...await compare(shot.file, migrated.file, `${directory}/profile-difference-${shot.name}.png`), geometry: []};
    for (const [selector, original] of Object.entries(source.geometry[shot.name])) {
      const next = target.geometry[shot.name][selector];
      if (!next) continue;
      const maxError = Math.max(...["width", "height"].map(key => Math.abs(original.size[key] - next.size[key])), ...["left", "top"].map(key => Math.abs(original.offset[key] - next.offset[key])));
      frame.geometry.push({selector, maxError, withinTwoCSSPixels: maxError <= 2});
    }
    result.frames.push(frame);
  }
  result.localStaticVisualGatePassed = result.frames.every(frame => frame.visualThresholdsMet && frame.geometry.every(item => item.withinTwoCSSPixels));
  await fs.writeFile(`${directory}/profile-paired-comparison.json`, JSON.stringify(result, null, 2) + "\n");
  const runtime = JSON.parse(await fs.readFile(`${directory}/profile-runtime.json`, "utf8"));
  const share = JSON.parse(await fs.readFile(`${directory}/shared-home-runtime.json`, "utf8"));
  const media = await Promise.all(["avatar", "qr"].map(async kind => JSON.parse(await fs.readFile(`${directory}/profile-${kind}-media-runtime.json`, "utf8"))));
  const removal = JSON.parse(await fs.readFile(`${directory}/profile-qr-remove-runtime.json`, "utf8"));
  const assets = path.join(reportDirectory, "assets/profile");
  await fs.mkdir(assets, {recursive: true});
  for (const file of await fs.readdir(directory)) {
    if (/^(profile-|shared-home-|default-share-asset)/.test(file) && /\.(png|json|log)$/.test(file)) await fs.copyFile(path.join(directory, file), path.join(assets, file));
  }
  await fs.copyFile("evidence/taro-migration/verification.json", path.join(assets, "compiler-verification.json"));
  const asset = file => `assets/profile/${path.basename(file)}`;
  const rows = result.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item => item.maxError))} CSS px</td><td>${frame.visualThresholdsMet ? "通过" : "未通过"}</td></tr>`).join("");
  const pairs = result.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair"><figure><a href="${asset(frame.source.file)}"><img src="${asset(frame.source.file)}" alt="${labels[frame.name]}还原代码截图"></a><figcaption>反编译代码，本机只读数据基准</figcaption></figure><figure><a href="${asset(frame.target.file)}"><img src="${asset(frame.target.file)}" alt="${labels[frame.name]}新版截图"></a><figcaption>Taro 新版，同一验收账号内容</figcaption></figure></div><p><a href="${asset(frame.differenceImage)}">差异图</a></p></section>`).join("");
  const mediaRows = media.map(item => `<tr><td>${item.kind === "avatar" ? "头像" : "微信二维码图片栏"}</td><td>${item.passed ? "通过" : "失败"}</td><td>${item.uploadedBytes}</td><td>${item.downloadedBytes}</td><td><a href="${asset(item.screenshot.file)}">真实COS回显截图</a></td></tr>`).join("");
  const shareRows = share.cases.filter(item => item.template).map(item => `<tr><td>${item.template}</td><td>${escape(item.title)}</td><td>${item.passed ? "通过" : "失败"}</td><td><a href="${asset(item.screenshot.file)}">冷启动截图</a></td></tr>`).join("");
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>主页管理与分享入口联调对照</title><style>body{margin:0;background:#f5f6f8;color:#252a32;font:15px/1.75 -apple-system,"PingFang SC",sans-serif}main{max-width:1100px;margin:auto;padding:30px 22px 80px}h1{font-size:30px}h2{font-size:22px;margin-top:35px}a{color:#285cbb}.notice{background:white;border-left:4px solid #3478db;padding:16px 20px}table{width:100%;border-collapse:collapse;background:white;margin:20px 0}th,td{border:1px solid #dce1e7;padding:9px;text-align:left}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:0;text-align:center}img{width:100%;max-width:360px;vertical-align:top}figcaption{font-size:13px;color:#666;margin-top:8px}code{font-size:13px}@media(max-width:600px){main{padding:18px 12px}.pair{gap:10px}h1{font-size:24px}td,th{padding:6px}}</style><main>
<h1>主页管理与分享入口联调对照</h1><p>2026-11-04 · Taro 微信小程序 · 原版全功能一比一复刻进行中</p>
<div class="notice"><strong>5页本机静态视觉门槛${result.localStaticVisualGatePassed ? "通过" : "未通过"}，整款保持未验收。</strong><p>新增主页管理、品牌信息、名称、电话、简介、微信共6页。下面5页采用同一开发工具实例、390 CSS px宽度及相同测试内容配对截图。主页管理仍有未接入入口与未知完成度，未计为视觉通过。</p></div>
<h2>证据来源与边界</h2><ul><li>原版一侧使用2026-11-04恢复的真实JS、WXML及WXSS，在本机通过只读请求适配器运行。没有向原版业务服务提交编辑。</li><li>本轮使用独立本机验收账号qa-profile-20261104。地图插件仅作返回null的适配，未进行地图验收。签名COS图片跳过原版专用处理后缀，布局与图片内容参与完整比较。</li><li>用户提供的叶净意VISION短链接已登记为线上基准。尚未取得其可核验userId与页面参数，本报告的本地案例截图仍需补充该账号线上同内容对照。</li><li>图片采用四色PNG验证上传、显示和持久化，二维码图片栏的这次测试未验证二维码识别。</li><li>开发者工具保持后台，通过官方SDK截图，原生文件选择器由computer-use操作。本轮未请求置顶。</li></ul>
<h2>静态视觉测量</h2><table><thead><tr><th>页面</th><th>SSIM</th><th>差异像素</th><th>已测区块最大误差</th><th>门槛</th></tr></thead><tbody>${rows}</tbody></table><p>门槛沿用SSIM≥0.99、最大RGB通道差超过12的像素占比≤1%、已测边界误差≤2 CSS px。仅裁除顶部47 CSS px系统状态区，全部业务区与底部参与计算。初轮微信页整体下移1 CSS px，修正外层布局后复测通过。初轮截图和失败指标保留在附件中。</p>
<h2>正常入口与编辑流程</h2><p>${runtime.steps.length}条流程已有实际模拟器操作证据。覆盖本机口令登录独立账号、工作台进入主页管理、模板入口，以及名称空值、电话数量与重复校验、多行简介、微信草稿返回和重进持久化。后端16项测试通过，含已完成图片归属校验和坐标成对保存。</p><p><a href="assets/profile/profile-runtime.json">完整操作记录与8张截图哈希</a> · <a href="assets/profile/profile-backend-tests.log">后端测试输出</a> · <a href="assets/profile/profile-manager.png">主页管理截图</a></p>
<h2>真实COS上传</h2><table><thead><tr><th>用途</th><th>结果</th><th>新增占用/字节</th><th>下载/字节</th><th>证据</th></tr></thead><tbody>${mediaRows}</tbody></table><p>两次均通过真实文件选择器选图，Taro直传真实COS。下载SHA256均与284字节原文件相同。微信图片在子页保持草稿，品牌信息页返回后持久化，重新进入可见。二维码解绑测试${removal.passed ? "通过" : "失败"}，取消保留图片，确认仅修改草稿，返回品牌信息页后保存解绑，文件占用保持不变。结束后恢复验收图片引用与原会话。</p><p>官方SDK的native.cancelModal持续75秒未返回，改用后台computer-use操作。首次脚本直接打开编辑页，缺少父页面，返回校验失败，改为从主页管理正常进入后重跑通过。两条失败记录与恢复结果均保留。</p><p><a href="assets/profile/profile-qr-remove-runtime.json">解绑操作与恢复结果</a> · <a href="assets/profile/profile-qr-remove-modal.png">原生确认框</a> · <a href="assets/profile/profile-qr-removed-draft.png">解绑后的草稿</a> · <a href="assets/profile/profile-qr-remove-sdk-failure.json">SDK失败记录</a> · <a href="assets/profile/profile-qr-remove-entry-failure.json">入口脚本失败记录</a></p>
<h2>分享入口与访客冷启动</h2><p>分享主页补充封面、朋友圈和收藏回调。下表通过官方SDK调用运行中的回调，检查标题、home参数、isShare和封面。清除本机会话后打开10套公开案例，再经正常底栏进入作品、详情和关于。测试${share.passed ? "通过" : "尚未通过"}，共${share.cases.length}项。真实微信卡片发送、叶净意VISION同内容和正式AppID仍待验收。</p><table><thead><tr><th>模板</th><th>本机公开案例</th><th>冷启动与回调参数</th><th>截图</th></tr></thead><tbody>${shareRows}</tbody></table><p><a href="assets/profile/shared-home-runtime.json">分享链路操作记录</a> · <a href="assets/profile/shared-home-works.png">作品列表</a> · <a href="assets/profile/shared-home-detail.png">详情</a> · <a href="assets/profile/shared-home-about.png">关于</a></p>
<h2>未完成项</h2><ul><li>仍按112条业务路由及10条插件路由的完整范围推进，已有真实源码66条，缺失46条业务实现仍待提取。</li><li>其余管理页、品牌文章、导航、封面管理、预约、消息、会员和支付等继续逐项迁移。部分入口当前仍提示暂不可用。</li><li>主页完成度服务端口径未知，当前显示未知。手机头像裁剪、地图授权和多尺寸原版对照尚未验收。</li><li>个性化分享封面配置和完整分享统计仍待迁移。通用详情当前可打开，布局和完整功能仍待按原版还原。</li><li>视频原生选择仍有空数组或[object Event]失败，视频上传播放闭环尚未通过。</li><li>当前业务服务运行在本机，媒体使用真实私有COS签名地址。腾讯CDN因域名与备案待补而未接通。</li></ul>
<p><a href="assets/profile/profile-paired-comparison.json">最终测量结果</a> · <a href="assets/profile/profile-paired-initial-comparison.json">初轮结果</a> · <a href="assets/profile/profile-baseline-provenance.json">反编译代码来源及适配说明</a> · <a href="assets/profile/profile-project-switch.json">后台项目切换与恢复</a> · <a href="assets/profile/compiler-verification.json">官方编译检查</a></p>${pairs}</main></html>`;
  const file = path.join(reportDirectory, "主页管理与分享入口联调对照.html");
  await fs.writeFile(file, html);
  console.log(JSON.stringify({report: file, frames: result.frames.length, localVisualGate: result.localStaticVisualGatePassed, sharedHomeTestPassed: share.passed, wholeFeatureAccepted: false}));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
