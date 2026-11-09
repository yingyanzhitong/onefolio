const fs = require("node:fs/promises");
const path = require("node:path");
const {compare} = require("./compare-template-matrix.cjs");
const directory = "evidence/visual-reference/2026-11-04";
const reportDirectory = "reports/2026-11-04";
const labels = {list: "导航列表", "name-popup": "作品菜单改名弹层", "multiple-menus": "多作品菜单列表", "guide-top": "说明页首屏", "guide-bottom": "说明页触底"};

(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/navigation-paired-restored-capture.json`, "utf8"));
  const target = JSON.parse(await fs.readFile(`${directory}/navigation-paired-migrated-capture.json`, "utf8"));
  const runtime = JSON.parse(await fs.readFile(`${directory}/navigation-runtime.json`, "utf8"));
  const edge = JSON.parse(await fs.readFile(`${directory}/navigation-edge-runtime.json`, "utf8"));
  if (source.screenshots.length !== 5 || target.screenshots.length !== 5) throw new Error("配对截图不完整");
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, frames: []};
  for (const shot of source.screenshots) {
    const next = target.screenshots.find(item => item.name === shot.name);
    const frame = {name: shot.name, source: shot, target: next,
      ...await compare(shot.file, next.file, `${directory}/navigation-difference-${shot.name}.png`), geometry: []};
    for (const [key, original] of Object.entries(source.geometry[shot.name])) {
      const migrated = target.geometry[shot.name][key];
      if (!migrated) continue;
      const maxError = Math.max(...["width", "height"].map(name => Math.abs(original.size[name] - migrated.size[name])), ...["left", "top"].map(name => Math.abs(original.offset[name] - migrated.offset[name])));
      frame.geometry.push({key, maxError, withinTwoCSSPixels: maxError <= 2});
    }
    result.frames.push(frame);
  }
  result.localStaticVisualGatePassed = result.frames.every(frame => frame.visualThresholdsMet && frame.geometry.every(item => item.withinTwoCSSPixels));
  await fs.writeFile(`${directory}/navigation-paired-comparison.json`, JSON.stringify(result, null, 2) + "\n");
  const assets = path.join(reportDirectory, "assets/navigation");
  await fs.mkdir(assets, {recursive: true});
  for (const file of await fs.readdir(directory)) if (/^navigation-/.test(file) && /\.(json|png|log)$/.test(file))
    await fs.copyFile(path.join(directory, file), path.join(assets, file));
  await fs.copyFile("evidence/taro-migration/verification.json", path.join(assets, "compiler-verification.json"));
  await fs.copyFile(`${directory}/work-display-original-options.json`, path.join(assets, "work-display-original-options.json"));
  for (const file of ["profile-runtime.json", "shared-home-runtime.json"]) {
    const record = JSON.parse(await fs.readFile(`${directory}/${file}`, "utf8"));
    await fs.copyFile(`${directory}/${file}`, path.join(assets, file));
    const screenshots = [...(record.screenshots || []), ...(record.cases || []).map(item => item.screenshot).filter(Boolean)];
    for (const screenshot of screenshots) await fs.copyFile(screenshot.file, path.join(assets, path.basename(screenshot.file)));
  }
  const asset = file => `assets/navigation/${path.basename(file)}`;
  const rows = result.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(4)}%</td><td>${Math.max(0, ...frame.geometry.map(item => item.maxError)).toFixed(4)} CSS px</td><td>${frame.visualThresholdsMet ? "通过" : "未通过"}</td></tr>`).join("");
  const pairs = result.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair"><figure><a href="${asset(frame.source.file)}"><img src="${asset(frame.source.file)}" alt="还原代码截图"></a><figcaption>反编译原版，本机只读数据基准</figcaption></figure><figure><a href="${asset(frame.target.file)}"><img src="${asset(frame.target.file)}" alt="Taro新版截图"></a><figcaption>Taro新版，相同账号内容与尺寸</figcaption></figure></div><p><a href="${asset(frame.differenceImage)}">差异图</a></p></section>`).join("");
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>导航设置与作品集联调对照</title><style>body{margin:0;background:#f5f6f8;color:#242a32;font:15px/1.75 -apple-system,"PingFang SC",sans-serif}main{max-width:1100px;margin:auto;padding:30px 22px 80px}h1{font-size:30px}h2{font-size:22px;margin-top:35px}a{color:#285cbb}.notice{background:white;border-left:4px solid #3478db;padding:16px 20px}table{width:100%;border-collapse:collapse;background:white;margin:20px 0}td,th{border:1px solid #dce1e7;padding:9px;text-align:left}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:0;text-align:center}img{width:100%;max-width:360px;vertical-align:top}figcaption{font-size:13px;color:#666;margin-top:8px}code{font-size:13px}@media(max-width:600px){main{padding:18px 12px}.pair{gap:10px}h1{font-size:24px}td,th{padding:6px}}</style><main>
<h1>导航设置与作品集联调对照</h1><p>2026-11-04 · Taro 4 微信小程序 · 完整复刻持续进行</p>
<div class="notice"><strong>3个页面及编辑弹层的本机静态视觉门槛${result.localStaticVisualGatePassed ? "通过" : "未通过"}，整款继续未验收。</strong><p>新增导航设置、多作品列表、多作品说明与文章WebView入口。当前编译覆盖21页。五组配对画面采用390 CSS px宽度、同一模拟器和相同测试内容。说明页首屏与触底画面相同，当前尺寸可完整显示。</p></div>
<h2>数据和证据来源</h2><ul><li>原版基准来自2026-11-04恢复的navigator-name、mul-menu及其组件代码。原始提取目录保持原样，本机运行副本通过只读适配器读取QA账号快照。</li><li>本轮采用独立本机账号qa-profile-20261104，以及导航基础版和菜单上限两个QA账号。原版线上账号界面尚待逐状态对照。</li><li>说明图片沿用源码中的公开地址，已校验HTTP 200。生产素材迁移到自有COS仍待完成。</li><li>旧数据缺少未启用菜单的记录，追加缺失标准项并设为未启用，保留已存菜单顺序。旧作品缺少作品集字段时沿用默认作品菜单。两项兼容处理已有测试覆盖。</li></ul>
<h2>视觉测量</h2><table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>已测最大边界误差</th><th>门槛</th></tr></thead><tbody>${rows}</tbody></table><p>沿用SSIM≥0.99、最大RGB通道差超过12的像素≤1%、边界误差≤2 CSS px。仅裁去顶部47 CSS px系统状态区，业务区和底部完整参与比较，图片保持原始尺寸。</p>
<h2>正常入口与持久化</h2><p>常规流程${runtime.passed ? "通过" : "失败"}，共${runtime.steps.length}项。已通过工作台进入主页管理和导航设置，验证固定首页不能停用、名称5字上限及空值校验、改名保存、关于菜单停用与启用、套餐启用，以及多作品说明页返回。访客页面已实际显示改名结果，并隐藏停用菜单。结束后恢复QA菜单字段和原会话。</p><p><a href="assets/navigation/navigation-runtime.json">常规操作记录与7张截图哈希</a> · <a href="assets/navigation/navigation-runtime-public-sync.png">访客同步截图</a> · <a href="assets/navigation/navigation-runtime-services-enabled.png">套餐启用截图</a></p>
<h2>会员、上限与作品集</h2><p>边界流程${edge.passed ? "通过" : "失败"}，共${edge.steps.length}项。基础版启用套餐时显示“高级版特权”提示，取消后版本保持不变。已启用5项时，第6项被拒绝。多作品列表可显示3个额外菜单。访客切换客片和默认作品菜单后，作品及分类分别隔离；客片分享回调保留menu和cid参数。正式微信卡片发送仍待验收。</p><p><a href="assets/navigation/navigation-edge-runtime.json">边界操作与截图哈希</a> · <a href="assets/navigation/navigation-edge-basic-member-modal.png">基础版会员提示</a> · <a href="assets/navigation/navigation-edge-five-menu-limit.png">五菜单上限</a> · <a href="assets/navigation/navigation-edge-extra-collection.png">客片作品集</a> · <a href="assets/navigation/navigation-edge-default-collection.png">默认作品集</a></p>
<h2>后端与回归</h2><ul><li>导航元数据与更新接口复用本地D1和版本冲突保护。访客接口过滤停用菜单，标题更新同步到主页模块。</li><li>后端20项测试通过，新增固定项保护、旧数据、会员、菜单上限及并发编辑。作品集隔离2项逻辑测试与原版瀑布流/高度5项回归通过。</li><li>本机业务API与持久D1运行，媒体仍使用真实私有COS签名地址，腾讯CDN尚未接通。</li></ul><p><a href="assets/navigation/navigation-backend-tests.log">后端20项测试</a> · <a href="assets/navigation/navigation-collection-tests.log">作品集逻辑测试</a> · <a href="assets/navigation/navigation-work-layout-tests.log">列表布局回归</a> · <a href="assets/navigation/compiler-verification.json">官方编译检查</a></p>
<p>本轮改动后另行回归10套分享主页及跳转14项，以及品牌编辑8项，均通过。品牌编辑使用与原值不同的测试内容，验证保存后恢复QA原字段，最后切回原demo会话。QA会话另存独立0600私有文件，避免分享回归覆盖会话备份。<a href="assets/navigation/navigation-regression-summary.json">回归汇总</a> · <a href="assets/navigation/profile-runtime.json">品牌编辑记录</a> · <a href="assets/navigation/shared-home-runtime.json">分享主页记录</a> · <a href="assets/navigation/navigation-owner-restored.json">原账号恢复核对</a></p>
<h2>失败和修复记录</h2><ul><li>初轮说明页缺少共享Header样式作用域，导致返回图标和标题异常，按钮content-box与border-box相差2 CSS px，已修复并复测。</li><li>官方自动化查询无法直接使用Taro动态data属性，改为稳定元素id后常规操作通过。</li><li>开发工具在切换基准并热编译后出现ReactiveCache缺失和空pageMeta，已通过后台computer-use执行“工具→编译”恢复。挂起调用按原句柄确认结束。</li><li>同路径切换作品集时，首轮等待条件仅核对路由名，读取到旧cid。补充参数匹配后重跑，失败证据保留。</li></ul><p><a href="assets/navigation/navigation-paired-comparison-initial.json">初轮视觉结果</a> · <a href="assets/navigation/navigation-runtime-selector-failure.json">定位器失败</a> · <a href="assets/navigation/navigation-capture-runtime-failure.json">运行环境失败与恢复</a> · <a href="assets/navigation/navigation-edge-first-failure.json">作品集等待条件失败</a></p>
<h2>待完成项</h2><ul><li>原版线上同账号、多尺寸和完整外部能力对照继续进行，整款仍按112条业务路由与10条插件路由盘点。</li><li>原版多作品菜单新增要求转往App，本轮复刻该入口与提示。下载文章、原生App新增及WebView授权消息桥接尚未验收。</li><li>会员提示中的正式开通流程和会员中心尚未接入。</li><li>作品展示设置的名称显示选项由原版鉴权接口下发。未鉴权读取返回token为空，相关文案和图片待补取，设置页保持待迁移。</li><li>叶净意VISION线上同内容、正式分享、视频上传播放及CDN仍待验收。</li></ul><p><a href="assets/navigation/navigation-baseline-provenance.json">源文件哈希与本机适配说明</a> · <a href="assets/navigation/navigation-project-switch.json">后台基准切换与配置恢复</a> · <a href="assets/navigation/navigation-paired-comparison.json">最终测量结果</a> · <a href="assets/navigation/work-display-original-options.json">缺失选项读取记录</a></p>${pairs}</main></html>`;
  const report = path.join(reportDirectory, "导航设置与作品集联调对照.html");
  await fs.writeFile(report, html);
  console.log(JSON.stringify({report, localVisualGate: result.localStaticVisualGatePassed, normalFlowsPassed: runtime.passed, edgeFlowsPassed: edge.passed, wholeFeatureAccepted: false}));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
