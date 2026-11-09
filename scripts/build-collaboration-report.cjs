const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {parseEnv} = require('node:util');
const {createHash} = require('node:crypto');
const directory = 'evidence/visual-reference/2026-11-05';
const reports = 'reports/2026-11-05', assets = `${reports}/assets/collaboration`;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}.json`));
const link = file => `assets/collaboration/${path.basename(file)}`;
const labels = {body: '工作台进入后的多人管理页面', popup: '邀请弹层 · 前置菜单选择已模拟', cancelled: '弹层取消后 · 前置菜单选择已模拟'};

(async () => {
  const comparison = await read('collaboration-paired-comparison'), native = await read('collaboration-runtime');
  const mocked = await read('collaboration-mocked-runtime'), final = await read('collaboration-final-state');
  const shared = await read('collaboration-shared-regression'), guide = await read('collaboration-guide-regression');
  const consoleState = await read('collaboration-final-ide-observation');
  assert.equal(comparison.frames.length, 3); assert(comparison.frames.every(frame => frame.fixtureVisualGatePassed));
  assert.equal(native.passed, false); assert.equal(native.steps.length, 1);
  assert.equal(mocked.passed, true); assert.equal(mocked.nativeChoicesMocked, true); assert.equal(mocked.steps.length, 9);
  assert.equal(shared.passed, true); assert.equal(shared.cases.length, 14);
  assert.equal(guide.passed, true); assert.equal(guide.steps.length, 14);
  assert.equal(final.originalSessionRestored, true); assert.equal(final.actualNativePanelsAccepted, false);
  const files = new Set(['collaboration-paired-comparison.json', 'collaboration-paired-restored-capture.json', 'collaboration-paired-migrated-capture.json', 'collaboration-baseline-provenance.json', 'collaboration-assets.json', 'collaboration-runtime.json', 'collaboration-runtime.log', 'collaboration-mocked-runtime.json', 'collaboration-mocked-runtime.log', 'collaboration-first-mocked-failure.json', 'collaboration-backend-test.log', 'collaboration-backend-typecheck.log', 'collaboration-client-test.log', 'collaboration-typecheck.log', 'collaboration-build.log', 'collaboration-package-check.log', 'collaboration-failures.json', 'collaboration-original-observation.json', 'collaboration-project-switch.json', 'collaboration-root-readiness.json', 'collaboration-shared-regression.json', 'collaboration-shared-regression.log', 'collaboration-guide-regression.json', 'collaboration-guide-regression.log', 'collaboration-final-state.json', 'collaboration-final-ide-observation.json']);
  let imagesVerified = 0;
  for (const frame of comparison.frames) {
    for (const shot of [frame.source, frame.target]) {assert.equal(hash(await fs.readFile(shot.file)), shot.sha256); files.add(path.basename(shot.file)); imagesVerified++;}
    files.add(path.basename(frame.differenceImage));
  }
  const firstFailure = await read('collaboration-first-mocked-failure');
  for (const shot of [...native.screenshots, ...mocked.screenshots, ...firstFailure.screenshots]) {assert.equal(hash(await fs.readFile(shot.file)), shot.sha256); files.add(path.basename(shot.file)); imagesVerified++;}
  await fs.mkdir(assets, {recursive: true});
  for (const file of files) await fs.copyFile(`${directory}/${file}`, `${assets}/${file}`);
  const oldDirectory = 'collaboration-slot-visibility-failure';
  await fs.mkdir(`${assets}/${oldDirectory}`, {recursive: true});
  for (const file of ['collaboration-paired-comparison.json', 'collaboration-paired-restored-popup.png', 'collaboration-paired-restored-cancelled.png']) await fs.copyFile(`${directory}/${oldDirectory}/${file}`, `${assets}/${oldDirectory}/${file}`);
  await fs.copyFile('evidence/taro-migration/verification.json', `${assets}/compiler-verification.json`);
  const minimum = Math.min(...comparison.frames.map(frame => frame.ssim));
  const maximum = Math.max(...comparison.frames.map(frame => frame.changedRatio));
  const rows = comparison.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item => item.maxError))} CSS px</td><td>本机静态画面达标</td></tr>`).join('');
  const pairs = comparison.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair">${[[frame.source.file, '恢复代码 · 显式QA'], [frame.target.file, '新版Taro · 本机API'], [frame.differenceImage, 'RGB差异 × 8']].map(([file, title]) => `<figure><a href="${link(file)}"><img src="${link(file)}" alt="${title}" loading="lazy"></a><figcaption>${title}</figcaption></figure>`).join('')}</div></section>`).join('');
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>多人管理与账号共用分支联调对照</title><style>
body{margin:0;background:#f3f4f6;color:#20242a;font:15px/1.75 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1180px;margin:30px auto;padding:32px;background:#fff}h1{font-size:28px}h2{font-size:21px;margin-top:32px}.status{padding:14px 18px;background:#fff1d6;border-left:4px solid #cb8700}table{width:100%;border-collapse:collapse}td,th{border:1px solid #d8dce2;padding:10px;text-align:left}th{background:#eef2f7}.pair{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}figure{margin:0}img{width:100%;height:auto;display:block;border:1px solid #ddd}figcaption{color:#57606a}a{color:#1761b0}@media(max-width:750px){main{margin:0;padding:16px}.pair{grid-template-columns:1fr}table{font-size:12px}}</style></head><body><main>
<h1>多人管理与账号共用分支联调对照</h1><p>2026-11-05 · Taro 4 + React 18 + NutUI · 仅微信小程序</p>
<div class="status">新增多人管理分包1页，当前构建47页。3组恢复代码QA与新版静态画面达标，最低SSIM ${minimum.toFixed(6)}，最大差异像素 ${(maximum * 100).toFixed(4)}%，已测边界误差0 CSS px。原生菜单实际点击失败，真实原生流程与整款小程序继续未验收。</div>
<h2>三类来源及证据限制</h2><ul><li>原版线上。微信主窗口仅能读取窗口和菜单，窗口菜单未列出图秀。另按WeChatAppEx宿主进程名读取仍超时，本轮没有取得原版线上截图或执行原版写操作。</li><li>恢复代码。采用原始people-manage、popup、dialog与constant，共10份文件记录并复核哈希。原始业务JS、WXML和WXSS保留，组件JSON的sg-image路径修正。源代码侧显式初始化QA高级会员、合成手机号和hasPwd测试布尔值，并使用已看过首次提示的状态。</li><li>新版。工作台“多人管理”接到新页面，插图和分享图按原字节随分包提供。登录手机号来自真实本机鉴权接口。静态邀请弹层的前置原生菜单选择使用SDK模拟，弹层和关闭状态由小程序实际渲染。真实原生菜单失败与这组补充结果分别记录。</li></ul>
<p><a href="assets/collaboration/collaboration-original-observation.json">原版读取情况</a> · <a href="assets/collaboration/collaboration-baseline-provenance.json">10份源码和测试适配</a> · <a href="assets/collaboration/collaboration-runtime.json">原生操作失败结果</a></p>
<h2>页面与业务分支</h2><p>原版提供“多人共用同一个手机号”和“添加不同岗位的员工”两项。共用手机号分支先检查登录，再检查高级及以上会员和已设置密码，满足条件后提示成员使用同一账号密码登录。岗位员工分支显示App提示，确认后跳到原版指定的微信文章。</p>
<p>新版迁移相同入口、提示、邀请弹层、取消和遮罩关闭，以及登录态与游客态邀请回调。会员升级确认和密码设置确认当前显示未接通提示。App文章入口保留原版链接，真实确认与加载链路尚未验收。正式微信分享未发送，当前只核对分享按钮属性与回调标题、路径及本地图片。</p>
<p>真实后台输入测试从工作台进入页面，1项入口通过。邀请方式原生菜单实际出现，但AX文本、截图坐标、调整比例、Escape及持续点击后菜单状态未变化。测试按等待上限失败，未记为取消成功。SDK返回工作台后菜单消失，原登录会话恢复。</p>
<p>补充检查模拟原生选择与模态框取消，9项分支和自定义弹层检查通过，覆盖手机号弹层、邀请回调、取消、遮罩、基础版、到期、无密码、岗位员工提示和游客登录入口。其中同会话临时离开页面再返回保留邀请弹层，新登录会话清除旧弹层资料。模拟的原生选择保持明确标记，原生点击验收仍为失败。</p>
<p><a href="assets/collaboration/collaboration-mocked-runtime.json">9项补充分支检查，原生选择已模拟</a> · <a href="assets/collaboration/collaboration-failures.json">失败与恢复记录</a></p>
<h2>后端与账号共用</h2><p>新增GET /v1/me/collaboration。接口按当前会话所属账号查询已启用密码登录的手机号，并结合有效套餐和会员状态返回资格。密码散列和密码内容不进入响应。客户端优先选取当前登录手机号，旧会话只有一个可用手机号时复用，存在多个号码且当前身份不明确时回到登录选择页。</p>
<p>58项隔离后端测试通过，新增覆盖账号间手机号隔离、停用密码账号、会员等级和到期限制，以及同手机号的双会话并存。第二个会话更新主页后，第一个会话读取到更新；注销第二个会话后，第一个仍可使用。这是本机API双会话证据，真实多台设备仍待验证。10项客户端逻辑检查通过。</p>
<p>实际本机接口已核对高级有密码、高级无密码、基础版和到期四类隔离状态。新增两个QA账号保留，已有测试主页内容与容量恢复，引导回归使其中一个测试账号版本递增4，符合版本单调递增规则。本模块没有新增COS上传或Cloudflare部署，腾讯CDN仍待域名接入。</p>
<p><a href="assets/collaboration/collaboration-backend-test.log">58项后端测试</a> · <a href="assets/collaboration/collaboration-client-test.log">10项客户端检查</a> · <a href="assets/collaboration/collaboration-final-state.json">真实接口、版本、容量与会话核对</a></p>
<h2>原始素材与微信编译</h2><p>4张说明插图和1张分享图共98663字节，下载响应、源文件和编译产物哈希已核对。该页面素材通过小程序分包加载。微信原生getImageInfo已读取5个文件，分享图为500×400。类型检查、Taro微信构建和官方编译通过，主包${final.mainBytes}字节，多人管理分包${final.collaborationBytes}字节，各包低于2MiB。</p>
<p><a href="assets/collaboration/collaboration-assets.json">5个素材来源及哈希</a> · <a href="assets/collaboration/compiler-verification.json">官方编译与包体</a></p>
<h2>逐帧静态对照</h2><p>固定50%原生显示、390 CSS px视口和390×844原始PNG，无二次缩放。仅裁顶部47 CSS px系统状态区，保留业务和完整底部。门槛保持SSIM≥0.99、任一RGB通道差大于12的像素≤1%、已测关键边界≤2 CSS px。正文来自正常工作台入口，邀请和取消状态的前置原生菜单选择已模拟。</p>
<table><thead><tr><th>状态</th><th>SSIM</th><th>差异像素</th><th>最大已测边界误差</th><th>静态状态</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="assets/collaboration/collaboration-paired-comparison.json">完整指标与模拟标记</a></p>
<h2>取证失败与修正</h2><p>首次补充检查使用openType属性读取失败，改为真实WXML的open-type属性后重跑通过。恢复代码slot节点在隐藏时仍可查询，首轮脚本因此过早撤销菜单模拟，误采了遮罩，节点宽高为0，弹层最大边界误差427 CSS px。修正等待条件为实际非零可见布局后重新采集，3组达到门槛。原始业务WXML和样式保留。</p>
<p>源代码弹层关闭后slot定义节点也可能保留，关闭检查改为读取原始popup组件渲染状态并采集关闭后画面。项目根目录热切换曾触发SDK rawPath错误，后台观察到89条错误、7条警告，后台重新编译后同一运行继续完成。最后控制台${consoleState.errors}条错误、${consoleState.warnings}条累计警告，警告尚未逐条归因，运行质量继续未验收。</p>
<p><a href="assets/collaboration/collaboration-first-mocked-failure.json">属性读取失败</a> · <a href="assets/collaboration/collaboration-slot-visibility-failure/collaboration-paired-restored-popup.png">slot未显示时误采原图</a> · <a href="assets/collaboration/collaboration-slot-visibility-failure/collaboration-paired-comparison.json">旧失败测量</a> · <a href="assets/collaboration/collaboration-final-ide-observation.json">最终后台观察</a></p>
<h2>回归与剩余范围</h2><p>14项分享主页和14项新手引导回归通过。项目根恢复dist/，五个QA开关关闭，10份原始文件哈希未变，原登录会话恢复。报告完成图片哈希、文件链接和凭据静态检查，浏览器版式未复核。</p>
<p>本模块仍缺少原版线上和真机对照、真实原生菜单和模态框操作、正式分享发送、会员升级及密码设置入口、App文章完整链路、多尺寸和真实多设备验证。整款目标仍覆盖112条业务及10条插件路由，作品/分类管理、预约、消息、会员、支付及正式微信能力继续逐项推进，整款未验收。</p>
<p><a href="assets/collaboration/collaboration-shared-regression.json">分享主页14项</a> · <a href="assets/collaboration/collaboration-guide-regression.json">引导14项</a> · <a href="assets/collaboration/collaboration-project-switch.json">项目根恢复</a></p>${pairs}</main></body></html>`;
  const report = `${reports}/多人管理与账号共用分支联调对照.html`; await fs.writeFile(report, html);
  let linksChecked = 0;
  for (const [, reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {await fs.access(path.join(reports, reference)); linksChecked++;}
  const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json'));
  const original = JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
  const credentials = JSON.parse(await fs.readFile('backend/.tmp/account-qa-credentials.json'));
  const cloud = parseEnv(await fs.readFile('backend/.dev.vars', 'utf8'));
  const secrets = [...Object.values(owners).map(owner => owner.token), original?.token, credentials.password, cloud.COS_SECRET_ID, cloud.COS_SECRET_KEY].filter(Boolean);
  const patterns = [/Bearer\s+[A-Za-z0-9_.-]{20,}/, /q-signature=/, /q-sign-algorithm=/, /ghp_[A-Za-z0-9]{20,}/, /AKID[A-Za-z0-9]{12,}/];
  for (const file of [report, ...(await fs.readdir(assets, {recursive: true})).filter(name => /\.(json|log)$/.test(name)).map(name => `${assets}/${name}`)]) {
    const content = await fs.readFile(file, 'utf8'); assert(secrets.every(secret => !content.includes(secret)), `凭据检查失败 ${path.basename(file)}`); assert(patterns.every(pattern => !pattern.test(content)), `凭据模式检查失败 ${path.basename(file)}`);
  }
  const checks = {checkedAt: new Date().toISOString(), report, linksChecked, imagesVerified, frames: 3, visualGatesPassed: 3, unmockedEntryFrames: 1, mockedChoiceFrames: 2, actualNativePanelTestPassed: false, minimumSSIM: minimum, maximumChangedRatio: maximum, maximumMeasuredBoundaryCssPx: 0, browserRendered: false, productionCompared: false, wholeFeatureAccepted: false, credentialScanPassed: true};
  await fs.writeFile(`${directory}/collaboration-report-check.json`, JSON.stringify(checks, null, 2) + '\n'); console.log(checks);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
