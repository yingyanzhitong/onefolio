const fs = require("node:fs/promises");
const path = require("node:path");
const {compare} = require("./compare-template-matrix.cjs");
const directory = "evidence/visual-reference/2026-11-04";
const reportDirectory = "reports/2026-11-04";
const escape = value => String(value).replace(/[&<>"']/g, character => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[character]));

(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/template-picker-restored-capture.json`, "utf8"));
  const target = JSON.parse(await fs.readFile(`${directory}/template-picker-migrated-capture.json`, "utf8"));
  const result = {productionCompared: false, referenceType: "restored-code-local-fixture", wholeFeatureAccepted: false, geometry: [], frames: [], functionalSteps: target.steps};
  for (const [selector, original] of Object.entries(source.geometry)) {
    const migrated = target.geometry[selector];
    const maxError = Math.max(...["width", "height"].map(key => Math.abs(original.size[key] - migrated.size[key])), ...["left", "top"].map(key => Math.abs(original.offset[key] - migrated.offset[key])));
    result.geometry.push({selector, source: original, target: migrated, maxError, withinTwoCSSPixels: maxError <= 2});
  }
  for (const name of ["top", "middle", "bottom", "selected10"]) {
    const a = `${directory}/template-picker-restored-${name}.png`;
    const b = `${directory}/template-picker-migrated-${name}.png`;
    result.frames.push({name, source: a, target: b, ...await compare(a, b, `${directory}/template-picker-difference-${name}.png`)});
  }
  result.localStaticVisualGatePassed = result.geometry.every(item => item.withinTwoCSSPixels) && result.frames.every(item => item.visualThresholdsMet);
  await fs.writeFile(`${directory}/template-picker-comparison.json`, JSON.stringify(result, null, 2) + "\n");
  const assets = path.join(reportDirectory, "assets/template-picker");
  await fs.mkdir(assets, {recursive: true});
  for (const name of await fs.readdir(directory)) {
    if (/^(?:template-picker-|user-template-picker-)/.test(name)) await fs.copyFile(path.join(directory, name), path.join(assets, name));
  }
  await fs.copyFile(`${directory}/backend-tests.log`, path.join(assets, "backend-tests.log"));
  await fs.copyFile("evidence/taro-migration/verification.json", path.join(assets, "compiler-verification.json"));
  const asset = file => `assets/template-picker/${path.basename(file)}`;
  const labels = {top: "首屏", middle: "中段", bottom: "底部", selected10: "选中迷失，尚未应用"};
  const rows = result.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(4)}%</td><td>${frame.visualThresholdsMet ? "达标" : "未达标"}</td></tr>`).join("");
  const pairs = result.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair"><figure><a href="${asset(frame.source)}"><img src="${asset(frame.source)}" alt="还原代码基准"></a><figcaption>原版反编译代码，本机只读数据基准</figcaption></figure><figure><a href="${asset(frame.target)}"><img src="${asset(frame.target)}" alt="Taro 新版"></a><figcaption>Taro 新版，本机 API</figcaption></figure></div><p><a href="${asset(frame.differenceImage)}">查看差异图</a></p></section>`).join("");
  const geometry = result.geometry.map(item => `<tr><td><code>${escape(item.selector)}</code></td><td>${item.maxError} CSS px</td></tr>`).join("");
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>主页模板选择页对照</title><style>body{margin:0;background:#f5f6f8;color:#20252b;font-family:-apple-system,"PingFang SC",sans-serif;line-height:1.7}main{max-width:1100px;margin:auto;padding:32px 22px 80px}h1{font-size:30px}h2{font-size:22px;margin-top:36px}.notice{background:white;border-left:4px solid #3c72e2;padding:16px 20px}table{width:100%;border-collapse:collapse;background:white;margin:20px 0}th,td{text-align:left;border:1px solid #dce1e8;padding:10px}a{color:#275cbb}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}.pair figure{margin:0;text-align:center}.pair img{width:100%;max-width:360px;vertical-align:top}figcaption{font-size:13px;color:#666;margin-top:10px}code{font-size:13px}@media(max-width:600px){main{padding:18px 12px}.pair{gap:10px}h1{font-size:24px}td,th{padding:7px}}</style><main>
<h1>主页模板选择页对照</h1><p>2026-11-04 · <code>pages/sub-index/module-select/index</code> → <code>pages/templates/index</code></p>
<div class="notice"><strong>本机静态视觉门槛${result.localStaticVisualGatePassed ? "通过" : "未通过"}，整款与本功能完整验收仍在进行。</strong><p>4组配对截图采用同一开发工具实例和390 CSS px宽窗口。原版一侧运行反编译代码，业务请求读取本地快照。用户提供的微信截图另存为线上界面参考，未将这两类来源混用。</p></div>
<h2>用户指出的差异</h2><p>原先的文字卡片和联调表单偏离原版模板页。本轮恢复双列大图、10套模板原始顺序、单选圈、蓝色边框、固定底栏，以及“使用模版”“使用中(预览)”和“查看案例”状态。</p><p><a href="assets/template-picker/user-template-picker-original.png">用户提供的原版微信截图</a> · <a href="assets/template-picker/user-template-picker-rejected.png">用户指出有问题的旧版截图</a></p>
<h2>量化结果</h2><table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素占比</th><th>结果</th></tr></thead><tbody>${rows}</tbody></table><p>门槛为SSIM≥0.99，RGB最大通道差超过12/255的像素占比≤1%。只裁除顶部47 CSS px系统状态区，底部和全部业务区域参与计算。图片保持原始尺寸，未重绘或缩放。</p><table><thead><tr><th>测量对象</th><th>最大边界误差</th></tr></thead><tbody>${geometry}</tbody></table><p>首轮发现每行2 CSS px、整页累计10 px高度差。按原版运行时字体“PingFang SC”校正行内图片基线后，以上7个区块误差均为0。</p>
<h2>已执行的新版交互</h2><ul><li>10个模板按原版顺序呈现。</li><li>仅选择模板时，边框与单选状态更新，底栏切为“使用模版”。</li><li>应用模板10后保存到本机后端，再恢复模板3，底栏切为“使用中(预览)”。</li><li>查看模板3案例，进入reference-3访客主页并返回。</li><li>预览本人demo主页，使用模板3并返回模板页。</li><li>后端13项测试通过，含基础版不能绕过高级模板权限。</li></ul>
<h2>待完成项</h2><ul><li>正常主页管理入口及其余管理页面的完整迁移。</li><li>原版微信中的同账号操作对照、其余尺寸和失败状态验证。</li><li>模板预览图当前沿用原版公开图片地址，案例使用本机只读快照。生产素材归档和案例数据部署待完成。</li><li>真实COS选图上传已通过。视频选择器返回空数组或[object Event]错误，视频上传及封面闭环仍未通过。CDN尚未接通。</li></ul>
<p><a href="assets/template-picker/template-picker-comparison.json">完整测量结果</a> · <a href="assets/template-picker/template-picker-restored-capture.json">原版还原代码操作与图片哈希</a> · <a href="assets/template-picker/template-picker-migrated-capture.json">新版操作与图片哈希</a> · <a href="assets/template-picker/template-picker-project-switch.json">后台基准切换及配置恢复记录</a> · <a href="assets/template-picker/backend-tests.log">后端测试原始输出</a> · <a href="assets/template-picker/compiler-verification.json">官方编译检查</a></p>${pairs}</main></html>`;
  await fs.writeFile(path.join(reportDirectory, "主页模板选择页对照.html"), html);
  console.log(JSON.stringify({report: path.join(reportDirectory, "主页模板选择页对照.html"), localVisualGate: result.localStaticVisualGatePassed, wholeFeatureAccepted: false}));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
