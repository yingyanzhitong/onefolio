const fs = require('node:fs/promises');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const run=promisify(execFile);
const {
  capture
} = require('./capture-home-parity.cjs');
const suite=process.env.HOME_BASELINE_SUITE || 'home-current';
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
(async () => {
  const file = 'project.config.json',
    before = await fs.readFile(file, 'utf8'),
    config = JSON.parse(before);
  const privateFile='project.private.config.json',privateBefore=await fs.readFile(privateFile,'utf8');
  const privateConfig=JSON.parse(privateBefore);
  const privateTemporary=JSON.stringify({...privateConfig,setting:{...privateConfig.setting,compileHotReLoad:false}},null,2)+'\n';
  if (config.miniprogramRoot !== 'dist/') throw new Error('Unexpected project root');
  const temporary = JSON.stringify({
    ...config,
    miniprogramRoot: '.reference-home-weapp/'
  }, null, 2) + '\n';
  let failure;
  try {
    await fs.writeFile(privateFile,privateTemporary);
    const setup = await automator.connect({
      wsEndpoint: 'ws://127.0.0.1:9422'
    });
    try {
      await setup.evaluate(() => {
        wx.__homeBaselineRequests=[];
        return true;
      });
    } finally {
      await setup.disconnect();
    }
    await fs.writeFile(file, temporary);
    if(suite==='home-current'||process.env.HOME_REFERENCE_CLEAN_COMPILE==='1'){
      const cleaned=await run('/Applications/wechatwebdevtools.app/Contents/MacOS/cli',['cache','--clean','compile','--project',process.cwd(),'--port','35488']);
      await fs.writeFile(`evidence/visual-reference/2026-11-05/${suite}-reference-clean-compile.log`,cleaned.stdout+cleaned.stderr);
    }
    const refreshed=await run('/Applications/wechatwebdevtools.app/Contents/MacOS/cli',['reset-fileutils','--project',process.cwd(),'--port','35488']);
    await fs.writeFile(`evidence/visual-reference/2026-11-05/${suite}-reference-reset-fileutils.log`,refreshed.stdout+refreshed.stderr);
    if(process.env.HOME_REFERENCE_CLEAN_FILES==='1'){
      const files=await run('/Applications/wechatwebdevtools.app/Contents/MacOS/cli',['cache','--clean','file','--project',process.cwd(),'--port','35488']);
      await fs.writeFile(`evidence/visual-reference/2026-11-05/${suite}-reference-clean-files.log`,files.stdout+files.stderr);
    }
    const reference = JSON.parse(await fs.readFile('.reference-home-weapp/app.json'));
    const paths = new Set([...reference.pages, ...(reference.subPackages || []).flatMap(group => group.pages.map(page => group.root.replace(/\/$/, '') + '/' + page))]);
    const mp = await automator.connect({
      wsEndpoint: 'ws://127.0.0.1:9422'
    });
    let stable = 0;
    try {
      for (let attempt = 0; attempt < 40 && stable < 2; attempt++) {
        let page, observationError;
        try {
          page = await mp.currentPage();
        } catch (error) {
          observationError = error.message;
        }
        stable = paths.has(page?.path) ? stable + 1 : 0;
        if(attempt===2&&observationError){
          try{
            const warm=await mp.callWxMethod('reLaunch',{url:'/pages/tab-page/pageIndex?userId=22942'});
            await fs.writeFile(`evidence/visual-reference/2026-11-05/${suite}-reference-route-recovery.json`,JSON.stringify({checkedAt:new Date().toISOString(),officialWxReLaunch:true,url:'/pages/tab-page/pageIndex?userId=22942',result:warm},null,2)+'\n');
          }catch(error){await fs.writeFile(`evidence/visual-reference/2026-11-05/${suite}-reference-route-recovery.json`,JSON.stringify({officialWxReLaunch:true,failure:error.message},null,2)+'\n');}
        }
        await fs.writeFile(`evidence/visual-reference/2026-11-05/${suite}-root-readiness.json`, JSON.stringify({
          checkedAt: new Date().toISOString(),
          observedPath: page?.path,
          observationError,
          originalRouteLoaded: stable >= 2,
          foregroundRequested: false
        }, null, 2) + '\n');
        if (stable < 2) await new Promise(resolve => setTimeout(resolve, 3000));
      }
    } finally {
      await mp.disconnect();
    }
    if (stable < 2) throw new Error('Reference root did not finish loading');
    if (process.env.HOME_TEMPLATE5_POPUP === '1') {
      await require('./capture-template5-popup.cjs').capture('restored');
    } else if (process.env.HOME_CAPTURE_METRICS === '1') {
      await require('./measure-template5-layout.cjs').measure('restored');
    } else {
      await capture('restored');
    }
    const cleanup = await automator.connect({
      wsEndpoint: 'ws://127.0.0.1:9422'
    });
    try {
      await cleanup.evaluate(() => {
        delete wx.__homeBaselineRequests;
        return true;
      });
    } finally {
      await cleanup.disconnect();
    }
  } catch (error) {
    failure = error;
  } finally {
    const current = await fs.readFile(file, 'utf8');
    if (current === temporary) await fs.writeFile(file, before);else {
      const changed = JSON.parse(current);
      if (changed.miniprogramRoot === '.reference-home-weapp/') {
        changed.miniprogramRoot = config.miniprogramRoot;
        await fs.writeFile(file, JSON.stringify(changed, null, 2) + '\n');
      }
    }
    if((await fs.readFile(privateFile,'utf8'))===privateTemporary)await fs.writeFile(privateFile,privateBefore);
    await fs.writeFile(`evidence/visual-reference/2026-11-05/${suite}-project-switch.json`, JSON.stringify({
      checkedAt: new Date().toISOString(),
      projectStayedOpen: true,
      foregroundRequested: false,
      originalBytesRestored: (await fs.readFile(file, 'utf8')) === before,
      hotReloadDisabledOnlyDuringReferenceCapture:true,
      privateConfigBytesRestored:(await fs.readFile(privateFile,'utf8'))===privateBefore,
      failure: failure?.message || null
    }, null, 2) + '\n');
  }
  if (failure) throw failure;
})().catch(error => {
  console.error(error.stack);
  process.exitCode = 1;
});
