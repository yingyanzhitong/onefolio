const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');

const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const directory = 'evidence/visual-reference/2026-11-04';
const hash = value => createHash('sha256').update(value).digest('hex');

(async () => {
  const documents = {};
  for (const type of ['terms', 'privacy']) {
    const response = await fetch(`http://127.0.0.1:8787/v1/public/legal/${type}`);
    if (response.status !== 200) throw Error('本机测试协议读取失败');
    documents[type] = await response.json();
    if (documents[type].version !== 'qa-auth-20261104') throw Error('仅允许显式测试协议作为自动验收数据');
  }
  const files = [];
  for (const relative of ['pages/common/login-select', 'pages/common/login', 'pages/common/common-page', 'pages/common/base-info', 'components/m-input']) {
    await fs.cp(path.join(source, relative), path.join('.reference-weapp', relative), {recursive: true});
    for (const name of await fs.readdir(path.join(source, relative))) {
      if (/\.(js|json|wxml|wxss)$/.test(name)) files.push({file: `${relative}/${name}`, sha256: hash(await fs.readFile(path.join(source, relative, name)))});
    }
    const configFile = path.join('.reference-weapp', relative, 'index.json');
    const config = JSON.parse(await fs.readFile(configFile));
    config.usingComponents['sg-image'] = '/components/sg-image/index';
    await fs.writeFile(configFile, JSON.stringify(config, null, 2) + '\n');
  }
  const fixture = `const documents=${JSON.stringify(documents)};
exports.respond=key=>{
 if(!wx.getStorageSync('account.fixture.enabled'))return {matched:false};
 if(key==='/config/queryPrivacyPolicy')return {matched:true,data:documents.privacy.html};
 if(key==='/config/queryUserTermsConfig')return {matched:true,data:documents.terms.html};
 return {matched:false};
};\n`;
  await fs.writeFile('.reference-weapp/fixtures/account.js', fixture, {mode: 0o600});
  let adapter = await fs.readFile('.reference-weapp/service/request.js', 'utf8');
  if (!adapter.includes("const account = require('../fixtures/account.js');")) {
    adapter = "const account = require('../fixtures/account.js');\n" + adapter;
    adapter = adapter.replace(' let data=homeVideoSnapshot.matched?', ' const accountSnapshot=account.respond(key);\n let data=accountSnapshot.matched?accountSnapshot.data:homeVideoSnapshot.matched?');
    await fs.writeFile('.reference-weapp/service/request.js', adapter);
  }
  let app = await fs.readFile('.reference-weapp/app.js', 'utf8');
  const marker = '// ACCOUNT_FIXTURE_START', end = '// ACCOUNT_FIXTURE_END';
  if (app.includes(marker)) app = app.slice(0, app.indexOf(marker)) + app.slice(app.indexOf(end) + end.length + 1);
  const injection = `${marker}\nif(wx.getStorageSync('account.fixture.enabled'))s.store.commit('setUserInfo',{uuid:'qa-account-20261104',mobile:'18800001104'});\n${end}\n`;
  app = app.replace('m().app.mount("#app")', injection + 'm().app.mount("#app")');
  await fs.writeFile('.reference-weapp/app.js', app);
  await fs.writeFile(`${directory}/account-baseline-provenance.json`, JSON.stringify({
    preparedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false,
    referenceType: 'restored-code-local-fixture', files, fixtureSHA256: hash(fixture),
    documentSHA256: hash(JSON.stringify(documents)),
    adapters: ['仅在显式account.fixture.enabled下初始化合成手机号和协议响应', '四页业务JS/WXML/WXSS保持提取版本，组件JSON的sg-image路径修正为绝对路径', '密码视觉测试使用公开合成字符串，不使用真实QA密码', '本机测试协议不代表原版线上协议，未执行原版登录或上传'],
  }, null, 2) + '\n');
  console.log({sourcePages: 4, sourceFiles: files.length, testDocuments: 2});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
