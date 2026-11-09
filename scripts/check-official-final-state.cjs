const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {
  createHash
} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const {
  canonical
} = require('./prepare-home-video-baseline.cjs');
const directory = 'evidence/visual-reference/2026-11-05';
(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/official-baseline-provenance.json`));
  for (const file of source.files) assert.equal(createHash('sha256').update(await fs.readFile(path.join('../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored', file.file))).digest('hex'), file.sha256);
  const views = JSON.parse(await fs.readFile(`${directory}/official-view-extraction.json`));
  for (const file of views.records) assert.equal(createHash('sha256').update(await fs.readFile(file.target)).digest('hex'), file.sha256);
  const owners = JSON.parse(await fs.readFile('backend/.tmp/collaboration-qa-sessions.json'));
  const before = JSON.parse(await fs.readFile('backend/.tmp/collaboration-before-accounts.json'));
  const states = {};
  for (const [mode, owner] of Object.entries(owners)) {
    const request = async endpoint => {
      const response = await fetch('http://127.0.0.1:8787' + endpoint, {
        headers: {
          Authorization: `Bearer ${owner.token}`
        }
      });
      assert.equal(response.status, 200);
      return response.json();
    };
    const account = await request('/v1/me'),
      paths = await request('/v1/me/official-account-paths');
    assert.deepEqual(canonical(account.home), canonical(before[mode].home));
    assert.deepEqual(account.quota, before[mode].quota);
    const delta = account.version - before[mode].version;
    assert.equal(delta, mode === 'noPassword' ? 4 : 0);
    assert.equal(paths.eligible, mode !== 'expired');
    assert(paths.items.every(item => Buffer.from(new URL('https://local/' + item.path).searchParams.get('uid'), 'base64').toString() === owner.homeId));
    states[mode] = {
      eligible: paths.eligible,
      versionDeltaFromPreviousGuideBaseline: delta,
      quota: account.quota
    };
  }
  const compiler = JSON.parse(await fs.readFile('evidence/taro-migration/verification.json'));
  const pages = compiler.pages.length + compiler.subPackages.reduce((sum, pkg) => sum + pkg.pages.length, 0);
  assert.equal(pages, 53);
  assert.equal(JSON.parse(await fs.readFile('project.config.json')).miniprogramRoot, 'dist/');
  const mp = await automator.connect({
    wsEndpoint: 'ws://127.0.0.1:9422'
  });
  let flags;
  try {
    const original = JSON.parse(await fs.readFile('backend/.tmp/collaboration-original-session.json'));
    assert(await mp.evaluate(value => JSON.stringify(wx.getStorageSync('yingji.session') || null) === JSON.stringify(value), original));
    flags = await mp.evaluate(() => Object.fromEntries(['official', 'examples', 'collaboration', 'guide', 'account', 'home-video', 'work-detail'].map(name => [name, Boolean(wx.getStorageSync(name + '.fixture.enabled'))])));
    assert(Object.values(flags).every(value => !value));
    await mp.reLaunch('/pages/home/index');
    assert.equal((await mp.currentPage()).path, 'pages/home/index');
  } finally {
    await mp.disconnect();
  }
  const result = {
    checkedAt: new Date().toISOString(),
    sourceFilesUnchanged: source.files.length,
    extractedViewsPreserved: views.records.length,
    projectRoot: 'dist/',
    compiledPages: pages,
    newBusinessPages: 2,
    compatibilityEntryPages: 3,
    mainBytes: compiler.mainPackageBytes,
    officialBytes: compiler.subPackageBytes['packages/official/'],
    states,
    existingQaContentsRestored: true,
    existingQaQuotasUnchanged: true,
    originalSessionRestored: true,
    fixtureFlags: flags,
    newCosUploads: 0,
    newQaAccounts: 0,
    deployed: false,
    cdnConnected: false,
    guideImages: '原版公开图片地址',
    fallbackWebsite: 'https://www.toshow.cc/',
    formalOfficialAccountBound: false,
    productionCompared: false,
    wholeFeatureAccepted: false
  };
  await fs.writeFile(`${directory}/official-final-state.json`, JSON.stringify(result, null, 2) + '\n');
  console.log(result);
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
