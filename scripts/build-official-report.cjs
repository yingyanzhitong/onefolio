const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {
  createHash
} = require('node:crypto');
const {
  parseEnv
} = require('node:util');
const directory = 'evidence/visual-reference/2026-11-05';
const reports = 'reports/2026-11-05',
  assets = `${reports}/assets/official`;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}.json`));
const link = file => `assets/official/${path.basename(file)}`;
(async () => {
  const comparison = await read('official-paired-comparison'),
    runtime = await read('official-runtime');
  const shared = await read('official-shared-regression'),
    final = await read('official-final-state'),
    ide = await read('official-final-ide-observation');
  assert.equal(comparison.frames.length, 4);
  assert(comparison.frames.every(frame => frame.fixtureVisualGatePassed));
  assert.equal(runtime.passed, true);
  assert.equal(runtime.steps.length, 13);
  assert.equal(runtime.clipboardRestored, true);
  assert.equal(runtime.exceptions.length, 0);
  assert.equal(shared.passed, true);
  assert.equal(shared.cases.length, 14);
  assert.equal(final.compiledPages, 53);
  const files = new Set(['official-paired-comparison.json', 'official-paired-restored-capture.json', 'official-paired-migrated-capture.json', 'official-baseline-provenance.json', 'official-guide-assets.json', 'official-runtime.json', 'official-shared-regression.json', 'official-first-alias-failure.json', 'official-unpadded-uid-failure.json', 'official-uid-assertion-failure.json', 'official-first-root-switch-failure.json', 'official-first-source-capture-failure.log', 'official-failures.json', 'official-view-extraction.json', 'official-final-state.json', 'official-final-ide-observation.json', 'official-pre-isolation-ide-observation.json', 'official-isolation-start-ide-observation.json', 'official-isolated-module-ide-observation.json', 'official-project-switch.json', 'official-backend-test.log', 'official-client-test.log', 'official-typecheck.log', 'official-backend-typecheck.log', 'official-build.log', 'official-package-check.log']);
  for (const frame of comparison.frames) {
    for (const shot of [frame.source, frame.target]) {
      assert.equal(hash(await fs.readFile(shot.file)), shot.sha256);
      files.add(path.basename(shot.file));
    }
    files.add(path.basename(frame.differenceImage));
  }
  for (const shot of runtime.screenshots) {
    assert.equal(hash(await fs.readFile(shot.file)), shot.sha256);
    files.add(path.basename(shot.file));
  }
  await fs.mkdir(assets, {
    recursive: true
  });
  for (const file of files) await fs.copyFile(`${directory}/${file}`, `${assets}/${file}`);
  const old = 'official-first-visual-failure';
  await fs.mkdir(`${assets}/${old}`, {
    recursive: true
  });
  for (const file of ['official-paired-comparison.json', 'official-paired-restored-guide-bottom.png', 'official-paired-migrated-guide-bottom.png']) await fs.copyFile(`${directory}/${old}/${file}`, `${assets}/${old}/${file}`);
  await fs.copyFile('evidence/taro-migration/verification.json', `${assets}/compiler-verification.json`);
  const labels = {
    'guide-top': '公众号说明页顶部',
    'guide-middle': '公众号说明页中部',
    'guide-bottom': '公众号说明页底部及按钮',
    paths: '路径列表'
  };
  const rows = comparison.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(5)}%</td><td>${Math.max(...frame.geometry.map(item => item.maxError))} CSS px</td><td>${frame.geometry.length}</td></tr>`).join('');
  const pairs = comparison.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair"><figure><figcaption>还原代码与显式QA账号</figcaption><img src="${link(frame.source.file)}"></figure><figure><figcaption>Taro新版与本机API</figcaption><img src="${link(frame.target.file)}"></figure><figure><figcaption>差异放大8倍</figcaption><img src="${link(frame.differenceImage)}"></figure></div></section>`).join('');
  const minimum = Math.min(...comparison.frames.map(frame => frame.ssim)),
    maximum = Math.max(...comparison.frames.map(frame => frame.changedRatio));
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>关联公众号与分享路径联调对照</title><style>body{margin:0;background:#f3f5f7;color:#18202b;font:16px/1.75 -apple-system,"PingFang SC",sans-serif}main{max-width:1200px;margin:auto;padding:32px}section{background:white;border:1px solid #dce2e8;border-radius:12px;margin:24px 0;padding:24px}h1{font-size:30px}h2{font-size:22px;margin-top:30px}a{color:#1664ad}table{border-collapse:collapse;width:100%;background:white}td,th{padding:12px;border:1px solid #dce2e8;text-align:left}.pair{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}figure{margin:0}img{display:block;width:100%;max-width:390px;margin:auto}figcaption{margin:12px 0;color:#526174}.status{background:#fff4df;padding:16px;border-radius:8px;font-weight:600}@media(max-width:700px){main{padding:16px}.pair{grid-template-columns:1fr}}</style><main>
<h1>关联公众号与分享路径联调对照</h1><p>2026-11-05 · 微信小程序 · Taro 4、React 18 · 新增2个业务页面、3个兼容入口，当前53个编译页面</p>
<p class="status">4组恢复代码静态配对达标，13项本机实际操作及14项分享回归通过。正式公众号绑定、原版线上及整款继续待验收。</p>
<h2>已接通的正常流程</h2><p>工作台“关联公众号”入口按原版先检查登录。游客进入登录选择页，已登录会员进入三节说明页并生成当前账号的首页、作品页和关于页路径，第四个复制项为备用网址。四次点击后均通过微信原生剪贴板API读回完整值，测试结束时原剪贴板文本恢复。原剪贴板文本内容保留在进程内存中，报告只记录恢复状态。</p>
<p>三条复制路径分别在游客态和另一账号登录态打开，共6项实际页面检查。分享回调中的标题和主页ID始终属于路径指定的QA主页，避免落到当前登录账号。正常canonical页面继续接受原home参数，uid和userId旧参数有独立单元测试，非法标识进入无效主页请求，保持当前账号隔离。</p>
<p><a href="assets/official/official-runtime.json">13项实际操作及剪贴板恢复</a> · <a href="assets/official/official-client-test.log">4项路径参数测试</a> · <a href="assets/official/official-shared-regression.json">14项分享主页回归</a></p>
<h2>接口与权限边界</h2><p>Cloudflare Workers业务代码新增公开说明素材接口和鉴权路径接口。本机Worker/D1实际运行。接口只根据当前会话的tenant ID生成Base64路径，保留原版三个页面路径及isShare=1。基础、高级、专业、团队和月会员可进入，未开通与到期按原版条件返回不可用状态。62项隔离后端测试通过，覆盖当前账号与另一账号、无登录、会员状态、旧数据和只读保持。四种既有QA状态另经本机接口核对。</p>
<p>当前会员提示文案已接入，确认“立即开通”后仍显示会员中心尚未接通。真实原生会员弹框取消及后续购买链路没有在本轮完成操作验收。该页面仅提供说明和路径，正式关联仍需自有小程序AppID及公众号管理权限。</p>
<p>三张说明图共384177字节，继续使用原版公开地址，原始文件尺寸与哈希已记录。说明图包含原版图秀的注册和关联示例，备用网址继续指向https://www.toshow.cc/。自有说明材料和网站配置待完成。本轮没有新增COS上传或云端部署，腾讯CDN仍待域名接入。</p>
<p><a href="assets/official/official-backend-test.log">62项后端测试</a> · <a href="assets/official/official-guide-assets.json">三张素材来源与哈希</a> · <a href="assets/official/official-final-state.json">四类账号、版本和额度核对</a></p>
<h2>同数据同尺寸的页面对照</h2><p>原始JS/WXML/WXSS保留，八份原始文件哈希核对。还原副本的sg-image组件JSON路径修正，并通过显式开关使用同一个QA主页ID及高级会员状态。还原代码和新版生成的四个复制文本完全一致。本轮没有取得Mac微信中的原版线上页面截图，所有原版画面均标记为恢复代码。</p>
<p>两边固定50%原生比例、390 CSS px视口及390×844原始PNG，无二次缩放。仅裁顶部47 CSS px系统状态区，完整保留业务和底部。门槛为SSIM≥0.99、任一RGB通道差大于12的像素≤1%、关键边界≤2 CSS px。说明页前三个画面共测21个边界，路径列表测18个边界，包含说明页未进入视口的按钮，避免仅凭首屏像素判断完整页面。</p>
<table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大边界误差</th><th>边界数</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="assets/official/official-paired-comparison.json">完整指标</a> · <a href="assets/official/official-baseline-provenance.json">原始文件及基准适配</a></p>
<h2>实际发现并修正的问题</h2><p>首次把三个Taro页面直接重导出到兼容入口，微信明确报重复注册Page。将首页、作品页和关于页的视图逻辑逐字节移入普通组件后，各入口独立注册，已有canonical页面也引用同一组件，避免重复页面注册。抽出前后哈希记录保留。</p>
<p>随后路由读取到的uid丢失Base64尾部填充符，原先严格校验使主页参数失效。补齐合法无填充及部分填充形式，并增加相应测试。第三轮旧测试仍要求路由保留原始填充符，页面已经成功打开但断言失败；改为核对解码后的实际主页标识，复制值仍核对完整原始文本。失败记录均保留。</p>
<p>首轮说明页顶部和中部像素完全一致，但完整布局检查发现按钮宽度390 CSS px，原版为289 CSS px，误差101。原因是提取公共按钮样式时只取到了margin声明，遗漏后面的完整样式。补齐尺寸、字体、渐变及阴影后，长页高度及底部滚动同步恢复。路径列表首轮已逐像素一致。另有一次源基准准备阶段SDK超时，后台编译恢复同一项目。累计4条navigateTo超时的观察保留，新增入口补充失败处理，等待路由就绪后隔离重跑。本模块13项操作独立阶段为0错误、34警告，最终全量回归状态另列。</p>
<p><a href="assets/official/official-failures.json">失败汇总</a> · <a href="assets/official/official-pre-isolation-ide-observation.json">累计4条超时观察</a> · <a href="assets/official/official-isolated-module-ide-observation.json">模块独立观察</a> · <a href="assets/official/official-view-extraction.json">三份视图抽出哈希</a> · <a href="assets/official/official-first-visual-failure/official-paired-comparison.json">首轮像素与布局失败</a></p>
<h2>运行与最终恢复</h2><p>类型检查、Taro微信构建及官方WXML/WXSS/JS编译通过。主包${final.mainBytes}字节，公众号分包${final.officialBytes}字节，各包低于2MiB。最终后台${ide.errors}条错误、${ide.warnings}条警告，警告尚未全部归因，运行质量继续未验收。开发工具保持后台，项目根恢复dist，七个QA开关关闭，原会话、四个QA账号内容和额度保持。</p>
<p>原版线上、真机、多尺寸、正式公众号权限和绑定、会员开通及取消、网络失败与加载态、正式分享仍待验证。报告完成图片哈希、文件链接和凭据静态检查，浏览器版式尚未复核，整款继续未验收。</p>
<p><a href="assets/official/compiler-verification.json">官方编译与包体</a> · <a href="assets/official/official-final-ide-observation.json">最终后台观察</a> · <a href="assets/official/official-project-switch.json">项目根恢复</a></p>${pairs}</main></html>`;
  const report = `${reports}/关联公众号与分享路径联调对照.html`;
  await fs.writeFile(report, html);
  let linksChecked = 0;
  for (const [, reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    await fs.access(path.join(reports, reference));
    linksChecked++;
  }
  const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json')),
    cloud = parseEnv(await fs.readFile('backend/.dev.vars', 'utf8'));
  const secrets = [...Object.values(owners).map(owner => owner.token), cloud.COS_SECRET_ID, cloud.COS_SECRET_KEY].filter(Boolean);
  const patterns = [/Bearer\s+[A-Za-z0-9_.-]{20,}/, /q-signature=/, /ghp_[A-Za-z0-9]{20,}/, /AKID[A-Za-z0-9]{12,}/];
  for (const file of [report, ...(await fs.readdir(assets, {
    recursive: true
  })).filter(name => /\.(json|log)$/.test(name)).map(name => `${assets}/${name}`)]) {
    const content = await fs.readFile(file, 'utf8');
    assert(secrets.every(secret => !content.includes(secret)), `凭据检查失败 ${path.basename(file)}`);
    assert(patterns.every(pattern => !pattern.test(content)), `凭据模式检查失败 ${path.basename(file)}`);
  }
  const result = {
    checkedAt: new Date().toISOString(),
    report,
    linksChecked,
    imagesVerified: comparison.frames.length * 2 + runtime.screenshots.length,
    pairedFrames: 4,
    visualGatesPassed: 4,
    minimumSSIM: minimum,
    maximumChangedRatio: maximum,
    maximumMeasuredBoundaryCssPx: 0,
    browserRendered: false,
    credentialScanPassed: true,
    formalOfficialAccountBound: false,
    productionCompared: false,
    wholeFeatureAccepted: false
  };
  await fs.writeFile(`${directory}/official-report-check.json`, JSON.stringify(result, null, 2) + '\n');
  console.log(result);
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
