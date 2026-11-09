const fs = require('node:fs/promises');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const definitions = [{id: 4, uid: 57, entry: 'home-tab'}, {id: 8, uid: 22942, entry: 'home-menu'}, {id: 3, uid: 20, entry: 'direct-empty-branch'}];
async function capture(mp, kind, item) {
  const home = await mp.reLaunch(kind === 'restored' ? `/pages/tab-page/pageIndex?userId=${item.uid}` : `/pages/portfolio/index?home=reference-${item.id}`);
  await home.waitFor(1600);
  if (item.entry === 'home-tab') {
    const root = await home.$(kind === 'restored' ? '[u-i="74c5813f-2"]' : '.theme-4');
    const nav = kind === 'restored' ? await root.$('[u-i="27dc16ca-6"]') : root;
    await (await nav.$$(kind === 'restored' ? '.m-tabbar__item' : '.nav-item'))[2].tap();
  } else if (item.entry === 'home-menu') {
    const root = await home.$(kind === 'restored' ? '[u-i="74c5813f-6"]' : '.theme-8');
    await (await root.$('.open-icon-wrap')).tap(); await home.waitFor(450);
    const menu = kind === 'restored' ? await root.$('[u-i="274f2bc0-6"]') : root;
    await (await menu.$$('.inner-item'))[2].tap();
  } else await mp.navigateTo(kind === 'restored' ? '/pages/tab-page/page-combo' : `/pages/works/index?kind=services&home=reference-${item.id}`);
  let page;
  for (let i = 0; i < 45; i++) {
    page = await mp.currentPage();
    if (page.path === (kind === 'restored' ? 'pages/tab-page/page-combo' : 'pages/works/index')) break;
    await home.waitFor(300);
  }
  if (page.path !== (kind === 'restored' ? 'pages/tab-page/page-combo' : 'pages/works/index')) throw new Error('Service entry did not navigate');
  await page.waitFor(1600);
  const root = kind === 'restored' ? await page.$('[u-i="72b8fa0f-1"]') : await page.$('.service-portfolio');
  const list = await root.$('.combo-content');
  const result = {kind, templateId: item.id, entry: item.entry, capturedAt: new Date().toISOString(), route: page.path, stackDepth: (await mp.pageStack()).length, itemCount: (await root.$$('.combo-item')).length, names: [], prices: [], geometry: {}, screenshots: [], captureSHA256: {}};
  for (const e of await root.$$('.combo-name')) result.names.push(await e.text());
  for (const e of await root.$$('.combo-price')) result.prices.push(await e.text());
  for (const selector of ['.combo-content', '.combo-item', '.combo-name', '.combo-price', '.holder', '.work-empty']) {
    const e = await root.$(selector); if (e) result.geometry[selector] = {size: await e.size(), offset: await e.offset()};
  }
  for (const [position, top] of [['top', 0], ['middle', 200], ['bottom', 100000]]) {
    await list.scrollTo(0, top); await page.waitFor(600);
    const file = `evidence/visual-reference/services-${kind}-${item.id}-${position}.png`;
    await mp.screenshot({path: file}); result.screenshots.push(file);
    result.captureSHA256[file] = createHash('sha256').update(await fs.readFile(file)).digest('hex');
  }
  return result;
}
(async () => {
  const ids = process.argv.find(a => a.startsWith('--ids='))?.slice(6).split(',').map(Number);
  let previous; if (ids) try {previous = JSON.parse(await fs.readFile('evidence/visual-reference/services-capture.json', 'utf8'));} catch (e) {if (e.code !== 'ENOENT') throw e;}
  const result = {referenceType: 'restored-code-local-fixture', productionScreenshot: false, wholeFeatureAccepted: false, cases: previous?.cases.filter(c => !ids.includes(c.templateId)) || [], errors: previous?.errors.filter(c => !ids.includes(c.templateId)) || []};
  const source = await automator.connect({wsEndpoint: `ws://127.0.0.1:${process.env.YINGJI_REFERENCE_AUTOMATION_PORT || 9423}`});
  const target = await automator.connect({wsEndpoint: `ws://127.0.0.1:${process.env.YINGJI_AUTOMATION_PORT || 9422}`});
  try {
    for (const item of definitions.filter(c => !ids || ids.includes(c.id))) {
      const row = {templateId: item.id, captures: []};
      for (const [kind, mp] of [['restored', source], ['migrated', target]]) {
        try {row.captures.push(await capture(mp, kind, item)); console.log(`${kind}: services ${item.id} captured`);}
        catch (e) {result.errors.push({kind, templateId: item.id, error: e.message}); console.log(`${kind}: services ${item.id} failed: ${e.message}`);}
      }
      result.cases.push(row); result.cases.sort((a,b) => a.templateId-b.templateId);
      await fs.writeFile('evidence/visual-reference/services-capture.json', JSON.stringify(result, null, 2) + '\n');
    }
  } finally {await source.disconnect(); await target.disconnect();}
  console.log(JSON.stringify({cases: result.cases.length, errors: result.errors.length}));
})().catch(e => {console.error(e.message); process.exitCode = 1;});
