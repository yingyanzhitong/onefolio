const fs = require('node:fs/promises');
const path = require('node:path');
const {
  createHash
} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const directory = 'evidence/visual-reference/2026-11-05';
(async () => {
  const snapshot = JSON.parse(await fs.readFile('backend/.tmp/example-references.json'));
  const files = [];
  for (const extension of ['js', 'json', 'wxml', 'wxss']) {
    const file = `pages/sub-index/user-example/index.${extension}`,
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
  const configuration = '.reference-weapp/pages/sub-index/user-example/index.json',
    config = JSON.parse(await fs.readFile(configuration));
  if (config.usingComponents?.['sg-image']) config.usingComponents['sg-image'] = '/components/sg-image/index';
  await fs.writeFile(configuration, JSON.stringify(config, null, 2) + '\n');
  const payload = {
    types: snapshot.types,
    entries: snapshot.entries
  };
  const fixture = `const snapshot=${JSON.stringify(payload)};\nexports.respond=(key,body)=>{if(!wx.getStorageSync('examples.fixture.enabled'))return {matched:false};if(key==='/caseReferralType/list')return {matched:true,data:snapshot.types};if(key==='/caseReferral/pageList'){const id=body.param?.caseTypeId,items=snapshot.entries.filter(item=>!id||String(item.caseTypeId)===String(id)),start=((body.pageIndex||1)-1)*(body.pageSize||10);return {matched:true,data:{items:items.slice(start,start+(body.pageSize||10)),total:items.length}};}return {matched:false};};\n`;
  await fs.writeFile('.reference-weapp/fixtures/examples.js', fixture, {
    mode: 0o600
  });
  let adapter = await fs.readFile('.reference-weapp/service/request.js', 'utf8');
  if (!adapter.includes("const examples = require('../fixtures/examples.js');")) {
    adapter = "const examples = require('../fixtures/examples.js');\n" + adapter;
    adapter = adapter.replace(' let data=collaborationSnapshot.matched?', ' const examplesSnapshot=examples.respond(key,body);\n let data=examplesSnapshot.matched?examplesSnapshot.data:collaborationSnapshot.matched?');
    if (!adapter.includes('examplesSnapshot.matched?')) throw Error('基准适配位置不匹配');
    await fs.writeFile('.reference-weapp/service/request.js', adapter);
  }
  await fs.writeFile(`${directory}/examples-baseline-provenance.json`, JSON.stringify({
    preparedAt: new Date().toISOString(),
    referenceType: 'restored-code-with-public-snapshot',
    sourceFiles: files,
    fixtureSHA256: createHash('sha256').update(fixture).digest('hex'),
    adapters: ['原始业务JS/WXML/WXSS保留，sg-image组件JSON路径修正', '仅显式examples.fixture.enabled时返回相同公开目录快照', '目录内容来自无Authentication公开只读接口，非原版线上截图'],
    productionCompared: false,
    wholeFeatureAccepted: false
  }, null, 2) + '\n');
  console.log({
    sourceFiles: files.length,
    entries: snapshot.entries.length
  });
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
