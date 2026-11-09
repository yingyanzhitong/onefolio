const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const directory = 'evidence/visual-reference/2026-11-04';
const reportDirectory = 'reports/2026-11-04';
const assets = `${reportDirectory}/assets/visitor-personal`;
const labels = {'personal-shared':'分享进入个人中心','wechat-popup':'微信二维码弹层','personal-back':'普通进入个人中心',
  'empty-works':'喜欢作品空状态','empty-services':'喜欢套餐空状态','liked-works':'两个喜欢作品','liked-services':'一个喜欢套餐'};
const asset = file => `assets/visitor-personal/${path.basename(file)}`;
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}`));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

(async () => {
  const comparison = await read('visitor-paired-comparison.json');
  const runtime = await read('visitor-personal-runtime.json');
  const content = await read('visitor-content-verification.json');
  const shared = await read('visitor-shared-home-regression.json');
  const services = await read('visitor-service-manager-regression.json');
  const compiler = JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  assert.equal(comparison.frames.length,7); assert.equal(content.passed,true);
  assert.equal(runtime.passed,true); assert.equal(runtime.likesRestored,true); assert.equal(runtime.sessionRestored,true);
  assert.equal(shared.passed,true); assert.equal(services.passed,true);
  const files = new Set(['visitor-paired-comparison.json','visitor-paired-restored-capture.json','visitor-paired-migrated-capture.json',
    'visitor-content-verification.json','visitor-personal-source.json','visitor-personal-baseline-provenance.json',
    'visitor-personal-runtime.json','visitor-personal-runtime.log','visitor-likes-backend-test.log','visitor-likes-backend-typecheck.log',
    'visitor-shared-detail-regression.log','visitor-service-client-regression.log','visitor-shared-home-regression.json','visitor-shared-home-regression.log',
    'visitor-service-manager-regression.json','visitor-service-manager-regression.log','visitor-cross-home-real-cos.json',
    'visitor-personal-typecheck.log','visitor-personal-build.log','visitor-personal-compile.log','visitor-personal-final-state.json',
    'visitor-source-registration-failure.json','visitor-sdk-cache-recovery.json','visitor-project-switch.json','visitor-final-ide-observation.json',
    'visitor-navigation-timeout-observation.json','visitor-fixed-scale-capture-settings.json']);
  let imagesVerified = 0;
  for (const frame of comparison.frames) {
    for (const image of [frame.source,frame.target]) {assert.equal(hash(await fs.readFile(image.file)),image.sha256);files.add(path.basename(image.file));imagesVerified++;}
    files.add(path.basename(frame.differenceImage));
  }
  for (const image of [...runtime.screenshots,...shared.cases.flatMap(item=>item.screenshot?[item.screenshot]:[]),...services.screenshots]) {
    assert.equal(hash(await fs.readFile(image.file)),image.sha256);files.add(path.basename(image.file));imagesVerified++;
  }
  await fs.mkdir(assets,{recursive:true});
  for (const file of files) await fs.copyFile(`${directory}/${file}`,`${assets}/${file}`);
  await fs.copyFile('evidence/taro-migration/verification.json',`${assets}/compiler-verification.json`);
  const passed = comparison.frames.filter(frame=>frame.fixtureGatePassed).length;
  const rows = comparison.frames.map(frame=>`<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio*100).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item=>item.maxError)).toFixed(3)} CSS px</td><td>${frame.fixtureGatePassed?'通过':'未通过'}</td></tr>`).join('');
  const pairs = comparison.frames.map(frame=>`<section><h2>${labels[frame.name]}</h2><div class="pair">${[
    [frame.source.file,'恢复代码 · 显式本机快照'],[frame.target.file,'新版 Taro · 同内容状态'],[frame.differenceImage,'RGB差异 × 8'],
  ].map(([file,label])=>`<figure><a href="${asset(file)}"><img src="${asset(file)}" alt="${label}"></a><figcaption>${label}</figcaption></figure>`).join('')}</div></section>`).join('');
  const gallery = runtime.screenshots.filter(item=>['personal-from-shared-home','work-liked','liked-works-pagination','liked-service'].includes(item.name))
    .map(item=>`<figure><a href="${asset(item.file)}"><img src="${asset(item.file)}" alt="新版实际操作截图"></a><figcaption>${item.name}</figcaption></figure>`).join('');
  const totalPages = compiler.pages.length + compiler.subPackages.reduce((sum,item)=>sum+item.pages.length,0);
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>访客个人中心与我的喜欢联调对照</title>
<style>body{margin:0;background:#f3f4f6;color:#20242a;font:15px/1.75 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1180px;margin:30px auto;padding:32px;background:#fff}h1{font-size:28px}h2{font-size:21px;margin-top:32px}.status{padding:14px 18px;background:#fff1d6;border-left:4px solid #cb8700}table{width:100%;border-collapse:collapse}td,th{border:1px solid #d8dce2;padding:10px;text-align:left}th{background:#eef2f7}.pair{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}.gallery{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:15px}figure{margin:0}img{width:100%;height:auto;display:block;border:1px solid #ddd}figcaption{color:#57606a}a{color:#1761b0}@media(max-width:750px){main{margin:0;padding:16px}.pair,.gallery{grid-template-columns:1fr}table{font-size:12px}}</style></head><body><main>
<h1>访客个人中心与“我的喜欢”联调对照</h1><p>2026-11-04 · Taro 4 + React 18 + NutUI · 仅微信小程序</p>
<div class="status">10项本机页面流程通过，7组配对中${passed}组达到全部视觉门槛。当前已测布局边界均为0误差。${passed===7?'这7组恢复代码快照达标，原版线上对照和完整业务继续待验收。':'像素门槛继续未通过。'}整款一比一仍未验收。</div>
<h2>三类来源与验证范围</h2>
<ul><li>原版线上。此前实际点击叶净意VISION的“我的”，观察到个人中心、我的订单与我的喜欢。当前小程序宿主连接继续超时，本轮没有新增原版线上操作或原版上传。原版截图只保留在会话工具输出，未导出到此报告。</li>
<li>恢复代码。采用新提取module-1的about包装页及原components/about、common/like实现。累计68/112条业务路由有真实源码，另有10条插件路由。本机快照取原公开星图案例的品牌、作品和套餐数据，独立QA账号表示登录身份。原业务JS沿用，组件注册路径修复和请求适配另有记录，原站写请求未执行。</li>
<li>新版。新增访客分包两页，修正首页、作品列表和套餐列表的“我的”路由。业务API为本机Miniflare＋持久D1，正式微信登录、手机号授权弹层、Cloudflare线上新接口和腾讯CDN域名接入尚未验收。两作品和一套餐的喜欢状态为配对快照，23条分页状态由本机API预置。</li></ul>
<p><a href="assets/visitor-personal/visitor-personal-source.json">样式、素材来源与哈希</a> · <a href="assets/visitor-personal/visitor-personal-baseline-provenance.json">源码、注册及本机快照说明</a> · <a href="assets/visitor-personal/visitor-content-verification.json">品牌、布局、会员、图片、分类及金额相同内容核对</a></p>
<h2>功能迁移</h2>
<p>个人中心恢复头像与VIP标识、名称、四个联系按钮、我的订单和我的喜欢两行、分享首页按钮或普通返回按钮、微信二维码弹层和下拉刷新处理。会员状态6沿用原版隐藏技术支持页脚。本轮配对仅覆盖星图案例、该会员状态和390 CSS px宽度，其他会员页脚、多尺寸、其他模板配色与真实电话、地图、保存二维码仍待逐项验收。</p>
<p>“我的喜欢”支持作品与套餐两页签、空状态、10条分页、喜欢与取消持久化、重进刷新、作品图片进入详情、匿名打开分享列表及当前账号隔离。作品列表和作品搜索页的灰色喜欢按钮已接入同一状态。本报告的套餐喜欢记录由API预置；专用套餐详情和其喜欢按钮已另行迁移并测试，见<a href="套餐专用详情与交互联调对照.html">套餐详情对照报告</a>。个人中心“我的订单”仍提示未接通，对应原版订单分包缺源码。</p>
<p>后端使用resource_likes保存当前账号、被访问主页、资源类型与资源ID，状态更新为幂等写入，不修改媒体占用。读取时过滤已删除或未公开内容，再分页。分享采用独立随机只读标识，限定被访问主页，隐藏内容会随最新主页配置移除。这是重建后端的实现选择，原版页面使用visitorId参数。正式访客登录尚未配置，当前UI验证使用独立本机QA会话。</p>
<h2>实际操作与真实COS</h2>
<p>10项官方SDK流程通过，覆盖分享主页进入个人中心、二维码弹层开关、个人中心分享参数、两种空状态、作品列表点击喜欢、取消后重进、23条分页、套餐页签、无登录会话冷开喜欢分享和第二账号隔离。临时喜欢状态已恢复为空，原工作台会话已恢复，未发送微信卡片。</p>
<p>补充验证跨账号喜欢另一个公开主页的真实私有COS套餐。认证列表和匿名分享列表的图片均签发到被访问主页的对象路径，两次下载返回200，284字节文件与本地SHA256一致，随后取消该喜欢。此轮未新增COS上传。页面配对中的照片仍取原版公开图片地址，未将其计为本项目COS上传证据。</p>
<p><a href="assets/visitor-personal/visitor-personal-runtime.json">10项操作及截图哈希</a> · <a href="assets/visitor-personal/visitor-cross-home-real-cos.json">跨账号真实COS下载</a> · <a href="assets/visitor-personal/visitor-personal-final-state.json">数据和会话恢复核对</a></p><div class="gallery">${gallery}</div>
<h2>固定门槛与当前差异</h2>
<p>门槛保持SSIM≥0.99、任一RGB通道差大于12的像素≤1%、关键边界误差≤2 CSS px。只裁顶部47 CSS px系统状态区，底部和全部业务内容参与比较。模拟器固定50%原生显示比例，390 CSS px视口输出390×844 PNG，原始截图没有二次缩放或业务遮罩。<a href="assets/visitor-personal/visitor-fixed-scale-capture-settings.json">原生采集设置</a></p>
<p>初轮空状态因全局border-box使盒子减少208 CSS px，提示位置上移约104像素。局部恢复content-box后边界误差归零。返回圆框同样恢复原盒模型，二维码标题字重恢复，补齐原版imageqr域名的图片处理后缀，私有产品COS链接保持原样。原版原生背景配置也已补齐。</p>
<p>此前自适应比例输出446×964 PNG，整图SSIM和二维码差异像素未达标。两边视口与计算样式核对一致后，固定50%原生比例并重新采集两边，7组均达到原门槛。此前失败图片与数值已归档。二维码及右侧、底部继续参与全部比较，没有为通过结果新增遮罩。下面展示最后一轮实测值。</p>
<table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大已测边界误差</th><th>全门槛</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="assets/visitor-personal/visitor-paired-comparison.json">逐帧测量及差异图</a> · <a href="assets/visitor-personal/visitor-project-switch.json">后台项目根切换与恢复</a></p>
<h2>证据修正与运行状态</h2>
<p>首轮操作截图曾截到切页动画中的旧主页，已归档并增加1000毫秒稳定等待后重跑。恢复代码的SDK reLaunch没有触发原版App.onShow，首轮分享态实际显示返回按钮，该轮也已归档。最终明确调用原版App.onShow模拟scene1007与isShare，再核验首页按钮，普通启动核验返回按钮。该初始化为本机测试适配，正式分享卡片继续待验收。</p>
<p>新恢复work-list的组件注册相对路径曾阻止基准编译，已仅在本机基准修复。切换项目根后曾出现4条ReactiveCache错误和SDK rawPath为空，通过开发工具后台菜单重新编译恢复为0错误后重跑。工具保持后台，未清除用户登录或缓存数据。最新运行警告单列在附件中。</p>
<p>首次三组回归均通过后，原生控制台仍发现1条navigateTo超时，SDK异常监听未捕捉到。原始错误已经保存。随后让测试路由命中后等待700毫秒入场动画，再独立重跑个人中心和套餐管理流程，原生控制台的最终结果另存附件。超时的完整成因尚未确认，运行质量仍保留未验收。</p>
<p><a href="assets/visitor-personal/visitor-source-registration-failure.json">基准注册修复</a> · <a href="assets/visitor-personal/visitor-sdk-cache-recovery.json">缓存错误与恢复</a> · <a href="assets/visitor-personal/visitor-navigation-timeout-observation.json">导航超时原始观察</a> · <a href="assets/visitor-personal/visitor-final-ide-observation.json">最终后台运行观察</a></p>
<h2>回归与构建</h2>
<p>46项隔离D1＋模拟COS后端测试通过，新增覆盖账号隔离、幂等、类型与页码校验、分页、删除/隐藏过滤、随机分享凭据及只读边界。11项共用详情、名称及图片域名逻辑测试、5项套餐草稿回归通过，14项分享主页流程及9项套餐管理页面流程再次通过。</p>
<p>微信构建共${totalPages}页，主包${compiler.pages.length}页，套餐分包${compiler.subPackages.find(item=>item.root==='packages/services').pages.length}页及访客分包2页。主包${compiler.mainPackageBytes}字节，${compiler.literalStaticAssetsVerified}个静态图片引用存在，官方WXML/WXSS与JavaScript语法检查通过。新增代码保留本机改动。报告链接和截图哈希完成静态核对，浏览器版式未复核。</p>
<p><a href="assets/visitor-personal/visitor-likes-backend-test.log">46项后端测试</a> · <a href="assets/visitor-personal/visitor-shared-detail-regression.log">11项共用逻辑回归</a> · <a href="assets/visitor-personal/visitor-shared-home-regression.json">14项分享主页回归</a> · <a href="assets/visitor-personal/visitor-service-manager-regression.json">9项套餐管理回归</a> · <a href="assets/visitor-personal/compiler-verification.json">编译与包体核对</a></p>
${pairs}<h2>剩余范围</h2><p>原版线上与原版上传、其他布局和会员状态、多尺寸、订单与预约、正式访客登录和授权、正式分享、线上接口与CDN均继续未完成。完整目标保持112条业务路由及10条插件路由，当前局部实现与测试不能结束整款验收。</p></main></body></html>`;
  const report=`${reportDirectory}/访客个人中心与我的喜欢联调对照.html`;await fs.writeFile(report,html);
  let linksChecked=0;
  for(const [,reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)){assert(!reference.includes('://'));await fs.access(path.join(reportDirectory,reference));linksChecked++;}
  const sensitive=[/Bearer\s+[A-Za-z0-9_.-]{20,}/,/q-signature=/,/q-sign-algorithm=/,/ghp_[A-Za-z0-9]{20,}/,/AKID[A-Za-z0-9]{12,}/];
  for(const file of await fs.readdir(assets))if(/\.(json|log)$/.test(file)){const text=await fs.readFile(`${assets}/${file}`,'utf8');for(const pattern of sensitive)assert(!pattern.test(text),`Unexpected credential pattern in ${file}`);}
  const checks={checkedAt:new Date().toISOString(),report,linksChecked,imagesVerified,passedVisualFrames:passed,frames:7,
    browserRendered:false,productionCompared:false,wholeFeatureAccepted:false,credentialPatternScanPassed:true};
  await fs.writeFile(`${directory}/visitor-report-check.json`,JSON.stringify(checks,null,2)+'\n');console.log(checks);
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
