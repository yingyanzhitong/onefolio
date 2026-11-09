const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const directory = 'evidence/visual-reference/2026-11-04';
const reportDirectory = 'reports/2026-11-04';
const assets = `${reportDirectory}/assets/service-detail`;
const labels = {'regular-top':'详情首屏','regular-middle':'长页中段','regular-bottom':'长页底部','shared-top':'分享进入首屏',
  'parameters-photo':'摄影参数','parameters-video':'摄像参数','parameters-clothes':'礼服参数'};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const asset = file => `assets/service-detail/${path.basename(file)}`;
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}.json`));

(async () => {
  const comparison = await read('service-detail-paired-comparison');
  const runtime = await read('service-detail-runtime');
  const cos = await read('service-detail-real-cos-runtime');
  const shared = await read('service-detail-shared-home-regression');
  const manager = await read('service-detail-manager-regression');
  const compiler = JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  assert.equal(comparison.frames.length,7);
  assert(comparison.frames.some(frame => frame.name === 'regular-middle'));
  for (const result of [runtime,cos,shared,manager]) {
    assert.equal(result.passed,true);
    assert.equal(result.sessionRestored,true);
  }
  assert.equal(manager.fixturesRemoved,true);
  const files = new Set(['service-detail-paired-comparison.json','service-detail-paired-restored-capture.json',
    'service-detail-paired-migrated-capture.json','service-detail-source.json','service-detail-baseline-provenance.json',
    'service-detail-runtime.json','service-detail-runtime.log','service-detail-real-cos-runtime.json','service-detail-real-cos-runtime.log',
    'service-detail-shared-home-regression.json','service-detail-shared-home-regression.log',
    'service-detail-manager-regression.json','service-detail-manager-regression.log',
    'service-detail-backend-test.log','service-detail-logic-test.log','service-detail-work-regression.log',
    'service-detail-build.log','service-detail-project-switch.json','service-detail-final-state.json',
    'service-detail-final-ide-observation.json','service-detail-native-preview.json','visitor-fixed-scale-capture-settings.json']);
  let imagesVerified = 0;
  for (const frame of comparison.frames) {
    for (const shot of [frame.source,frame.target]) {
      assert.equal(hash(await fs.readFile(shot.file)),shot.sha256);
      files.add(path.basename(shot.file)); imagesVerified++;
    }
    files.add(path.basename(frame.differenceImage));
  }
  const screenshots = [...runtime.screenshots,...cos.screenshots,...manager.screenshots,
    ...shared.cases.flatMap(item => item.screenshot ? [item.screenshot] : [])];
  for (const shot of screenshots) {
    assert.equal(hash(await fs.readFile(shot.file)),shot.sha256);
    files.add(path.basename(shot.file)); imagesVerified++;
  }
  await fs.mkdir(assets,{recursive:true});
  for (const file of files) await fs.copyFile(`${directory}/${file}`,`${assets}/${file}`);
  await fs.copyFile('evidence/taro-migration/verification.json',`${assets}/compiler-verification.json`);
  const passed = comparison.frames.filter(frame => frame.fixtureGatePassed).length;
  const rows = comparison.frames.map(frame => `<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio*100).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item=>item.maxError)).toFixed(3)} CSS px</td><td>${frame.fixtureGatePassed?'通过':'未通过'}</td></tr>`).join('');
  const pairs = comparison.frames.map(frame => `<section><h2>${labels[frame.name]}</h2><div class="pair">${[
    [frame.source.file,'恢复代码 · 显式本机快照'],[frame.target.file,'新版 Taro · 同数据状态'],[frame.differenceImage,'RGB差异 × 8']
  ].map(([file,label]) => `<figure><a href="${asset(file)}"><img src="${asset(file)}" alt="${label}"></a><figcaption>${label}</figcaption></figure>`).join('')}</div></section>`).join('');
  const gallery = cos.screenshots.map(shot=>`<figure><img src="${asset(shot.file)}" alt="真实私有COS图片${shot.name}"><figcaption>真实私有COS · ${shot.name}</figcaption></figure>`).join('');
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>套餐专用详情与交互联调对照</title>
<style>body{margin:0;background:#f3f4f6;color:#20242a;font:15px/1.75 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1180px;margin:30px auto;padding:32px;background:#fff}h1{font-size:28px}h2{font-size:21px;margin-top:32px}.status{padding:14px 18px;background:#fff1d6;border-left:4px solid #cb8700}table{width:100%;border-collapse:collapse}td,th{border:1px solid #d8dce2;padding:10px;text-align:left}th{background:#eef2f7}.pair{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}.gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}figure{margin:0}img{width:100%;height:auto;display:block;border:1px solid #ddd}figcaption{color:#57606a}a{color:#1761b0}@media(max-width:750px){main{margin:0;padding:16px}.pair,.gallery{grid-template-columns:1fr}table{font-size:12px}}</style></head><body><main>
<h1>套餐专用详情与交互联调对照</h1><p>2026-11-04 · Taro 4 + React 18 + NutUI · 仅微信小程序</p>
<div class="status">13项页面操作、真实私有COS图片读取通过，7组恢复代码配对中${passed}组达到全部门槛。原版线上、预约与正式授权继续未验收，整款一比一目标保持进行中。</div>
<h2>三类来源</h2><ul><li>原版线上。当前微信主窗口为空白，小程序宿主连接超时。本轮没有新增线上详情截图，也没有在原版完成上传。</li>
<li>恢复代码。沿用真实pages/sub-index/combo-detail的JS、WXML和WXSS，在独立本机基准修复组件注册并适配本机快照。原始提取目录未修改。公开案例的套餐100元、定金99元与5张原照片用于常规详情，摄影、摄像、礼服参数为明确标注的合成用例。</li>
<li>新版。独立packages/services/detail页面，业务API为本机Miniflare＋持久D1，图片既覆盖原版公开照片，也单独覆盖真实私有腾讯COS。Cloudflare新接口未部署，腾讯CDN域名仍未接通。</li></ul>
<p><a href="assets/service-detail/service-detail-source.json">原始源码及素材哈希</a> · <a href="assets/service-detail/service-detail-baseline-provenance.json">本机快照、源码和适配说明</a></p>
<h2>迁移内容与行为</h2><p>恢复方形头图、价格及定金或全款、说明、提示、摄影/摄像/礼服参数、宽度自适应正文图片、喜欢与分享底栏、安全区和分享返回按钮。作品和套餐保留各自详情入口，历史kind=service链接迁移到专用详情并保留主页、分享和本人预览参数。</p>
<p>喜欢与取消写入同一后端状态，喜欢列表回到详情保持一致。套餐编辑保留旧数据中的参数和图片保存设置。私有COS签名链接沿用原地址，原版公开图片才附加其原处理后缀。额外实际点击头图，Computer Use观察到原生全屏图片加载及1 / 5计数，点击返回详情成功。横向拖动后计数未变化，图片切换和实际保存仍待验证。原生预览截图保留在会话工具输出，未导出到报告。<a href="assets/service-detail/service-detail-native-preview.json">原生预览观察</a></p>
<p>为覆盖联系我们流程，独立QA主页明确设置bookingEnabled=false。原公开案例预约开关为true。新版开启预约时仍提示未接通，因此本轮结果不覆盖预约表单、订单、支付或手机号授权。审核与图片失败状态同样待迁移。</p>
<h2>页面操作与真实COS</h2><p>13项官方SDK检查包括管理卡片进入详情、定金与正文图片、喜欢及取消持久化、喜欢列表回跳、分享与朋友圈参数、历史链接、三种参数、本人隐藏预览和匿名拦截、长页图片及原生联系菜单。Computer Use实际观察微信联系/电话联系/取消，随后取消。未复制联系方式、拨号或发送正式微信卡片。</p>
<p>额外通过微信模拟器getImageInfo读取现存284字节私有COS图片，原图为96×64，正文实际显示390×260，宽高比正确。本轮没有新增云端上传。测试最初两次错误假定图片尺寸，分别误写4×4和正文方形，失败记录已归档，最终期望值取自实际文件元数据。</p>
<p><a href="assets/service-detail/service-detail-runtime.json">13项页面操作与截图</a> · <a href="assets/service-detail/service-detail-real-cos-runtime.json">真实COS原生读取</a> · <a href="assets/service-detail/service-detail-final-state.json">字段、喜欢与会话恢复</a></p><div class="gallery">${gallery}</div>
<h2>配对条件与门槛</h2><p>两边使用相同内容快照、390 CSS px视口、iPhone 12/13 Pro及原生50%显示比例，截图原始尺寸390×844。SSIM≥0.99、任一RGB通道差大于12的像素≤1%、关键边界误差≤2 CSS px。仅裁顶部47 CSS px系统状态区，保留全部底部和业务内容，没有二次缩放或新增业务遮罩。</p>
<p>长页先逐段加载全部图片，再分别采集顶部、中段和底部，并核对总页面高度。摄影、摄像、礼服分别核对6、4、5项参数。价格为0、面议和全款条件当前只有逻辑检查，尚无独立原生配对。</p>
<table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大已测边界误差</th><th>全部门槛</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="assets/service-detail/service-detail-paired-comparison.json">逐帧测量与差异图</a> · <a href="assets/service-detail/visitor-fixed-scale-capture-settings.json">固定采集设置</a> · <a href="assets/service-detail/service-detail-project-switch.json">后台项目根恢复记录</a></p>
<h2>回归、构建与运行问题</h2><p>47项后端测试、7项专用详情逻辑和11项共用详情逻辑通过。14项分享主页及9项套餐管理UI回归通过。当前构建主包29页，套餐分包6页，访客分包2页，共37页。各包低于2 MiB，主包${compiler.mainPackageBytes}字节。</p>
<p>切换本机基准时模拟器曾启动失败，并产生SDK rawPath为空错误。通过后台工具菜单编译恢复后继续同一次采集，失败观察保留。最终回到工作台观察到0错误、39警告，警告尚未全部处理。此前导航超时成因仍未确认，SDK检查通过不替代运行质量验收。</p>
<p><a href="assets/service-detail/service-detail-backend-test.log">47项后端测试</a> · <a href="assets/service-detail/service-detail-logic-test.log">7项详情逻辑</a> · <a href="assets/service-detail/service-detail-work-regression.log">11项共用回归</a> · <a href="assets/service-detail/service-detail-shared-home-regression.json">14项分享主页</a> · <a href="assets/service-detail/service-detail-manager-regression.json">9项套餐管理</a> · <a href="assets/service-detail/compiler-verification.json">编译核对</a> · <a href="assets/service-detail/service-detail-final-ide-observation.json">原生运行观察</a></p>
${pairs}<h2>继续待验收</h2><p>原版线上同内容、其他尺寸与会员状态、审核与失败态、预览图片切换和实际保存、正式访客登录与手机号授权、预约/订单/支付、正式分享卡片、Cloudflare线上接口及腾讯CDN仍未完成。完整目标保留112条业务路由及10条插件路由，本报告仅覆盖上述本机详情范围。</p>
<p>证据链接和图片哈希已做静态核对，报告浏览器版式未复核。<a href="访客个人中心与我的喜欢联调对照.html">访客个人中心对照报告</a></p></main></body></html>`;
  const report = `${reportDirectory}/套餐专用详情与交互联调对照.html`;
  await fs.writeFile(report,html);
  let linksChecked = 0;
  for (const [,reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    assert(!reference.includes('://')); await fs.access(path.join(reportDirectory,reference)); linksChecked++;
  }
  const patterns = [/Bearer\s+[A-Za-z0-9_.-]{20,}/,/q-signature=/,/q-sign-algorithm=/,/ghp_[A-Za-z0-9]{20,}/,/AKID[A-Za-z0-9]{12,}/];
  for (const file of await fs.readdir(assets)) if (/\.(json|log)$/.test(file)) {
    const text = await fs.readFile(`${assets}/${file}`,'utf8');
    for (const pattern of patterns) assert(!pattern.test(text),`Unexpected credential pattern in ${file}`);
  }
  const checks = {checkedAt:new Date().toISOString(),report,linksChecked,imagesVerified,passedVisualFrames:passed,frames:7,
    browserRendered:false,productionCompared:false,wholeFeatureAccepted:false,credentialPatternScanPassed:true};
  await fs.writeFile(`${directory}/service-detail-report-check.json`,JSON.stringify(checks,null,2)+'\n'); console.log(checks);
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
