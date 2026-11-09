const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const directory = 'evidence/visual-reference/2026-11-05';
const reports = 'reports/2026-11-05', assets = `${reports}/assets/guide`;
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}.json`));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const link = file => `assets/guide/${path.basename(file)}`;
const labels = {'step-1': '第一步 · 品牌信息', 'step-2': '第二步 · 作品分类GIF', 'step-3': '第三步 · 作品GIF', 'step-4': '完成页 · 原生轮播', 'step-1-entry': '工作台正常入口 · 稳定后第一步', 'categories-0-shown': '横向列表 · 显示全部', 'categories-0-hidden': '横向列表 · 隐藏全部', 'categories-1-shown': '左侧菜单 · 显示全部', 'categories-1-hidden': '左侧菜单 · 隐藏全部'};

(async () => {
  const comparison = await read('guide-paired-comparison'), runtime = await read('guide-runtime');
  const shared = await read('guide-shared-regression'), display = await read('guide-work-display-regression');
  const final = await read('guide-final-state'), consoleState = await read('guide-final-ide-observation');
  assert.equal(comparison.frames.length, 9); assert.equal(comparison.sameContent, true);
  assert.equal(runtime.passed, true); assert.equal(runtime.steps.length, 14);
  assert.equal(shared.passed, true); assert.equal(shared.cases.length, 14);
  assert.equal(display.passed, true); assert.equal(display.steps.length, 12);
  assert.equal(final.originalSessionRestored, true); assert.equal(final.profileHomeContentRestored, true);
  const files = new Set(['guide-paired-comparison.json', 'guide-paired-restored-capture.json', 'guide-paired-migrated-capture.json', 'guide-baseline-provenance.json', 'guide-source-assets.json', 'guide-runtime.json', 'guide-runtime.log', 'guide-content-test.log', 'guide-final-logic.log', 'guide-backend-test.log', 'guide-backend-typecheck.log', 'guide-typecheck.log', 'guide-build.log', 'guide-package-check.log', 'guide-original-domain-check-failure.log', 'guide-original-retry.json', 'guide-testing-failures.json', 'guide-first-runtime-failure.json', 'guide-entry-precondition-failure.json', 'guide-project-switch.json', 'guide-root-readiness.json', 'guide-shared-regression.json', 'guide-shared-regression.log', 'guide-work-display-regression.json', 'guide-work-display-regression.log', 'guide-final-state.json', 'guide-final-ide-observation.json']);
  let imagesVerified = 0;
  for (const frame of comparison.frames) {
    for (const shot of [frame.source, frame.target]) {
      assert.equal(hash(await fs.readFile(shot.file)), shot.sha256); files.add(path.basename(shot.file)); imagesVerified++;
    }
    files.add(path.basename(frame.differenceImage));
  }
  for (const shot of runtime.screenshots) {
    assert.equal(hash(await fs.readFile(shot.file)), shot.sha256); files.add(path.basename(shot.file)); imagesVerified++;
  }
  for (const file of (await fs.readdir(directory)).filter(name => /^guide-paired-restored-failed-.*\.json$/.test(name))) files.add(file);
  await fs.mkdir(assets, {recursive: true});
  for (const file of files) await fs.copyFile(`${directory}/${file}`, `${assets}/${file}`);
  await fs.cp(`${directory}/guide-first-runtime-failure`, `${assets}/first-runtime-failure`, {recursive: true});
  const firstFailure = await read('guide-first-runtime-failure');
  for (const shot of firstFailure.screenshots) {
    assert.equal(hash(await fs.readFile(`${assets}/first-runtime-failure/${path.basename(shot.file)}`)), shot.sha256); imagesVerified++;
  }
  await fs.copyFile('evidence/taro-migration/verification.json', `${assets}/compiler-verification.json`);
  const passed = comparison.frames.filter(frame => frame.fixtureGatePassed).length;
  const staticPassed = comparison.frames.filter(frame => !frame.animatedContent && frame.fixtureGatePassed).length;
  const rows = comparison.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item => item.maxError))} CSS px</td><td>${frame.fixtureGatePassed ? frame.animatedContent ? '当前动态图帧达标' : '本机静态配对通过' : '未通过，动画帧未对齐'}</td></tr>`).join('');
  const pairs = comparison.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair">${[[frame.source.file, '恢复代码 · 显式本机QA'], [frame.target.file, '新版Taro · 本机Worker'], [frame.differenceImage, 'RGB差异 × 8']].map(([file, label]) => `<figure><a href="${link(file)}"><img src="${link(file)}" alt="${label}" loading="lazy"></a><figcaption>${label}</figcaption></figure>`).join('')}</div></section>`).join('');
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>新手引导与分类显示设置联调对照</title><style>
body{margin:0;background:#f3f4f6;color:#20242a;font:15px/1.75 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1180px;margin:30px auto;padding:32px;background:#fff}h1{font-size:28px}h2{font-size:21px;margin-top:32px}.status{padding:14px 18px;background:#fff1d6;border-left:4px solid #cb8700}table{width:100%;border-collapse:collapse}td,th{border:1px solid #d8dce2;padding:10px;text-align:left}th{background:#eef2f7}.pair{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}figure{margin:0}img{width:100%;height:auto;display:block;border:1px solid #ddd}figcaption{color:#57606a}a{color:#1761b0}@media(max-width:750px){main{margin:0;padding:16px}.pair{grid-template-columns:1fr}table{font-size:12px}}</style></head><body><main>
<h1>新手引导与分类显示设置联调对照</h1><p>2026-11-05 · Taro 4 + React 18 + NutUI · 仅微信小程序</p>
<div class="status">新增引导分包2页，当前46页。14项实际操作通过，9组配对中${passed}组达到像素和已测边界门槛，其中${staticPassed}组为固定静态状态。第二步GIF画面保留未通过，原版线上、多尺寸、作品分类编辑及整款小程序继续未验收。</div>
<h2>三类来源</h2><ul><li>原版线上。本轮再次读取用户已打开的图秀宿主，Computer Use返回timeoutReached，没有取得新实机截图，没有向原版提交写操作。原版作品管理、档期、消息分包仍缺少完整提取内容。</li><li>恢复代码。迁移来源为原始user-guide和classify-manage，以及horitical-item、evan-switch和constant，共17份文件记录并复核哈希。业务JS、WXML和WXSS保持提取内容，sg-image组件JSON改为测试目录绝对路径。分类四种组合用显式QA配置，正常工作台入口使用合成登录用户、完成度50及已看过首次提示的测试状态。原版的完成度权重和真实线上显隐条件未核验。</li><li>新版。工作台“仅需3步”接到四步引导，依次链接品牌信息、独立分类显示设置、作品展示，完成页可返回工作台或进入访客数据。分类样式和全部首项开关复用既有鉴权接口，保存到本机D1并影响访客作品页。分类新增、删除、排序的原始分包缺失，入口保留明确未接通提示。</li></ul>
<p><a href="assets/guide/guide-original-retry.json">原版读取结果</a> · <a href="assets/guide/guide-baseline-provenance.json">17份源码和QA适配</a> · <a href="assets/guide/guide-project-switch.json">项目根目录恢复</a></p>
<h2>完整引导与分类设置操作</h2><p>官方SDK从工作台真实入口进入，验证第一步进入品牌信息并返回，第二步进入分类设置。横向列表和左侧菜单分别保存，访客作品页实际出现对应菜单。显示和隐藏“全部”分别保存，访客分类首项核对一致。重进设置保留状态，作品分类编辑缺口有明确提示。</p>
<p>第三步进入已有作品展示设置并返回，步骤前后切换和完成页正常。完成页原生Swiper和指示点实际随播放变化，访客数据链接和“我知道了”返回工作台均通过。测试恢复原配置、主页其他字段、额度及登录会话。这里的分类设置只覆盖展示样式与全部开关，完整分类管理继续未完成。</p>
<p><a href="assets/guide/guide-runtime.json">14项实际操作和截图</a> · <a href="assets/guide/guide-final-state.json">最终状态和额度</a></p>
<h2>素材、后端与存储范围</h2><p>原版11个素材已逐个读取并记录SHA256，总计7152451字节，其中3个GIF合计6590004字节。55项后端测试通过，新增公开GET /v1/public/guide返回素材目录，分类写入沿用/v1/me/work-display鉴权与字段校验。前端现有生产域名检查保持启用。教程和分类示意图当前通过原版公开图片域名加载，自有COS/CDN迁移继续待办。没有冻结GIF或轮播。</p>
<p>新增3项素材与原文对应检查通过，和作品详情、历史作品展示合计26项逻辑回归通过。图片、视频用户媒体继续使用真实腾讯COS，本轮未新增COS上传。业务API和D1运行在本机，腾讯CDN尚待域名接通，本轮没有Cloudflare部署。</p>
<p><a href="assets/guide/guide-source-assets.json">11个素材字节及哈希</a> · <a href="assets/guide/guide-content-test.log">3项源码内容对应</a> · <a href="assets/guide/guide-final-logic.log">26项逻辑回归</a> · <a href="assets/guide/guide-backend-test.log">55项后端测试</a></p>
<h2>逐帧视觉测量</h2><p>固定50%原生显示、390 CSS px视口、390×844原始PNG，无二次缩放。仅裁顶部47 CSS px系统状态区，保留所有业务内容和底部。门槛保持SSIM≥0.99、任一RGB通道差大于12的像素≤1%、已测关键边界≤2 CSS px。9组涵盖四步引导、分类四种设置及从工作台正常进入后的稳定画面，全部已测边界误差为0。</p>
<p>第二步截图中，恢复代码左侧GIF已经显示作品，新版左侧GIF仍显示动画内的加载画面。两边使用相同原始GIF素材，差异符合不同动画帧表现，当前SSIM 0.966663、差异像素2.9405%，继续未通过。第三步GIF和完成页轮播的当前帧达到数值门槛，完整动画时序仍未验收。没有通过遮罩或停用动画消除差异。</p>
<table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大已测边界误差</th><th>状态</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="assets/guide/guide-paired-comparison.json">完整指标及边界</a></p>
<h2>失败与运行质量</h2><p>首轮实际操作完成8步后遇到SDK导航超时和空白工作台，配置恢复，返回工作台的自动化回调超时。后台编译恢复后，完整14步独立重跑通过。源码开关属于独立组件，初次页面级选择器未能定位，改按原始u-i标识读取内部节点后完成测量。</p>
<p>补正常入口时发现原版游客或无完成度不会显示引导条，官方SDK waitFor使用无限等待。确认前置条件不满足后终止自己的等待并恢复dist，改为有界等待，并显式准备恢复代码QA登录用户、完成度50及已看过首次提示。新版真实完成度和引导条显隐继续待核验。</p>
<p>项目根目录热切换还曾触发ReactiveCache组件配置未注册和SDK rawPath读取失败，最多观察52条错误、7条警告。保留失败后通过后台编译恢复。首次正常入口截图抓到上一页蓝色导航的过渡画面，增加稳定等待后另采step-1-entry配对并达标，过渡阶段继续未验收。</p>
<p>最后后台控制台仍为${consoleState.errors}条错误、${consoleState.warnings}条累计警告。两条错误显示Timeout，堆栈位于开发工具app.asar内部，根因尚未确认。没有通过清空日志获得无错误结论，运行质量保持未验收。</p>
<p><a href="assets/guide/guide-testing-failures.json">失败及恢复记录</a> · <a href="assets/guide/guide-first-runtime-failure.json">首轮8步失败</a> · <a href="assets/guide/first-runtime-failure/original.log">首轮日志</a> · <a href="assets/guide/guide-runtime-step-1.png">首轮正常入口过渡帧</a> · <a href="assets/guide/guide-final-ide-observation.json">最终控制台观察</a></p>
<h2>回归和未完成项</h2><p>14项分享主页、12项作品展示回归通过，配置和会话恢复。类型检查、Taro微信构建及官方编译通过。当前46页，主包${final.mainBytes}字节，引导分包${final.guideBytes}字节，各包低于2MiB。项目根为dist/，四个QA开关关闭，17份原始文件哈希未变。报告完成本地链接、图片哈希和凭据静态检查，浏览器版式未复核。</p>
<p>本模块继续缺少原版线上和真机、375及414 CSS px对照、第二步同帧截图与完整动画时序、真实完成度及引导显隐、第一次进入提示、素材自有COS/CDN迁移、加载与失败状态完整视觉对照。整款目标继续覆盖112条业务和10条插件路由，分类作品管理、访客访问控制、预约、消息、会员、支付和正式微信能力仍需逐项实现与验证。</p>
<p><a href="assets/guide/guide-shared-regression.json">分享主页14项</a> · <a href="assets/guide/guide-work-display-regression.json">作品展示12项</a> · <a href="assets/guide/compiler-verification.json">官方编译和包体</a></p>${pairs}</main></body></html>`;
  const report = `${reports}/新手引导与分类显示设置联调对照.html`;
  await fs.writeFile(report, html);
  let linksChecked = 0;
  for (const [, reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {await fs.access(path.join(reports, reference)); linksChecked++;}
  const sessions = await Promise.all(['profile-qa-session', 'account-original-session'].map(async name => JSON.parse(await fs.readFile(`backend/.tmp/${name}.json`))));
  const secrets = sessions.map(value => value?.token).filter(Boolean);
  const patterns = [/Bearer\s+[A-Za-z0-9_.-]{20,}/, /q-signature=/, /q-sign-algorithm=/, /ghp_[A-Za-z0-9]{20,}/, /AKID[A-Za-z0-9]{12,}/];
  const exported = await fs.readdir(assets, {recursive: true});
  for (const file of [report, ...exported.filter(name => /\.(json|log)$/.test(name)).map(name => `${assets}/${name}`)]) {
    const content = await fs.readFile(file, 'utf8');
    assert(secrets.every(secret => !content.includes(secret)), `凭据检查失败 ${path.basename(file)}`);
    assert(patterns.every(pattern => !pattern.test(content)), `凭据模式检查失败 ${path.basename(file)}`);
  }
  const checks = {checkedAt: new Date().toISOString(), report, linksChecked, imagesVerified, frames: 9, visualGatesPassed: passed, fixedStaticFramesPassed: staticPassed, animatedFramesFullyAccepted: false, maximumMeasuredBoundaryCssPx: 0, browserRendered: false, productionCompared: false, wholeFeatureAccepted: false, credentialScanPassed: true};
  await fs.writeFile(`${directory}/guide-report-check.json`, JSON.stringify(checks, null, 2) + '\n'); console.log(checks);
})().catch(error => {console.error(error.message); process.exitCode = 1;});
