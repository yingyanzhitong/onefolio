const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {compare} = require('./compare-template-matrix.cjs');
const directory = 'evidence/visual-reference/2026-11-04';
const reportDirectory = 'reports/2026-11-04';
const labels = {top: '作品展示首屏', bottom: '分类、全部开关及详情头图', help: '全部分类说明弹层'};
(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/work-display-paired-restored-capture.json`));
  const target = JSON.parse(await fs.readFile(`${directory}/work-display-paired-migrated-capture.json`));
  assert.equal(source.screenshots.length, 3); assert.equal(target.screenshots.length, 3);
  assert.equal(source.contentSHA256, target.contentSHA256);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, namePositionOptionsVerified: false, representativeProductionStateVerified: false, wholeFeatureAccepted: false, sameContent: true, frames: []};
  for (const original of source.screenshots) {
    const migrated = target.screenshots.find(item => item.name === original.name);
    for (const image of [original, migrated]) assert.equal(createHash('sha256').update(await fs.readFile(image.file)).digest('hex'), image.sha256);
    const frame = {name: original.name, source: original, target: migrated, ...await compare(original.file, migrated.file, `${directory}/work-display-difference-${original.name}.png`), geometry: []};
    for (const [selector, geometry] of Object.entries(source.geometry[original.name])) {
      const current = target.geometry[original.name][selector];
      const maximum = current ? Math.max(...['width', 'height'].map(key => Math.abs(geometry.size[key] - current.size[key])), ...['left', 'top'].map(key => Math.abs(geometry.offset[key] - current.offset[key]))) : null;
      frame.geometry.push({selector, source: geometry, target: current, maxError: maximum, passed: maximum !== null && maximum <= 2});
    }
    frame.fixtureFrameGatePassed = frame.visualThresholdsMet && frame.geometry.every(item => item.passed);
    result.frames.push(frame);
  }
  result.localEmptyCatalogVisualGatePassed = result.frames.every(frame => frame.fixtureFrameGatePassed);
  await fs.writeFile(`${directory}/work-display-paired-comparison.json`, JSON.stringify(result, null, 2) + '\n');
  const runtime = JSON.parse(await fs.readFile(`${directory}/work-display-runtime.json`));
  const titles = JSON.parse(await fs.readFile(`${directory}/home-work-titles-runtime.json`));
  const shared = JSON.parse(await fs.readFile(`${directory}/work-display-shared-home-regression.json`));
  assert(runtime.passed && titles.passed && shared.passed);
  const logicLog = await fs.readFile(`${directory}/work-display-detail-regression.log`, 'utf8');
  assert(logicLog.includes('ℹ fail 0'));
  const logicTests = Number(logicLog.match(/ℹ pass (\d+)/)[1]);
  const assets = `${reportDirectory}/assets/work-display`;
  await fs.mkdir(assets, {recursive: true});
  const files = new Set(['work-display-runtime.json', 'work-display-paired-comparison.json', 'work-display-baseline-provenance.json', 'work-display-project-switch.json', 'work-display-original-native-attempt.json', 'work-display-final-restoration.json', 'work-display-backend-test.log', 'work-display-source-layout-tests.log', 'work-display-typecheck.log', 'work-display-compile.log', 'work-display-original-options.json', 'work-display-detail-regression.log', 'work-display-shared-regression.log', 'work-display-shared-home-regression.json', 'home-work-titles-runtime.json', 'home-work-titles-runtime.log', 'home-work-titles-source.json']);
  for (const frame of result.frames) for (const file of [frame.source.file, frame.target.file, frame.differenceImage]) files.add(path.basename(file));
  for (const image of runtime.screenshots) {
    assert.equal(createHash('sha256').update(await fs.readFile(image.file)).digest('hex'), image.sha256);
    files.add(path.basename(image.file));
  }
  for (const item of titles.cases) {
    assert.equal(createHash('sha256').update(await fs.readFile(item.screenshot.file)).digest('hex'), item.screenshot.sha256);
    files.add(path.basename(item.screenshot.file));
  }
  for (const item of shared.cases.filter(item => item.screenshot)) {
    assert.equal(createHash('sha256').update(await fs.readFile(item.screenshot.file)).digest('hex'), item.screenshot.sha256);
    files.add(path.basename(item.screenshot.file));
  }
  for (const file of files) await fs.copyFile(`${directory}/${file}`, `${assets}/${file}`);
  const rows = result.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item => item.maxError)).toFixed(3)} CSS px</td><td>${frame.fixtureFrameGatePassed ? '通过' : '未通过'}</td></tr>`).join('');
  const fileURL = file => `assets/work-display/${path.basename(file)}`;
  const pairs = result.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair"><figure><figcaption>反编译恢复代码＋本机设置快照</figcaption><a href="${fileURL(frame.source.file)}"><img src="${fileURL(frame.source.file)}" alt="恢复代码截图"></a></figure><figure><figcaption>Taro新版＋相同设置</figcaption><a href="${fileURL(frame.target.file)}"><img src="${fileURL(frame.target.file)}" alt="新版截图"></a></figure><figure><figcaption>差异图，通道差放大8倍</figcaption><a href="${fileURL(frame.differenceImage)}"><img src="${fileURL(frame.differenceImage)}" alt="差异图"></a></figure></div></section>`).join('');
  const visitorImages = runtime.screenshots.filter(item => item.name.startsWith('visitor-layout-')).map(item => `<figure><figcaption>${item.name}</figcaption><a href="${fileURL(item.file)}"><img src="${fileURL(item.file)}" alt="新版访客列表实际效果"></a></figure>`).join('');
  const templateNames = {2: '星图', 5: '初见', 6: '归尘', 7: '云浮', 8: '摇曳', 9: '观雪'};
  const titleImages = titles.cases.map(item => `<figure><figcaption>${templateNames[item.template]} · ${item.position === 1 ? '图片内显示名称' : '隐藏名称'}</figcaption><a href="${fileURL(item.screenshot.file)}"><img src="${fileURL(item.screenshot.file)}" alt="新版名称状态"></a></figure>`).join('');
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>作品展示设置与访客效果对照</title><style>body{margin:0;background:#f3f5f7;color:#172334;font:16px/1.8 system-ui,"PingFang SC",sans-serif}main{max-width:1280px;margin:auto;padding:32px}h1{font-size:28px}h2{font-size:21px;margin-top:32px}a{color:#225bbb}.notice{background:#fff4d7;border-left:4px solid #b9850a;padding:18px 22px}table{border-collapse:collapse;background:white;width:100%}th,td{border:1px solid #d4dde8;padding:10px;text-align:left}.pair,.visitor{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}figure{margin:0}figcaption{font-size:14px;margin:8px 0}img{width:100%;height:auto;border:1px solid #ccd6e1}@media(max-width:800px){.pair,.visitor{grid-template-columns:1fr}main{padding:16px}}</style><main>
<h1>作品展示设置与访客效果对照</h1><p>2026-11-04 · Taro 4＋React 18＋NutUI · 仅微信 · 整款目标继续执行</p>
<div class="notice">作品展示尚未完整验收。${runtime.steps.length}项本机页面检查及35项后端测试通过，3组本机配对${result.localEmptyCatalogVisualGatePassed ? '达到固定像素门槛' : '尚未全部达到固定像素门槛'}。这些配对使用“名称选项目录为空”的明确测试状态，原版正常名称目录仍待取得。原版新图片上传未完成，原版线上同内容对照待核验。</div>
<h2>三个来源及当前缺口</h2><p>原版线上本轮曾实际读到叶净意VISION的首页，包括黑白封面、作品标题、领证分类及底部导航。WeApp和WeChatAppEx宿主直连曾返回timeoutReached，窗口也曾空白、黑屏或报告Mac锁定。用户回复继续后，本轮重新读取到真实首页，点击“我的”仍返回noWindowsAvailable，原版上传尚未开始。原始主页截图显示在对话中，未导出到本报告。用户已授权继续操作原版上传测试图片，本轮尚未完成原版上传，也未产生已确认的原版业务写入。<a href="assets/work-display/work-display-original-native-attempt.json">原版观察与失败记录</a></p><p>恢复代码基准来自2026-11-04补提取的index-room，原始提取目录保持完整。基准使用本机QA账号设置，所有业务请求由本机快照处理。作品名称目录来自动态鉴权接口，当前已记录的未鉴权响应为10001、token为空。本轮以空目录检查此状态，不能据此认定原版正常目录为空。名称选项的文案和预览图继续待取证。<a href="assets/work-display/work-display-original-options.json">实际鉴权失败响应</a> · <a href="assets/work-display/work-display-baseline-provenance.json">源码、素材及快照来源</a></p>
<h2>实现与实际操作</h2><p>接通主页管理中的作品展示入口。原版5种列表布局按顺序保留单列适应、双列适应、双列竖图、单列横图、双列横图。支持顶部和左侧分类菜单、“全部”首位开关、说明弹层，以及图片详情头图显示切换。每次点击独立保存，旧主页缺少设置时沿用旧名称显示字段，旧设置缺少showHeaders时按显示头图处理。新旧名称显示接口同步可见性，启用已显示名称时保留叠加位置。</p><p>页面检查覆盖5种布局逐个保存并打开访客列表、左侧分类、“全部”隐藏及首分类选择、说明弹层打开/关闭按钮/遮罩关闭、隐藏头图后保留正文图片、显示头图后排除重复封面，以及from=work时隐藏管理快捷入口。原版两个头图按钮均调用切换逻辑，新版沿用该行为。作品分类和作品管理快捷入口仍待补齐，两个原版分包实现缺失。加载及失败状态、混合媒体详情、完整作品管理和多尺寸仍待后续对照。<a href="assets/work-display/work-display-runtime.json">12项实际页面检查与截图哈希</a></p>
<p>详情与首页名称共${logicTests}项逻辑回归通过，包含签名参数不同的封面去重、隐藏头图保留正文、套餐及纯视频，以及原版名称叠加、隐藏和旧数据默认行为。10套分享主页及作品、详情、关于跳转的14项本机SDK回归通过，正式微信卡片发送仍待验收。<a href="assets/work-display/work-display-detail-regression.log">${logicTests}项详情及名称逻辑回归</a> · <a href="assets/work-display/work-display-shared-home-regression.json">14项分享页面回归</a> · <a href="assets/work-display/work-display-shared-regression.log">分享回归日志</a></p><h2>首页名称显示补齐</h2><p>按恢复源码接通星图、初见、归尘、云浮、摇曳和观雪的top-title条件与名称隐藏。初见横向列表在位置1叠加，其余5套模板在位置1和2保留原版叠加间距，位置2均隐藏名称，初见标题沿用10字符截断。6套模板的叠加、隐藏共${titles.cases.length}项真实SDK页面检查通过。这12项由本机API设置位置，再通过正常访客路径检查实际渲染，名称选项按钮点击仍未测试。截图仅证明新版状态，尚无这一组原版线上或恢复代码配对指标。动态名称选项的文案和预览图仍待取证。<a href="assets/work-display/home-work-titles-source.json">原版条件与样式来源</a> · <a href="assets/work-display/home-work-titles-runtime.json">逐模板操作及截图哈希</a></p><h2>后端、媒体与恢复</h2><p>新增作品展示读取与局部更新接口，复用现有主页版本冲突检查。35项隔离D1＋模拟COS测试全部通过，新增覆盖旧字段兼容、严格枚举/布尔值、失败原子性、租户隔离与并发冲突。原版布局逻辑的5项回归通过，其中原生测量回调用固定数据替代，仅作逻辑证据。<a href="assets/work-display/work-display-backend-test.log">35项后端测试</a> · <a href="assets/work-display/work-display-source-layout-tests.log">5项源码逻辑回归</a></p><p>本轮未新增COS媒体，QA实际占用保持2272字节。测试前的4个作品展示字段已恢复，补充showHeaders=true作为兼容默认值，原工作台会话已恢复。原有示例账号仍为5个作品、46496字节。业务API在本机Miniflare＋持久D1运行，已有私有媒体从真实COS签名读取，腾讯CDN仍待域名接通。当前预览卡片与说明图使用原版公开URL，10份PNG已在本机核验下载哈希，共893621字节。<a href="assets/work-display/work-display-final-restoration.json">配置与会话恢复</a></p>
<h2>画面修正及测量</h2><p>横向卡片改用Taro ScrollView，官方SDK完成横向滚动后再点击末尾布局。原版普通View自然高度为176.5 CSS px，ScrollView自动高度为177，导致后续内容偏移半像素，首轮SSIM约0.982、差异像素最高3.51%，未通过。新版改为读取卡片实测高度，明确设置横向滚动容器高度，复核后的区块边界见下表。说明弹层的宽度和底部间距也已按原组件实际样式覆盖结果校正。</p><p>固定门槛保持SSIM≥0.99、任一RGB通道差超过12的像素≤1%、关键边界误差≤2 CSS px。仅裁顶部47 CSS px系统状态区，底部全部参与，无缩放或业务遮罩。当前配对为390 CSS px宽，模拟器截图446×964像素。所有业务内容参与比较，名称目录为空这一数据条件已单独披露。</p><table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大已测边界误差</th><th>空目录状态门槛</th></tr></thead><tbody>${rows}</tbody></table><p><a href="assets/work-display/work-display-paired-comparison.json">逐帧计算与几何</a> · <a href="assets/work-display/work-display-project-switch.json">后台项目切换及恢复</a></p>
<h2>构建与剩余范围</h2><p>微信29页构建、官方WXML/WXSS及JavaScript语法检查通过，94个静态图片引用均存在。开发者工具的自动热重载和基准切换期间出现过ReactiveCache及SDK超时，后台重新编译后重跑。最终后台复核曾读到1条ReactiveCache缓存错误，重新编译后工作台恢复，控制台为0错误、5条警告，恢复记录保留该事实。最终报告对当前成功配对的6张原图、设置操作、名称状态与分享回归截图校验哈希。报告链接与文件已静态检查，浏览器版式尚未复核。<a href="assets/work-display/work-display-compile.log">官方编译与资源检查</a> · <a href="assets/work-display/work-display-typecheck.log">类型检查</a></p><p>完整目标仍覆盖112条业务路由和10条插件路由。名称显示动态目录、两个管理快捷入口、原版上传、原版线上同内容、多尺寸、正式分享、会员及支付等均保留未完成。当前代码迁移和空目录状态的截图不能证明整款一比一完成。</p>
${pairs}<h2>新版访客列表的5种实际布局</h2><p>以下截图来自本机QA账号实际操作，仅作新版功能效果证据，未与原版线上配对。</p><div class="visitor">${visitorImages}</div><h2>6套首页的名称状态</h2><p>以下为新版操作截图，尚未配对原版画面。</p><div class="visitor">${titleImages}</div></main></html>`;
  const file = `${reportDirectory}/作品展示设置与访客效果对照.html`;
  await fs.writeFile(file, html);
  console.log({report: file, emptyCatalogOnly: true, fixtureGate: result.localEmptyCatalogVisualGatePassed, minSSIM: Math.min(...result.frames.map(frame => frame.ssim)), maxDiff: Math.max(...result.frames.map(frame => frame.changedRatio)), fullFeatureAccepted: false});
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
