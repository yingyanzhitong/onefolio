const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {parseEnv} = require('node:util');
const directory = 'evidence/visual-reference/2026-11-05';
const reports = 'reports/2026-11-05';
const assets = `${reports}/assets/calendar`;
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}.json`));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const link = file => `assets/calendar/${path.basename(file)}`;
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

(async () => {
  const comparison = await read('calendar-paired-comparison');
  const runtime = await read('calendar-runtime');
  const account = await read('calendar-account-return');
  const final = await read('calendar-final-state');
  const shared = await read('calendar-shared-regression');
  const ide = await read('calendar-final-ide-observation');
  assert(comparison.localFixtureVisualGatePassed && comparison.posterVisualGatePassed);
  assert.equal(comparison.frames.length, 2); assert.equal(comparison.posters.length, 2);
  assert.equal(runtime.steps.filter(step => step.passed).length, 6);
  assert.equal(runtime.passed, false); assert(account.passed);
  assert(shared.passed && shared.cases.length === 14);
  assert.equal(final.compiledPages, 55); assert(final.originalSessionRestored);
  const files = new Set(['calendar-paired-comparison.json', 'calendar-paired-restored-capture.json', 'calendar-paired-migrated-capture.json', 'calendar-baseline-provenance.json', 'calendar-quote-source.json', 'calendar-runtime.json', 'calendar-functional-check.json', 'calendar-account-return.json', 'calendar-shared-regression.json', 'calendar-final-state.json', 'calendar-final-ide-observation.json', 'calendar-original-observation.json', 'calendar-project-switch.json', 'calendar-failures.json', 'calendar-regression-hang-observation.json', 'calendar-backend-test.log', 'calendar-backend-typecheck.log', 'calendar-poster-test.log', 'calendar-typecheck.log', 'calendar-build.log', 'calendar-package-check.log']);
  for (const pair of [...comparison.frames, ...comparison.posters]) {
    for (const shot of [pair.source, pair.target]) {
      assert.equal(hash(await fs.readFile(shot.file)), shot.sha256);
      files.add(path.basename(shot.file));
    }
    files.add(path.basename(pair.differenceImage));
  }
  for (const shot of [...runtime.screenshots, ...runtime.posters, runtime.crop]) {
    assert.equal(hash(await fs.readFile(shot.file)), shot.sha256);
    files.add(path.basename(shot.file));
  }
  await fs.mkdir(assets, {recursive:true});
  for (const file of files) await fs.copyFile(`${directory}/${file}`, `${assets}/${file}`);
  const labels = {'workbench-entry':'工作台正常入口', 'cover-parameter':'指定封面入口'};
  const rows = comparison.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(8)}</td><td>${(frame.changedRatio*100).toFixed(6)}%</td><td>${Math.max(...frame.geometry.map(item=>item.maxError))} CSS px</td></tr>`).join('');
  const pairs = comparison.frames.map(frame => `<section><h2>${labels[frame.name]} · 页面</h2><div class="pair"><figure><figcaption>反编译还原代码＋显式QA数据</figcaption><img src="${link(frame.source.file)}" alt="还原代码日历页面"></figure><figure><figcaption>Taro迁移版＋本机API</figcaption><img src="${link(frame.target.file)}" alt="新版日历页面"></figure><figure><figcaption>差异放大图</figcaption><img src="${link(frame.differenceImage)}" alt="页面差异"></figure></div></section>`).join('');
  const posters = comparison.posters.map(frame => `<section><h2>${labels[frame.name]} · 实际按钮导出</h2><p>1014×1778 PNG，SSIM ${frame.ssim}，差异像素 ${frame.changedPixels}。两侧均截取实际传入原生图片分享接口的文件，未额外调用画布导出。</p><div class="pair"><figure><figcaption>还原代码实际导出</figcaption><img src="${link(frame.source.file)}" alt="源海报"></figure><figure><figcaption>Taro实际导出</figcaption><img src="${link(frame.target.file)}" alt="新版海报"></figure><figure><figcaption>完整PNG差异</figcaption><img src="${link(frame.differenceImage)}" alt="海报差异"></figure></div></section>`).join('');
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>摄影日历与原生海报导出对照</title><style>body{margin:0;background:#f4f5f7;color:#202830;font:16px/1.8 -apple-system,"PingFang SC",sans-serif}main{max-width:1200px;margin:auto;padding:30px}section{background:white;padding:24px;margin:24px 0;border:1px solid #dce2e8;border-radius:12px}h1{font-size:30px}h2{font-size:22px}table{border-collapse:collapse;width:100%;background:white}th,td{border:1px solid #dce2e8;padding:10px;text-align:left}.pair{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}figure{margin:0}img{width:100%;height:auto;display:block}figcaption{margin:12px 0;color:#536170}a{color:#1764a9}.status{padding:16px;background:#fff2d7}@media(max-width:700px){main{padding:16px}.pair{grid-template-columns:1fr}}</style><main>
<h1>摄影日历与原生海报导出对照</h1><p>2026-11-05 · 微信小程序 · 当前55个编译页面</p>
<p class="status">两组页面配对达标，两组真实按钮导出的完整PNG像素一致；六项媒体操作和独立账号切换检查通过。完整组合脚本仍失败，原版线上、正式二维码及整款小程序继续未验收。</p>
<h2>来源与实现</h2><p>依据已提取的pages/common/photo-date/index、原版农历模块、tui-ui/poster及公共尺寸换算代码迁移。十份原始文件哈希保持，农历模块逐字节复制。Taro恢复工作台正常入口、日期、农历、封面、模糊背景、文案、卡片和生成按钮；后端提供按会话隔离的只读日历信息。游客正常入口进入登录，登录用户进入自己的日历。</p>
<p>本次对照来源是“反编译还原代码＋显式QA数据”和“Taro＋本机API”，不是微信中原版线上实拍。用户本次已打开图秀，但Computer Use读取微信主窗口为空白，WeChatAppEx读取超时；原版线上和上传操作未完成。缓存仍为主包、common、sub-index、module-1，尚无新作品管理分包。</p>
<p>原版公开只读文案接口采到四条文案。当前自有后端从这四条中随机选取；原版完整文案库未取得。配对时两侧显式使用同一条采样文案、同一封面、同一账号名和同一天日期。两侧正式二维码均为空，不能据此证明含二维码状态相同。默认预览图仍来自原版公开图片地址，自有COS／CDN迁移待完成。</p>
<p><a href="assets/calendar/calendar-baseline-provenance.json">原始文件与适配记录</a> · <a href="assets/calendar/calendar-quote-source.json">文案只读采样</a> · <a href="assets/calendar/calendar-original-observation.json">原版连接情况</a></p>
<h2>页面与导出图验收口径</h2><p>页面为官方SDK实际截图，390×844 PNG，模拟器50%。仅裁掉顶部47 CSS px系统状态区，全部业务内容和底部保留，不缩放、不遮罩。两组共测量28处关键边界，误差均为0 CSS px。两组海报均由实际生成按钮触发，原生API包装只记录路径并原样转发，随后恢复；PNG完整1014×1778逐像素比较，不裁剪、不遮罩。</p>
<table><thead><tr><th>状态</th><th>SSIM</th><th>差异像素比例</th><th>最大边界误差</th></tr></thead><tbody>${rows}</tbody></table>
<p>两组完整海报均SSIM=1、差异像素=0。源码的650×1140逻辑画布、负数取整、文本绘制顺序、分行规则以及二维码留白均保留。两组仅覆盖当前模拟器、当前日期和空二维码状态，未证明所有数据和尺寸均一致。</p>
<h2>真实选图、裁剪与缓存</h2><p>六项实际检查依次为游客正常入口、登录正常入口、按钮生成PNG并传给真实原生分享接口、真实文件选择、换图清除缓存后重新生成、不换图时复用同一海报文件。Computer Use在后台原生文件窗口选择现有1200×800合成测试图；原生画布输出522×784 JPEG，${runtime.crop.bytes}字节。换图后的海报哈希发生变化，再次生成的文件和哈希复用。没有新增COS上传、账号或云资源。</p>
<p>独立账号切换检查已通过：日历隐藏期间切换账号，返回同一页面后显示新账号名称。完整组合脚本在六项媒体检查之后的辅助导航返回“${escape(runtime.failure)}”，仍为失败。未把独立检查合并标记成完整流程通过。分享菜单后的导航问题尚未完全归因。</p>
<p><a href="assets/calendar/calendar-runtime.json">完整组合脚本原始结果（失败）</a> · <a href="assets/calendar/calendar-account-return.json">独立账号切换结果</a> · <a href="assets/calendar/calendar-functional-check.json">功能检查范围</a></p>
<section><h2>实际换图结果</h2><div class="pair"><figure><figcaption>原生选择后页面</figcaption><img src="assets/calendar/calendar-runtime-changed-photo.png" alt="真实换图页面"></figure><figure><figcaption>原生中心裁剪JPEG</figcaption><img src="assets/calendar/calendar-runtime-native-crop.jpg" alt="原生裁剪结果"></figure><figure><figcaption>换图后真实导出海报</figcaption><img src="assets/calendar/calendar-runtime-poster-after-change.png" alt="换图海报"></figure></div><p>此换图状态尚未与原版进行配对截图。合成图片用于验证媒体管线，不代表真实摄影素材效果已验收。</p></section>
<h2>技术验证、运行问题与最终恢复</h2><p>68项后端测试通过，覆盖日历鉴权、租户隔离、只读、封面优先级和旧字段回退；六项纯逻辑测试覆盖原版绘图图谱、农历、裁剪、负数尺寸换算、URL和降级顺序。其中纯逻辑测试使用原生API桩；上面的模拟器UI和导出PNG检查未使用原生API模拟。前后端类型检查、Taro微信构建及官方包检查通过，当前主包${final.mainBytes}字节，日历分包${final.calendarBytes}字节。</p>
<p>分享主页14项回归在后台重新编译后通过。首轮回归挂起，后台观察到ReactiveCache错误；终止该挂起测试并保留失败记录。重新编译清除残留图片分享浮层后重跑。最终观察${ide.errors}条错误、${ide.warnings}条警告；警告和历史错误未完全归因，运行质量继续未验收。此前根目录切换阶段还出现103次观察到的错误（包含SDK重复查询），不能解释为103个独立业务缺陷。</p>
<p>原生图片分享接口已调用，但开发者工具显示发送给朋友、朋友圈等当前不可用。没有发送给任何联系人，也未验证正式小程序图片发送、相册保存授权及真实手机行为。后台HTML浮层关闭尝试及官方shareCancel未清理浮层；最终通过同项目编译清除。编译后的回归不等于分享菜单关闭后原页面连续操作通过。</p>
<p>最终项目根目录dist/，55个编译页面，十份源文件未改动。原登录会话及九项取证开关恢复，既有QA内容和配额保持。业务API为本机Cloudflare Worker／D1；未部署Cloudflare线上，腾讯CDN仍未接入。报告检查本地链接、截图哈希和凭据，浏览器版式尚未复核。</p>
<p><a href="assets/calendar/calendar-final-state.json">最终恢复状态</a> · <a href="assets/calendar/calendar-final-ide-observation.json">后台工具观察</a> · <a href="assets/calendar/calendar-shared-regression.json">14项分享回归</a> · <a href="assets/calendar/calendar-failures.json">失败记录</a> · <a href="assets/calendar/calendar-backend-test.log">后端测试</a> · <a href="assets/calendar/calendar-poster-test.log">逻辑测试</a></p>
<p>待完成：原版线上、正式AppID和非空二维码、真实设备、多尺寸UI、完整文案库、真实摄影图换图配对、原生相册保存及分享、分享后连续操作、摄像头及取消／失败／加载态、帮助与客服其余功能。整款小程序仍未达到一比一复刻验收。</p>
${pairs}${posters}</main></html>`;
  const report = `${reports}/摄影日历与原生海报导出对照.html`;
  await fs.writeFile(report, html);
  let linksChecked = 0;
  for (const [, reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    await fs.access(path.join(reports, reference)); linksChecked++;
  }
  const cloud = parseEnv(await fs.readFile('backend/.dev.vars','utf8'));
  const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const secrets = [owner.token, cloud.COS_SECRET_ID, cloud.COS_SECRET_KEY].filter(Boolean);
  const patterns = [/q-signature=/, /Bearer\s+[A-Za-z0-9_.-]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /AKID[A-Za-z0-9]{12,}/];
  for (const file of [report, ...[...files].filter(file=>/\.(json|log)$/.test(file)).map(file=>`${assets}/${file}`)]) {
    const text = await fs.readFile(file, 'utf8');
    assert(secrets.every(secret=>!text.includes(secret)) && patterns.every(pattern=>!pattern.test(text)), `凭据检查失败 ${path.basename(file)}`);
  }
  const result = {checkedAt:new Date().toISOString(),report,linksChecked,pairedFrames:2,posterPairs:2,minimumSSIM:Math.min(...comparison.frames.map(frame=>frame.ssim)),maximumChangedRatio:Math.max(...comparison.frames.map(frame=>frame.changedRatio)),maximumMeasuredBoundaryCssPx:0,wholePosterPairsPixelIdentical:true,actualUiStepsPassed:6,accountReturnIndependentPassed:account.passed,combinedScriptPassed:runtime.passed,sharedRegressionPassed:shared.passed,browserRendered:false,credentialScanPassed:true,productionCompared:false,wholeFeatureAccepted:false};
  await fs.writeFile(`${directory}/calendar-report-check.json`,JSON.stringify(result,null,2)+'\n');
  console.log(result);
})().catch(error=>{console.error(error.message);process.exitCode=1;});
