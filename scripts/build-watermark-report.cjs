const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {parseEnv} = require('node:util');
const directory = 'evidence/visual-reference/2026-11-05';
const reports = 'reports/2026-11-05';
const assets = `${reports}/assets/watermark`;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}.json`));
const link = file => `assets/watermark/${path.basename(file)}`;

(async () => {
  const comparison = await read('watermark-paired-comparison');
  const runtime = await read('watermark-runtime');
  const final = await read('watermark-final-state');
  const shared = await read('watermark-shared-regression');
  const detail = await read('watermark-detail-regression');
  const ide = await read('watermark-final-ide-observation');
  assert.equal(comparison.frames.length, 5);
  assert(comparison.localFixtureVisualGatePassed);
  assert(runtime.passed && runtime.steps.length === 10 && runtime.imageProcessing.length === 3);
  assert(shared.passed && shared.cases.length === 14);
  assert(detail.passed && detail.steps.length === 10);
  assert.equal(final.compiledPages, 54);
  const files = new Set(['watermark-paired-comparison.json', 'watermark-paired-restored-capture.json', 'watermark-paired-migrated-capture.json', 'watermark-baseline-provenance.json', 'watermark-runtime.json', 'watermark-media-fixture.json', 'watermark-cos-read-probe.json', 'watermark-shared-regression.json', 'watermark-detail-regression.json', 'watermark-final-state.json', 'watermark-final-ide-observation.json', 'watermark-original-retry.json', 'watermark-project-switch.json', 'watermark-failures.json', 'watermark-first-source-selector-failure.json', 'watermark-second-source-selector-failure.json', 'watermark-source-host-tap-failure.json', 'watermark-backend-test.log', 'watermark-backend-typecheck.log', 'watermark-client-image-test.log', 'watermark-typecheck.log', 'watermark-build.log', 'watermark-package-check.log']);
  files.add('watermark-source-query-observation.json');
  for (const file of ['watermark-pre-isolation-ide-observation.json', 'watermark-isolation-start-ide-observation.json', 'watermark-first-runtime-pass.json']) files.add(file);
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
  for (const item of runtime.imageProcessing) {
    assert.equal(hash(await fs.readFile(item.file)), item.sha256);
    files.add(path.basename(item.file));
  }
  await fs.mkdir(assets, {recursive: true});
  for (const file of files) await fs.copyFile(`${directory}/${file}`, `${assets}/${file}`);
  const labels = {off: '关闭', right: '右下', center: '居中', tile: '平铺', custom: '自定义内容'};
  const rows = comparison.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(5)}%</td><td>${Math.max(...frame.geometry.map(item => item.maxError))} CSS px</td></tr>`).join('');
  const pairs = comparison.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair"><figure><figcaption>反编译还原代码与只读QA快照</figcaption><img src="${link(frame.source.file)}"></figure><figure><figcaption>Taro迁移版与本机API</figcaption><img src="${link(frame.target.file)}"></figure><figure><figcaption>差异放大8倍</figcaption><img src="${link(frame.differenceImage)}"></figure></div></section>`).join('');
  const processing = runtime.imageProcessing.map(item => `<figure><figcaption>${['右下', '居中', '平铺'][item.distribution]} · ${item.changedPixels}个像素发生变化</figcaption><img src="${link(item.file)}"></figure>`).join('');
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>作品水印设置与真实COS效果对照</title><style>body{margin:0;background:#f4f5f7;color:#202830;font:16px/1.8 -apple-system,"PingFang SC",sans-serif}main{max-width:1200px;margin:auto;padding:30px}section{background:white;padding:24px;margin:24px 0;border:1px solid #dce2e8;border-radius:12px}h1{font-size:30px}h2{font-size:22px}table{border-collapse:collapse;width:100%;background:white}th,td{border:1px solid #dce2e8;padding:10px;text-align:left}.pair{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}figure{margin:0}img{width:100%;height:auto;display:block}figcaption{margin:12px 0;color:#536170}a{color:#1764a9}.status{padding:16px;background:#fff2d7}@media(max-width:700px){main{padding:16px}.pair{grid-template-columns:1fr}}</style><main>
<h1>作品水印设置与真实COS效果对照</h1><p>2026-11-05 · 微信小程序 · 新增1个页面，当前54个编译页面</p>
<p class="status">5组还原代码配对达标，10项水印实际操作、3种真实COS图片处理和24项既有流程回归通过。正常入口、原版线上及整款继续待验收。</p>
<h2>原版依据与入口缺口</h2><p>原版pages/sub-index/wartermark/index的JS、WXML、WXSS和JSON已提取，四份原始文件哈希保持。页面按原值恢复开关、三层预览图、水印内容上限10字、右下／居中／平铺及保存按钮。预览接口响应来自原版公开接口的只读采样。会员判断沿用源码条件，未开通和到期不可保存，其余已列会员可用。</p>
<p>原版新功能说明提到“主页管理—作品展示—作品水印”，现有作品展示页源码没有该入口。当前以官方SDK从作品展示页压栈进入水印页，普通用户入口待原版补证。用户本次已打开图秀，Computer Use读取微信主窗口仍为空白，WeChatAppEx宿主超时。线上页面、原版账号上传及原版实际保存仍待验证。</p>
<p><a href="assets/watermark/watermark-baseline-provenance.json">源码与适配记录</a> · <a href="assets/watermark/watermark-original-retry.json">原版连接结果</a></p>
<h2>实际操作与存储链路</h2><p>新增独立QA账号和一张1200×800合成图片，通过HTTP接口获取上传授权后直传真实私有COS，确认完成并建立1个作品。该准备流程使用HTTP上传，原生文件选择另待验证。三种分布均通过界面修改、保存、返回及重新进入读取，再退出登录从访客作品详情读取图片节点，确认实际请求带有水印处理参数。原生getImageInfo和COS响应尺寸均为1200×800。</p>
<p>三种处理后的图片分别有3778、3778、45732个像素变化。右下和居中检查文字边界位置，平铺检查覆盖范围。最终通过界面关闭并保存水印，原COS对象SHA-256保持，容量仍为14270字节，预占为0，作品仍为1个。其余四个既有QA账号内容与容量保持，原登录会话及八个取证开关恢复。</p>
<p><a href="assets/watermark/watermark-runtime.json">10项操作与像素位置</a> · <a href="assets/watermark/watermark-media-fixture.json">测试媒体来源</a> · <a href="assets/watermark/watermark-final-state.json">最终恢复状态</a></p>
<section><h2>真实COS返回的图片</h2><div class="pair">${processing}</div></section>
<h2>接口与技术边界</h2><p>本机Cloudflare Worker／D1提供GET、预览POST、保存PATCH接口，按会话绑定当前租户。后端校验会员、内容长度、分布和透明度，复用带版本检查的主页保存。67项隔离测试覆盖旧数据、租户隔离、会员状态、无效输入和公开水印后缀，4项图片链接测试覆盖原版图片处理管道及私有COS签名链接。API实际运行在本机，Cloudflare线上及腾讯CDN接入继续待验证。</p>
<p>作品详情使用COS下载时文字水印，保留原对象和原访问签名，详情头图、单列、瀑布流、组合布局以及图片预览参数均传递水印后缀。真实显示只完成单图页，其他布局的水印效果及原生相册预览、保存权限继续待验收。设置预览仍依赖原版公开模板图片和处理域名，自有预览素材迁移待完成。</p>
<p>会员到期时，当前实现保留已保存水印对公开图片的效果，管理页按源码显示关闭并禁止保存。原版到期后的访客处理规则尚无证据，这项行为是本次实现选择。</p>
<p>腾讯文档列明下载时文字水印参数，以及基础图片处理10TB免费额度规则。当前账号领取、账单及资源包有效期未核验，存储与访问流量另按各自规则计费。<a href="https://cloud.tencent.com/document/product/460/6951">文字水印文档</a> · <a href="https://cloud.tencent.com/document/product/460/47483">免费额度文档</a> · <a href="https://cloud.tencent.com/document/product/460/58117">图片处理计费文档</a></p>
<h2>同尺寸静态对照</h2><p>官方SDK实际截图，模拟器50%，390×844像素。只裁去顶部47 CSS px系统状态区，底部及全部业务内容保留，不缩放、不遮罩。每组测量10处区块边界。还原副本仅修正组件登记路径，并启用显式QA会员及只读接口采样，原页面JS、WXML和WXSS保留。</p>
<table><thead><tr><th>状态</th><th>SSIM</th><th>差异像素</th><th>最大边界误差</th></tr></thead><tbody>${rows}</tbody></table>
<h2>回归与保留问题</h2><p>作品详情10项回归和分享主页14项回归通过，类型检查、Taro微信构建及官方编译通过。主包${final.mainBytes}字节，水印分包${final.watermarkBytes}字节。最终后台观察${ide.errors}条错误、${ide.warnings}条警告，警告尚未全部归因。联调期间另观察到2条工具内部Timeout。保留当时2错误、58警告记录后，在同一后台项目重新编译，开始时0错误、6警告，隔离重跑水印10项操作及真实COS处理仍通过。历史Timeout尚未完全归因，运行质量继续未验收。</p>
<p>首次编译校验发现缺失未选中图标，已复制原版文件。取证脚本先后遇到自定义组件标签定位失败和组件宿主点击未触发内部开关，改用组件属性定位及内部视图点击。源码结构还揭示水印内容应当右对齐，已修正。失败记录保留。</p>
<p>原版线上、正式小程序AppID、正常用户入口、真机、多尺寸、非会员原生弹框及会员开通、失败与加载态、其他图片布局水印和原生预览保存权限继续待验收。报告已检查本地资源、图片哈希及凭据，浏览器版式尚未复核。</p>
<p><a href="assets/watermark/watermark-shared-regression.json">分享回归</a> · <a href="assets/watermark/watermark-detail-regression.json">作品详情回归</a> · <a href="assets/watermark/watermark-failures.json">失败记录</a> · <a href="assets/watermark/watermark-backend-test.log">67项后端测试</a></p>${pairs}</main></html>`;
  const report = `${reports}/作品水印设置与真实COS效果对照.html`;
  await fs.writeFile(report, html);
  let linksChecked = 0;
  for (const [, reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^https:/.test(reference)) continue;
    await fs.access(path.join(reports, reference)); linksChecked++;
  }
  const cloud = parseEnv(await fs.readFile('backend/.dev.vars', 'utf8'));
  const owner = JSON.parse(await fs.readFile('backend/.tmp/watermark-qa-session.json'));
  const secrets = [owner.token, cloud.COS_SECRET_ID, cloud.COS_SECRET_KEY].filter(Boolean);
  const patterns = [/q-signature=/, /Bearer\s+[A-Za-z0-9_.-]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /AKID[A-Za-z0-9]{12,}/];
  for (const file of [report, ...[...files].filter(file => /\.(json|log)$/.test(file)).map(file => `${assets}/${file}`)]) {
    const text = await fs.readFile(file, 'utf8');
    assert(secrets.every(secret => !text.includes(secret)) && patterns.every(pattern => !pattern.test(text)), `凭据检查失败 ${path.basename(file)}`);
  }
  const result = {checkedAt: new Date().toISOString(), report, linksChecked, pairedFrames: 5, visualGatesPassed: 5, minimumSSIM: Math.min(...comparison.frames.map(frame => frame.ssim)), maximumChangedRatio: Math.max(...comparison.frames.map(frame => frame.changedRatio)), maximumMeasuredBoundaryCssPx: Math.max(...comparison.frames.flatMap(frame => frame.geometry.map(item => item.maxError))), browserRendered: false, credentialScanPassed: true, productionCompared: false, wholeFeatureAccepted: false};
  await fs.writeFile(`${directory}/watermark-report-check.json`, JSON.stringify(result, null, 2) + '\n');
  console.log(result);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
