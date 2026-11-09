const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const directory = 'evidence/visual-reference/2026-11-04';
const reports = 'reports/2026-11-05', assets = `${reports}/assets/account`;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}.json`));
const link = file => `assets/account/${path.basename(file)}`;
const labels = {selection: '登录选择', 'selection-tip': '未勾选提示', 'selection-checked': '已勾选状态', 'sms-empty': '验证码登录空表单', 'password-hidden': '密码隐藏状态待核验', 'password-tip': '密码协议提示待核验', 'password-visible': '合成密码显示', 'legal-terms': '本机测试用户条款', 'legal-privacy': '本机测试隐私政策', 'base-empty': '主页基本资料空表单'};

(async () => {
  const comparison = await read('account-paired-comparison'), opening = await read('account-open-runtime');
  const finish = await read('account-finish-runtime'), history = await read('account-history-finish');
  const regressions = await Promise.all(['account-shared-regression', 'account-service-regression', 'account-personal-regression'].map(read));
  const compiler = JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  assert.equal(comparison.frames.length, 10); assert.equal(opening.steps.length, 8);
  assert.equal(finish.originalSessionRestored, true); assert.equal(history.passed, true);
  for (const result of regressions) {assert.equal(result.passed, true); assert.equal(result.sessionRestored, true);}
  const files = new Set(['account-paired-comparison.json', 'account-paired-restored-capture.json', 'account-paired-migrated-capture.json', 'account-baseline-provenance.json', 'account-source-assets.json', 'account-open-runtime.json', 'account-finish-runtime.json', 'account-history-choose.json', 'account-history-finish.json', 'account-history-finish.log', 'account-avatar-native-observation.json', 'account-testing-failures.json', 'account-original-retry.json', 'account-project-switch.json', 'account-root-readiness.json', 'account-final-state.json', 'account-final-ide-observation.json', 'account-backend-test.log', 'account-backend-typecheck.log', 'account-client-test.log', 'account-frontend-typecheck.log', 'account-build.log', 'account-package-check.log', 'account-shared-regression.json', 'account-shared-regression.log', 'account-service-regression.json', 'account-service-regression.log', 'account-personal-regression.json', 'account-personal-regression.log']);
  let imagesVerified = 0;
  for (const frame of comparison.frames) {
    for (const shot of [frame.source, frame.target]) {
      assert.equal(hash(await fs.readFile(shot.file)), shot.sha256); files.add(path.basename(shot.file)); imagesVerified++;
    }
    files.add(path.basename(frame.differenceImage));
  }
  for (const shot of [...opening.screenshots, ...finish.screenshots, ...history.screenshots]) {
    assert.equal(hash(await fs.readFile(shot.file)), shot.sha256); files.add(path.basename(shot.file)); imagesVerified++;
  }
  await fs.mkdir(assets, {recursive: true});
  for (const name of files) await fs.copyFile(`${directory}/${name}`, `${assets}/${name}`);
  await fs.copyFile('evidence/taro-migration/verification.json', `${assets}/compiler-verification.json`);
  const passed = comparison.frames.filter(frame => frame.fixtureGatePassed).length;
  const metricPassed = comparison.frames.filter(frame => frame.visualThresholdsMet && frame.geometry.every(item => item.passed)).length;
  const rows = comparison.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item => item.maxError))} CSS px</td><td>${frame.fixtureGatePassed ? '本机配对通过' : '同状态未确认'}</td></tr>`).join('');
  const pairs = comparison.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair">${[[frame.source.file, '恢复代码 · 显式本机QA'], [frame.target.file, '新版 Taro · 本机Worker'], [frame.differenceImage, 'RGB差异 × 8']].map(([file, title]) => `<figure><a href="${link(file)}"><img src="${link(file)}" alt="${title}" loading="lazy"></a><figcaption>${title}</figcaption></figure>`).join('')}</div></section>`).join('');
  const gallery = [...finish.screenshots, ...history.screenshots].map(shot => `<figure><img src="${link(shot.file)}" alt="${shot.name}" loading="lazy"><figcaption>${shot.name}</figcaption></figure>`).join('');
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>账号登录与基本资料联调对照</title><style>
body{margin:0;background:#f3f4f6;color:#20242a;font:15px/1.75 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1180px;margin:30px auto;padding:32px;background:#fff}h1{font-size:28px}h2{font-size:21px;margin-top:32px}.status{padding:14px 18px;background:#fff1d6;border-left:4px solid #cb8700}table{width:100%;border-collapse:collapse}td,th{border:1px solid #d8dce2;padding:10px;text-align:left}th{background:#eef2f7}.pair,.gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}figure{margin:0}img{width:100%;height:auto;display:block;border:1px solid #ddd}figcaption{color:#57606a}a{color:#1761b0}@media(max-width:750px){main{margin:0;padding:16px}.pair,.gallery{grid-template-columns:1fr}table{font-size:12px}}</style></head><body><main>
<h1>账号登录与基本资料联调对照</h1><p>2026-11-04 至 2026-11-05 · Taro 4 + React 18 + NutUI · 仅微信小程序</p>
<div class="status">新增账号分包4页。10组配对中${metricPassed}组达到像素和已测边界门槛，${passed}组确认同状态并通过。密码隐藏的2组保留未验收。密码登录、真实COS头像上传和资料保存已在本机跑通，整款小程序继续未验收。</div>
<h2>三类来源</h2><ul><li>原版线上。用户重新打开后，工具读取微信主窗口仍为白屏，小程序宿主连接返回timeoutReached。缓存仍为4个相同哈希包，未取得作品管理、档期、预约和消息分包。原版线上登录、上传和对应截图本轮未完成。</li><li>恢复代码。采用真实login-select、login、common-page、base-info和m-input，共20份原始文件记录哈希。业务JS、WXML和WXSS保留提取内容，只修正测试目录组件JSON绝对路径。协议响应替换为显式本机测试文档，手机号为合成测试数据，未向原版接口提交登录或资料。</li><li>新版。工作台和消息的未登录入口接到登录选择页。迁移协议提示、验证码和密码切换、显隐按钮、协议页面、缺头像时的基本资料页。实际密码接口使用本机D1测试账号。微信手机号登录、短信注册和正式微信绑定继续缺少服务配置与实现。</li></ul>
<p><a href="assets/account/account-original-retry.json">本轮原版读取结果</a> · <a href="assets/account/account-baseline-provenance.json">源码哈希和测试适配</a> · <a href="assets/account/account-source-assets.json">原版素材来源</a></p>
<h2>正常入口和真实媒体</h2><p>官方SDK通过工作台登录入口打开选择页，验证未勾选拦截、其他方式进入验证码模式、验证码失败后的倒计时、切换密码并保留手机号、未接受测试协议时阻止登录，以及两份测试文档打开和返回保留输入。实际密码验证后进入空头像基本资料页。这里的两份协议均为显式本机联调示例，正式用户条款和隐私政策尚未配置。</p>
<p>开发工具原生chooseAvatar面板已出现“用微信头像”“从相册选择”等选项，后台点击相册及取消未产生可见响应。模拟器仅在devtools平台改用官方chooseImage，真机保留chooseAvatar。三次实际文件对话框选中96×64、每份284字节的专用图片，经本机API授权直传私有COS，下载字节与本地文件一致。QA实际占用852字节，预占归零。真机头像能力继续待验收。</p>
<p>保存资料后工作台显示名称和头像，退出接口撤销旧QA会话，已有头像再次密码登录进入工作台。首次测试曾用reLaunch保存跳转，核对源码后改为原版navigateTo；最终版复测第一次已保存，但SDK返回早于页面切换，立即读取路径导致断言失败。修正为等待实际页面后再次实际选图、保存，确认页面栈保留基本资料，返回仍保留头像和名称，单次保存的配置版本仅增加一次。退出接口检查属于HTTP补充证据，正常账号管理页退出入口仍待迁移。原工作台会话已恢复。</p>
<p><a href="assets/account/account-open-runtime.json">8项正常入口检查</a> · <a href="assets/account/account-finish-runtime.json">4项登录和真实上传检查</a> · <a href="assets/account/account-history-finish.json">最终版3项保存历史检查</a> · <a href="assets/account/account-avatar-native-observation.json">头像面板与平台适配记录</a></p><div class="gallery">${gallery}</div>
<h2>本机后端实现</h2><p>新增密码账号、原子尝试计数和协议文档表，复用既有会话及租户模型。保留完整密码空格，采用随机盐scrypt摘要。重建方案选择N=32768、r=8、p=3；手机号每300秒10次、IP每300秒60次，并发计数在D1原子更新。未知账号、错误密码和禁用账号统一401；会话写入再次核对账号和摘要状态。上述为新版方案选择，原版后端密码算法未取得。</p>
<p>Cloudflare官方文档列出node:crypto支持，所选scrypt参数采用OWASP列出的32MiB方案。本轮仅在本机Workerd/Miniflare验证，未部署新增接口，未测生产CPU耗时和免费套餐适用性。<a href="https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/">Cloudflare Node.js Crypto 文档</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html">OWASP 密码存储指南</a></p>
<p>54项隔离后端测试通过，新增检查覆盖随机盐、密码空格、账号禁用、会话退出、并发限流和协议未配置。5项客户端逻辑测试通过，修复旧请求迟到的401误清除新会话。验证码接口明确返回503且未发送短信；携带手机号授权凭证的微信登录明确返回未配置。密码账号目前通过本机专用脚本准备，正式注册、密码设置与找回、绑定和单独访客身份流程继续未完成。</p>
<p><a href="assets/account/account-backend-test.log">54项后端测试</a> · <a href="assets/account/account-client-test.log">5项客户端逻辑检查</a></p>
<h2>逐页视觉测量和保留差异</h2><p>固定50%原生显示比例、390 CSS px视口和390×844 PNG，无二次缩放。仅裁顶部47 CSS px系统状态区，保留所有业务内容和完整底部。门槛保持SSIM≥0.99、任一RGB通道差大于12的像素≤1%、已测关键边界≤2 CSS px。表单均可容纳在首屏，本轮未把短测试协议当作原版长协议验收。</p>
<p>首轮基本资料页背景下移68 CSS px，来自新增容器的外边距折叠。修正容器后重新采集，背景与其他已测边界误差归零。恢复代码的两个“密码隐藏”画面显示合成测试明文，新版使用原生password布尔属性显示掩码。两组虽达到数值门槛，同状态仍未确认，继续未验收。配对中的可见密码为公开合成字符串，真实QA密码未进入报告或截图。</p>
<p>首轮自动化还遇到输入状态传播延迟、原生RichText不计入父节点innerText、跨组件选择器返回0及页面跳转超时。分别等待实际按钮状态、读取RichText节点并核对截图、按原组件实例选择input，后台重新编译后继续。SMS503和页面跳转超时曾出现在控制台，失败记录保留；新账号页导航失败已接入统一错误提示。</p>
<table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大已测边界误差</th><th>验收状态</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="assets/account/account-paired-comparison.json">配对测量与状态差异</a> · <a href="assets/account/account-project-switch.json">项目根目录恢复</a> · <a href="assets/account/account-testing-failures.json">测试失败与修正记录</a></p>
<h2>回归、构建与未完成项</h2><p>额外回归14项分享主页、9项套餐管理、10项个人中心，状态和原会话均恢复。当前共43页，主包${compiler.mainPackageBytes}字节，账号分包${compiler.subPackageBytes['packages/account/']}字节，各包低于2MiB。最后后台观察为0条错误、80条累计警告，可见重复getSystemInfoSync废弃提示；此前还观察过getFileInfo废弃、资源preload和监听数量提示。警告尚未逐条归因，运行质量保留未验收。报告完成链接、图片哈希与凭证静态检查，浏览器版式未复核。</p>
<p><a href="assets/account/account-shared-regression.json">分享主页回归</a> · <a href="assets/account/account-service-regression.json">套餐管理回归</a> · <a href="assets/account/account-personal-regression.json">个人中心回归</a> · <a href="assets/account/compiler-verification.json">构建包体</a> · <a href="assets/account/account-final-ide-observation.json">最终后台运行观察</a></p>
<p>整个目标仍覆盖112条业务和10条插件路由。原版线上、真机、多尺寸、密码隐藏基准、正式微信授权与协议、短信注册、账号绑定、作品与分类管理、预约档期、订单支付和腾讯CDN域名继续未完成。Cloudflare新增业务接口尚在本机，图片资源使用真实腾讯COS，腾讯CDN仍待域名接通。</p>${pairs}</main></body></html>`;
  const report = `${reports}/账号登录与基本资料联调对照.html`;
  await fs.writeFile(report, html);
  let linksChecked = 0;
  for (const [, reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (reference.startsWith('https://')) continue;
    await fs.access(path.join(reports, reference)); linksChecked++;
  }
  const credentials = JSON.parse(await fs.readFile('backend/.tmp/account-qa-credentials.json'));
  const sessions = await Promise.all(['account-original-session', 'account-qa-session'].map(async name => JSON.parse(await fs.readFile(`backend/.tmp/${name}.json`))));
  const secrets = [credentials.password, ...sessions.map(session => session?.token)].filter(Boolean);
  const patterns = [/Bearer\s+[A-Za-z0-9_.-]{20,}/, /q-signature=/, /q-sign-algorithm=/, /ghp_[A-Za-z0-9]{20,}/, /AKID[A-Za-z0-9]{12,}/];
  for (const file of [report, ...[...files].filter(name => /\.(json|log)$/.test(name)).map(name => `${assets}/${name}`)]) {
    const content = await fs.readFile(file, 'utf8');
    assert(secrets.every(secret => !content.includes(secret)), `凭据检查失败 ${path.basename(file)}`);
    assert(patterns.every(pattern => !pattern.test(content)), `凭据模式检查失败 ${path.basename(file)}`);
  }
  const checks = {checkedAt: new Date().toISOString(), report, linksChecked, imagesVerified, frames: 10, pixelAndGeometryPassed: metricPassed, sameStatePassed: passed, browserRendered: false, productionCompared: false, wholeFeatureAccepted: false, credentialScanPassed: true};
  await fs.writeFile(`${directory}/account-report-check.json`, JSON.stringify(checks, null, 2) + '\n');
  console.log(checks);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
