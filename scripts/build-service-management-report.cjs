const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');

const directory = 'evidence/visual-reference/2026-11-04';
const reportDirectory = 'reports/2026-11-04';
const assetDirectory = `${reportDirectory}/assets/service-management`;
const labels = {
  list: '套餐列表',
  'sort-popup': '四种排序选项',
  'new-editor': '新建套餐',
  'description-empty': '补充说明',
  'saved-editor': '已保存套餐编辑',
  'custom-order': '自定义排序',
};
const escape = value => String(value).replace(/[&<>"']/g, character => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[character]));
const asset = file => `assets/service-management/${path.basename(file)}`;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}`));

(async () => {
  const comparison = await read('services-paired-comparison.json');
  const runtime = await read('service-management-runtime.json');
  const upload = await read('service-management-native-upload.json');
  const shared = await read('service-shared-home-regression.json');
  const compiler = JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  assert.equal(comparison.frames.length, 6);
  assert.equal(comparison.sameContent, true);
  assert.equal(runtime.passed, true);
  assert.equal(runtime.fixturesRemoved, true);
  assert.equal(runtime.sessionRestored, true);
  assert.equal(shared.passed, true);
  assert.equal(shared.cases.length, 14);
  const files = new Set([
    'services-paired-comparison.json', 'services-paired-restored-capture.json', 'services-paired-migrated-capture.json',
    'service-management-source.json', 'service-management-baseline-provenance.json',
    'service-management-runtime.json', 'service-management-runtime.log', 'service-management-native-upload.json',
    'service-management-backend-test.log', 'service-management-client-test.log', 'service-detail-shared-regression.log',
    'service-shared-home-regression.json', 'service-shared-home-regression.log', 'service-management-final-state.json',
    'service-management-typecheck.log', 'service-management-build.log', 'service-management-compile.log',
    'services-original-observation.json', 'personal-package-recovery.json', 'services-sdk-cache-recovery.json',
    'service-management-final-ide-observation.json',
  ]);
  const images = [];
  for (const frame of comparison.frames) {
    for (const shot of [frame.source, frame.target]) {
      assert.equal(sha256(await fs.readFile(shot.file)), shot.sha256);
      files.add(path.basename(shot.file)); images.push(shot);
    }
    files.add(path.basename(frame.differenceImage));
  }
  for (const shot of [...runtime.screenshots, ...upload.screenshots, ...shared.cases.flatMap(item => item.screenshot ? [item.screenshot] : [])]) {
    assert.equal(sha256(await fs.readFile(shot.file)), shot.sha256);
    files.add(path.basename(shot.file)); images.push(shot);
  }
  await fs.mkdir(assetDirectory, {recursive: true});
  for (const file of files) await fs.copyFile(`${directory}/${file}`, `${assetDirectory}/${file}`);
  await fs.copyFile('evidence/taro-migration/verification.json', `${assetDirectory}/compiler-verification.json`);
  const rows = comparison.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio * 100).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item => item.maxError)).toFixed(4)} CSS px</td><td>${frame.fixtureGatePassed ? '通过' : '未通过'}</td></tr>`).join('');
  const pairs = comparison.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pairs">${[
    [frame.source.file, '反编译恢复代码 · 本机快照'],
    [frame.target.file, '新版 Taro · 相同快照'],
    [frame.differenceImage, 'RGB 绝对差 × 8'],
  ].map(([file, label]) => `<figure><a href="${asset(file)}"><img src="${asset(file)}" alt="${label}"></a><figcaption>${label}</figcaption></figure>`).join('')}</div></section>`).join('');
  const nativeGallery = upload.screenshots.filter(shot => ['native-image-in-editor', 'description-templates', 'hidden-package-list', 'published-after-drag'].includes(shot.name)).map(shot => `<figure><a href="${asset(shot.file)}"><img src="${asset(shot.file)}" alt="新版真实COS上传流程"></a><figcaption>${escape(shot.name)}</figcaption></figure>`).join('');
  const steps = runtime.steps.map(step => `<li>${escape(step.action)} · 通过</li>`).join('');
  const pageCount = compiler.pages.length + compiler.subPackages.reduce((sum, item) => sum + item.pages.length, 0);
  const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>服务套餐管理与发布联调对照</title>
<style>body{margin:0;background:#f3f4f6;color:#20242a;font:15px/1.75 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1180px;margin:30px auto;padding:32px;background:#fff}h1{font-size:28px}h2{margin-top:32px;font-size:21px}.status{padding:14px 18px;background:#fff1d6;border-left:4px solid #cb8700}table{width:100%;border-collapse:collapse}td,th{padding:10px;text-align:left;border:1px solid #d8dce2}th{background:#eef2f7}.pairs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}.gallery{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:15px}figure{margin:0}img{display:block;width:100%;height:auto;border:1px solid #ddd}figcaption{color:#57606a}a{color:#1761b0}@media(max-width:750px){main{margin:0;padding:16px}.pairs,.gallery{grid-template-columns:1fr}table{font-size:12px}}</style></head><body><main>
<h1>服务套餐管理与发布联调对照</h1>
<p>2026-11-04 · Taro 4 + React 18 + NutUI · 仅编译微信小程序</p>
<div class="status">套餐管理的6组本机快照${comparison.localFixtureVisualGatePassed ? '达到' : '未达到'}既定视觉门槛。新增、编辑、真实图片上传及9项管理页面测试通过。原版线上套餐管理、专用访客详情、预约及整款一比一验收继续保留未完成。</div>
<h2>三类来源</h2>
<ul><li>原版线上。实际观察到叶净意VISION分享首页和个人中心，个人中心包含我的订单、我的喜欢及联系方式。点击原生菜单“重新进入小程序”后窗口关闭，随后连接读取为空白主窗口、小程序宿主超时。用户再次告知已打开后重新检查，仍未读取到可操作的工作台。原版图片上传尚未完成，原版截图仅存在本次会话工具输出，未导出为报告附件。</li>
<li>恢复代码。页面取自11月4日恢复的service-combo、create-combo、combo-desc、combo-sort及其原组件。组件注册按原WXML/JS恢复，业务读写接本机隔离快照。6组配对使用相同账号内容、金额、图片、会员状态与排序，签名查询参数不参与内容摘要。未向原站发送写请求。</li>
<li>新版。业务API运行在本机Miniflare＋持久D1，图片直传真实私有腾讯COS，使用临时签名读取。Cloudflare线上部署及腾讯CDN域名接入尚未完成。测试为隔离QA账号，通过本地测试口令登录，正式微信登录仍待接入。</li></ul>
<p>新提取的module-1分包恢复work-list和about两条真实实现，累计68/112条业务路由已获得实现源码，另有10条插件路由。个人中心迁移及订单实现仍待完成。<a href="assets/service-management/personal-package-recovery.json">新增源码与哈希</a> · <a href="assets/service-management/services-original-observation.json">原版观察记录</a></p>
<h2>迁移与业务边界</h2>
<p>工作台套餐管理和主页管理套餐价目均进入新分包。支持18字名称、最多30张图片、首张封面、图片拖动及移除草稿、总价、定金、公开/隐藏、两段500字说明与原版模板、列表搜索、每页10条和4种排序。高级及以上会员可保存，基础版由服务端拒绝保存。会员中心跳转仍待接通。空金额保留面议，空定金保留全款。价格排序把面议按0处理，这是本地实现选择，原版相同数据排序尚未核验。</p>
<p>新建使用账号内稳定请求标识支持重试，冲突写入沿用主页版本校验。旧套餐仅有封面时兼容为单图草稿，新媒体仅接受本账号已确认图片。删除记录可重试，媒体文件和实际额度占用保留，物理回收仍待实现。公开接口排除隐藏套餐，管理者可查看隐藏项。当前详情沿用已接通的通用详情页，专用combo-detail版式、定金展示、喜欢与预约尚未迁移。</p>
<p>管理搜索对应的原版sub-work/search-work仍缺源码，目前只接通套餐搜索功能，未验收其布局或作品搜索。原版短边大于2000像素时压缩至2000、质量85的处理尚未迁移，超过20M的App下载后续也待接入。正式内容安全审核、分类与会员升级仍待完成。<a href="assets/service-management/service-management-source.json">源码、样式与素材来源</a></p>
<h2>真实选图与COS发布</h2>
<p>使用微信原生选择器两次选取284字节测试PNG，实际直传私有COS，共568字节。先保存为隐藏套餐，公开接口不可见，管理者预览可见。填写899元总价、100元定金及两段原版说明模板，再上传第二张、拖到封面并公开保存，公开接口返回2张图片。下载文件SHA256与本地一致。报告中的上传截图来自新版隔离QA账号，原版上传未完成。</p>
<p>另有12条临时套餐用于测试排序、分页与搜索，通过本机API创建并复用已确认媒体，没有增加COS字节。测试结束已清理这些临时记录并恢复排序和原会话，仅保留原生上传创建的套餐及568字节媒体。删除确认按钮的实际点击仍待验证。<a href="assets/service-management/service-management-native-upload.json">真实上传操作、下载校验与截图哈希</a> · <a href="assets/service-management/service-management-final-state.json">最终账号、占用与恢复核对</a></p>
<div class="gallery">${nativeGallery}</div>
<h2>实际页面测试</h2>
<p>9项官方SDK页面检查通过，无未处理运行异常。首次超过10条后翻页失败，已补接页面触底事件并重跑。分享仅验证当前列表记录的回调参数，未发送微信卡片。测试脚本曾选择未加载记录、使用不匹配的原生节点选择器，失败保留在证据目录，最终改用当前可见记录后复测通过。</p><ul>${steps}</ul>
<p><a href="assets/service-management/service-management-runtime.json">逐项操作与截图哈希</a> · <a href="assets/service-management/service-management-runtime.log">页面测试日志</a> · <a href="assets/service-management/service-shared-home-regression.json">14项分享主页回归</a></p>
<h2>配对测量</h2>
<p>固定门槛保持SSIM≥0.99、任一RGB通道差大于12的像素≤1%、关键边界误差≤2 CSS px。相同390 CSS px窗口，截图446×964像素，只裁顶部47 CSS px系统状态区，底部和业务内容全部参与，无缩放或业务遮罩。</p>
<p>字体按原页面恢复为PingFang SC。原sg-image组件的外层行盒、输入框对齐、占位文字、排序行价格前缀及原图标也已校正。恢复代码列表的固定搜索栏存在与首行重叠情况，新版当前沿用其结构。尚未取得原版线上管理页核验实际遮挡和命中范围，配对数值达标只覆盖这些本机快照。</p>
<table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大已测边界误差</th><th>快照门槛</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="assets/service-management/services-paired-comparison.json">逐帧计算和布局测量</a> · <a href="assets/service-management/service-management-baseline-provenance.json">基准快照与源码哈希</a></p>
<h2>代码、后端和构建</h2>
<p>42项隔离D1＋模拟COS后端测试、5项客户端草稿与账号隔离测试、10项共用详情与名称逻辑测试通过，真实COS另有上面的原生选图证据。后端覆盖新建幂等、公开过滤、30张不同已确认媒体、字段限制、基础版权限、4种排序、分页、租户隔离及并发冲突。</p>
<p><a href="assets/service-management/service-management-backend-test.log">42项后端测试</a> · <a href="assets/service-management/service-management-client-test.log">5项客户端测试</a> · <a href="assets/service-management/service-detail-shared-regression.log">10项详情与名称回归</a></p>
<p>微信构建共${pageCount}页，包含${compiler.pages.length}个主包页面及套餐分包5页，主包${compiler.mainPackageBytes}字节。官方WXML/WXSS和JavaScript语法检查通过，${compiler.literalStaticAssetsVerified}个静态图片引用存在。此前热重载缓存错误已在后台重新编译后恢复，失败记录保留。最终后台读取为0错误、累计72条警告，包含ScrollView在WebView模式不支持padding和旧系统信息接口弃用，运行质量完整验收仍未通过。开发者工具全程后台。报告完成静态链接和图片哈希核对，浏览器渲染尚未复核。</p>
<p><a href="assets/service-management/compiler-verification.json">编译与包体检查</a> · <a href="assets/service-management/service-management-typecheck.log">类型检查</a> · <a href="assets/service-management/services-sdk-cache-recovery.json">缓存错误与恢复记录</a> · <a href="assets/service-management/service-management-final-ide-observation.json">最终后台警告核对</a></p>
${pairs}
<h2>剩余验收</h2>
<p>原版工作台及同内容上传、多尺寸、加载/失败、真实手势动画、专用套餐详情、套餐分类、预约、喜欢、会员升级、支付、正式登录与分享、媒体压缩、审核、文件回收、CDN和Cloudflare线上接口均继续登记为未完成。完整范围保持112条业务路由和10条插件路由，当前局部结果不能结束整款一比一目标。</p>
</main></body></html>`;
  const report = `${reportDirectory}/服务套餐管理与发布联调对照.html`;
  await fs.writeFile(report, html);
  const checks = {checkedAt: new Date().toISOString(), report, browserRendered: false, productionCompared: false, wholeFeatureAccepted: false,
    imagesVerified: images.length, linksChecked: 0, visualGatePassed: comparison.localFixtureVisualGatePassed};
  for (const [, reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    assert(!reference.includes('://'), `Unexpected remote report resource: ${reference}`);
    await fs.access(path.join(reportDirectory, reference)); checks.linksChecked++;
  }
  await fs.writeFile(`${directory}/service-management-report-check.json`, JSON.stringify(checks, null, 2) + '\n');
  console.log(checks);
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
