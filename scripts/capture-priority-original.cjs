const fs = require('node:fs/promises'), {execFile} = require('node:child_process');
const {promisify} = require('node:util'), {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const cli = '/Applications/wechatwebdevtools.app/Contents/MacOS/cli', run = promisify(execFile);
const directory = 'evidence/priority-flow/2026-11-05';
async function compile() {await run(cli, ['auto', '--project', process.cwd(), '--auto-port', '9425', '--port', '35488', '--trust-project'], {timeout: 60000});}
async function connect() {
  for (let i = 0; i < 10; i++) {try {return await automator.connect({wsEndpoint: 'ws://127.0.0.1:9425'});} catch (error) {if (i === 9) throw error; await new Promise(resolve => setTimeout(resolve, 500));}}
}
(async () => {
  const previous = await fs.readFile('project.config.json', 'utf8');
  const targetDist = 'backend/.tmp/priority-flow/target-dist';
  const result = {checkedAt: new Date().toISOString(), referenceType: 'recovered-original-code-with-explicit-read-only-QA-adapter', originalOnlineCompared: false, screenshotSize: [390, 844], screenshots: [], exceptions: []};
  let mp;
  async function find(page, selector) {
    if (selector === '.m-header') return (await page.$('m-header'))?.$('.m-header');
    if (['.upload-content', '.upload-icon', '.upload-txt', '.upload-info'].includes(selector)) {
      const first = await page.$('first');
      const upload = await first?.$('upload-img') || await first?.$('upload-video');
      return upload?.$(selector);
    }
    if (selector === '.second-content' || selector === '.horitical-wrap') return (await page.$('secord'))?.$(selector);
    if (['.p-work', '.sort-module', '.operate-do', '.empty', '.w__add-btn'].includes(selector)) return (await page.$('work-show'))?.$(selector);
    return page.$(selector);
  }
  async function ready(page, selector) {for (let i = 0; i < 80; i++) {if (await find(page, selector)) return; await page.waitFor(200);} result.pageData = await page.data(); await mp.screenshot({path: `${directory}/baseline-unready.png`}); throw Error('基准元素未就绪 ' + selector);}
  async function shot(name, page, selectors) {
    await page.waitFor(800); const file = `${directory}/original-${name}.png`; await mp.screenshot({path: file});
    const geometry = {};
    for (const selector of selectors) {
      const rect = await mp.evaluate(selector => new Promise(resolve => {
        const query = wx.createSelectorQuery();
        const mapped = selector.startsWith('.upload-') ? `.content >>> ${selector}` : selector === '.m-header' ? 'm-header >>> .m-header' : ['.p-work', '.sort-module', '.operate-do', '.empty', '.w__add-btn'].includes(selector) ? `.p__worklist >>> ${selector}` : selector === '.second-content' ? `.content >>> ${selector}` : selector;
        query.select(mapped).boundingClientRect(value => resolve(value)).exec();
      }), selector);
      if (rect) geometry[selector] = {offset: {left: rect.left, top: rect.top}, size: {width: rect.width, height: rect.height}};
    }
    result.screenshots.push({name, file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex'), geometry});
  }
  try {
    const manifest = JSON.parse(await fs.readFile('.priority-reference-weapp/app.json', 'utf8'));
    manifest.pages = ['qa-reference-start', ...manifest.pages.filter(path => path !== 'qa-reference-start')];
    manifest.entryPagePath = 'qa-reference-start';
    await fs.writeFile('.priority-reference-weapp/app.json', JSON.stringify(manifest, null, 2));
    await fs.writeFile('.priority-reference-weapp/qa-reference-start.js', 'Page({})');
    await fs.writeFile('.priority-reference-weapp/qa-reference-start.wxml', '<view>基准采集准备</view>');
    await fs.writeFile('.priority-reference-weapp/qa-reference-start.json', '{}');
    await fs.cp('.priority-reference-weapp', 'backend/.tmp/priority-flow/baseline-dist', {recursive: true});
    await fs.rename('dist', targetDist);
    await fs.rename('backend/.tmp/priority-flow/baseline-dist', 'dist');
    await compile(); mp = await connect(); mp.on('exception', error => result.exceptions.push(String(error.message)));
    let launched = false;
    for (let i = 0; i < 150; i++) {
      try {if ((await mp.currentPage())?.path === 'qa-reference-start') {launched = true; break;}} catch {}
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    if (!launched) throw Error('基准尚未执行普通编译');
    let page = await mp.reLaunch('/pages/sub-work/edit-work/index'); await ready(page, '.bottom-section'); await page.waitFor(600);
    await shot('create-images-empty', page, ['.m-header', '.upload-content', '.bottom-section', '.upload-icon', '.upload-txt']);
    await mp.evaluate(() => {wx.__priorityFixture.draft({images: [], videoInfo: {url: 'qa-video-tab'}}); return true;});
    page = await mp.navigateTo('/pages/sub-work/edit-work/index'); await ready(page, '.bottom-section'); await page.waitFor(500);
    await shot('create-videos-empty', page, ['.upload-content', '.upload-info', '.bottom-section']);
    await mp.navigateBack(); page = await mp.currentPage(); await page.waitFor(300);
    await mp.evaluate(() => {wx.__priorityFixture.draft({images: [{url: '/static/worklist/placeholder.png', type: 0}], isAllowSave: true}); return true;});
    await page.waitFor(300); await (await page.$('.bottom-section')).tap(); await page.waitFor(500);
    await shot('work-settings', page, ['.second-content', '.horitical-wrap', '.bottom-section']);
    page = await mp.reLaunch('/pages/sub-work/work-content/index'); await page.waitFor(1200);
    await shot('work-management-empty', page, ['.p-work', '.sort-module', '.operate-do', '.empty', '.w__add-btn']);
    result.passed = true;
  } catch (error) {result.failure = error.message; process.exitCode = 1; console.error(error.message);}
  finally {
    if (mp) await mp.disconnect();
    try {await fs.access(targetDist); await fs.rename('dist', 'backend/.tmp/priority-flow/baseline-dist'); await fs.rename(targetDist, 'dist');} catch (error) {result.restoreError = error.message;}
    await fs.writeFile('project.config.json', previous);
    await compile();
    result.projectConfigRestored = (await fs.readFile('project.config.json', 'utf8')) === previous;
    await fs.writeFile(`${directory}/original-capture.json`, JSON.stringify(result, null, 2) + '\n');
  }
  console.log(JSON.stringify({passed: result.passed, screenshots: result.screenshots.length, failure: result.failure, projectConfigRestored: result.projectConfigRestored}));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
