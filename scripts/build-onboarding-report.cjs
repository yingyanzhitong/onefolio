const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {parseEnv}=require('node:util');
const directory='evidence/visual-reference/2026-11-05',reports='reports/2026-11-05',assets=`${reports}/assets/onboarding`;
const read=async name=>JSON.parse(await fs.readFile(`${directory}/${name}.json`));
(async()=>{
  const comparison=await read('onboarding-paired-comparison'),source=await read('onboarding-paired-restored-capture'),target=await read('onboarding-paired-migrated-capture'),shared=await read('onboarding-share-entry'),final=await read('onboarding-final-state'),ide=await read('onboarding-final-ide-observation');
  assert(source.passed&&target.passed&&shared.passed);
  const files=new Set(['onboarding-paired-comparison.json','onboarding-paired-restored-capture.json','onboarding-paired-migrated-capture.json','onboarding-baseline-provenance.json','onboarding-source-response.json','onboarding-share-entry.json','onboarding-final-state.json','onboarding-final-ide-observation.json','onboarding-project-switch.json','onboarding-failures.json','onboarding-first-source-entry-failure.json','onboarding-first-source-selector-failure.json','onboarding-source-component-path-failure.json','onboarding-component-alias-selector-failure.json','onboarding-unsupported-xpath-failure.json','onboarding-source-header-selector-failure.json','onboarding-root-cache-failure.json','onboarding-selector-marker-comparison.json','onboarding-source-before-selector-marker.png','onboarding-development-package-observation.json','onboarding-backend-test.log','onboarding-backend-typecheck.log','onboarding-typecheck.log','onboarding-build.log','onboarding-package-check.log']);
  for(const frame of comparison.frames){
    for(const shot of [frame.source,frame.target]){
      assert.equal(createHash('sha256').update(await fs.readFile(shot.file)).digest('hex'),shot.sha256);files.add(path.basename(shot.file));
    }
    files.add(path.basename(frame.differenceImage));
  }
  await fs.mkdir(assets,{recursive:true});for(const name of files)await fs.copyFile(`${directory}/${name}`,`${assets}/${name}`);
  await fs.cp(`${directory}/onboarding-before-font-fix`,`${assets}/onboarding-before-font-fix`,{recursive:true});
  const passed=comparison.frames.filter(frame=>frame.fixtureVisualGatePassed).length;
  const rows=comparison.frames.map(frame=>`<tr><td>第${frame.name.split('-')[1]}页</td><td>${frame.ssim.toFixed(8)}</td><td>${(frame.changedRatio*100).toFixed(6)}%</td><td>${Math.max(...frame.geometry.map(item=>item.maxError))} CSS px</td><td>${frame.fixtureVisualGatePassed?'达标':'未达标'}</td></tr>`).join('');
  const pairs=comparison.frames.map(frame=>`<section><h2>轮播第${frame.name.split('-')[1]}页</h2><div class="pair"><figure><figcaption>反编译还原代码＋公开响应快照</figcaption><img src="assets/onboarding/${path.basename(frame.source.file)}" alt="原版还原代码"></figure><figure><figcaption>Taro＋本机业务API</figcaption><img src="assets/onboarding/${path.basename(frame.target.file)}" alt="Taro新版"></figure><figure><figcaption>差异放大图</figcaption><img src="assets/onboarding/${path.basename(frame.differenceImage)}" alt="像素差异"></figure></div></section>`).join('');
  const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>首次介绍轮播与正常启动流程对照</title><style>body{margin:0;background:#f4f5f7;color:#202830;font:16px/1.8 -apple-system,"PingFang SC",sans-serif}main{max-width:1200px;margin:auto;padding:30px}section{background:#fff;padding:24px;margin:24px 0;border:1px solid #dce2e8;border-radius:12px}h1{font-size:30px}h2{font-size:22px}.pair{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}figure{margin:0}img{width:100%;height:auto;display:block}figcaption{margin:12px 0;color:#536170}table{border-collapse:collapse;width:100%;background:#fff}th,td{border:1px solid #dce2e8;padding:10px;text-align:left}a{color:#1764a9}.status{padding:16px;background:#fff2d7}@media(max-width:700px){main{padding:16px}.pair{grid-template-columns:1fr}}</style><main>
<h1>首次介绍轮播与正常启动流程对照</h1><p>2026-11-05 · 当前56个微信编译页面</p>
<p class="status">四组静态配对中${passed}组达标。原版还原代码和新版均完成7项正常入口／轮播检查，新版另验证首次分享访问不被介绍页拦截。原版线上、真机和整款小程序继续未验收。</p>
<h2>新增的正常用户流程</h2><p>恢复首次进入工作台后自动跳转介绍页、四张轮播、当前页指示点、“开启我的主页”按钮和再次进入跳过介绍页。首次标记按原版在跳转前写入。新版使用独立键yingji.first-enter，避免与还原代码IS_FIRST_ENTER相互影响。</p>
<p>这次以官方SDK清除指定首次标记后reLaunch工作台验证入口，属于实际页面生命周期测试，未证明微信进程级冷启动行为。轮播切换使用官方SwiperElement.swipeTo，不用伪造change事件或改页面数据；真实手指滑动仍待真机检查。首次从带home、template、isShare的分享路径直接进入访客主页时，未跳转介绍页，首次标记未被消费，原登录会话保持。</p>
<h2>内容和源码依据</h2><p>原版公开/config/queryHomeIntroduce接口本次实际返回四项：专属主页一键生成、作品展示有的放矢、多种模版随意选择、访客跟踪一览无余。自有本机API保留完整标题、副标题、图片URL及顺序，前端沿用原版图片处理后缀拼接。这里的介绍文案是原版产品宣传内容，并不证明新版已实现文案提到的全部能力。</p>
<p>十二份原页面与m-header、sg-image组件原始文件哈希保持。还原副本三个JSON修正sg-image登记路径；业务JS/WXSS不改；副本WXML仅为页头宿主增加一个没有样式的取证类名，另用添加前后截图验证其视觉影响。公开响应以显式取证开关固定。首次入口取证临时移除并恢复还原副本的TOKEN_STR，避免历史取证登录刷新覆盖首跳；未替换原生登录、Swiper或图片API。两侧最终恢复各自首次标记，真实业务账号会话保持。</p>
<p>配对来源为“反编译还原代码＋本次原版公开接口响应”和“Taro＋本机API”，不是原版微信线上截图。图片仍使用原版公开地址，素材自有化和腾讯CDN仍待接通。</p>
<p><a href="assets/onboarding/onboarding-baseline-provenance.json">文件哈希与适配说明</a> · <a href="assets/onboarding/onboarding-source-response.json">公开接口实际响应</a> · <a href="assets/onboarding/onboarding-paired-restored-capture.json">还原代码7项检查</a> · <a href="assets/onboarding/onboarding-paired-migrated-capture.json">新版7项检查</a> · <a href="assets/onboarding/onboarding-share-entry.json">首次分享访问检查</a></p>
<h2>同尺寸对照</h2><p>官方SDK截图390×844 PNG，模拟器50%。仅裁去顶部47 CSS px系统状态区，业务内容及底部完整保留，不缩放、不遮罩。四张轮播使用相同数据，共测量32处区块边界。页头取证类名添加前后的完整业务画面SSIM=1、差异像素为0。</p>
<table><thead><tr><th>状态</th><th>SSIM</th><th>差异像素</th><th>最大边界误差</th><th>结果</th></tr></thead><tbody>${rows}</tbody></table>
<h2>验证与保留问题</h2><p>69项后端测试、前后端类型检查、正式Taro微信构建及官方编译检查通过。当前主包${final.mainBytes}字节，介绍分包${final.onboardingBytes}字节。未新增账号、云上传、数据库迁移或线上部署。源码仍为68/112个业务路由有实现，其余44个及插件链路待补齐。</p>
<p>保留首轮还原入口失败、组件别名定位失败、工具端XPath未返回元素字段和错误组件登记路径的证据。几何测量改用官方SDK调用未替换的原生SelectorQuery，跨组件查询使用明确的宿主选择器。失败页面实际曾显示反编译工具生成的路径占位文本，不能当作原版界面；改为登记已有真实sg-image组件后重新采集。旧开发watch产物因未压缩和带sourcemap超出正式主包限制，改用正式构建后复核。首轮四组配对曾因字体回退和行内基线差异全部失败，最大边界差2.914 CSS px；改用PingFang SC后四组像素及边界均一致。失败图和原始测量完整保留，未覆盖为通过。</p>
<p>当前后台观察${ide.errors}条错误、${ide.warnings}条警告。根目录切换曾发生ReactiveCache错误，已执行官方CLI清理编译缓存、重置文件索引及临时关闭热重载，最终重试采集通过，具体根因仍未完全归因；历史工具错误及警告尚未全部归因，运行质量未验收。项目根目录已恢复dist/，十项取证开关关闭。报告检查本地引用、截图哈希及凭据，浏览器版式尚未复核。</p>
<p>待完成：微信进程冷启动、首次登录及访客全状态原版线上核对、多尺寸、真实手势、网络失败与加载视觉、原版接口内容更新策略、素材与品牌替换。其他管理、上传、会员和预约等整体功能仍按原验收清单继续推进。</p>
<p><a href="assets/onboarding/onboarding-final-state.json">最终恢复状态</a> · <a href="assets/onboarding/onboarding-paired-comparison.json">配对原始测量</a> · <a href="assets/onboarding/onboarding-before-font-fix/onboarding-paired-comparison.json">修正前失败配对</a> · <a href="assets/onboarding/onboarding-failures.json">失败记录</a> · <a href="assets/onboarding/onboarding-backend-test.log">后端测试</a></p>${pairs}</main></html>`;
  const report=`${reports}/首次介绍轮播与正常启动流程对照.html`;await fs.writeFile(report,html);
  let linksChecked=0;for(const [,reference]of html.matchAll(/(?:href|src)="([^"]+)"/g)){await fs.access(path.join(reports,reference));linksChecked++;}
  const vars=parseEnv(await fs.readFile('backend/.dev.vars','utf8'));
  const owner=JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
  const secrets=[vars.COS_SECRET_ID,vars.COS_SECRET_KEY,owner?.token].filter(Boolean);
  const patterns=[/q-signature=/,/Bearer\s+[A-Za-z0-9_.-]{20,}/,/ghp_[A-Za-z0-9]{20,}/,/AKID[A-Za-z0-9]{12,}/];
  for(const file of [report,...[...files].filter(file=>/\.(json|log)$/.test(file)).map(file=>`${assets}/${file}`),`${assets}/onboarding-before-font-fix/onboarding-paired-comparison.json`,`${assets}/onboarding-before-font-fix/onboarding-paired-migrated-capture.json`]){const text=await fs.readFile(file,'utf8');assert(secrets.every(secret=>!text.includes(secret))&&patterns.every(pattern=>!pattern.test(text)),`凭据检查失败 ${path.basename(file)}`);}
  const result={checkedAt:new Date().toISOString(),report,linksChecked,pairedFrames:4,visualGatesPassed:passed,minimumSSIM:Math.min(...comparison.frames.map(frame=>frame.ssim)),maximumChangedRatio:Math.max(...comparison.frames.map(frame=>frame.changedRatio)),maximumMeasuredBoundaryCssPx:Math.max(...comparison.frames.flatMap(frame=>frame.geometry.map(item=>item.maxError))),browserRendered:false,credentialScanPassed:true,productionCompared:false,wholeFeatureAccepted:false};
  await fs.writeFile(`${directory}/onboarding-report-check.json`,JSON.stringify(result,null,2)+'\n');console.log(result);
})().catch(error=>{console.error(error.message);process.exitCode=1;});
