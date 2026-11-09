const fs = require('node:fs/promises');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');

async function capture(kind, port, route) {
  const mp = await automator.connect({wsEndpoint: `ws://127.0.0.1:${port}`});
  const result = {kind, route, device: await mp.systemInfo(), frames: []};
  try {
    const page = await mp.reLaunch(route);
    await page.waitFor(1800);
    let root = page;
    if (kind === 'restored') {
      root = null;
      for (const component of await page.$$('.data-v-74c5813f')) {
        if (component.tagName === 'component' && await component.$('.cover-wrap')) {
          root = component;
          break;
        }
      }
    }
    if (!root) throw new Error('Template 3 did not mount');
    const swiper = await root.$('.swiper');
    for (const [name, scrollTop] of [['top', 0], ['middle', 650], ['bottom', 100000]]) {
      await mp.pageScrollTo(scrollTop);
      if (swiper && name === 'top') {
        // Try the real held-touch state; the manifest still requires manual frame verification.
        await swiper.touchstart({touches: [{identifier: 0, clientX: 180, clientY: 220, pageX: 180, pageY: 220}]});
        await swiper.swipeTo(0);
      }
      await page.waitFor(800);
      const path = `evidence/visual-reference/paired-${kind}-template3-${name}.png`;
      await mp.screenshot({path});
      if (swiper && name === 'top') await swiper.touchend({changedTouches: [{identifier: 0, clientX: 180, clientY: 220, pageX: 180, pageY: 220}]});
      const measurements = {};
      for (const selector of ['.cover-wrap', '.work-name', '.classify-items']) {
        const element = await root.$(selector);
        if (element) measurements[selector] = {size: await element.size(), offset: await element.offset()};
      }
      result.frames.push({name, scrollTop, path, measurements});
    }
    return result;
  } finally {
    await mp.disconnect();
  }
}
(async () => {
  const restored = await capture('restored', 9421, '/pages/tab-page/pageIndex?userId=20&isShare=1');
  const migrated = await capture('migrated', 9420, '/pages/portfolio/index?home=reference-3');
  const result = {referenceType: 'restored-code-local-fixture', productionScreenshot: false,
    sameContent: 'Hero and category data match; contact data and interactions are not yet equal.',
    sameAnimationFrameVerified: false,
    pixelComparison: {status: 'not_measured', reason: 'Autoplay frames differ; contact data and navigation also differ.'},
    status: 'not_accepted', restored, migrated};
  await fs.writeFile('evidence/visual-reference/template3-paired-capture.json', JSON.stringify(result, null, 2)+'\n');
  console.log(JSON.stringify({status: result.status, frames: restored.frames.length + migrated.frames.length}));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
