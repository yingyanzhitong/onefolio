const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const directory = 'evidence/visual-reference/2026-11-05';

(async () => {
  const snapshot = JSON.parse(await fs.readFile('backend/.tmp/onboarding-source.json'));
  const files = [];
  for (const prefix of ['pages/common/introduce/index', 'components/m-header/index', 'components/sg-image/index']) {
    for (const extension of ['js','json','wxml','wxss']) {
      const file = `${prefix}.${extension}`, bytes = await fs.readFile(path.join(source,file));
      files.push({file,sha256:createHash('sha256').update(bytes).digest('hex')});
      await fs.mkdir(path.dirname(path.join('.reference-weapp',file)),{recursive:true});
      await fs.writeFile(path.join('.reference-weapp',file),bytes);
    }
  }
  for (const componentFile of ['.reference-weapp/pages/common/introduce/index.json', '.reference-weapp/components/sg-image/index.json', '.reference-weapp/components/m-header/index.json']) {
    const component = JSON.parse(await fs.readFile(componentFile));
    component.usingComponents['sg-image'] = '/components/sg-image/index';
    await fs.writeFile(componentFile, JSON.stringify(component,null,2)+'\n');
  }
  const pageWxml='.reference-weapp/pages/common/introduce/index.wxml';
  await fs.writeFile(pageWxml,(await fs.readFile(pageWxml,'utf8')).replace('<m-header ', '<m-header class="onboarding-header-reference" '));
  // 该公开接口在显式取证模式下固定为原版实际返回值。
  await fs.writeFile('.reference-weapp/fixtures/onboarding.js', `exports.respond=key=>wx.getStorageSync('onboarding.fixture.enabled')&&key==='/config/queryHomeIntroduce'?{matched:true,data:${JSON.stringify(snapshot.body.data)}}:{matched:false};\n`);
  let request = await fs.readFile('.reference-weapp/service/request.js','utf8');
  if (!request.includes("require('../fixtures/onboarding.js')")) {
    request = "const onboarding = require('../fixtures/onboarding.js');\n" + request;
    request = request.replace(' let data=', ' const onboardingSnapshot=onboarding.respond(key);\n let data=onboardingSnapshot.matched?onboardingSnapshot.data:');
    await fs.writeFile('.reference-weapp/service/request.js',request);
  }
  await fs.writeFile(`${directory}/onboarding-source-response.json`,JSON.stringify({...snapshot,originalWrites:false,catalogueObservedAt:snapshot.observedAt},null,2)+'\n');
  await fs.writeFile(`${directory}/onboarding-baseline-provenance.json`,JSON.stringify({preparedAt:new Date().toISOString(),files,referenceType:'restored-code-local-public-snapshot',originalWrites:false,originalNativeCompared:false,wholeFeatureAccepted:false,adapters:['公开介绍接口使用本次只读返回的四项原始数据，其原版format仍执行','显式onboarding.fixture.enabled开关，未替换原生Swiper或图片API','页面JS/WXSS保持原样；页面、sg-image和m-header三个JSON修正sg-image登记路径','还原副本m-header宿主仅增加无样式的onboarding-header-reference取证类名；原始WXML不改，另保留添加前截图检查其视觉影响','首次工作台取证临时移除并恢复还原副本TOKEN_STR，避免遗留取证登录刷新覆盖首跳；未改原生登录接口']},null,2)+'\n');
  console.log({sourceFiles:files.length,slides:snapshot.body.data.length});
})().catch(error=>{console.error(error.message);process.exitCode=1;});
