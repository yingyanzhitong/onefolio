const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {compare} = require('./compare-template-matrix.cjs');
const directory = 'evidence/visual-reference/2026-11-04';
const destination = 'reports/2026-11-04';
const labels = {settings: '品牌介绍设置', 'text-right': '图文介绍与右对齐', 'text-center': '正文切换居中', 'text-empty': '清空正文及图片草稿', 'video-empty': '视频介绍空状态'};
(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/introduction-paired-restored-capture.json`));
  const target = JSON.parse(await fs.readFile(`${directory}/introduction-paired-migrated-capture.json`));
  assert.equal(source.screenshots.length, 5); assert.equal(target.screenshots.length, 5);
  assert.equal(source.contentSHA256, target.contentSHA256);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, sameContent: true, frames: []};
  for (const a of source.screenshots) {
    const b = target.screenshots.find(item => item.name === a.name);
    for (const item of [a, b]) assert.equal(createHash('sha256').update(await fs.readFile(item.file)).digest('hex'), item.sha256);
    const frame = {name: a.name, source: a, target: b, ...await compare(a.file, b.file, `${directory}/introduction-difference-${a.name}.png`), geometry: []};
    for (const [selector, geometry] of Object.entries(source.geometry[a.name])) {
      const migrated = target.geometry[a.name][selector];
      const maxError = migrated ? Math.max(...['width', 'height'].map(key => Math.abs(geometry.size[key] - migrated.size[key])), ...['left', 'top'].map(key => Math.abs(geometry.offset[key] - migrated.offset[key]))) : null;
      frame.geometry.push({selector, source: geometry, target: migrated, maxError, passed: maxError !== null && maxError <= 2});
    }
    frame.gatePassed = frame.visualThresholdsMet && frame.geometry.every(item => item.passed);
    result.frames.push(frame);
  }
  result.localStaticVisualGatePassed = result.frames.every(frame => frame.gatePassed);
  await fs.writeFile(`${directory}/introduction-paired-comparison.json`, JSON.stringify(result, null, 2) + '\n');
  const runtime = JSON.parse(await fs.readFile(`${directory}/introduction-runtime.json`));
  const controls = JSON.parse(await fs.readFile(`${directory}/introduction-controls-runtime.json`));
  const video = JSON.parse(await fs.readFile(`${directory}/introduction-video-native-runtime.json`));
  const assets = `${destination}/assets/introduction`;
  await fs.mkdir(assets, {recursive: true});
  const files = new Set(['introduction-runtime.json', 'introduction-controls-runtime.json', 'introduction-video-native-runtime.json', 'introduction-paired-comparison.json', 'introduction-paired-restored-capture.json', 'introduction-paired-migrated-capture.json', 'introduction-baseline-provenance.json', 'introduction-project-switch.json', 'introduction-baseline-first-failure.json', 'introduction-backend-test.log', 'introduction-typecheck.log', 'introduction-compile-verification.log', 'introduction-final-restoration.json', 'introduction-shared-home-regression.json', 'introduction-sharing-unit.log']);
  for (const frame of result.frames) for (const file of [frame.source.file, frame.target.file, frame.differenceImage]) files.add(path.basename(file));
  for (const item of [...runtime.screenshots, ...controls.screenshots, video.screenshot]) files.add(path.basename(item.file));
  for (const file of files) await fs.copyFile(`${directory}/${file}`, `${assets}/${file}`);
  const rows = result.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(100 * frame.changedRatio).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item => item.maxError)).toFixed(3)} CSS px</td><td>${frame.gatePassed ? '通过' : '未通过'}</td></tr>`).join('');
  const asset = file => `assets/introduction/${path.basename(file)}`;
  const pairs = result.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair"><figure><figcaption>原版恢复代码＋本机QA快照</figcaption><a href="${asset(frame.source.file)}"><img src="${asset(frame.source.file)}" alt="恢复代码截图"></a></figure><figure><figcaption>Taro新版＋相同QA数据</figcaption><a href="${asset(frame.target.file)}"><img src="${asset(frame.target.file)}" alt="新版截图"></a></figure><figure><figcaption>差异图，通道差放大8倍</figcaption><a href="${asset(frame.differenceImage)}"><img src="${asset(frame.differenceImage)}" alt="像素差异"></a></figure></div></section>`).join('');
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>品牌介绍与图文编辑联调对照</title><style>body{margin:0;background:#f3f5f7;color:#172334;font:16px/1.8 system-ui,"PingFang SC",sans-serif}main{max-width:1280px;margin:auto;padding:32px}h1{font-size:28px}h2{margin-top:32px;font-size:21px}a{color:#225bbb}table{width:100%;border-collapse:collapse;background:white}th,td{padding:10px;border:1px solid #d6dde7;text-align:left}.notice{padding:18px 22px;background:#fff5d9;border-left:4px solid #b9850a}.pair{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}figure{margin:0}img{width:100%;height:auto;border:1px solid #ccd4de}figcaption{font-size:14px;margin:8px 0}@media(max-width:800px){.pair{grid-template-columns:1fr}main{padding:16px}}</style><main>
<h1>品牌介绍与图文编辑联调对照</h1><p>2026-11-04 · Taro 4＋React 18＋NutUI · 仅微信 · 整款目标继续执行</p>
<div class="notice">本机5组静态对照${result.localStaticVisualGatePassed ? '达标' : '未全部达标'}，品牌介绍及整款小程序均未完整验收。对照来源为反编译恢复代码与新版，原版线上同内容尚未取得。访客详情源码缺失，阅读页仅完成数据与入口联调。原生视频选择失败。</div>
<h2>范围与数据来源</h2><p>迁移原版brand-intro及img-txt两个编辑页，接通管理端两个入口，以及关于页进入品牌文章和返回。共${runtime.steps.length}项真实页面检查与${controls.steps.length}项补充控件检查通过。使用独立本机QA账号，包含标题“品牌图文联调”、副标题“Brand Story”、两行正文及一张图文图片。5组截图同数据、同390 CSS px窗口，无缩放和业务遮罩。仅裁顶部47 CSS px系统状态区，完整底部参与比较。</p><p>原始提取文件保持完整。基准仅增加本机接口快照、组件注册修复和签名COS图片参数适配。此前管理入口快照缺homeCoverVideoVo导致报错，已补齐。首次截图整体指标通过后，发现新增按钮约5 CSS px偏移，已修复并增加控件边界测量。SDK项目切换和热重载出现过模拟器启动、rawPath错误，后台重新编译后重采集，失败记录保留。<a href="assets/introduction/introduction-baseline-provenance.json">源码与素材来源</a> · <a href="assets/introduction/introduction-baseline-first-failure.json">首轮适配失败</a> · <a href="assets/introduction/introduction-project-switch.json">后台切换及恢复</a></p>
<h2>实际交互与真实COS</h2><p>验证了标题空值拒绝、标题10字及副标题30字上限、子页返回放弃正文但保留父页草稿、图文与视频页签切换、子页保存父页未保存的元数据、正文对齐保存、图片删除草稿取消、关于页进入文章及返回。额外以两份已确认图片交替填入15项，检查达到上限隐藏新增按钮、长按排序保存及额度保持，再恢复原列表。这15项由API准备，原生上传实际完成两次。</p><p>封面和正文分别通过原生文件选择器上传284字节测试PNG到真实腾讯COS，新增实际占用568字节，下载SHA256与原文件一致。图片选中即上传，业务引用保存前保持草稿。清除引用保留云端文件与真实计费占用。本轮QA占用由1704增至2272字节，测试结束恢复原有业务值，并为新增可选字段保留空值或默认对齐方式。业务API为本机Miniflare＋持久D1，媒体为真实私有COS签名访问。CDN仍待域名接通。<a href="assets/introduction/introduction-runtime.json">9项实际页面检查</a> · <a href="assets/introduction/introduction-controls-runtime.json">3项补充控件检查</a> · <a href="assets/introduction/introduction-final-restoration.json">配置及会话恢复</a></p>
<h2>视频与裁剪的未完成项</h2><p>从视频介绍上传入口打开macOS文件选择器，选中247316字节MP4，实际返回chooseVideo:fail [object Event]，上传未开始。本轮视频原生上传、播放、删除确认及真机测试仍未完成。空视频保存返回且保留图文内容已测。<a href="assets/introduction/introduction-video-native-runtime.json">真实失败记录</a> · <a href="${asset(video.screenshot.file)}">失败后页面截图</a></p><p>原版视频提示为50M，代码校验基础会员30MiB、高级会员200MiB。本轮按操作场景区分，品牌视频基础版30MiB，高级200MiB，专业500MiB、团队800MiB沿用现有方案，普通基础版视频作品仍受限。未开通会员/到期引导、升级支付入口及原版surplusFlow流量拦截仍待补齐。封面保留源码3∶2裁剪请求及失败上传原图的行为，Taro类型未包含3∶2，本次下载结果与原图一致，真机裁剪未核验。</p>
<h2>后端与构建</h2><p>增加品牌图文与独立介绍视频的局部保存接口，复用现有版本冲突检查、租户隔离及COS上传确认。图片最多15张，正文300字，兼容原有三字段品牌介绍及旧长正文原样保存。拒绝跨账号、未完成、错误媒体类型、任意远程地址和大图引用，失败保持数据不变。介绍视频保存与主页视频字段分离。${30}项后端测试全部通过，使用隔离D1与模拟COS，真实云上传证据另列。当前28页微信编译通过，约1.93MB。<a href="assets/introduction/introduction-backend-test.log">30项后端测试</a> · <a href="assets/introduction/introduction-typecheck.log">类型检查</a> · <a href="assets/introduction/introduction-compile-verification.log">构建检查</a></p>
<p>十套主页分享及作品、详情、关于跳转14项回归通过，分享封面优先级另有2项测试通过。编译产物额外核验90个静态图片引用，补齐原包的品牌视频标题及预约图标。<a href="assets/introduction/introduction-shared-home-regression.json">14项分享回归</a> · <a href="assets/introduction/introduction-sharing-unit.log">分享封面测试</a></p>
<h2>同内容逐帧测量</h2><table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大已测边界误差</th><th>门槛</th></tr></thead><tbody>${rows}</tbody></table><p>门槛保持SSIM≥0.99、任一RGB通道差超过12的像素≤1%、边界误差≤2 CSS px。文本框、图片项和新增控件加入边界测量。<a href="assets/introduction/introduction-paired-comparison.json">计算明细与原始几何</a></p>
<h2>完整目标剩余范围</h2><p>原版线上、叶净意VISION分享参数与同内容对照、多尺寸、正式分享卡片、真机裁剪、会员和支付、完整视频流程等继续保留待验收。访客文章详情ad-intro分包实现缺失，目前仅接通正文和图片阅读，其布局为暂定实现。完整目标覆盖112条业务路由和10条插件路由，66条业务源码恢复，46条实现缺失，当前迁移页数不能代表整款完成。报告资源与哈希已静态检查，浏览器渲染未复核。</p>${pairs}</main></html>`;
  const file = `${destination}/品牌介绍与图文编辑联调对照.html`;
  await fs.writeFile(file, html);
  console.log({report: file, frames: result.frames.length, gate: result.localStaticVisualGatePassed, minSSIM: Math.min(...result.frames.map(frame => frame.ssim)), maxDiff: Math.max(...result.frames.map(frame => frame.changedRatio)), maxError: Math.max(...result.frames.flatMap(frame => frame.geometry.map(item => item.maxError)))});
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
