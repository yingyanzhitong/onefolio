const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {compare} = require('./compare-template-matrix.cjs');

const reportDirectory = 'reports';
const reportFile = `${reportDirectory}/总进度与截图对比报告.html`;
const dataFile = `${reportDirectory}/总进度与截图对比数据.json`;
const assetDirectory = `${reportDirectory}/assets/total-parity`;
const checkFile = 'evidence/visual-reference/2026-11-05/total-parity-report-check.json';
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[character]));
const relative = file => path.posix.relative(reportDirectory, file);
const read = file => fs.readFile(file, 'utf8').then(JSON.parse);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = (date, name) => `evidence/visual-reference/${date}/${name}.json`;
const moduleReport = (date, name) => `reports/${date}/${name}.html`;

// Explicitly select the current evidence for each scope. Earlier failed trials remain in their module reports.
const catalog = [
  ['templatePicker', '主页模板选择', '2026-11-04', 'template-picker-comparison', '主页模板选择页对照', ['F014']],
  ['homeStatic', '首页九模板分批验证', '2026-11-05', 'home-static-verified-comparison', null, ['F007', 'F014', 'F027']],
  ['homeNineEmpty', '模板9空态·合成QA', '2026-11-05', 'home-nine-empty-comparison', null, ['F014']],
  ['homeNineCatalog', '模板9分类与套餐·合成QA', '2026-11-05', 'home-nine-catalog-comparison', null, ['F014']],
  ['template5Popup', '初见未上传二维码弹层', '2026-11-05', 'template5-popup-comparison', '首页静态模板与收藏分享对照', ['F033']],
  ['profile', '主页管理与分享入口', '2026-11-04', 'profile-paired-comparison', '主页管理与分享入口联调对照', ['F007', 'F011', 'F012']],
  ['navigation', '导航设置与作品集', '2026-11-04', 'navigation-paired-comparison', '导航设置与作品集联调对照', ['F015']],
  ['social', '社交资料与访客二维码', '2026-11-04', 'social-paired-comparison', '社交媒体与访客二维码联调对照', ['F033', 'F036']],
  ['covers', '主页封面管理', '2026-11-04', 'cover-paired-comparison', '主页封面管理联调对照', ['F013']],
  ['introduction', '品牌介绍与图文编辑', '2026-11-04', 'introduction-paired-comparison', '品牌介绍与图文编辑联调对照', ['F011', 'F032']],
  ['workDisplay', '作品展示设置', '2026-11-04', 'work-display-paired-comparison', '作品展示设置与访客效果对照', ['F020']],
  ['serviceManagement', '服务套餐管理', '2026-11-04', 'services-paired-comparison', '服务套餐管理与发布联调对照', ['F028', 'F029']],
  ['visitorPersonal', '访客个人中心与喜欢', '2026-11-04', 'visitor-paired-comparison', '访客个人中心与我的喜欢联调对照', ['F027']],
  ['serviceDetail', '套餐详情', '2026-11-04', 'service-detail-paired-comparison', '套餐专用详情与交互联调对照', ['F031']],
  ['homeVideo', '主页概览与视频管理', '2026-11-04', 'home-video-paired-comparison', '主页概览与主页视频联调对照', ['F013', 'F016']],
  ['account', '登录与账号资料', '2026-11-04', 'account-paired-comparison', '账号登录与基本资料联调对照', ['F001', 'F002', 'F003']],
  ['workDetail', '作品详情与图片排版', '2026-11-05', 'work-detail-paired-comparison', '作品专用详情与图片排版联调对照', ['F026']],
  ['guide', '新手引导与分类显示', '2026-11-05', 'guide-paired-comparison', '新手引导与分类显示设置联调对照', ['F009', 'F018']],
  ['collaboration', '多人管理与账号共用', '2026-11-05', 'collaboration-paired-comparison', '多人管理与账号共用分支联调对照', ['F050']],
  ['examples', '用户案例目录与主页入口', '2026-11-05', 'examples-paired-comparison', '用户案例目录与主页入口联调对照', ['F014']],
  ['officialAccount', '关联公众号与兼容路径', '2026-11-05', 'official-paired-comparison', '关联公众号与分享路径联调对照', ['F049']],
  ['watermark', '作品水印与COS效果', '2026-11-05', 'watermark-paired-comparison', '作品水印设置与真实COS效果对照', ['F053']],
  ['photoCalendar', '摄影日历与海报', '2026-11-05', 'calendar-paired-comparison', '摄影日历与原生海报导出对照', ['F051']],
  ['onboarding', '首次介绍轮播', '2026-11-05', 'onboarding-paired-comparison', '首次介绍轮播与正常启动流程对照', ['F009']],
  ['workList', '作品列表与独立分享页', '2026-11-05', 'work-list-paired-comparison', '作品列表与独立分享页对照', ['F021', 'F022', 'F023', 'F024']],
  ['workTheme', '作品页十模板主题', '2026-11-05', 'work-theme-paired-comparison', '作品页十模板主题对照', ['F021', 'F024']],
  ['search', '作品搜索', '2026-11-04', 'search-comparison', null, ['F025']],
];

function geometryChecks(groups) {
  return groups.flatMap(group => Array.isArray(group.items) ? geometryChecks(group.items) : [group]);
}

function frameFailures(frame, comparison, measured) {
  const failures = [];
  if (!measured.visualThresholdsMet) failures.push('像素门槛未通过');
  if (frame.sameStateVerified === false) failures.push('同状态条件未满足');
  if (frame.sameAnimationFrameVerified === false) failures.push('动画同帧未验证');
  if (frame.arrowPoseVerified === false) failures.push('箭头位置未对齐');
  const geometry = geometryChecks(frame.geometry || comparison.geometry || []);
  if (geometry.some(item => item.passed === false || item.withinTwoCSSPixels === false || item.maxError > 2 || item.error > 2)) failures.push('布局边界门槛未通过');
  if (frame.scrollError > 2 || frame.bottomExtentError > 2) failures.push('滚动位置或长页高度门槛未通过');
  const gates = ['localVisualGatePassed', 'fixtureGatePassed', 'fixtureVisualGatePassed', 'fixtureFrameGatePassed', 'gatePassed'];
  if (gates.some(key => frame[key] === false) && !failures.length) failures.push('原始状态验收未通过');
  return failures;
}

function images(frame) {
  return `<div class="images">${[['还原代码基准', frame.source.file], ['Taro 新版', frame.target.file], ['完整业务区域差异 ×8', frame.differenceImage]].map(([label, file]) => `<figure><figcaption>${label}</figcaption><a href="${relative(file)}"><img src="${relative(file)}" alt="${escape(frame.name + ' ' + label)}" loading="lazy"></a></figure>`).join('')}</div>`;
}

(async () => {
  await fs.mkdir(assetDirectory, {recursive: true});
  const ledger = await read('docs/feature-parity-ledger.json');
  const acceptance = await read('docs/replica-acceptance.json');
  const app = await read('dist/app.json');
  const mainFlow = await read('evidence/visual-reference/2026-11-05/main-flow-runtime.json');
  const screenshotCache = new Map();
  const pixelCache = new Map();
  let recordedHashesChecked = 0;
  async function verifyImage(record) {
    const file = typeof record === 'string' ? record : record.file;
    assert(file && !file.startsWith('backend/'), '截图必须来自公开证据目录');
    if (!screenshotCache.has(file)) screenshotCache.set(file, hash(await fs.readFile(file)));
    const sha256 = screenshotCache.get(file);
    if (record.sha256) {
      assert.equal(sha256, record.sha256, `截图与采集哈希不符 ${file}`);
      recordedHashesChecked++;
    }
    return {file, sha256, captureHashVerified: Boolean(record.sha256)};
  }
  const modules = [];
  for (const [id, title, date, comparisonName, reportName, featureIds] of catalog) {
    const comparisonFile = evidence(date, comparisonName);
    const comparison = await read(comparisonFile);
    const sourceFrames = comparison.frames || [{...comparison, name: 'wechat-code-empty'}];
    let capture;
    const captureRecords = new Map();
    if (id === 'search') capture = await read(evidence(date, 'search-capture'));
    if (id === 'templatePicker') {
      for (const kind of ['restored', 'migrated']) {
        const recorded = await read(evidence(date, `template-picker-${kind}-capture`));
        for (const image of recorded.screenshots) captureRecords.set(image.file, image);
      }
    }
    const frames = [];
    for (const [index, frame] of sourceFrames.entries()) {
      const source = await verifyImage(captureRecords.get(frame.source) || frame.source || capture?.captures.find(item => item.kind === 'restored').screenshots[index]);
      const target = await verifyImage(captureRecords.get(frame.target) || frame.target || capture?.captures.find(item => item.kind === 'migrated').screenshots[index]);
      const pairKey = source.sha256 + ':' + target.sha256;
      if (!pixelCache.has(pairKey)) {
        const differenceImage = `${assetDirectory}/difference-${hash(pairKey).slice(0, 24)}.png`;
        pixelCache.set(pairKey, await compare(source.file, target.file, differenceImage));
      }
      const measured = pixelCache.get(pairKey);
      // Re-measure the complete business region and retain any previously failed state preconditions.
      const failures = frameFailures(frame, comparison, measured);
      const geometry = geometryChecks(frame.geometry || comparison.geometry || []);
      const errors = geometry.flatMap(item => [item.maxError, item.error]).filter(Number.isFinite);
      frames.push({
        name: frame.name, source, target, pairKey, ...measured,
        evidenceDate: date, captureCheckedAt: comparison.checkedAt || null,
        comparison: comparisonFile,
        recordedSsim: frame.ssim ?? null,
        recordedChangedRatio: frame.changedRatio ?? null,
        originalGeometry: frame.geometry || comparison.geometry || [],
        maximumMeasuredBoundaryCssPx: errors.length ? Math.max(...errors) : null,
        sameStateVerified: frame.sameStateVerified ?? null,
        sameAnimationFrameVerified: frame.sameAnimationFrameVerified ?? null,
        nativeChoiceMocked: frame.nativeChoiceMocked ?? null,
        localGatePassed: failures.length === 0, failures,
      });
    }
    const progress = acceptance.progress[id] || {};
    const scenarioName = {homeNineEmpty: 'home-nine-empty', homeNineCatalog: 'home-nine-catalog'}[id];
    const scenario = scenarioName ? await read(evidence(date, `${scenarioName}-scenario`)) : null;
    if (scenario) assert(scenario.passed && scenario.visualGatePassed && scenario.restoredFiles.every(file => file.restored));
    modules.push({id, title, featureIds, date, comparison: comparisonFile,
      report: reportName ? moduleReport(id === 'account' ? '2026-11-05' : date, reportName) : null,
      sourceType: 'independent-restored-code-local-fixture-or-public-response-snapshot',
      dataOrigin: scenario?.dataOrigin || '各模块已声明的公开响应快照或本机QA数据',
      syntheticScenario: Boolean(scenario),
      originalOnlineCompared: comparison.productionCompared === true || comparison.originalNativeCompared === true,
      dataContract: comparison.inputContract?.allMatched ?? comparison.sameContent ?? null,
      remaining: progress.gaps || progress.remaining || [], frames,
    });
    console.log(title, frames.filter(frame => frame.localGatePassed).length + '/' + frames.length);
  }
  const frames = modules.flatMap(module => module.frames);
  const originalFlowImages = await Promise.all(['workbench', 'member-basic'].map(name => verifyImage(`evidence/visual-reference/2026-11-05/main-flow-original/${name}.png`)));
  const targetFlowImages = await Promise.all(mainFlow.screenshots.map(verifyImage));
  const uniquePairs = [...new Set(frames.map(frame => frame.pairKey))].map(key => {
    const cases = frames.filter(frame => frame.pairKey === key);
    return {pairKey: key, localGatePassed: cases.every(frame => frame.localGatePassed), cases: cases.map(frame => ({name: frame.name, comparison: frame.comparison}))};
  });
  const features = ledger.features;
  const businessRoutes = ledger.routes.filter(route => !route.original.includes('plugin'));
  const summary = {
    checkedAt: new Date().toISOString(), report: reportFile, data: dataFile,
    featureTotal: features.length,
    featureAccepted: features.filter(feature => feature.accepted === true).length,
    featurePartial: features.filter(feature => feature.status.startsWith('partial')).length,
    featurePending: features.filter(feature => feature.status === 'pending').length,
    businessRouteTotal: businessRoutes.length,
    businessSourceImplemented: businessRoutes.filter(route => route.sourceImplementation.startsWith('有实现')).length,
    businessSourceMissing: businessRoutes.filter(route => route.sourceImplementation === '还原占位').length,
    businessRouteMapped: businessRoutes.filter(route => route.target).length,
    pluginRouteTotal: ledger.routes.length - businessRoutes.length,
    compiledTargetPages: app.pages.length + (app.subPackages || []).reduce((sum, group) => sum + group.pages.length, 0),
    screenshotModules: modules.length,
    pairedStates: frames.length,
    localGatePassedStates: frames.filter(frame => frame.localGatePassed).length,
    failedStates: frames.filter(frame => !frame.localGatePassed).map(frame => ({name: frame.name, comparison: frame.comparison, failures: frame.failures})),
    uniqueImagePairs: uniquePairs.length,
    localGatePassedUniquePairs: uniquePairs.filter(pair => pair.localGatePassed).length,
    onlineComparedModules: modules.filter(module => module.originalOnlineCompared).length,
    originalImageFilesReferenced: screenshotCache.size,
    recordedScreenshotHashesChecked: recordedHashesChecked,
    actualPixelMetricsRecomputed: pixelCache.size,
    wholeAppAccepted: false, browserRendered: false,
    mainFlowAuditCompleted: mainFlow.auditCompleted,
    mainFlowComplete: false,
    mainFlowPassedChecks: mainFlow.steps.filter(step => step.status === 'passed').length,
    mainFlowBlockedChecks: mainFlow.steps.filter(step => step.status === 'blocked').map(step => step.name),
    originalOnlineSingleFrames: originalFlowImages.length,
    targetWorkflowSingleFrames: targetFlowImages.length,
    reportingPolicy: '每轮同时报告整款功能进度、截图对照累计结果及本轮变化，更新同一份总报告；局部通过不改写为整体验收。',
  };
  assert.equal(summary.featureAccepted + summary.featurePartial + summary.featurePending, summary.featureTotal);
  const emptyScenario = await read(evidence('2026-11-05', 'home-nine-empty-scenario'));
  assert(emptyScenario.passed && emptyScenario.restoredFiles.every(file => file.restored), '空态测试未完成或数据尚未恢复');
  const featureRows = features.map(feature => `<tr><td>${feature.id}</td><td>${escape(feature.module)}</td><td>${escape(feature.name)}</td><td>${feature.accepted ? '已验收' : feature.status === 'pending' ? '待实现' : '部分实现与验证'}</td><td>${feature.accepted ? '通过' : '待完整验收'}</td></tr>`).join('');
  const routeRows = businessRoutes.map(route => `<tr><td>${escape(route.original)}</td><td>${escape(route.target || '待迁移')}</td><td>${escape(route.sourceImplementation)}</td><td>待完整验收</td></tr>`).join('');
  const moduleRows = modules.map(module => `<tr><td><a href="#${module.id}">${module.title}</a></td><td>${module.frames.filter(frame => frame.localGatePassed).length}/${module.frames.length}</td><td>${module.date}</td><td>还原代码本机基准</td><td>待线上完整验收</td></tr>`).join('');
  const moduleSections = modules.map(module => `<details class="module" id="${module.id}"><summary>${module.title} · 本机状态通过 ${module.frames.filter(frame => frame.localGatePassed).length}/${module.frames.length}</summary>
    <p>对应功能 ${module.featureIds.join('、')} · 截图证据日期 ${module.date} · <a href="${relative(module.comparison)}">原始对照数据</a>${module.report ? ` · <a href="${relative(module.report)}">模块报告</a>` : ''}</p>
    <p>基准来自独立运行的反编译还原代码。${module.syntheticScenario ? `本组使用合成QA场景，来源标记为${escape(module.dataOrigin)}，临时数据已恢复。` : '公开案例响应或显式QA数据的适配范围见模块证据。'}原版线上、完整交互与多尺寸仍待补齐。</p>
    ${module.remaining.length ? `<p>已登记的剩余工作包括 ${escape(module.remaining.join('、'))}。</p>` : ''}
    ${module.frames.map(frame => `<details class="frame ${frame.localGatePassed ? 'passed' : 'failed'}"><summary>${escape(frame.name)} · ${frame.localGatePassed ? '本机门槛通过' : '待修正或补证'} · SSIM ${frame.ssim.toFixed(6)} · 差异 ${(100 * frame.changedRatio).toFixed(3)}%</summary>
      <p>本轮由原始PNG重新计算。业务区域从顶部47 CSS px后延伸至底部，原始尺寸保持完整。</p>
      ${frame.failures.length ? `<p class="failure">${escape(frame.failures.join('，'))}。</p>` : ''}
      <p>已记录边界最大误差 ${frame.maximumMeasuredBoundaryCssPx ?? '未提供'} CSS px。原始布局明细保存在对照数据中。</p>
      ${images(frame)}<p class="hash">基准 SHA-256 ${frame.source.sha256}<br>新版 SHA-256 ${frame.target.sha256}</p>
    </details>`).join('')}</details>`).join('');
  const failedRows = frames.filter(frame => !frame.localGatePassed).map(frame => `<tr><td>${escape(frame.name)}</td><td>${frame.ssim.toFixed(6)}</td><td>${(100 * frame.changedRatio).toFixed(3)}%</td><td>${escape(frame.failures.join('，'))}</td></tr>`).join('');
  const flowNames = {'membership-purchase': '套餐购买', 'home-name-save': '主页名称设置并保存', 'template-select-save': '模板选择并保存', 'navigation-enable-service-menu': '启用套餐导航', 'work-image-publication': '上传图片并发布作品', 'cover-image-picker': '原生选图', 'cover-image-upload-save': '主页封面图片上传保存', 'workbench-share-callback': '工作台分享回调', 'guest-open-generated-share': '访客打开生成的分享路径', 'guest-browse-works': '访客浏览作品', 'guest-work-detail': '访客打开作品详情', 'guest-browse-services': '访客浏览套餐', 'guest-browse-about': '访客浏览关于', 'guest-category-keeps-share-context': '分类入口保留分享身份'};
  const flowRows = mainFlow.steps.map(step => `<tr><td>${flowNames[step.name] || escape(step.name)}</td><td>${step.status === 'passed' ? '本机检查通过' : step.status === 'blocked' ? '流程阻断' : '进行中'}</td><td>${escape(step.reason || (step.emptyState ? '本次验证空态' : ''))}</td><td>${step.screenshot ? `<a href="${relative(step.screenshot.file)}">操作截图</a>` : ''}</td></tr>`).join('');
  const originalFlowGallery = originalFlowImages.map((picture, index) => `<figure><figcaption>原版线上${index === 0 ? '工作台' : '会员中心'} · 单侧取证</figcaption><a href="${relative(picture.file)}"><img src="${relative(picture.file)}" alt="原版线上界面" loading="lazy"></a></figure>`).join('');
  const targetFlowGallery = mainFlow.screenshots.map(picture => `<details class="frame"><summary>新版主流程 · ${escape(picture.name)}</summary><a href="${relative(picture.file)}"><img style="max-width:390px" src="${relative(picture.file)}" alt="${escape(picture.name)}" loading="lazy"></a></details>`).join('');
  const activeTask = acceptance.workItems.find(task => task.status === 'in_progress');
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>图秀复刻总进度与截图对比报告</title>
  <style>body{font:16px/1.7 system-ui,sans-serif;background:#f3f5f7;color:#20252e;max-width:1440px;margin:auto;padding:24px}h1{font-size:30px}h2{font-size:23px}a{color:#205cb0}section,.module{padding:22px;margin:18px 0;background:white;border:1px solid #d9dfe8;border-radius:10px}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}.card{padding:16px;background:#eef3f9;border-radius:8px}.card b{font-size:26px;display:block}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;border-bottom:1px solid #e0e4eb;padding:10px;overflow-wrap:anywhere}summary{font-weight:650;cursor:pointer}.frame{padding:14px;margin:16px 0;border-left:4px solid #7792ab;background:#f8f9fb}.failed{border-left-color:#b84f35}.failure{color:#a83825}.images{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}figure{margin:8px 0}figcaption{font-weight:600;margin-bottom:8px}img{display:block;width:100%;height:auto}.hash{font-size:11px;overflow-wrap:anywhere;color:#596373}.scroll{overflow:auto}.notice{border-left:5px solid #b47b26}.index{columns:3;column-gap:22px}.index a{display:block;padding:4px 0}.table-wrap{max-height:600px;overflow:auto}progress{width:100%;height:16px}@media(max-width:850px){.cards{grid-template-columns:repeat(2,1fr)}.index{columns:2}}@media(max-width:600px){body{padding:10px}.images{grid-template-columns:1fr}.index{columns:1}section,.module{padding:14px}}</style></head><body>
  <h1>图秀复刻总进度与截图对比报告</h1><p>更新于 ${escape(new Date(summary.checkedAt).toLocaleString('zh-CN', {timeZone: 'Asia/Shanghai', hour12: false}))} · Taro 4 / React 18 / 微信小程序</p>
  <section class="notice"><p><strong>整款一比一复刻仍在进行。</strong>53项功能中，${summary.featurePartial}项处于部分实现与验证，${summary.featurePending}项待实现，${summary.featureAccepted}项完成整项验收。</p><p>本报告每轮累计更新。功能是否齐全、截图是否达标、原版线上是否已对照分别统计。</p></section>
  <section><h2>总进度</h2><div class="cards"><div class="card"><b>${summary.featureAccepted}/${summary.featureTotal}</b>功能完整验收</div><div class="card"><b>${summary.featurePartial}/${summary.featureTotal}</b>已部分实现与验证</div><div class="card"><b>${summary.featurePending}</b>待实现功能项</div><div class="card"><b>${summary.compiledTargetPages}</b>当前编译页面</div></div>
  <p>业务路由共${summary.businessRouteTotal}条，其中${summary.businessSourceImplemented}条取得真实实现，${summary.businessSourceMissing}条仍为还原占位。台账登记${summary.businessRouteMapped}条迁移映射。另有${summary.pluginRouteTotal}条插件能力路由。路由映射和编译页数采用各自口径，存在兼容入口与合并页面。</p>
  <p>截图累计${summary.pairedStates}个状态，${summary.localGatePassedStates}个状态通过当前本机门槛。按基准与新版SHA-256组合去重，共${summary.uniqueImagePairs}组图像证据，其中${summary.localGatePassedUniquePairs}组通过。原版线上同内容完整对照仍待完成。</p>
  <p>当前Todo为${escape(activeTask?.id)} ${escape(activeTask?.task)}。用户指定的购买、主页设置、模板、上传、分享和访客浏览主流程优先推进，其余任务保留在总目标中。</p></section>
  <section><h2>本轮变化</h2><ul><li>工作台页面启用微信分享生命周期，分享回调补齐访客标记和封面。分类及探索更多入口保留当前分享身份和预览模板。</li><li>原版会员中心访问后新增会员分包，补提取10条真实业务路由。基础版20G和249元/年已通过原版截图确认，购买业务尚待迁移。<a href="${relative(evidence('2026-11-05', 'main-flow-source-recovery'))}">源码恢复记录</a></li><li>模板9过滤无封面分类，空作品隐藏“探索更多”，首页套餐最多展示4个，恢复图片处理参数及空封面回退图。两组QA场景新增6个配对状态，临时数据已恢复。</li><li>九套首页共27个状态分批验证。模板5底部浮动入口状态差异已保留失败记录，滚动阈值恢复原版逻辑，并对模板5重新采集3组基准与新版。其他24组沿用本轮较早阶段的截图，全模块最新构建回归仍待进行。</li><li>项目加载、根切换、测试选择器和原生脚本等待问题均保留失败证据。总报告当前引用${screenshotCache.size}张原始截图，配对与单侧取证分别统计。</li></ul></section>
  <section class="notice" id="main-flow"><h2>优先主流程核对</h2><p>购买 → 主页设置 → 模板选择 → 上传图片及作品发布 → 分享个人主页 → 访客打开与浏览。</p><p><b>整条主流程尚未贯通。</b>本轮使用预置高级版QA账号验证已有页面。该账号的会员权益由既有测试数据提供，本轮尚未完成购买。正式微信支付、正式发送分享卡片与图片作品发布仍待完成。</p><div class="scroll"><table><thead><tr><th>步骤</th><th>结果</th><th>说明</th><th>证据</th></tr></thead><tbody>${flowRows}</tbody></table></div><p>当前本机检查通过${summary.mainFlowPassedChecks}项，购买和创建作品入口仍造成流程阻断。${mainFlow.auditCompleted ? '已完成本轮分段核对。' : '本轮分段核对仍未完成。'}${mainFlow.failure ? `末次测试失败原因为${escape(mainFlow.failure)}。` : ''}</p><p>主页封面上传与作品发布分别统计。套餐浏览若记录为空态，只证明该场景。测试结束后的QA配置与原会话恢复结果见<a href="${relative(evidence('2026-11-05', 'main-flow-runtime'))}">主流程原始运行记录</a>。</p>
  <h3>原版线上单侧取证</h3><p>以下2张原图来自微信中的图秀主页。它们与本机QA账号采用不同数据和窗口尺寸，尚未形成同内容像素验收配对。</p><div class="images">${originalFlowGallery}</div><h3>新版正常入口操作截图</h3>${targetFlowGallery}</section>
  <section><h2>模板选择页配对示例</h2><p>还原代码基准与Taro新版，采集于2026-11-04。其余状态与全部模块的原始截图可在下方逐项展开。</p>${images(modules[0].frames[0])}</section>
  <section><h2>当前未通过的截图状态</h2><div class="scroll"><table><thead><tr><th>状态</th><th>SSIM</th><th>差异像素</th><th>待处理原因</th></tr></thead><tbody>${failedRows}</tbody></table></div><p>密码输入框两个状态的像素值达到门槛，但同状态条件未满足。新手引导第二步的动画画面差异超出门槛。</p></section>
  <section><h2>对照方法与证据来源</h2><p>配对部分来自官方微信开发者工具中的还原代码与Taro新版，保留各模块声明的接口适配或合成QA数据。本轮另新增2张原版线上单侧截图，独立展示于主流程章节。</p><p>本机配对截图采用相同内容、相同窗口及对应状态。SSIM要求≥0.99，任一RGB通道差值大于12的像素占比要求≤1%，关键布局边界误差要求≤2 CSS px。仅去掉顶部47 CSS px系统区，底部业务内容完整保留。差异图将通道差值放大8倍。</p><p>动态首页按已记录的轮播状态与原始PNG中的箭头位置配对。其动画时序、视频完整播放及真实分享行为单独保留待验收。</p><p>本报告完成静态链接、图像哈希和重新测量校验。报告浏览器渲染尚未核验。</p></section>
  <section><h2>全部模块截图对照</h2><p>点击模块名称后，可逐项展开基准、新版及差异图。点击原图可查看完整尺寸。</p><div class="scroll"><table><thead><tr><th>范围</th><th>本机状态通过</th><th>证据日期</th><th>来源</th><th>整体验收</th></tr></thead><tbody>${moduleRows}</tbody></table></div></section>
  ${moduleSections}
  <section><h2>53项功能总台账</h2><div class="table-wrap"><table><thead><tr><th>编号</th><th>模块</th><th>功能</th><th>当前进度</th><th>整项验收</th></tr></thead><tbody>${featureRows}</tbody></table></div></section>
  <section><h2>112条业务路由迁移台账</h2><div class="table-wrap"><table><thead><tr><th>原版路由</th><th>新版路由</th><th>提取状态</th><th>整项验收</th></tr></thead><tbody>${routeRows}</tbody></table></div><p>完整插件与其他引用见<a href="${relative('docs/feature-parity-ledger.json')}">功能和路由原始台账</a>。</p></section>
  <section><h2>尚待完成的重点</h2><ul><li>优先补齐购买与创建作品，贯通主页设置、模板、上传和分享浏览主流程。正式微信支付及真实分享单独核验。</li><li>模板6真实视频与轮播时序、模板9完整交互，以及其他模板的异常数据与权限组合。</li><li>作品管理的编辑删除排序、分类全流程、预约、消息、会员容量及外部能力。</li><li>${summary.businessSourceMissing}条缺源码业务路由、叶净意VISION分享短链参数、原版工作台真实上传和同内容线上对照。</li><li>真机、375/390/414多尺寸、原生预览保存、全部运行异常与警告。</li><li>腾讯COS已有真实联调证据，CDN仍等待自有域名，Cloudflare业务API当前使用本地联调环境。</li></ul><p>历史局部裁剪对照及修正前截图保留在原模块报告，未加入此处的统一完整业务区域计数。关于页的历史报告见<a href="${relative('reports/2026-11-03/关于页_还原代码与新版对照.html')}">历史局部截图对照</a>。</p></section>
  <section><h2>验收数据</h2><p><a href="${relative(dataFile)}">总进度与全部截图索引JSON</a> · <a href="${relative(checkFile)}">本轮总报告校验记录</a> · <a href="${relative('docs/replica-acceptance.json')}">目标与验收标准</a></p></section></body></html>`;
  await fs.writeFile(reportFile, html);
  await fs.writeFile(dataFile, JSON.stringify({summary, modules, uniquePairs, mainFlow: {...mainFlow, originalOnlineImages: originalFlowImages, targetWorkflowImages: targetFlowImages}}, null, 2) + '\n');
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(match => match[1]).filter(ref => !ref.startsWith('#'));
  for (const ref of new Set(refs)) {
    if (path.resolve(reportDirectory, ref) !== path.resolve(checkFile)) await fs.access(path.resolve(reportDirectory, ref));
  }
  assert(!/(?:AKID[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]+|q-signature=|SecretKey["']?\s*[:=]\s*["'][^"']+)/i.test(html + JSON.stringify({summary, modules})), '报告中出现凭据特征');
  const check = {checkedAt: new Date().toISOString(), ...summary, reportSha256: hash(html), dataSha256: hash(await fs.readFile(dataFile)), localReferencesChecked: new Set(refs).size, missingReferences: [], credentialScanPassed: true, evidenceReused: true};
  await fs.writeFile(checkFile, JSON.stringify(check, null, 2) + '\n');
  await fs.access(checkFile);
  acceptance.reportingRequirements = {everyTurn: true, totalProgressRequired: true, cumulativeScreenshotReportRequired: true, report: reportFile, data: dataFile, policy: summary.reportingPolicy};
  acceptance.totalProgress = summary;
  acceptance.updatedAt = summary.checkedAt;
  await fs.writeFile('docs/replica-acceptance.json', JSON.stringify(acceptance, null, 2) + '\n');
  console.log(JSON.stringify(summary, null, 2));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
