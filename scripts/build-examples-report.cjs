const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {parseEnv} = require('node:util');
const directory = 'evidence/visual-reference/2026-11-05';
const reports = 'reports/2026-11-05', assets = `${reports}/assets/examples`;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async name => JSON.parse(await fs.readFile(`${directory}/${name}.json`));
const link = file => `assets/examples/${path.basename(file)}`;

(async () => {
  const comparison = await read('examples-paired-comparison'), runtime = await read('examples-runtime');
  const shared = await read('examples-shared-regression'), final = await read('examples-final-state');
  const original = await read('examples-public-source'), consoleState = await read('examples-final-ide-observation');
  assert.equal(runtime.passed,true);assert.equal(runtime.steps.length,14);assert.equal(shared.passed,true);assert.equal(shared.cases.length,14);
  assert(comparison.frames.every(frame=>frame.fixtureVisualGatePassed));assert.equal(final.compiledPages,48);
  assert.equal(original.entries,43);assert.equal(original.homes,43);assert.equal(original.failures.length,0);
  const files = new Set(['examples-public-source.json','examples-category-source-check.json','examples-real-api.json','examples-seed.json','examples-database-check.json','examples-baseline-provenance.json','examples-paired-restored-capture.json','examples-paired-migrated-capture.json','examples-paired-comparison.json','examples-runtime.json','examples-shared-regression.json','examples-converter-check.json','examples-final-state.json','examples-final-ide-observation.json','examples-initial-runtime-failure.json','examples-first-pagination-failure.json','examples-interrupted-shared-regression.json','examples-failures.json','examples-backend-test.log','examples-client-test.log','examples-typecheck.log','examples-build.log','examples-package-check.log','examples-project-switch.json']);
  for(const frame of comparison.frames){for(const shot of [frame.source,frame.target]){assert.equal(hash(await fs.readFile(shot.file)),shot.sha256);files.add(path.basename(shot.file));}files.add(path.basename(frame.differenceImage));}
  for(const shot of runtime.screenshots){assert.equal(hash(await fs.readFile(shot.file)),shot.sha256);files.add(path.basename(shot.file));}
  await fs.mkdir(assets,{recursive:true});for(const file of files)await fs.copyFile(`${directory}/${file}`,`${assets}/${file}`);
  const old='examples-first-visual-failure';await fs.mkdir(`${assets}/${old}`,{recursive:true});
  for(const file of ['examples-paired-comparison.json','examples-paired-restored-all.png','examples-paired-migrated-all.png'])await fs.copyFile(`${directory}/${old}/${file}`,`${assets}/${old}/${file}`);
  await fs.copyFile('evidence/taro-migration/verification.json',`${assets}/compiler-verification.json`);
  const labels={all:'全部案例首屏',wedding:'婚礼跟拍分类',activity:'活动拍摄分类'};
  const minimum=Math.min(...comparison.frames.map(frame=>frame.ssim)),maximum=Math.max(...comparison.frames.map(frame=>frame.changedRatio));
  const pairs=comparison.frames.map(frame=>`<section><h2>${labels[frame.name]}</h2><div class="pair"><figure><figcaption>还原代码与同一公开快照</figcaption><img src="${link(frame.source.file)}"></figure><figure><figcaption>Taro新版与本机D1</figcaption><img src="${link(frame.target.file)}"></figure><figure><figcaption>差异放大8倍</figcaption><img src="${link(frame.differenceImage)}"></figure></div></section>`).join('');
  const rows=comparison.frames.map(frame=>`<tr><td>${labels[frame.name]}</td><td>${frame.ssim.toFixed(6)}</td><td>${(frame.changedRatio*100).toFixed(5)}%</td><td>${Math.max(...frame.geometry.map(item=>item.maxError))} CSS px</td><td>${frame.geometry.length}</td></tr>`).join('');
  const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>用户案例目录与主页入口联调对照</title><style>body{margin:0;background:#f3f5f7;color:#18202b;font:16px/1.75 -apple-system,"PingFang SC",sans-serif}main{max-width:1200px;margin:auto;padding:32px}section,.card{background:white;border:1px solid #dce2e8;border-radius:12px;margin:24px 0;padding:24px}h1{font-size:30px}h2{font-size:22px;margin-top:30px}a{color:#1664ad}table{border-collapse:collapse;width:100%;background:white}td,th{padding:12px;border:1px solid #dce2e8;text-align:left}.pair{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}figure{margin:0}img{display:block;width:100%;max-width:390px;margin:auto}figcaption{margin:12px 0;color:#526174}.status{font-weight:600;background:#fff4df;padding:16px;border-radius:8px}@media(max-width:700px){main{padding:16px}.pair{grid-template-columns:1fr}}</style><main>
<h1>用户案例目录与主页入口联调对照</h1><p>2026-11-05 · Taro 4、React 18、微信小程序 · 本轮新增1页，当前48页</p>
<p class="status">3组还原代码静态配对达标。原版线上、真机、多尺寸和整款验收继续待完成。</p>
<h2>功能与数据来源</h2><p>迁移工作台10项案例横栏、查看更多、完整用户案例页、9个分类、触底分页、案例主页跳转及分享回调。正常入口14项本机模拟器操作通过，全部列表10→20→30→40→43项追加，无重复；9个分类逐项与本机接口返回核对。首个案例从列表和工作台均进入对应复刻主页并返回。43个公开主页接口可读，其他42个案例的完整页面交互尚未逐个验收。正式分享未发送。</p>
<p>原版公开只读接口在无Authentication条件下返回9个分类和43个案例，43份公开主页资料读取完成，接口失败为0。各分类的记录顺序另向原版公开接口复核，9类全部一致。公开读取证据、还原代码截图和新版截图分别标记。本轮没有取得微信中原版线上页面截图。</p>
<p>目录和主页快照导入本机D1，共保留43份公开参考主页记录，未创建这些主页的登录凭据。tenants表要求正数额度，因此参考记录填入1字节约束占位，不能用作用户套餐或存储成本数据。已有账号和主页内容保留。媒体仍取原版公开图片地址，尚未迁移到自有COS/CDN。26份主页的作品总数超过100，本次只导入前100项；套餐均在前100项以内。案例库当前为固定快照，完整内容分页及更新机制待完成。</p>
<p><a href="assets/examples/examples-public-source.json">公开来源与分类</a> · <a href="assets/examples/examples-category-source-check.json">9类顺序复核</a> · <a href="assets/examples/examples-real-api.json">43份主页接口核对</a> · <a href="assets/examples/examples-seed.json">本机导入记录</a> · <a href="assets/examples/examples-database-check.json">数据库只读核对</a></p>
<h2>实现与验证</h2><p>Cloudflare业务代码新增公开分类和案例分页接口，按发布状态筛选主页，参数绑定查询，分页固定10项。60项隔离后端测试通过，覆盖顺序、分类、未发布隐藏、空分类、非法参数及只读状态保持。3项前端状态测试覆盖迟到分类响应、失败后第一页替换、重复触底和页面卸载。提取原有模板快照转换逻辑共用，10套输入保持原字段和默认ID，新增案例使用独立ID。</p>
<p>类型检查、Taro微信构建和官方WXML/WXSS/JS编译通过，主包${final.mainBytes}字节，案例分包${final.examplesBytes}字节，全部分包低于2MiB。构建完成后独立重跑14项案例流程及14项分享主页回归。本轮没有新增COS上传或Cloudflare部署。</p>
<p><a href="assets/examples/examples-runtime.json">14项模拟器实际操作</a> · <a href="assets/examples/examples-backend-test.log">60项后端测试</a> · <a href="assets/examples/examples-client-test.log">前端状态测试</a> · <a href="assets/examples/examples-shared-regression.json">14项分享主页回归</a> · <a href="assets/examples/compiler-verification.json">官方编译</a></p>
<h2>静态画面配对</h2><p>四份原始业务文件哈希保留，仅在还原副本修正sg-image组件注册并按显式开关返回同一公开目录。恢复代码与新版均固定50%原生比例、390 CSS px视口，输出390×844 PNG，无二次缩放。仅裁顶部47 CSS px系统状态区，保留全部业务和底部。门槛为SSIM≥0.99、任一RGB通道差大于12的像素≤1%、关键边界≤2 CSS px。截图直接进入案例页，正常工作台入口另由运行测试验证，未使用接口测试替代入口操作。</p>
<table><thead><tr><th>画面</th><th>SSIM</th><th>差异像素</th><th>最大边界误差</th><th>已测边界数</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="assets/examples/examples-paired-comparison.json">完整像素与布局测量</a> · <a href="assets/examples/examples-baseline-provenance.json">原始文件哈希与基准适配</a></p>
<h2>失败及恢复记录</h2><p>首次加载新产物出现开发工具ReactiveCache及rawPath异常，首轮运行测试在完成入口步骤前失败，后台编译后恢复。首轮分页脚本到20项后没有重新离开底部边界，等待30项超时；修正为明确离开并再次滚动到底部后，实际43项追加通过，失败保留。首轮画面只测第一行边界，未覆盖英文卡片引起的累积偏移；修正原版PingFang SC、页面底色与导航栏背景后，扩展至前3行测量，3组达标。</p>
<p>另一次画面仍达数值门槛，但原版正式COS桶的图片处理参数被通用图片函数遗漏；按原sg-image规则补齐后重新构建和采集。一次分享回归在第7项后超时，期间触发过重新构建，该轮保留为失败。构建稳定后独立重跑通过。还观察到一次navigateTo超时，工作台新案例入口补充失败提示；最终后台${consoleState.errors}条错误、${consoleState.warnings}条警告，警告尚未全部归因，运行质量未验收。项目一直保持后台，未置顶、重开或清空数据。</p>
<p><a href="assets/examples/examples-failures.json">失败记录汇总</a> · <a href="assets/examples/examples-first-visual-failure/examples-paired-comparison.json">首轮视觉失败</a> · <a href="assets/examples/examples-interrupted-shared-regression.json">中断分享回归</a> · <a href="assets/examples/examples-final-ide-observation.json">最终后台观察</a></p>
<h2>恢复与剩余范围</h2><p>原登录会话、dist项目根及全部QA开关恢复。四个已有QA账号内容和额度保持，版本与本轮开始前一致。报告经过本地图片哈希、链接及凭据静态检查，浏览器版式尚未复核。原版线上和真机、多尺寸、全案例完整内容及分页、图片自有COS/CDN迁移、目录更新、空态及失败态视觉和正式微信分享继续待验收。</p>
<p><a href="assets/examples/examples-final-state.json">最终状态</a> · <a href="assets/examples/examples-project-switch.json">项目根恢复</a></p>${pairs}</main></html>`;
  const report=`${reports}/用户案例目录与主页入口联调对照.html`;await fs.writeFile(report,html);
  let linksChecked=0;for(const[,reference]of html.matchAll(/(?:href|src)="([^"]+)"/g)){await fs.access(path.join(reports,reference));linksChecked++;}
  const owners=JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json')),cloud=parseEnv(await fs.readFile('backend/.dev.vars','utf8'));
  const secrets=[...Object.values(owners).map(value=>value.token),cloud.COS_SECRET_ID,cloud.COS_SECRET_KEY].filter(Boolean);
  const patterns=[/Bearer\s+[A-Za-z0-9_.-]{20,}/,/q-signature=/,/ghp_[A-Za-z0-9]{20,}/,/AKID[A-Za-z0-9]{12,}/];
  for(const file of [report,...(await fs.readdir(assets,{recursive:true})).filter(name=>/\.(json|log)$/.test(name)).map(name=>`${assets}/${name}`)]){const content=await fs.readFile(file,'utf8');assert(secrets.every(secret=>!content.includes(secret)),`凭据检查失败 ${path.basename(file)}`);assert(patterns.every(pattern=>!pattern.test(content)),`凭据模式检查失败 ${path.basename(file)}`);}
  const result={checkedAt:new Date().toISOString(),report,linksChecked,imagesVerified:comparison.frames.length*2+runtime.screenshots.length,pairedFrames:3,visualGatesPassed:3,minimumSSIM:minimum,maximumChangedRatio:maximum,maximumMeasuredBoundaryCssPx:0,browserRendered:false,credentialScanPassed:true,productionCompared:false,wholeFeatureAccepted:false};
  await fs.writeFile(`${directory}/examples-report-check.json`,JSON.stringify(result,null,2)+'\n');console.log(result);
})().catch(error=>{console.error(error.message);process.exitCode=1;});
