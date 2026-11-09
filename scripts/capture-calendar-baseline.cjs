const fs = require('node:fs/promises');
const {
  capture
} = require('./capture-calendar-pages.cjs');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
(async () => {
  const file = 'project.config.json',
    before = await fs.readFile(file, 'utf8'),
    config = JSON.parse(before);
  if (config.miniprogramRoot !== 'dist/') throw new Error('Unexpected project root');
  const temporary = JSON.stringify({
    ...config,
    miniprogramRoot: '.reference-weapp/'
  }, null, 2) + '\n';
  let failure;
  try {
    const setup = await automator.connect({
      wsEndpoint: 'ws://127.0.0.1:9422'
    });
    try {
      await setup.evaluate(() => {
        wx.setStorageSync('calendar.fixture.enabled', true);
        return true;
      });
    } finally {
      await setup.disconnect();
    }
    await fs.writeFile(file, temporary);
    const reference = JSON.parse(await fs.readFile('.reference-weapp/app.json'));
    const paths = new Set([...reference.pages, ...(reference.subPackages || []).flatMap(group => group.pages.map(page => group.root.replace(/\/$/, '') + '/' + page))]);
    const mp = await automator.connect({
      wsEndpoint: 'ws://127.0.0.1:9422'
    });
    let stable = 0;
    try {
      for (let attempt = 0; attempt < 120 && stable < 2; attempt++) {
        let page, observationError;
        try {
          page = await mp.currentPage();
        } catch (error) {
          observationError = error.message;
        }
        stable = paths.has(page?.path) ? stable + 1 : 0;
        await fs.writeFile('evidence/visual-reference/2026-11-05/calendar-root-readiness.json', JSON.stringify({
          checkedAt: new Date().toISOString(),
          observedPath: page?.path,
          observationError,
          originalRouteLoaded: stable >= 2,
          foregroundRequested: false
        }, null, 2) + '\n');
        if (stable < 2) await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } finally {
      await mp.disconnect();
    }
    if (stable < 2) throw new Error('Reference root did not finish loading');
    await capture('restored');
    const cleanup = await automator.connect({
      wsEndpoint: 'ws://127.0.0.1:9422'
    });
    try {
      await cleanup.evaluate(() => {
        wx.removeStorageSync('calendar.fixture.enabled'); wx.removeStorageSync('calendar.fixture.current');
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
      if (changed.miniprogramRoot === '.reference-weapp/') {
        changed.miniprogramRoot = config.miniprogramRoot;
        await fs.writeFile(file, JSON.stringify(changed, null, 2) + '\n');
      }
    }
    await fs.writeFile('evidence/visual-reference/2026-11-05/calendar-project-switch.json', JSON.stringify({
      checkedAt: new Date().toISOString(),
      projectStayedOpen: true,
      foregroundRequested: false,
      originalBytesRestored: (await fs.readFile(file, 'utf8')) === before,
      failure: failure?.message || null
    }, null, 2) + '\n');
  }
  if (failure) throw failure;
})().catch(error => {
  console.error(error.stack);
  process.exitCode = 1;
});
