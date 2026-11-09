const fs = require('node:fs/promises');
const path = require('node:path');
const {
  createHash
} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const directory = 'evidence/visual-reference/2026-11-05';
(async () => {
  const owner = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const files = [];
  for (const route of ['no-public', 'path-list']) {
    for (const extension of ['js', 'json', 'wxml', 'wxss']) {
      const file = `pages/common/${route}/index.${extension}`,
        bytes = await fs.readFile(path.join(source, file));
      await fs.mkdir(path.dirname(path.join('.reference-weapp', file)), {
        recursive: true
      });
      await fs.writeFile(path.join('.reference-weapp', file), bytes);
      files.push({
        file,
        sha256: createHash('sha256').update(bytes).digest('hex')
      });
    }
    const file = `.reference-weapp/pages/common/${route}/index.json`,
      config = JSON.parse(await fs.readFile(file));
    if (config.usingComponents?.['sg-image']) config.usingComponents['sg-image'] = '/components/sg-image/index';
    await fs.writeFile(file, JSON.stringify(config, null, 2) + '\n');
  }
  let app = await fs.readFile('.reference-weapp/app.js', 'utf8');
  const start = '// OFFICIAL_FIXTURE_START',
    end = '// OFFICIAL_FIXTURE_END';
  if (app.includes(start)) app = app.slice(0, app.indexOf(start)) + app.slice(app.indexOf(end) + end.length + 1);
  app = app.replace('m().app.mount("#app")', `${start}\nif(wx.getStorageSync('official.fixture.enabled')){s.store.commit('setUserInfo',{uuid:${JSON.stringify(owner.homeId)},mobile:'18800001105'});s.store.commit('setVipInfo',2);wx.setStorageSync('USER_GUIDE',true);}\n${end}\nm().app.mount("#app")`);
  await fs.writeFile('.reference-weapp/app.js', app);
  await fs.writeFile(`${directory}/official-baseline-provenance.json`, JSON.stringify({
    preparedAt: new Date().toISOString(),
    referenceType: 'restored-code-local-fixture',
    files,
    adapters: ['原始JS/WXML/WXSS保留，还原副本JSON的sg-image登记路径修正；八份原始文件哈希记录', '显式official.fixture.enabled时使用同一个本机QA主页ID及高级会员状态', '说明图片使用原版公开URL，不向原版发送写入', '新版路径增加实际Taro兼容入口；备用网址仍为原版官网'],
    productionCompared: false,
    wholeFeatureAccepted: false
  }, null, 2) + '\n');
  console.log({
    sourceFiles: files.length
  });
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
