const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {compare} = require('./compare-template-matrix.cjs');
const directory = 'evidence/priority-flow/2026-11-05';
const report = 'reports/2026-11-05/主流程复刻与验收.html';
const read = file => fs.readFile(file, 'utf8').then(JSON.parse);
const save = (file, value) => fs.writeFile(file, JSON.stringify(value, null, 2) + '\n');
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const hash = async file => createHash('sha256').update(await fs.readFile(file)).digest('hex');
const names = {'create-images-empty':'图片上传空态','create-videos-empty':'视频上传空态','work-settings':'作品设置','work-management-empty':'作品管理空态'};
(async () => {
  const original = await read(`${directory}/original-capture.json`), target = await read(`${directory}/target-capture.json`), runtime = await read(`${directory}/runtime.json`);
  assert(original.passed && target.passed); assert(!runtime.failure); assert.equal(runtime.nativePickerMocked, false);
  const frames = [];
  for (const source of original.screenshots) {
    const migrated = target.screenshots.find(item => item.name === source.name); assert(migrated);
    const sourceHash = await hash(source.file), targetHash = await hash(migrated.file);
    assert.equal(sourceHash, source.sha256); assert.equal(targetHash, migrated.sha256);
    const geometry = Object.entries(source.geometry).map(([selector, value]) => {
      const other = migrated.geometry[selector]; assert(other, selector);
      const maxError = Math.max(...['width','height'].map(key => Math.abs(value.size[key] - other.size[key])), ...['left','top'].map(key => Math.abs(value.offset[key] - other.offset[key])));
      return {selector, source: value, target: other, maxError, withinTwoCSSPixels: maxError <= 2};
    });
    const measured = await compare(source.file, migrated.file, `${directory}/difference-${source.name}.png`);
    const frame = {name: source.name, source: {file:source.file, sha256:sourceHash, captureHashVerified:true}, target:{file:migrated.file,sha256:targetHash,captureHashVerified:true}, pairKey:`${sourceHash}:${targetHash}`, ...measured, geometry, maximumMeasuredBoundaryCssPx:Math.max(...geometry.map(item => item.maxError)), sameStateVerified:true, originalOnlineCompared:false, localGatePassed:measured.visualThresholdsMet && geometry.every(item=>item.withinTwoCSSPixels), evidenceDate:'2026-11-05', comparison:`${directory}/comparison.json`};
    frame.failures = frame.localGatePassed ? [] : ['像素或布局门槛未通过']; frames.push(frame);
  }
  for (const image of runtime.screenshots) assert.equal(await hash(image.file), image.sha256);
  const comparison = {checkedAt:new Date().toISOString(), referenceType:original.referenceType, originalOnlineCompared:false, explicitQAAdapter:true, nativePickerMocked:false, wholeAppAccepted:false, screenshotSize:[390,844], crop:'仅裁去顶部47 CSS px系统状态栏，保留完整底部与业务画面，无业务遮罩',frames};
  await save(`${directory}/comparison.json`, comparison);
  const ledger = await read('docs/feature-parity-ledger.json'); ledger.updatedAt=comparison.checkedAt;
  const password = ledger.features.find(item=>item.id==='F019'); password.replica='作品密码启用、落库、错误拒绝、正确解锁及关闭经正常UI通过；完整权限组合和原版访问页视觉仍待验收';
  const active = ledger.features.filter(item=>item.status!=='deferred'), business=ledger.routes.filter(item=>item.original.startsWith('pages/'));
  const sourceCount=business.filter(item=>item.sourceImplementation.startsWith('有实现')).length;
  const compiled=await read('evidence/taro-migration/verification.json');
  const compiledPages=compiled.pages.length+compiled.subPackages.reduce((sum,item)=>sum+item.pages.length,0);
  const totals={featureTotal:ledger.features.length,activeFeatureTotal:active.length,featureAccepted:active.filter(item=>item.accepted).length,featurePartial:active.filter(item=>item.status.startsWith('partial')).length,featurePending:active.filter(item=>item.status==='pending').length,featureDeferred:ledger.features.length-active.length,businessRouteTotal:business.length,businessSourceImplemented:sourceCount,businessSourceMissing:business.length-sourceCount,businessRouteMapped:business.filter(item=>item.target).length,compiledTargetPages:compiledPages};
  await save('docs/feature-parity-ledger.json',ledger);
  const routeCoverage=await read('docs/replica-route-coverage.json');
  for (const item of routeCoverage) {const current=ledger.routes.find(row=>row.original===item.original);if(current)Object.assign(item,{target:current.target,status:current.status,sourceImplementation:current.sourceImplementation});}
  await save('docs/replica-route-coverage.json',routeCoverage);
  const passed=frames.filter(item=>item.localGatePassed).length;
  const imageHtml=(file,label,base)=>`<figure><figcaption>${escape(label)}</figcaption><a href="${escape(path.posix.relative(base,file))}"><img loading="lazy" src="${escape(path.posix.relative(base,file))}" alt="${escape(label)}"></a></figure>`;
  function pairHtml(base){return frames.map(frame=>`<section><h2>${names[frame.name]} · ${frame.localGatePassed?'本状态达标':'未达标'}</h2><p>SSIM ${frame.ssim.toFixed(6)}，差异像素 ${(100*frame.changedRatio).toFixed(4)}%，已测边界最大误差 ${frame.maximumMeasuredBoundaryCssPx} CSS px。</p><div class="images">${imageHtml(frame.source.file,'还原代码＋显式QA数据',base)}${imageHtml(frame.target.file,'Taro新版',base)}${imageHtml(frame.differenceImage,'差异×8（完整业务区域）',base)}</div></section>`).join('');}
  const outstanding=['作品分类新增、删除及排序，子分类的完整流程；本轮已取得相关源码，尚未完成迁移。','作品媒体重新编辑、拖动自定义排序、批量操作及所有管理菜单；未公开作品/列表的分享前校验。','10套主页的完整数据、权限与失败组合，以及375/390/414多尺寸回归。','会员购买与支付、预约、消息、帮助等有效范围；没有执行真实付费。','用户案例仅同步可提取的9类43份目录和主页快照，部分作品列表截在前100条；图片仍引用原公开URL，尚未全部归档到自有COS。','正式微信分享卡片与备案后的合法HTTPS/CDN；本轮仅检查分享回调和游客路由，未发送任何消息。'];
  const intro=`<p>目标持续进行：${totals.activeFeatureTotal}项有效功能，${totals.featureAccepted}项完整验收，${totals.featurePartial}项部分实现/验证，${totals.featurePending}项待推进；6项工具能力暂缓。当前编译${compiledPages}页。路由112条中${sourceCount}条有源码、${business.length-sourceCount}条仍缺。</p><p>本轮${runtime.steps.length}项界面检查通过，${runtime.screenshots.length}张主流程截图，4组还原代码QA配对中${passed}组达标。真实chooseMedia选图和COS上传，无原生选择器模拟。上传文件${runtime.upload.bytes}字节，SHA-256：<code>${runtime.upload.sha256}</code>。</p><p>后端0.4.4已部署到同台轻量服务器的api-1/api-2，Fastify＋Pino，D1，私有COS签名访问；91项后端回归通过。CDN等待备案，不新增集中日志或告警。</p><p>原版基准为独立运行的反编译还原代码＋公开数据/显式只读QA适配，不能等同原版线上完整验收。本轮4组仅390×844静态状态；历史截图并非最新版全量回归。早期遇到一次D1 transport fetch failed 500，后续流程重试通过；尚未以长时间稳定性测试证明已消除所有瞬时错误。</p>`;
  const css='body{font:16px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;background:#f5f6f8;color:#20252c;margin:0;padding:28px;max-width:1400px;margin:auto}section{background:white;padding:24px;margin:20px 0;border-radius:12px}h1,h2{line-height:1.35}h2{font-size:22px}a{color:#2464bb}.images{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}figure{margin:0}img{width:100%;height:auto;border:1px solid #ddd}code{word-break:break-all}li{margin:8px 0}table{border-collapse:collapse;width:100%}td,th{text-align:left;border-bottom:1px solid #ddd;padding:10px}@media(max-width:700px){body{padding:12px}.images{grid-template-columns:1fr}}';
  const standalone=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>片刻留光主流程复刻与验收</title><style>${css}</style><h1>片刻留光 · 主流程复刻与验收</h1><p>2026-11-05｜仅后台微信开发者工具｜整款未验收</p><section><h2>当前结果与范围</h2>${intro}<p>优先顺序：主页管理 → 作品管理 → 上传内容 → 分享主页与游客浏览。工具模块已隐藏，右上角打开App已移除。</p></section><section><h2>实际界面检查</h2><ol>${runtime.steps.map(item=>`<li>${escape(item.name)}：${item.passed?'通过':'未通过'}</li>`).join('')}</ol></section>${pairHtml('reports/2026-11-05')}<section><h2>主流程全部截图</h2><div class="images">${runtime.screenshots.map(item=>imageHtml(item.file,item.name,'reports/2026-11-05')).join('')}</div></section><section><h2>待完成项</h2><ul>${outstanding.map(item=>`<li>${item}</li>`).join('')}</ul><p>本轮使用独立QA账号，已恢复开发工具原会话。未执行真实支付、发送微信消息或Git提交。界面检查和静态配对不替代整项功能验收。</p></section><section><h2>可复核证据</h2>${['runtime','comparison','deployment','source-provenance','public-examples-sync'].map(name=>`<a href="../../${directory}/${name}.json">${name}</a>`).join(' · ')}<p><a href="../总进度与截图对比报告.html">累计总报告</a></p></section></html>`;
  await fs.writeFile(report,standalone);
  const dataFile='reports/总进度与截图对比数据.json', data=await read(dataFile);
  // Preserve all historic modules and notices; replace only this batch when rerun.
  data.modules=data.modules.filter(item=>item.id!=='priorityFlow');
  const historic=data.modules.reduce((sum,item)=>sum+item.frames.length,0), historicPassed=data.modules.reduce((sum,item)=>sum+item.frames.filter(frame=>frame.localGatePassed).length,0);
  data.modules.push({id:'priorityFlow',title:'主流程作品管理与上传',featureIds:['F007','F016','F017','F019'],date:'2026-11-05',comparison:`${directory}/comparison.json`,report,sourceType:original.referenceType,originalOnlineCompared:false,dataContract:'独立高级会员QA、空作品列表、相同初始表单与390×844尺寸',remaining:outstanding,frames});
  const unique=new Map();for(const module of data.modules)for(const frame of module.frames){let row=unique.get(frame.pairKey);if(!row){row={pairKey:frame.pairKey,localGatePassed:frame.localGatePassed,cases:[]};unique.set(frame.pairKey,row);}row.cases.push({name:frame.name,comparison:module.comparison});}
  data.uniquePairs=[...unique.values()];
  Object.assign(data.summary,totals,{checkedAt:comparison.checkedAt,screenshotModules:data.modules.length,pairedStates:historic+frames.length,localGatePassedStates:historicPassed+passed,uniqueImagePairs:unique.size,localGatePassedUniquePairs:data.uniquePairs.filter(item=>item.localGatePassed).length,wholeAppAccepted:false,latestBuildFullRegression:false,historicalPairedStates:historic,historicalPassedStates:historicPassed,currentBatchPairedStates:frames.length,currentBatchPassedStates:passed,currentBatchUIChecks:runtime.steps.length,currentBatchRuntimeScreenshots:runtime.screenshots.length});
  data.summary.failedStates=data.modules.flatMap(module=>module.frames.filter(frame=>!frame.localGatePassed).map(frame=>({name:frame.name,comparison:module.comparison,failures:frame.failures})));
  data.priorityFlow={checkedAt:comparison.checkedAt,report,runtime:`${directory}/runtime.json`,comparison:`${directory}/comparison.json`,goalActive:true,nativePickerMocked:false,actualShareSent:false,originalSessionRestored:true};
  await save(dataFile,data);
  const acceptance=await read('docs/replica-acceptance.json');acceptance.totalProgress=data.summary;
  acceptance.criteria.find(item=>item.id==='V09').standard='只编译微信小程序；腾讯轻量双Fastify/Pino Docker容器＋Cloudflare D1＋腾讯COS，CDN待备案。开发工具后台运行，不置顶；只用官方CLI/SDK，不使用wechatide/MCP/cli agent。不提交或推送Git，本轮不要求手机。';
  acceptance.knownGaps.push('2026-11-05主流程24项UI通过、4组静态配对达标；已补齐作品密码UI及后端，完整分类/媒体编辑/排序/权限组合仍未完成。');
  await save('docs/replica-acceptance.json',acceptance);
  let html=await fs.readFile('reports/总进度与截图对比报告.html','utf8');
  html=html.replace(/<section id="priority-flow-current">[\s\S]*?<\/section>\n?/,'');
  html=html.replace('<div class="cards">',`<section id="priority-flow-current"><h2>最新主流程验收 · 2026-11-05</h2>${intro}<p><a href="2026-11-05/主流程复刻与验收.html">本轮全部截图、4组配对与24项UI检查</a></p></section>\n<div class="cards">`);
  html=html.replace(/<div class="cards">[\s\S]*?<\/div>\s*<p>业务路由[\s\S]*?<\/p>\s*<p>截图累计[\s\S]*?<\/p>\s*<p>当前Todo[\s\S]*?<\/p>/,`<div class="cards"><div class="card"><b>${totals.featureAccepted}/${active.length}</b>有效功能完整验收</div><div class="card"><b>${totals.featurePartial}/${active.length}</b>部分实现与验证</div><div class="card"><b>${totals.featurePending}</b>待推进，另6项暂缓</div><div class="card"><b>${compiledPages}</b>当前编译页面</div></div><p>112条业务路由中${sourceCount}条有实现，${business.length-sourceCount}条缺源码；${totals.businessRouteMapped}条有迁移映射，另10条插件能力路由。源码存在不代表完成迁移。</p><p>截图累计${data.summary.pairedStates}状态，${data.summary.localGatePassedStates}状态达标；去重${unique.size}组，其中${data.summary.localGatePassedUniquePairs}组达标。历史${historic}状态复用，当前构建新增4状态；历史包含暂缓工具能力，不视为最新版或有效范围全量验收。</p><p>当前任务：管理/上传/分享主流程，随后完整分类、排序、媒体编辑、权限分支及其余有效功能。</p>`);
  const statusLabel=item=>item.status==='deferred'?'暂缓（工具模块）':item.status.startsWith('partial')?'部分实现与验证':'待推进';
  html=html.replace(/(<section><h2>53项功能总台账[\s\S]*?<tbody>)[\s\S]*?(<\/tbody>)/,(_,a,b)=>a+ledger.features.map(item=>`<tr><td>${item.id}</td><td>${escape(item.module)}</td><td>${escape(item.name)}</td><td>${statusLabel(item)}</td><td>${item.status==='deferred'?'不纳入本次有效范围':'待完整验收'}</td></tr>`).join('')+b);
  html=html.replace(/(<section><h2>112条业务路由迁移台账[\s\S]*?<tbody>)[\s\S]*?(<\/tbody>)/,(_,a,b)=>a+business.map(item=>`<tr><td>${escape(item.original)}</td><td>${escape(item.target||'待迁移')}</td><td>${escape(item.sourceImplementation)}</td><td>待完整验收</td></tr>`).join('')+b);
  html=html.replace(/(<section><h2>尚待完成的重点<\/h2>)[\s\S]*?(<\/section>)/,(_,a,b)=>a+`<ul>${outstanding.map(item=>`<li>${item}</li>`).join('')}</ul><p>历史截图及其当时的限制保留，不代表当前仍需实机或Cloudflare业务API；本轮以后台模拟器和腾讯双实例为准。</p>`+b);
  await fs.writeFile('reports/总进度与截图对比报告.html',html);
  let checklist=await fs.readFile('docs/全功能对照执行清单.md','utf8');
  const scope='2026-11-05范围更新：有效47项（35项部分实现/验证、12项待推进），工具6项暂缓；仅后台微信开发工具，无需实机。本轮24项UI、4组配对通过；整个目标未完成。源码97/112条有实现，15条缺失。详见累计报告。';
  checklist=checklist.replace(/2026-11-05范围更新：[^\n]*\n\n/,'').replace('# 全功能对照执行清单\n','# 全功能对照执行清单\n\n'+scope+'\n');
  const notes={F016:'正常创建页真实COS选图、保存、列表和游客详情通过；4组静态对照达标，完整视频/编辑组合未验收',F017:'正常UI编辑标题描述、置顶及后端删除通过；自定义拖动排序和全部菜单待完成',F018:'分类展示已测，分类编辑源码已补齐；新增删除及排序迁移待完成',F019:'密码启用、保存、错误拒绝、正确解锁和关闭经UI通过；完整权限组合和访客密码视觉未验收'};
  for(const item of ledger.features){const note=item.status==='deferred'?'工具能力暂缓，本次不纳入有效范围':notes[item.id];if(note)checklist=checklist.replace(new RegExp(`(\\| ${item.id} \\|[^\\n]*\\| )[^|\\n]*(\\|)`),`$1${note} $2`);}
  await fs.writeFile('docs/全功能对照执行清单.md',checklist);
  let todo=await fs.readFile('docs/本轮主流程验收目标.md','utf8');todo=todo.replace('| in_progress |','| completed |').replace(/\| pending \|/g,'| completed |').replace('作品密码、完整分类维护、媒体编辑、拖动排序等若仍未接通，不得计为已验收。','作品密码主流程已接通；完整分类维护、媒体编辑、拖动排序等尚未完成，不能计为已验收。');todo+='\n本轮局部检查已完成，持续目标仍为active；下一子任务：完整作品分类维护（in_progress），其余全量功能与多尺寸验收（pending）。\n';await fs.writeFile('docs/本轮主流程验收目标.md',todo);
  await save(`${directory}/report-check.json`,{checkedAt:comparison.checkedAt,sourceTargetHashesChecked:frames.length*2,runtimeScreenshotHashesChecked:runtime.screenshots.length,frames:frames.length,passed,totals,cumulative:data.summary.pairedStates,cumulativePassed:data.summary.localGatePassedStates,wholeAppAccepted:false,originalSessionRestored:true});
  console.log(JSON.stringify({report,totals,paired:frames.length,passed,cumulative:data.summary.pairedStates,cumulativePassed:data.summary.localGatePassedStates}));
})().catch(error=>{console.error(error);process.exitCode=1;});
