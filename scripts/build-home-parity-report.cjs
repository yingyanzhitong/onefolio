const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

const directory = 'evidence/visual-reference/2026-11-05';
const reportDirectory = 'reports/2026-11-05';
const report = `${reportDirectory}/首页静态模板与收藏分享对照.html`;
const escape = value => String(value).replace(/[&<>"']/g, character => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[character]));
const link = file => path.posix.relative(reportDirectory, file);
const read = name => fs.readFile(`${directory}/${name}`, 'utf8').then(JSON.parse);

function pictures(name, source, target, difference) {
  const images = [['还原代码基准', source], ['Taro 新版', target], ['像素差异 ×8', difference]];
  return `<div class="pair">${images.map(([title, file]) => `
    <figure><figcaption>${title}</figcaption>
      <a href="${link(file)}"><img loading="lazy" src="${link(file)}" alt="${escape(name + ' ' + title)}"></a>
    </figure>`).join('')}</div>`;
}

(async () => {
  const comparison = await read('home-current-comparison.json');
  const popup = await read('template5-popup-comparison.json');
  const interactions = await read('template5-interactions.json');
  const favorite = await read('home-favorite-runtime.json');
  const metadata = await read('home-share-metadata-comparison.json');
  const integrity = await read('home-baseline-integrity.json');
  const final = await read('home-current-final-state.json');
  const ide = await read('template5-final-ide-state.json');
  assert.equal(comparison.frames.length, 24);
  assert.equal(interactions.checks.length, 5);
  const passed = comparison.frames.filter(frame => frame.localVisualGatePassed).length;
  const gesturePassed = interactions.horizontalGesture.scrollObserved;
  const templates = {1: '拾梦', 2: '星图', 3: '远山', 4: '牧野', 5: '初见', 7: '云浮', 8: '摇曳', 10: '迷失'};
  const positions = {top: '顶部', middle: '中部', bottom: '底部'};
  const label = name => {
    const [, template, position] = name.split('-');
    return `${templates[template]} · ${positions[position]}`;
  };
  const rows = comparison.frames.map(frame => {
    const maxBoundary = Math.max(0, ...frame.geometry.flatMap(group => group.items.map(item => item.maxError ?? Infinity)));
    const arrowError = Math.max(0, ...(frame.arrowPoseComparison?.comparisons || []).map(item => item.maxError));
    return `<tr><td><a href="#${frame.name}">${label(frame.name)}</a></td>
      <td>${frame.ssim.toFixed(6)}</td><td>${(100 * frame.changedRatio).toFixed(3)}%</td>
      <td>${maxBoundary.toFixed(3)}</td><td>${frame.bottomExtentError.toFixed(3)}</td>
      <td>${arrowError}</td><td>${frame.localVisualGatePassed ? '通过' : '待修正'}</td></tr>`;
  }).join('');
  const frames = comparison.frames.map(frame => `<details id="${frame.name}">
    <summary>${label(frame.name)} · ${frame.localVisualGatePassed ? '本机配对通过' : '待修正'}</summary>
    ${pictures(frame.name, frame.source.file, frame.target.file, frame.differenceImage)}
    <pre>${escape(JSON.stringify({arrow: frame.arrowPoseComparison, failedGeometry: frame.geometry.filter(group => !group.passed)}, null, 2))}</pre>
  </details>`).join('');
  const interactionNames = {
    'wechat-code-popup': '未上传二维码时打开弹层',
    'wechat-code-popup-close': '关闭二维码弹层',
    'category-more-to-work-list': '按分类进入作品列表',
    'work-card-to-detail': '点击作品卡片打开详情',
    'reach-bottom-load-next-categories': '触底后从3个分类加载至5个分类',
  };
  const interactionRows = interactions.checks.map(check => `<tr>
    <td>${interactionNames[check.name]}</td><td>${check.passed ? '通过' : '待修正'}</td>
    <td>${check.screenshot ? `<a href="${link(check.screenshot.file)}">原始截图</a>` : 'UI节点检查'}</td>
  </tr>`).join('');
  const artifacts = [
    'home-current-comparison.json', 'home-current-restored-capture.json', 'home-current-migrated-capture.json',
    'home-current-input-contract.json', 'home-baseline-provenance.json', 'home-baseline-integrity.json',
    'template5-layout-diagnosis.json', 'template5-layout-before-fix-restored.json', 'template5-layout-before-fix-migrated.json',
    'template5-layout-migrated.json', 'template5-layout-after-fix-comparison.json', 'template5-popup-comparison.json', 'template5-interactions.json',
    'template5-placeholder-integrity.json', 'template5-left-frame-restored-capture.json', 'template5-code-provenance.json',
    'home-favorite-runtime.json', 'home-share-metadata-comparison.json', 'home-favorite-source-test.log',
    'home-current-final-state.json', 'template5-final-ide-state.json', 'template5-failures.json',
    'home-current-native-read-attempt.json', 'home-current-cache-recheck.json', 'home-share-cover-public-response.json',
  ];
  const html = `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>首页八模板与初见功能对照</title>
<style>
body{font:16px/1.7 system-ui,sans-serif;color:#21242a;background:#f5f6f8;margin:auto;max-width:1320px;padding:28px}
h1{font-size:28px}section,details{background:white;border:1px solid #ddd;border-radius:10px;padding:20px;margin:18px 0}
table{border-collapse:collapse;width:100%}td,th{text-align:left;border-bottom:1px solid #ddd;padding:9px}
.pair{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}figure{margin:10px 0}img{width:100%;height:auto}
summary{cursor:pointer;font-weight:600}pre{overflow:auto;white-space:pre-wrap;font-size:12px}a{color:#225caa}
.notice{border-left:5px solid #bd7c00}@media(max-width:700px){body{padding:12px}.pair{grid-template-columns:1fr}}
</style>
<h1>首页八模板与初见功能对照</h1>
<p>2026-11-05 · Taro 4.2.1 / React 18 / 微信小程序</p>
<section class="notice">
  <p><b>首页 ${passed}/24 组通过，二维码空态 ${popup.localVisualGatePassed ? '1/1' : '0/1'} 组通过。</b>
  初见 ${interactions.checks.filter(check => check.passed).length}/5 项入口检查通过，横向拖动${gesturePassed ? '已验证' : '待验证'}。</p>
  <p>基准由独立运行的反编译还原代码生成。原版微信窗口读取异常，线上对照仍待补齐。
  整款验收继续覆盖模板6视频、模板9动图、真机、多尺寸及其他功能。</p>
</section>
<section>
  <h2>本轮修正</h2>
  <p>初见的横向作品容器恢复为原版 View 滚动布局。原版高224.5px，之前 ScrollView 高225px，
  每个分类多出0.5px，五个分类累计2.5px。修正后容器高度、底部联系区位置及最大滚动距离均与基准一致。</p>
  <p>未上传二维码时，弹层显示“暂未上传二维码”和原始占位图。占位图与原站文件的SHA-256一致。
  此状态与基准配对的SSIM为${popup.ssim.toFixed(6)}，差异像素为${(100 * popup.changedRatio).toFixed(3)}%，五处边界误差均为0。</p>
  <p>分享与收藏按当前保存的主页模板打开。收藏使用首张轮播原图作为封面，并携带访客身份。
  ${metadata.cases.length}项元数据对照、${favorite.observations.length}项重新打开检查通过。
  正式微信发送与收藏同步仍待验证。</p>
</section>
<section>
  <h2>初见实际操作</h2>
  <table><thead><tr><th>操作</th><th>结果</th><th>证据</th></tr></thead><tbody>
  <tr><td>横向拖动作品条</td><td>${gesturePassed ? '通过' : '待验证'}</td><td>
  首项左边界由${interactions.horizontalGesture.before[1].left}px移至${interactions.horizontalGesture.after[1].left}px，
  <a href="${link(interactions.horizontalGesture.screenshot.file)}">原始截图</a></td></tr>
  ${interactionRows}</tbody></table>
  <p>本轮使用本机公开案例，按访客入口测试，结束后恢复原商家会话。作品详情实际显示图片、名称和分类。
  二维码已上传、微信号为空、原版在线操作及其他权限组合仍待覆盖。</p>
</section>
<section>
  <h2>基准与测量</h2>
  <p>独立基准包含${integrity.immutableFiles}个提取文件和${integrity.declaredAdapters}项登记适配。
  逐文件哈希核对通过。适配覆盖入口、访客初始化、公开接口快照及组件登记路径，首页组件保留提取版本。
  访客鉴权与统计回执使用明确登记的本机响应，未知请求触发失败。</p>
  <p>八份主页的渲染输入投影哈希一致。初见依据源码请求分页分类接口，封面为空时回退首件作品。
  缺省值按页面条件归一化，showAllCategories缺省按true处理，bookingEnabled缺省按false处理。</p>
  <p>轮播在截图前后均确认首帧与容器对齐。循环箭头采集原生动画左端画面，
  再从原始PNG检测深色像素边界，目标与基准的位置和尺寸误差均要求≤1 CSS px。
  每次新的箭头采样保存完整原图与哈希。本轮追加初见三状态，其余21组既有原图完成哈希复核。</p>
  <p>箭头分析区域用于定位，完整业务画面同时参与SSIM与像素差计算。
  计算区域从顶部47 CSS px之后延伸至图片底部，原图保持原始尺寸。
  SSIM要求≥0.99，任一通道差值&gt;12的像素占比要求≤1%，逐项边界误差要求≤2 CSS px。</p>
  <p>底部先记录最大滚动值，再对齐到基准实际滚动位置，最大滚动差也要求≤2 CSS px。
  边界统计排除宽或高为0的节点，原始计数保留在JSON中。
  源码侧深层选择器的SDK样式读取曾返回默认inline/auto，尺寸诊断采用原生边界及原始WXSS。</p>
</section>
<section>
  <h2>首页24组结果</h2>
  <table><thead><tr><th>状态</th><th>SSIM</th><th>差异像素</th><th>最大边界差 px</th>
  <th>最大滚动差 px</th><th>箭头差 px</th><th>结果</th></tr></thead><tbody>${rows}</tbody></table>
</section>
<h2>首页配对原图</h2>${frames}
<section>
  <h2>二维码空态配对</h2>
  ${pictures('初见二维码空态', popup.source.file, popup.target.file, popup.differenceImage)}
</section>
<section>
  <h2>待完成与收尾核对</h2>
  <p>模板6的视频、模板9的动图、完整交互矩阵、其他尺寸、真机及原版线上对照继续推进。
  商家自定义分享封面鉴权、正式分享收藏、海报、44条缺源码业务路由和其他功能仍在验收范围内。</p>
  <p>公开查询分享配置曾返回HTTP 200与业务码500，原因是“用户id参数不允许为空”。
  该响应的鉴权含义仍待核对。最初访客身份初始化、轮播及箭头采样、二维码空态、SDK克隆错误和根切换故障均保留记录。</p>
  <p>当前编译${final.compiledPages}页，原会话恢复，三个QA主页和额度核对通过，十一项fixture开关关闭。
  正常页面访问会产生本机统计记录，本轮新增行数尚未统计。报告完成文件引用、原图哈希及敏感信息模式检查，浏览器渲染复核待完成。</p>
  <p>开发者工具采用后台操作。最后观察到${ide.errors}个错误、${ide.warnings}个警告，package.json编辑器显示${ide.packageJsonEditorProblems}个问题。
  警告已识别为系统API弃用、资源预加载和工作台ScrollView padding提示，逐条计数及编辑器问题仍待完整归因。</p>
  <h2>证据文件</h2>
  <ul>${artifacts.map(file => `<li><a href="${link(directory + '/' + file)}">${file}</a></li>`).join('')}</ul>
  <p><a href="../../docs/replica-acceptance.json">完整验收台账</a> · <a href="../../docs/feature-parity-ledger.json">功能台账</a></p>
</section></html>`;
  await fs.mkdir(reportDirectory, {recursive: true});
  await fs.writeFile(report, html);
  console.log({frames: comparison.frames.length, passed, popupPassed: popup.localVisualGatePassed, interactionChecks: interactions.checks.length, gesturePassed});
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
