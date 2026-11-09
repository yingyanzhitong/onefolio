const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const destination = '.reference-weapp';
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const qa = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const response = await fetch('http://127.0.0.1:8787/v1/me/work-display', {headers: {Authorization: `Bearer ${qa.token}`}});
  assert.equal(response.status, 200);
  const value = await response.json(), config = value.config;
  const fixture = {
    '/config/queryUserLayoutType': {id: 'qa-layout', configValue: String(config.layoutType)},
    '/config/queryUserShowHeaders': {id: 'qa-headers', configValue: config.showHeaders ? '0' : '1'},
    '/config/queryUserClassifyStyle': {id: 'qa-classify', configValue: String(config.classifyStyle)},
    '/config/queryOpusClassifyShowAll': {id: 'qa-all', configValue: config.hideAll ? '1' : '0'},
    '/config/queryOpusShowPosition': {id: 'qa-position', configValue: String(config.opusShowPosition)},
    '/config/queryOpusShowPositionOption': [],
    '/config/edit': {},
    '/config/updateOpusShowPosition': {},
  };
  const file = `${destination}/fixtures/work-display-editor.js`;
  await fs.writeFile(file, 'module.exports=' + JSON.stringify(fixture) + ';\n', {mode: 0o600});
  const manifest = {preparedAt: new Date().toISOString(), productionCompared: false, referenceType: 'restored-code-local-owner-fixture', files: [], config,
    namePositionOptionsVerified: false, namePositionOptionsFixture: '动态名称选项目录尚未获得成功鉴权响应，以空数组测试空目录状态；不代表原版正常目录为空',
    unresolvedRoutes: ['pages/sub-work/work-sort/index', 'pages/sub-work/work-content/index'],
    adapters: ['本机QA设置快照，所有基准业务请求由本机数据处理', '只在本地对config/edit返回成功，源码更新本地选中态，不调用原版写接口', 'sg-image注册修复，恢复evan-switch组件'],
  };
  for (const relative of ['pages/sub-index/index-room', 'components/evan-switch']) {
    await fs.cp(path.join(source, relative), path.join(destination, relative), {recursive: true});
    for (const file of await fs.readdir(path.join(source, relative))) {
      if (!/\.(js|json|wxss|wxml)$/.test(file)) continue;
      const name = `${relative}/${file}`;
      manifest.files.push({file: name, originalSHA256: createHash('sha256').update(await fs.readFile(path.join(source, name))).digest('hex')});
    }
  }
  const page = `${destination}/pages/sub-index/index-room/index.json`;
  const pageConfig = JSON.parse(await fs.readFile(page));
  pageConfig.usingComponents['sg-image'] = '/components/sg-image/index';
  await fs.writeFile(page, JSON.stringify(pageConfig, null, 2) + '\n');
  let request = await fs.readFile(`${destination}/service/request.js`, 'utf8');
  if (!request.includes('work-display-editor.js')) {
    request = "const workDisplayEditor = require('../fixtures/work-display-editor.js');\n" + request;
    request = request.replace('let data=introductionEditor[key]', 'let data=workDisplayEditor[key]!==undefined?workDisplayEditor[key]:introductionEditor[key]');
    await fs.writeFile(`${destination}/service/request.js`, request);
  }
  manifest.contentSHA256 = createHash('sha256').update(JSON.stringify(config)).digest('hex');
  manifest.assets = JSON.parse(await fs.readFile('backend/.tmp/work-display-assets/manifest.json')).map(({index, url, bytes, sha256}) => ({index, url, bytes, sha256}));
  await fs.writeFile(`${directory}/work-display-baseline-provenance.json`, JSON.stringify(manifest, null, 2) + '\n');
  console.log({pages: 1, nameOptionsVerified: false, config});
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
