const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {parseEnv}=require('node:util');
const directory='evidence/visual-reference/2026-11-05',reports='reports/2026-11-05',assets=`${reports}/assets/work-list`;
const read=async name=>JSON.parse(await fs.readFile(`${directory}/${name}.json`));
(async()=>{
 const comparison=await read('work-list-paired-comparison'),source=await read('work-list-paired-restored-capture'),target=await read('work-list-paired-migrated-capture'),runtime=await read('work-list-runtime'),final=await read('work-list-final-state');
 const ide=await read('work-list-final-ide-observation');
 assert(source.passed&&target.passed&&runtime.passed);
 const files=new Set(['work-list-paired-comparison.json','work-list-paired-restored-capture.json','work-list-paired-migrated-capture.json','work-list-baseline-provenance.json','work-list-selector-roundtrip.json','work-list-runtime.json','work-list-final-state.json','work-list-project-switch.json','work-list-original-native-attempt.json','work-list-source-host-selector-failure.json','work-list-source-service-selector-failure.json','work-list-context-test.log','work-list-layout-test.log','work-list-typecheck.log','work-list-build.log','work-list-package-check.log','work-list-backend-test.log','work-list-backend-typecheck.log']);
 for(const frame of comparison.frames){for(const shot of[frame.source,frame.target]){assert.equal(createHash('sha256').update(await fs.readFile(shot.file)).digest('hex'),shot.sha256);files.add(path.basename(shot.file));}files.add(path.basename(frame.differenceImage));}
 for(const shot of runtime.screenshots)files.add(path.basename(shot.file));
 files.add('work-list-final-ide-observation.json');
 await fs.mkdir(assets,{recursive:true});for(const file of files)await fs.copyFile(`${directory}/${file}`,`${assets}/${file}`);
 await fs.cp(`${directory}/work-list-raw-recovery-attempt`,`${assets}/work-list-raw-recovery-attempt`,{recursive:true});
 if(await fs.stat(`${directory}/work-list-before-lifecycle-fix`).catch(()=>null))await fs.cp(`${directory}/work-list-before-lifecycle-fix`,`${assets}/work-list-before-lifecycle-fix`,{recursive:true});
 const passed=comparison.frames.filter(frame=>frame.fixtureVisualGatePassed).length;
 const maxBoundary=frame=>Math.max(0,...frame.geometry.map(item=>item.maxError??Infinity));
 const rows=comparison.frames.map(frame=>`<tr><td>${frame.name}</td><td>${frame.ssim.toFixed(8)}</td><td>${(100*frame.changedRatio).toFixed(5)}%</td><td>${maxBoundary(frame).toFixed(3)}</td><td>${frame.fixtureVisualGatePassed?'达标':'未达标'}</td></tr>`).join('');
 const pairs=comparison.frames.map(frame=>`<section><h2>${frame.name}</h2><div class="pair"><figure><figcaption>还原代码＋本机QA快照</figcaption><img src="assets/work-list/${path.basename(frame.source.file)}" alt="还原代码画面"></figure><figure><figcaption>Taro＋本机API</figcaption><img src="assets/work-list/${path.basename(frame.target.file)}" alt="Taro画面"></figure><figure><figcaption>差异放大</figcaption><img src="assets/work-list/${path.basename(frame.differenceImage)}" alt="差异图"></figure></div></section>`).join('');
 const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>作品列表与独立分享页对照</title><style>body{margin:0;background:#f5f6f8;color:#202830;font:16px/1.8 -apple-system,"PingFang SC",sans-serif}main{max-width:1200px;margin:auto;padding:28px}section{background:#fff;padding:24px;margin:24px 0;border:1px solid #dce2e8;border-radius:10px}.pair{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}figure{margin:0}img{display:block;width:100%;height:auto}figcaption{color:#526170;margin:12px 0}table{border-collapse:collapse;width:100%;background:#fff}th,td{border:1px solid #dce2e8;padding:10px;text-align:left}.status{padding:16px;background:#fff2d7}a{color:#1764a9}@media(max-width:700px){main{padding:14px}.pair{grid-template-columns:1fr}}</style><main>
<h1>作品列表与独立分享页对照</h1><p>2026-11-05 · Taro 4＋React 18 · 当前${final.compiledPages}个微信编译页面</p>
<p class="status">本机17组配对${passed}组达到静态门槛，${runtime.steps.length}项新版交互检查通过。原版线上、真机和整款小程序继续未验收。</p>
<h2>实现与原版依据</h2><p>新增独立作品分享页packages/works/list，对应个人中心分包的pages/module-1/work-list；保留普通作品页的底部导航。独立页实现关于、分享、联系操作条及作品／套餐切换。模板1的“即刻前往”仍进入原版指定的普通作品页；独立旧页的可见入口尚未核实，本轮以SDK页面路径进入。</p>
<p>原版有效会员每页请求15项，下一次返回空页后才出现页尾；未开通或已到期每页3项且不继续追加。新版公开主页响应由服务端计算workListMemberActive，拒绝存储字段伪造权益。分类、子分类、横竖分类、五种布局、名称位置、空状态和套餐切换按恢复代码逐项配对。隐藏作品名依据opusShowPosition=2，与showHeaders不同。</p>
<p>分享、朋友圈与收藏元数据保留当前主页、父分类及现有菜单／作品集／模板参数。分享类别以父分类为准，符合原版tabId；子分类不是原版分享参数。只验证元数据及页面跳转，未发送微信消息、未验证真实分享卡片或正式AppID。</p>
<h2>三类来源及还原适配</h2><p>原版线上：用户已打开图秀；Computer Use读取微信主窗口为白屏，小程序宿主两种定位方式均返回timeoutReached。本轮没有原版线上实拍、原版上传或已确认的业务写入。<a href="assets/work-list/work-list-original-native-attempt.json">实际读取记录</a></p>
<p>还原基准：40份原始文件逐一记录哈希，原始提取目录未修改；独立页使用个人中心分包中的真实实现，管理包同路径为空壳，不能使用。公共组件及业务Hook与主包相同。组件JSON修正sg-image路径。仅在还原副本两份作品页WXSS中把body选择器还原为page：官方wcsc实测page后代选择器编译为body，原始app-wxss.js也保留相同body规则，反编译工具却只恢复了body{。不修正会导致白底、白色作品名不可读。适配前后哈希及编译证据均保留。<a href="assets/work-list/work-list-selector-roundtrip.json">编译器往返证据</a> · <a href="assets/work-list/work-list-baseline-provenance.json">来源与适配清单</a></p>
<p>独立旧页自身不加载展示配置，还原基准先通过普通作品页的真实生命周期加载配置，再以SDK压栈进入旧页；没有直接改store。此对照不证明旧页冷启动或正常可见入口。新版从公开主页直接获取配置，兼容行为仍待线上确认。两侧均使用合成QA数据，未替换原生图片、滚动或点击API。</p>
<p>首轮17组只有1组达到视觉门槛，其余主要差在首次进入独立页的系统胶囊。原版组件在异步挂载后的onShow更新导航色，新版原先在挂载effect中立即更新；现按独立页的页面显示周期处理，普通页保留已验证行为。自适应大图原先按公式推宽度，忽略原生rpx取整，后续图片出现1像素高度差；现与源码一样测量实际宽度再换算rpx。失败画面和测量保留在work-list-before-lifecycle-fix目录。</p>
<h2>数据、真实链路与费用边界</h2><p>新增3个本机QA账号，分别有效、未开通、已到期；每个21项作品、3项套餐及父子分类。媒体为现有公开图片URL写入本地D1，不是真实上传，新增COS对象0。图片仍访问原版公开媒体，不能据此认定自有COS/CDN资源迁移完成。Cloudflare业务逻辑在本机8787运行，未部署线上；真实腾讯COS能力沿用已有实现，本轮没有新增上传检查；腾讯CDN仍待自有域名。</p>
<p>页面浏览数量限制只作用于展示；公开主页API仍返回已发布作品全集，不能当成私密作品访问控制。套餐开关优先读servicePackagesEnabled，旧数据缺此字段时根据套餐是否非空回退，这一点仍是兼容假设。预约按钮、访客登录层、密码、不同会员等级全组合和私密文件鉴权继续未验收。</p>
<h2>验证结果</h2><p>后端70项、分享上下文2项及执行源码作为预期的5项布局测试通过，前后端类型检查、微信正式构建及官方编译检查通过。${runtime.steps.length}项本机UI检查覆盖15→21→空页、父子分类、tabId打开、套餐筛选／搜索、作品详情及返回、未开通／过期3项上限、普通页导航保留，以及切换套餐后保留分类展开状态、关于入口保留分享主页。联系菜单、剪贴板、拨号、实际分享发送未验证。所有失败记录保留，脚本曾因不支持SDK深层选择器而交互失效，不能把那批画面计为通过。</p>
<p>同390 CSS px、390×844像素，SSIM≥0.99、任一RGB通道差&gt;12的像素≤1%，关键边界误差≤2 CSS px。只裁顶部47 CSS px系统状态栏，保留整个底部，无业务遮罩、不缩放、不更换素材。未达标项继续未验收。</p>
<table><thead><tr><th>状态</th><th>SSIM</th><th>差异像素</th><th>最大边界差 CSS px</th><th>结果</th></tr></thead><tbody>${rows}</tbody></table>
<p>最终恢复dist/、原账号会话、3个QA主页配置及容量；配置版本因实际PATCH正常递增，未回写旧版本。11项取证开关关闭。开发者工具保持后台，未提交、部署或购买。报告只检查静态引用、图片哈希和凭据，浏览器版式未复核。</p>
<p>后台开发工具当前${ide.errors}条错误、${ide.warnings}条警告，编辑器另显示package.json有1个问题；所有警告尚未逐条归因，运行质量未验收。本轮未更改现有本地域名及证书检查设置。<a href="assets/work-list/work-list-final-ide-observation.json">后台实际观察</a></p>
<p><a href="assets/work-list/work-list-paired-comparison.json">全部原始测量</a> · <a href="assets/work-list/work-list-runtime.json">UI检查</a> · <a href="assets/work-list/work-list-final-state.json">最终状态</a> · <a href="assets/work-list/work-list-raw-recovery-attempt/README.txt">首轮失败说明</a></p>${pairs}</main></html>`;
 const report=`${reports}/作品列表与独立分享页对照.html`;await fs.writeFile(report,html);
 let linksChecked=0;for(const[,reference]of html.matchAll(/(?:href|src)="([^"]+)"/g)){await fs.access(path.join(reports,reference));linksChecked++;}
 const vars=parseEnv(await fs.readFile('backend/.dev.vars','utf8')),owner=JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
 const sessions=JSON.parse(await fs.readFile('backend/.tmp/work-list-qa-sessions.json'));
 const secrets=[vars.COS_SECRET_ID,vars.COS_SECRET_KEY,owner?.token,...Object.values(sessions).map(value=>value.token)].filter(Boolean);
 const patterns=[/q-signature=/,/Bearer\s+[A-Za-z0-9_.-]{20,}/,/ghp_[A-Za-z0-9]{20,}/,/AKID[A-Za-z0-9]{12,}/];
 const scan=async p=>{for(const entry of await fs.readdir(p,{withFileTypes:true})){const file=path.join(p,entry.name);if(entry.isDirectory())await scan(file);else if(/\.(json|log|txt|html)$/.test(file)){const text=await fs.readFile(file,'utf8');assert(secrets.every(secret=>!text.includes(secret))&&patterns.every(pattern=>!pattern.test(text)),`凭据检查失败 ${file}`);}}};await scan(assets);
 assert(secrets.every(secret=>!html.includes(secret))&&patterns.every(pattern=>!pattern.test(html)));
 const result={checkedAt:new Date().toISOString(),report,linksChecked,pairedFrames:17,visualGatesPassed:passed,minimumSSIM:Math.min(...comparison.frames.map(frame=>frame.ssim)),maximumChangedRatio:Math.max(...comparison.frames.map(frame=>frame.changedRatio)),maximumMeasuredBoundaryCssPx:Math.max(...comparison.frames.map(maxBoundary)),browserRendered:false,credentialScanPassed:true,productionCompared:false,wholeFeatureAccepted:false};await fs.writeFile(`${directory}/work-list-report-check.json`,JSON.stringify(result,null,2)+'\n');console.log(result);
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
