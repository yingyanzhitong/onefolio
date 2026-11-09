const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const directory = 'evidence/visual-reference/2026-11-05';
const reports = 'reports/2026-11-05', assets = `${reports}/assets/work-detail`;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}.json`));
const link = file => `assets/work-detail/${path.basename(file)}`;
const labels = {original: '默认单列', waterfall: '瀑布流', composition: '组合排版', dark: '深色详情', top: '顶部', middle: '中段', bottom: '底部', single: '单图', collapsed: '说明收起', expanded: '说明展开'};
const title = name => name.split('-').map(part => labels[part] || part).join(' · ');

(async () => {
  const comparison = await read('work-detail-paired-comparison'), runtime = await read('work-detail-runtime');
  const photo = await read('work-detail-real-cos'), video = await read('work-detail-silent-video-runtime');
  const observation = await read('work-detail-silent-video-visual-observation'), final = await read('work-detail-final-state');
  const regressions = await Promise.all(['work-detail-shared-regression', 'work-detail-service-regression', 'work-detail-display-regression'].map(read));
  const compiler = JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  assert.equal(comparison.frames.length, 14); assert.equal(comparison.sameContent, true);
  assert(comparison.frames.every(frame => frame.visualThresholdsMet && frame.geometry.every(item => item.passed)));
  for (const result of [runtime, photo, video, ...regressions]) assert.equal(result.passed, true);
  assert.equal(observation.visibleProgressAdvanced, true); assert.equal(final.originalSessionRestored, true);
  const files = new Set([
    'work-detail-paired-comparison.json', 'work-detail-paired-restored-capture.json', 'work-detail-paired-migrated-capture.json',
    'work-detail-baseline-provenance.json', 'work-detail-assets.json', 'work-detail-public-source.json', 'work-detail-original-retry.json',
    'work-detail-runtime.json', 'work-detail-runtime.log', 'work-detail-real-cos.json', 'work-detail-real-cos.log',
    'work-detail-silent-video-runtime.json', 'work-detail-silent-video-runtime.log', 'work-detail-silent-video-finish.log',
    'work-detail-silent-video-codec.json', 'work-detail-silent-video-visual-observation.json', 'work-detail-silent-video-create-status-failure.json',
    'work-detail-color-video-setup.json', 'work-detail-video-probe.json', 'work-detail-video-sdk-context-failure.json',
    'work-detail-first-layout-observation.json', 'work-detail-layout-corrections.json', 'work-detail-image-info-diagnostic.json',
    'work-detail-webp-metadata-diagnostic.json', 'work-detail-capture-restoration-recovery.json', 'work-detail-paired-migrated-failed-1793811063043.json',
    'work-detail-regression-logic.log', 'work-detail-typecheck.log', 'work-detail-build.log', 'work-detail-package-check.log',
    'work-detail-shared-regression.json', 'work-detail-shared-regression.log', 'work-detail-service-regression.json', 'work-detail-service-regression.log',
    'work-detail-display-regression.json', 'work-detail-display-regression.log', 'work-detail-final-state.json', 'work-detail-final-ide-observation.json',
  ]);
  let imagesVerified = 0;
  for (const frame of comparison.frames) {
    for (const shot of [frame.source, frame.target]) {
      assert.equal(hash(await fs.readFile(shot.file)), shot.sha256); files.add(path.basename(shot.file)); imagesVerified++;
    }
    files.add(path.basename(frame.differenceImage));
  }
  for (const shot of [...runtime.screenshots, ...photo.screenshots, ...video.screenshots]) {
    assert.equal(hash(await fs.readFile(shot.file)), shot.sha256); files.add(path.basename(shot.file)); imagesVerified++;
  }
  await fs.mkdir(assets, {recursive: true});
  for (const file of files) await fs.copyFile(`${directory}/${file}`, `${assets}/${file}`);
  await fs.copyFile('evidence/taro-migration/verification.json', `${assets}/compiler-verification.json`);
  const rows = comparison.frames.map(frame => `<tr><td>${title(frame.name)}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item => item.maxError))} CSS px</td><td>本机配对通过</td></tr>`).join('');
  const pairs = comparison.frames.map(frame => `<section><h2>${title(frame.name)}</h2><div class="pair">${[[frame.source.file, '恢复代码 · 显式本机QA'], [frame.target.file, '新版Taro · 本机Worker'], [frame.differenceImage, 'RGB差异 × 8']].map(([file, label]) => `<figure><a href="${link(file)}"><img src="${link(file)}" alt="${label}" loading="lazy"></a><figcaption>${label}</figcaption></figure>`).join('')}</div></section>`).join('');
  const gallery = [...photo.screenshots, ...video.screenshots].map(shot => `<figure><a href="${link(shot.file)}"><img src="${link(shot.file)}" alt="${shot.name || '真实COS单图'}" loading="lazy"></a><figcaption>${shot.name || '真实COS单图'}</figcaption></figure>`).join('');
  const minimum = Math.min(...comparison.frames.map(frame => frame.ssim));
  const maximum = Math.max(...comparison.frames.map(frame => frame.changedRatio));
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>作品专用详情与图片排版联调对照</title><style>
body{margin:0;background:#f3f4f6;color:#20242a;font:15px/1.75 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1180px;margin:30px auto;padding:32px;background:white}h1{font-size:28px}h2{font-size:21px;margin-top:32px}.status{padding:14px 18px;background:#fff1d6;border-left:4px solid #cb8700}table{width:100%;border-collapse:collapse}td,th{border:1px solid #d8dce2;padding:10px;text-align:left}th{background:#eef2f7}.pair,.gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}figure{margin:0}img{width:100%;height:auto;display:block;border:1px solid #ddd}figcaption{color:#57606a}a{color:#1761b0}@media(max-width:750px){main{margin:0;padding:16px}.pair,.gallery{grid-template-columns:1fr}table{font-size:12px}}</style></head><body><main>
<h1>作品专用详情与图片排版联调对照</h1><p>2026-11-05 · Taro 4 + React 18 + NutUI · 仅微信小程序</p>
<div class="status">新增作品详情分包1页，当前44页。14组恢复代码与新版的同内容截图达到既定视觉门槛，最低SSIM ${minimum.toFixed(6)}，最大差异像素 ${(maximum * 100).toFixed(4)}%，已测边界误差0 CSS px。作品管理、原版线上、多尺寸及完整视频样式继续未验收，整款目标保持未完成。</div>
<h2>三类来源与适配范围</h2><ul><li>原版线上。只读获取模板2、3、6的三个公开作品详情与通用设置，响应均为200。用户重新打开后，Computer Use读取微信主窗口仍为白屏，宿主标识和完整应用路径均超时。缓存仍为同哈希4个包，缺少作品管理、档期和消息分包。本轮没有新的原版实机截图或原版写操作。</li><li>恢复代码。57份原始文件记录并复核哈希，详情、单图、瀑布流、组合与视频组件的业务JS/WXML/WXSS保持提取内容。组件JSON的sg-image路径在测试目录修正。公开案例映射到两个隔离QA主页，瀑布流、组合、单图长说明与24图分页采用合成状态，水印响应显式为空。私有原始响应含访问字段，报告仅导出必要摘要。</li><li>新版。首页和作品列表接到packages/works/detail，旧pages/detail继续兼容workId/userId及scene参数。迁移三类图片布局、头图、标题分类日期浏览量、单图展开、原生视频、喜欢、分享收藏回调和联系入口。喜欢写入本机D1，图片视频来自真实腾讯COS。当前API和数据库在本机，腾讯CDN待域名接入，未部署本轮Cloudflare业务。</li></ul>
<p>开发工具getImageInfo读取原WebP失败，同尺寸JPEG成功。恢复代码测试适配只将元数据请求改为JPEG，仍用原WebP地址显示。新版保留有效宽高比，缺失尺寸时读取JPEG元数据并接受原生图片加载回调，签名COS地址保持完整。旧灰色加载失败和诊断均保留。这项环境适配尚待真机核对。</p>
<p><a href="assets/work-detail/work-detail-original-retry.json">原版窗口和缓存核对</a> · <a href="assets/work-detail/work-detail-public-source.json">只读公开数据摘要</a> · <a href="assets/work-detail/work-detail-baseline-provenance.json">57份源码与QA适配</a> · <a href="assets/work-detail/work-detail-webp-metadata-diagnostic.json">WebP诊断</a></p>
<h2>功能操作与兼容</h2><p>官方SDK完成10项实际操作，覆盖正常列表进入详情、好友/朋友圈/收藏回调参数、喜欢写入及重入取消、三类排版切换、24张不同图片按11→22→24追加、长说明展开收起、旧路径和二维码scene。回调通过SDK触发，正式微信分享卡片未发送。原会话和喜欢状态均恢复。</p>
<p>23项逻辑回归覆盖旧新参数、异常scene编码、封面去重、历史数据回退、签名URL、瀑布流最短列、组合原序、11/20增量和原版500张边界。新增可选Work.detail元数据，历史作品继续使用原有images/videoUrl。单作品头图元数据优先于全局回退，全局设置与原版单作品设置的联动尚未取得线上证据。</p>
<p><a href="assets/work-detail/work-detail-runtime.json">10项详情操作及截图</a> · <a href="assets/work-detail/work-detail-regression-logic.log">23项逻辑回归</a></p>
<h2>真实COS图片和静音视频</h2><p>复用隔离demo账号已有284字节图片，原生读取96×64，详情显示390×260，下载文件与本机测试图逐字节一致，这项未新增上传。另通过开发工具原生文件选择器选择8秒静音MP4，Taro.uploadFile直传真实COS并确认完成，新增112569字节。文件为H264 Constrained Baseline、yuv420p、320×180，无音轨。</p>
<p>作品发布通过本机API复用已确认媒体，随后打开真实小程序专用详情。截图可见彩色动态画面和原生进度00:01→00:04，视频内时间码2.000秒→4.533秒。SDK原生属性读取仍返回null，数值getter验证保持未通过，画面和进度依据实际截图核对。原生上传及播放已验证，作品发布的正常管理UI、正式真机和原版视频样式仍待验收。</p>
<p>测试保留两个隔离QA作品。其中一个复用已有247316字节素材且未播放，另一个引用本次静音视频。主页视频引用已恢复为空，媒体QA占用由494632变为607201字节，预占为0。原登录会话已恢复。没有删除原有文件或业务数据。</p>
<p><a href="assets/work-detail/work-detail-real-cos.json">真实图片校验</a> · <a href="assets/work-detail/work-detail-silent-video-runtime.json">原生视频与额度核对</a> · <a href="assets/work-detail/work-detail-silent-video-visual-observation.json">可见画面进度核对</a> · <a href="assets/work-detail/work-detail-silent-video-codec.json">编码与无音轨检查</a></p><div class="gallery">${gallery}</div>
<h2>失败、修正与保留问题</h2><p>首轮缺失共享home-template根样式造成导航图标异常，已补齐。瀑布流根选择器、组合图容器及单图类名冲突分别修正。共享联系组件的single-theme选择器原先按后代匹配，导致页尾少27 CSS px，改为同元素选择器后归零。三类排版的顶部、中段、底部及单图展开重新完整采集，旧失败保留。</p>
<p>一次配对采集结束后的SDK reLaunch超时，已保存失败并核实会话恢复，后台编译后重采14组和清理成功。视频SDK元素pause方法不存在，改用官方wx.createVideoContext。1秒黑色视频只用于初探，未作为可见画面通过证据。静音视频发布接口正确返回201，测试脚本初次误断言为200，已修正并保留失败，恢复步骤复用已发布作品完成播放取证，未重复上传。</p>
<p><a href="assets/work-detail/work-detail-layout-corrections.json">布局失败与修正</a> · <a href="assets/work-detail/work-detail-capture-restoration-recovery.json">SDK恢复记录</a> · <a href="assets/work-detail/work-detail-video-sdk-context-failure.json">视频方法失败</a> · <a href="assets/work-detail/work-detail-silent-video-create-status-failure.json">201误判及已上传状态</a></p>
<h2>逐帧视觉测量</h2><p>固定50%原生显示、390 CSS px视口、390×844原始PNG，无二次缩放。仅裁顶部47 CSS px系统状态区域，保留全部底部与业务内容。门槛保持SSIM≥0.99、任一RGB通道差大于12的像素≤1%、已测关键边界≤2 CSS px。本轮测量覆盖默认单列、瀑布流、组合、深色各3屏，以及单图收起与展开2屏。</p>
<table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大已测边界误差</th><th>状态</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="assets/work-detail/work-detail-paired-comparison.json">完整指标及边界</a></p>
<h2>回归、构建与未验收项</h2><p>14项分享主页、13项套餐详情、12项作品展示回归通过。套餐联系菜单已实际观察并取消，没有拨号或写剪贴板。作品展示配置和各测试会话恢复。类型检查、微信构建和官方编译通过，主包${compiler.mainPackageBytes}字节，作品分包${compiler.subPackageBytes['packages/works/']}字节，各包低于2MiB。57份原始源码哈希未变，三个QA开关关闭，项目根为dist/。后台最终0条错误、145条累计警告，含getSystemInfoSync废弃及scroll-view padding提示，警告尚未逐条归因。</p>
<p>继续未验收的项目包括原版线上与真机、多尺寸、作品和分类管理完整UI、密码和访客访问控制、水印、保存相册权限、真实作品浏览统计、混合视频和视频号、其他模板详情全状态、正式分享发送，以及预约、消息、会员和支付。整款仍覆盖112条业务和10条插件路由。报告完成文件链接、图片哈希及凭据静态检查，浏览器版式未复核。</p>
<p><a href="assets/work-detail/work-detail-shared-regression.json">分享主页14项</a> · <a href="assets/work-detail/work-detail-service-regression.json">套餐详情13项</a> · <a href="assets/work-detail/work-detail-display-regression.json">作品展示12项</a> · <a href="assets/work-detail/compiler-verification.json">编译包体</a> · <a href="assets/work-detail/work-detail-final-state.json">最终状态与额度</a> · <a href="assets/work-detail/work-detail-final-ide-observation.json">后台控制台观察</a></p>${pairs}</main></body></html>`;
  const report = `${reports}/作品专用详情与图片排版联调对照.html`;
  await fs.writeFile(report, html);
  let linksChecked = 0;
  for (const [, reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    await fs.access(path.join(reports, reference)); linksChecked++;
  }
  const originals = await Promise.all(['account-original-session', 'home-video-qa-session', 'work-detail-qa-sessions'].map(async name => JSON.parse(await fs.readFile(`backend/.tmp/${name}.json`))));
  const secrets = [originals[0]?.token, originals[1]?.token, ...Object.values(originals[2]).map(value => value.token)].filter(Boolean);
  const patterns = [/Bearer\s+[A-Za-z0-9_.-]{20,}/, /q-signature=/, /q-sign-algorithm=/, /ghp_[A-Za-z0-9]{20,}/, /AKID[A-Za-z0-9]{12,}/];
  for (const file of [report, ...[...files].filter(name => /\.(json|log)$/.test(name)).map(name => `${assets}/${name}`)]) {
    const content = await fs.readFile(file, 'utf8');
    assert(secrets.every(secret => !content.includes(secret)), `凭据检查失败 ${path.basename(file)}`);
    assert(patterns.every(pattern => !pattern.test(content)), `凭据模式检查失败 ${path.basename(file)}`);
  }
  const checks = {checkedAt: new Date().toISOString(), report, linksChecked, imagesVerified, frames: 14, visualGatesPassed: 14, minimumSSIM: minimum, maximumChangedRatio: maximum, maximumMeasuredBoundaryCssPx: 0, browserRendered: false, productionCompared: false, wholeFeatureAccepted: false, credentialScanPassed: true};
  await fs.writeFile(`${directory}/work-detail-report-check.json`, JSON.stringify(checks, null, 2) + '\n');
  console.log(checks);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
