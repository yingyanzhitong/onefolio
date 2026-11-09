const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const directory='evidence/visual-reference/2026-11-04',reports='reports/2026-11-04',assets=`${reports}/assets/home-video`;
const read=async name=>JSON.parse(await fs.readFile(`${directory}/${name}.json`));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const link=file=>`assets/home-video/${path.basename(file)}`;
const labels={'overview-top':'概览首屏','overview-middle':'概览中段','overview-bottom':'概览底部','video-filled':'已保存视频','video-empty':'视频空状态'};
(async()=>{
 const comparison=await read('home-video-paired-comparison'),native=await read('home-video-native-upload'),controls=await read('home-video-controls-runtime'),opening=await read('home-video-open-runtime');
 const compiler=JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
 const shared=await read('home-video-shared-home-regression'),manager=await read('home-video-service-manager-regression'),personal=await read('home-video-personal-regression');
 for(const regression of [shared,manager,personal]){assert.equal(regression.passed,true);assert.equal(regression.sessionRestored,true);}
 assert.equal(comparison.frames.length,5);assert.equal(native.realCosUploadPassed,true);assert.equal(controls.sessionRestored,true);
 const files=new Set(['home-video-paired-comparison.json','home-video-paired-restored-capture.json','home-video-paired-migrated-capture.json',
  'home-video-baseline-provenance.json','home-video-source.json','home-video-open-runtime.json','home-video-native-upload.json','home-video-controls-runtime.json',
  'home-video-controls-runtime.log','home-video-native-video-failure.json','home-video-choose-media-diagnostic.json','home-video-real-cos-api.json',
  'home-video-source-switch-recovery.json','home-video-component-cache-error.json','home-video-final-state.json','home-video-final-ide-observation.json',
  'home-video-backend-test.log','home-video-backend-typecheck.log','home-video-typecheck.log','home-video-build.log','home-video-project-switch.json','visitor-fixed-scale-capture-settings.json',
  'home-video-shared-home-regression.json','home-video-shared-home-regression.log','home-video-service-manager-regression.json','home-video-service-manager-regression.log','home-video-personal-regression.json','home-video-personal-regression.log']);
 let imagesVerified=0;
 for(const frame of comparison.frames){for(const shot of [frame.source,frame.target]){assert.equal(hash(await fs.readFile(shot.file)),shot.sha256);files.add(path.basename(shot.file));imagesVerified++;}files.add(path.basename(frame.differenceImage));}
 for(const shot of [...opening.screenshots,...native.screenshots,...controls.screenshots,...manager.screenshots,...personal.screenshots,...shared.cases.flatMap(item=>item.screenshot?[item.screenshot]:[])]){assert.equal(hash(await fs.readFile(shot.file)),shot.sha256);files.add(path.basename(shot.file));imagesVerified++;}
 files.add('home-video-choose-failed.png');
 await fs.mkdir(assets,{recursive:true});for(const file of files)await fs.copyFile(`${directory}/${file}`,`${assets}/${file}`);
 await fs.copyFile('evidence/taro-migration/verification.json',`${assets}/compiler-verification.json`);
 const passed=comparison.frames.filter(frame=>frame.fixtureGatePassed).length;
 const rows=comparison.frames.map(frame=>`<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio*100).toFixed(4)}%</td><td>${Math.max(...frame.geometry.map(item=>item.maxError)).toFixed(3)} CSS px</td><td>${frame.fixtureGatePassed?'通过':'未通过'}</td></tr>`).join('');
 const pairs=comparison.frames.map(frame=>`<section><h2>${labels[frame.name]}</h2><div class="pair">${[[frame.source.file,'恢复代码 · 显式QA快照'],[frame.target.file,'新版 Taro · 同内容状态'],[frame.differenceImage,'RGB差异 × 8']].map(([file,label])=>`<figure><a href="${link(file)}"><img src="${link(file)}" alt="${label}"></a><figcaption>${label}</figcaption></figure>`).join('')}</div></section>`).join('');
 const gallery=[...native.screenshots,...controls.screenshots].map(shot=>`<figure><img src="${link(shot.file)}" alt="新版实际操作${shot.name}"><figcaption>${shot.name}</figcaption></figure>`).join('');
 const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>主页概览与主页视频联调对照</title><style>
body{margin:0;background:#f3f4f6;color:#20242a;font:15px/1.75 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1180px;margin:30px auto;padding:32px;background:#fff}h1{font-size:28px}h2{font-size:21px;margin-top:32px}.status{padding:14px 18px;background:#fff1d6;border-left:4px solid #cb8700}table{width:100%;border-collapse:collapse}td,th{border:1px solid #d8dce2;padding:10px;text-align:left}th{background:#eef2f7}.pair,.gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}figure{margin:0}img{width:100%;height:auto;display:block;border:1px solid #ddd}figcaption{color:#57606a}a{color:#1761b0}@media(max-width:750px){main{margin:0;padding:16px}.pair,.gallery{grid-template-columns:1fr}table{font-size:12px}}</style></head><body><main>
<h1>主页概览与主页视频联调对照</h1><p>2026-11-04 · Taro 4 + React 18 + NutUI · 仅微信小程序</p>
<div class="status">5组本机恢复代码配对中${passed}组达到原门槛，真实选择文件、COS上传和保存通过。${controls.steps.length}项页面控制检查${controls.passed?'通过':'尚未通过'}。原版线上、真机和完整业务继续未验收。</div>
<h2>三类来源与实现范围</h2><ul><li>原版线上。小程序宿主此前持续超时，本轮没有新增原版线上操作或线上截图。预约、档期与订单分包仍缺真实实现。</li><li>恢复代码。采用真实overview、index-video及module-info、video-player、vip-icon、popup，24份原始文件保留哈希。缺失组件JSON按WXML补回，概览自定义导航根据m-header推定。请求适配为显式QA快照，保留原utils/format转换和业务JS。带签名视频地址只存在私有本机文件。</li><li>新版。新增媒体分包2页，从工作台资料与侧栏进入概览，再进入主页视频。概览展示品牌、联系方式、封面、视频、6个分类及前9个作品，并接通已有编辑页、模板及预览入口。分类管理与作品管理入口仍提示未接通，图文展开、多尺寸、空分类封面及其他会员状态尚未验收。</li></ul>
<p><a href="assets/home-video/home-video-source.json">原版素材来源</a> · <a href="assets/home-video/home-video-baseline-provenance.json">原始源码哈希与测试适配</a></p>
<h2>视频上传与平台适配</h2><p>首次实际打开原生选择器并选中247,316字节、640×360的H.264 Baseline＋AAC LC视频，chooseVideo仍返回[object Event]。诊断chooseMedia出现对象不可克隆及SDK超时，相关失败保留。开发工具平台随后采用官方chooseMessageFile选择MP4，实际观察上传79%进度、视频回显，点击保存返回概览成功。真机保持chooseVideo相册入口，真机结果尚未验证。</p>
<p>新视频经本机API预占、真实COS表单直传及完成校验落库，下载200，SHA256与本地文件一致。另有一次HTTP客户端同文件上传，分别247,316字节，QA账号实际占用494,632字节。删除页面视频会清空主页引用，已完成媒体占用继续保留。原生文件对话框截图留在会话工具输出，报告中的页面截图由官方SDK采集。上传阶段截图早于字体修正，最终样式以配对区的最后一轮截图为准。</p>
<p><a href="assets/home-video/home-video-native-video-failure.json">原生chooseVideo失败</a> · <a href="assets/home-video/home-video-choose-media-diagnostic.json">chooseMedia诊断</a> · <a href="assets/home-video/home-video-native-upload.json">真实选择与COS上传</a> · <a href="assets/home-video/home-video-real-cos-api.json">独立HTTP链路</a></p><div class="gallery">${gallery}</div>
<h2>后端与功能边界</h2><p>新增home-video用途、homeVideoMaxBytes能力及主页视频保存接口，复用已确认媒体引用与乐观版本更新。只接收本账号已完成MP4，拒绝图片、跨账号、未确认媒体、任意外链及多余字段。更换视频时清理旧视频封面，轮播封面视频和品牌介绍视频各自保留。50项隔离D1与模拟COS后端测试通过，覆盖基础版30MiB、高级版200MiB、到期/未开通、旧签名链接、重试和移除占用。</p>
<p>普通基础版视频作品仍受原有外链规则约束。专业版、团队版后端沿用既有500/800MiB上限，原页提示文案仍写200M，这两档上限需要原版线上确认。原版流量余额拦截、会员升级页面和正式微信授权尚未接通。当前API与D1运行在本机，媒体位于线上腾讯COS，腾讯CDN域名和Cloudflare新增接口部署继续待完成。</p>
<p><a href="assets/home-video/home-video-controls-runtime.json">页面控制与恢复检查</a> · <a href="assets/home-video/home-video-backend-test.log">50项后端测试</a> · <a href="assets/home-video/home-video-final-state.json">字段、占用与会话核对</a></p>
<h2>固定门槛、失败与修正</h2><p>固定原生50%比例、390 CSS px视口及390×844原始PNG。门槛保持SSIM≥0.99、任一RGB通道差大于12的像素≤1%、已测关键边界误差≤2 CSS px，仅裁顶部47 CSS px系统状态区，保留底部和全部业务内容，没有二次缩放或业务遮罩。截图为SDK重启页面上下文，正常返回入口另由页面操作检查。</p>
<p>初轮快照响应结构与原format函数不符，分类和作品被转换为空，已归档并修正为items、picUrl、coverUrl等原字段。地区最初被映射为含整段逗号字符串的数组，后按原userIndexInfoFormat拆分并由页面拼接，旧配对归档后重新采集。SDK跨组件选择器曾返回0，最终使用原生页面渲染数据和u-i包装组件核对5个模块、5张封面、6个分类、9个作品。失败计数及旧画面保留。</p>
<p>首轮有效配对全部未达标。计算样式证明原版使用PingFang SC，新版继承系统字体，局部恢复后首屏与视频页达标。剩余6px差来自分类自定义图片组件的行框，恢复图片包装层后已测边界归零。项目根切换曾导致模拟器启动失败和rawPath错误，通过后台菜单编译恢复并继续同次采集，缓存和登录数据保留。</p>
<table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大已测边界误差</th><th>全部门槛</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="assets/home-video/home-video-paired-comparison.json">配对测量与差异图</a> · <a href="assets/home-video/home-video-source-switch-recovery.json">基准启动故障</a> · <a href="assets/home-video/home-video-project-switch.json">后台根目录恢复</a></p>
<h2>构建与尚未覆盖的状态</h2><p>当前主包29页、套餐6页、访客2页、媒体2页，共39页。主包${compiler.mainPackageBytes}字节，媒体分包${compiler.subPackageBytes['packages/media/']}字节，各包低于2MiB。第一遍10项流程通过后，原生控制台仍有14条comp组件加载错误，文件实际存在。失败记录已保留，后台编译恢复后独立重跑页面检查。根切换与错误的因果尚未完整确认，运行质量继续保留未验收。报告完成本机链接、图片哈希和凭证模式静态检查，浏览器版式尚未复核。<a href="assets/home-video/home-video-component-cache-error.json">组件加载异常与恢复</a></p>
<p>额外回归14项分享主页、9项套餐管理及10项个人中心流程。<a href="assets/home-video/home-video-shared-home-regression.json">分享主页回归</a> · <a href="assets/home-video/home-video-service-manager-regression.json">套餐管理回归</a> · <a href="assets/home-video/home-video-personal-regression.json">个人中心回归</a></p>
<p>完整目标仍覆盖112条业务路由和10条插件路由。原版线上、真机上传与播放进度、多尺寸、失败和审核状态、会员/流量余额、分类和作品管理、预约/订单/支付及正式分享继续未完成。</p>
<p><a href="assets/home-video/compiler-verification.json">官方编译与包体</a> · <a href="assets/home-video/home-video-final-ide-observation.json">最终后台运行观察</a></p>${pairs}</main></body></html>`;
 const report=`${reports}/主页概览与主页视频联调对照.html`;await fs.writeFile(report,html);
 let linksChecked=0;for(const [,reference]of html.matchAll(/(?:href|src)="([^"]+)"/g)){assert(!reference.includes('://'));await fs.access(path.join(reports,reference));linksChecked++;}
 const patterns=[/Bearer\s+[A-Za-z0-9_.-]{20,}/,/q-signature=/,/q-sign-algorithm=/,/ghp_[A-Za-z0-9]{20,}/,/AKID[A-Za-z0-9]{12,}/];
 for(const file of await fs.readdir(assets))if(/\.(json|log)$/.test(file)){const text=await fs.readFile(`${assets}/${file}`,'utf8');for(const pattern of patterns)assert(!pattern.test(text),`Unexpected credential pattern in ${file}`);}
 const checks={checkedAt:new Date().toISOString(),report,linksChecked,imagesVerified,frames:5,passedVisualFrames:passed,nativeVideoUploaded:true,controlsPassed:controls.passed,browserRendered:false,productionCompared:false,wholeFeatureAccepted:false,credentialPatternScanPassed:true};await fs.writeFile(`${directory}/home-video-report-check.json`,JSON.stringify(checks,null,2)+'\n');console.log(checks);
})().catch(error=>{console.error(error.message);process.exitCode=1});
