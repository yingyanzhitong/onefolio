const fs = require('node:fs/promises');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');

async function capture(mp, kind) {
  const page = await mp.reLaunch(kind === 'restored' ? '/pages/tab-page/pageIndex?userId=22942' : '/pages/portfolio/index?home=reference-8');
  await page.waitFor(2200);
  const home = await page.$(kind === 'restored' ? '[u-i="74c5813f-6"]' : '.theme-8');
  await (await home.$('.open-icon-wrap')).tap(); await page.waitFor(500);
  const root = kind === 'restored' ? await home.$('[u-i="274f2bc0-6"]') : home;
  const popup = await root.$('.m-popup');
  if (!popup) throw new Error('Menu failed to open');
  const result = {kind, screenshots: [], captureSHA256: {}, geometry: {}};
  for (const selector of ['.m-popup', '.m-popup__wrapper', '.avatar-wrap', '.avatar', '.avatar-wrap .name']) {
    const element = await root.$(selector);
    result.geometry[selector] = {size: await element.size(), offset: await element.offset()};
  }
  async function screenshot(state) {
    const file = `evidence/visual-reference/menu8-${kind}-${state}.png`;
    await mp.screenshot({path: file}); result.screenshots.push(file);
    result.captureSHA256[file] = createHash('sha256').update(await fs.readFile(file)).digest('hex');
  }
  result.initialCategories = (await root.$$('.classify-item')).length;
  await screenshot('open');
  let menus = await root.$$('.inner-item');
  await menus[1].tap(); await page.waitFor(400);
  result.collapsedCategories = (await root.$$('.classify-item')).length;
  await screenshot('collapsed');
  menus = await root.$$('.inner-item');
  await menus[1].tap(); await page.waitFor(400);
  result.expandedCategories = (await root.$$('.classify-item')).length;
  await (await root.$('.popup-mask')).tap(); await page.waitFor(500);
  result.closed = !(await root.$('.m-popup'));
  await screenshot('closed');
  await (await home.$('.open-icon-wrap')).tap(); await page.waitFor(500);
  const categories = await root.$$('.classify-item');
  await categories[0].tap();
  for (let i = 0; i < 50; i++) {
    const current = await mp.currentPage();
    if (current.path !== page.path) {result.categoryDestination = current.path; result.categoryQuery = current.query; break;}
    await page.waitFor(300);
  }
  if (!result.categoryDestination) throw new Error('Category did not navigate');
  const destination = await mp.currentPage();
  await destination.waitFor(1500);
  const works = kind === 'restored' ? await destination.$('[u-i="e56389c0-0"]') : destination;
  if (!works) throw new Error('Destination work list did not mount');
  result.filteredItems = (await works.$$('.list-item')).length;
  result.selectedCategories = [];
  for (const selected of await works.$$('.sort-item.active')) result.selectedCategories.push(await selected.text());
  await screenshot('category-destination');
  result.stackDepth = (await mp.pageStack()).length;
  return result;
}
(async () => {
  const result = {referenceType: 'restored-code-local-fixture', productionScreenshot: false, wholeTemplateAccepted: false, captures: []};
  for (const [kind, port] of [['restored', process.env.YINGJI_REFERENCE_AUTOMATION_PORT || 9421], ['migrated', process.env.YINGJI_AUTOMATION_PORT || 9420]]) {
    const mp = await automator.connect({wsEndpoint: `ws://127.0.0.1:${port}`});
    try {result.captures.push(await capture(mp, kind)); console.log(`${kind} menu captured`);}
    finally {await mp.disconnect();}
    await fs.writeFile('evidence/visual-reference/menu8-capture.json', JSON.stringify(result, null, 2) + '\n');
  }
})().catch(e => {console.error(e.message); process.exitCode = 1;});
