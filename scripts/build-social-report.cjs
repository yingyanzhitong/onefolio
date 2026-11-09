const fs = require("node:fs/promises");
const path = require("node:path");
const {createHash} = require("node:crypto");
const {compare} = require("./compare-template-matrix.cjs");
const directory = "evidence/visual-reference/2026-11-04";
const reportDirectory = "reports/2026-11-04";
const labels = {list: "社交媒体设置", "finder-popup": "视频号编辑弹层", "xhs-saved": "小红书已设置", "xhs-empty": "小红书本地移除", "douyin-saved": "抖音已设置", "douyin-empty": "抖音本地移除", "xhs-visitor": "访客小红书二维码", "douyin-visitor": "访客抖音二维码"};

(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/social-paired-restored-capture.json`, "utf8"));
  const target = JSON.parse(await fs.readFile(`${directory}/social-paired-migrated-capture.json`, "utf8"));
  const runtime = JSON.parse(await fs.readFile(`${directory}/social-runtime.json`, "utf8"));
  const draft = JSON.parse(await fs.readFile(`${directory}/social-brand-draft-runtime.json`, "utf8"));
  const restoration = JSON.parse(await fs.readFile(`${directory}/social-fixture-restoration.json`, "utf8"));
  const profile = JSON.parse(await fs.readFile(`${directory}/profile-runtime.json`, "utf8"));
  const sharedHome = JSON.parse(await fs.readFile(`${directory}/shared-home-runtime.json`, "utf8"));
  const nativeRuntime = JSON.parse(await fs.readFile(`${directory}/social-final-runtime-state.json`, "utf8"));
  if (!restoration.originalSessionRestored || !restoration.originalReferencesRestored || !sharedHome.passed || profile.failure || !profile.qaFieldsRestored) throw new Error("回归或测试资料恢复尚未通过");
  const regressions = {checkedAt: new Date().toISOString(), profile: {steps: profile.steps.length, passed: true}, sharedHome: {cases: sharedHome.cases.length, passed: sharedHome.passed},
    nativeConsoleErrors: nativeRuntime.consoleErrors, sdkExceptions: sharedHome.exceptions?.length,
    restoredOriginalSession: restoration.originalSessionRestored, originalNativeCompared: false};
  await fs.writeFile(`${directory}/social-regression-summary.json`, JSON.stringify(regressions, null, 2) + "\n");
  if (source.screenshots.length !== 8 || target.screenshots.length !== 8) throw new Error("配对截图不完整");
  if (!source.finderContentVerified || !target.finderContentVerified || source.profileContentSHA256 !== target.profileContentSHA256) throw new Error("配对资料未通过同内容检查");
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, sameProfileContentVerified: true, frames: []};
  for (const shot of source.screenshots) {
    const next = target.screenshots.find(item => item.name === shot.name);
    for (const item of [shot, next]) {
      const actual = createHash("sha256").update(await fs.readFile(item.file)).digest("hex");
      if (actual !== item.sha256) throw new Error(`截图与采集清单哈希不一致 ${item.name}`);
    }
    const frame = {name: shot.name, source: shot, target: next,
      ...await compare(shot.file, next.file, `${directory}/social-difference-${shot.name}.png`), geometry: []};
    for (const [selector, original] of Object.entries(source.geometry[shot.name])) {
      const migrated = target.geometry[shot.name][selector];
      if (!migrated) throw new Error(`新版缺少测量区块 ${shot.name} ${selector}`);
      const maxError = Math.max(...["width", "height"].map(key => Math.abs(original.size[key] - migrated.size[key])), ...["left", "top"].map(key => Math.abs(original.offset[key] - migrated.offset[key])));
      frame.geometry.push({selector, maxError, withinTwoCSSPixels: maxError <= 2});
    }
    result.frames.push(frame);
  }
  result.localStaticVisualGatePassed = result.frames.every(frame => frame.visualThresholdsMet && frame.geometry.every(item => item.withinTwoCSSPixels));
  await fs.writeFile(`${directory}/social-paired-comparison.json`, JSON.stringify(result, null, 2) + "\n");
  const assets = path.join(reportDirectory, "assets/social");
  await fs.mkdir(assets, {recursive: true});
  for (const file of await fs.readdir(directory)) if (/^social-/.test(file) && /\.(json|png|log)$/.test(file)) await fs.copyFile(path.join(directory, file), path.join(assets, file));
  for (const file of ["profile-runtime.json", "shared-home-runtime.json"]) await fs.copyFile(path.join(directory, file), path.join(assets, file));
  await fs.copyFile("evidence/taro-migration/verification.json", path.join(assets, "compiler-verification.json"));
  const asset = file => `assets/social/${path.basename(file)}`;
  const rows = result.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(4)}%</td><td>${Math.max(0, ...frame.geometry.map(item => item.maxError)).toFixed(4)} CSS px</td><td>${frame.visualThresholdsMet ? "通过" : "未通过"}</td></tr>`).join("");
  const pairs = result.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair"><figure><a href="${asset(frame.source.file)}"><img src="${asset(frame.source.file)}" alt="${labels[frame.name]}原版还原代码截图"></a><figcaption>原版还原代码 · 本机同数据</figcaption></figure><figure><a href="${asset(frame.target.file)}"><img src="${asset(frame.target.file)}" alt="${labels[frame.name]}Taro截图"></a><figcaption>Taro · 本机同数据</figcaption></figure><figure><a href="${asset(frame.differenceImage)}"><img src="${asset(frame.differenceImage)}" alt="${labels[frame.name]}八倍差异图"></a><figcaption>RGB差异×8，仅裁系统状态区</figcaption></figure></div></section>`).join("");
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>社交媒体与访客二维码联调对照</title><style>body{margin:0;background:#f4f5f7;color:#20242a;font:15px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1180px;margin:30px auto;padding:32px;background:white}h1{font-size:28px}h2{margin-top:32px;font-size:21px}.status{padding:14px 18px;background:#fff1d6;border-left:4px solid #cb8700}table{border-collapse:collapse;width:100%}th,td{padding:10px;border:1px solid #d8dce2;text-align:left}th{background:#eef2f7}.pair{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}figure{margin:0}img{display:block;width:100%;height:auto;border:1px solid #ddd}figcaption{color:#57606a}a{color:#1761b0}@media(max-width:700px){main{padding:16px;margin:0}.pair{grid-template-columns:1fr}table{font-size:12px}}</style><main>
<h1>社交媒体与访客二维码联调对照</h1><p>2026-11-04 · Taro 4 + React 18 + NutUI · 仅微信小程序</p><div class="status">本机静态视觉门槛${result.localStaticVisualGatePassed ? "通过" : "未通过"}。整款及本功能完整验收仍未完成。</div>
<h2>来源与测试边界</h2><ul><li>原版线上层。用户提供的叶净意VISION短链接为 #小程序://图秀主页/QSb7hIw8bDoFtnx，当前尚未取得原始页面参数，未完成该账号的同内容线上对照。</li><li>还原代码层。使用11月4日恢复的social三页、二维码及联系组件，业务请求走本地快照，官方SDK通过App.onShow模拟scene1007分享启动，保证与新版isShare=1状态一致。访客9000000001为合成ID，品牌资料来自隔离QA账号，展示内容沿用既有user20快照。</li><li>新版层。使用同一QA资料，业务服务为本机Cloudflare兼容运行时及持久D1，图片为真实私有COS签名读取。腾讯CDN尚未接通。</li><li>所有截图由官方miniprogram-automator获取，开发者工具保持后台。项目根目录切换后恢复为dist/。报告未进行浏览器渲染核验。</li></ul>
<h2>源码对应与实现</h2><p>迁移社交设置、小红书二维码、抖音二维码3页，恢复三行布局、状态提示和视频号底部弹层。原版微博编辑代码缺少可达入口，界面沿用三个原有入口。视频号允许清空，非空值须以sph开头，输入最多140字符。</p><p>选图只产生本地预览，点击保存才上传COS并更新资料。删除先修改本地选择，保存后解除图片引用，文件仍占用实际空间。返回未保存则保留原资料。上传已成功而资料保存失败时，当前页重试复用已上传媒体。主页底部品牌文字恢复为图秀主页/TOSHOW，以满足本轮逐字对照。二维码恢复300毫秒淡入淡出和长按保存、转发、收藏菜单。</p>
<h2>正常入口与持久化</h2><p>模拟器${runtime.passed ? "通过" : "未通过"}${runtime.steps.length}条流程，包含主页管理→品牌信息→社交媒体、视频号错误/取消/保存/清空、微信草稿随视频号保存、两种图片本地预览与延迟上传、访客弹层、移除后保存及移除后返回。草稿专项${draft.passed ? "通过" : "未通过"}${draft.steps.length}项，覆盖干净旧草稿保留其他会话更新、重新进入刷新已保存的视频号，以及简介/视频号保存提交已修改的微信号。</p><p>新版二维码长按已实际弹出保存图片、转发给朋友、收藏和取消四项。后台computer-use点击取消后，二维码仍保留，点击关闭后正常退出。<a href="assets/social/social-longpress-native-menu.png">原生菜单截图</a> · <a href="assets/social/social-longpress-runtime.json">取消与关闭检查</a></p><p>两种图片均通过真实原生选择器选取同一284字节四色PNG，分别上传真实COS，重新下载SHA256一致。此图片用于媒体链路测试，实际二维码识别及有效视频号主页打开尚未验证。真实分享发送、收藏入库和保存到相册结果仍待验证。</p><p><a href="assets/social/social-runtime.json">10条操作与截图哈希</a> · <a href="assets/social/social-brand-draft-runtime.json">草稿专项</a> · <a href="assets/social/social-backend-tests.log">21项后端测试</a></p>
<h2>逐帧测量</h2><table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>已测最大边界误差</th><th>视觉门槛</th></tr></thead><tbody>${rows}</tbody></table><p>固定门槛为SSIM≥0.99、任一RGB通道差超过12的像素≤1%、边界误差≤2 CSS px。仅裁顶部47 CSS px系统状态区，全部业务与底部参与比较，无缩放或业务遮罩。首轮抖音截图的弹层选择器错误已保留。后续人工复核还发现草稿值与分享启动状态不一致，对应数值作废，补入资料哈希、视频号输入值、原版可见/关闭状态和分享启动调用后重新采集。</p><p><a href="assets/social/social-paired-comparison.json">最终测量</a> · <a href="assets/social/social-initial-comparison.json">初轮测量</a> · <a href="assets/social/social-before-state-fix-comparison.json">同内容不成立的作废测量</a> · <a href="assets/social/social-baseline-provenance.json">来源与适配</a> · <a href="assets/social/social-project-switch.json">项目恢复记录</a> · <a href="assets/social/compiler-verification.json">编译检查</a></p>
<h2>品牌与分享回归</h2><p>本轮重新执行品牌编辑${regressions.profile.steps}条与公开主页${regressions.sharedHome.cases}项检查，全部通过。分享覆盖十套模板的未登录启动与分享/朋友圈/收藏参数，再从正常菜单进入作品、详情和关于。SDK首次分享回归出现编译缓存键未注册和超时，失败结果保留，后台工具菜单重新编译恢复后重跑通过。后续复核又观察到作品详情导航完成回调超时，延长详情停留的真实API跟踪中五次导航均返回ok，因此推测与自动化连续导航时序有关，尚未在真机确认。回归脚本补入场等待后再执行完整流程，最终控制台错误数为${regressions.nativeConsoleErrors}，官方SDK异常事件数为${regressions.sdkExceptions}。</p><p><a href="assets/social/social-regression-summary.json">回归汇总</a> · <a href="assets/social/profile-runtime.json">品牌编辑记录</a> · <a href="assets/social/shared-home-runtime.json">分享回归记录</a> · <a href="assets/social/social-shared-home-cache-failure.json">缓存失败记录</a> · <a href="assets/social/social-navigation-timeout-observation.json">导航超时记录</a> · <a href="assets/social/social-navigation-trace-before-wait.json">连续导航跟踪</a> · <a href="assets/social/social-navigation-trace.json">延长停留跟踪</a> · <a href="assets/social/social-final-runtime-state.json">最终控制台复核</a></p><p>QA原字段和原会话已恢复，QA实际占用保持${restoration.qaUsedBytes}字节，COS对象保留。工作台账号${restoration.restoredHomeId}仍有${restoration.demoWorks}个作品，实际占用${restoration.demoUsedBytes}字节。<a href="assets/social/social-fixture-restoration.json">恢复核对</a></p>
<h2>剩余范围</h2><ul><li>整体范围保持112条业务路由及10条插件路由，66条有真实恢复实现，46条业务源码仍缺失。当前编译24页不代表整款完成。</li><li>原版线上同内容、多尺寸、真机长按结果、视频上传播放、会员支付与其他管理功能仍待逐项对照。</li><li>实际COS对象保留并计费，解除资料引用不伪造空间释放。</li></ul>${pairs}</main></html>`;
  const file = path.join(reportDirectory, "社交媒体与访客二维码联调对照.html");
  await fs.writeFile(file, html);
  console.log(JSON.stringify({report: file, frames: result.frames.length, localVisualGate: result.localStaticVisualGatePassed, wholeFeatureAccepted: false,
    metrics: result.frames.map(frame => ({name: frame.name, ssim: frame.ssim, diff: frame.changedRatio}))}));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
