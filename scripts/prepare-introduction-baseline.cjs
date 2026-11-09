const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored';
const destination = '.reference-weapp';
const directory = 'evidence/visual-reference/2026-11-04';
(async () => {
  const qa = JSON.parse(await fs.readFile('backend/.tmp/profile-qa-session.json'));
  const response = await fetch('http://127.0.0.1:8787/v1/me', {headers: {Authorization: `Bearer ${qa.token}`}});
  assert.equal(response.status, 200);
  const {home} = await response.json();
  const value = home.brandIntroduction || {};
  const article = {id: 'qa-introduction', title: value.title || '', subtitle: value.subtitle || '', coverImage: value.cover || '',
    synopsis: value.synopsis || '', textAlign: value.textAlign || 'left', imageTextDetailsInfos: (value.images || []).map((url, index) => ({id: `qa-intro-${index}`, url}))};
  const fixture = {'/imageText/getCurrentLogin': article,
    '/homeCoverVideo/getCurrentLogin': {homeCoverInfos: home.covers.map((url, index) => ({id: `cover-${index}`, url})), homeVideoInfo: value.videoUrl ? {id: 'qa-intro-video', url: value.videoUrl} : null}};
  fixture['/home/homeChild1'] = {homeName: home.name, logoUrl: home.logo, homePageCompletion: null};
  fixture['/home/homeChild2'] = {homeCoverVideoVo: fixture['/homeCoverVideo/getCurrentLogin']};
  const fixturePath = `${destination}/fixtures/introduction-editor.js`;
  await fs.writeFile(fixturePath, 'module.exports=' + JSON.stringify(fixture) + ';\n', {mode: 0o600});
  await fs.chmod(fixturePath, 0o600);
  let request = await fs.readFile(`${destination}/service/request.js`, 'utf8');
  if (!request.includes('introduction-editor.js')) {
    request = "const introductionEditor = require('../fixtures/introduction-editor.js');\n" + request;
    request = request.replace('let data=coverEditor[key]', 'let data=introductionEditor[key]!==undefined?introductionEditor[key]:coverEditor[key]');
    await fs.writeFile(`${destination}/service/request.js`, request);
  }
  const manifest = {preparedAt: new Date().toISOString(), productionCompared: false, referenceType: 'restored-code-local-owner-fixture', files: [],
    adapters: ['独立本机QA账号相同品牌介绍数据；所有基准业务请求由本机快照处理', '补齐管理入口homeChild1、homeChild2所需快照，完成度保留未知', '补齐缺失JSON组件注册', '签名COS图片跳过原站图片处理参数'],
    missingVisitorSource: 'pages/sub-work/ad-intro/index', imageCount: article.imageTextDetailsInfos.length};
  const components = ['pages/sub-index/brand-intro', 'pages/sub-index/img-txt', 'components/m-textarea', 'components/tui-ui/tab', 'components/video-player', 'components/uploadPop'];
  for (const relative of components) {
    await fs.cp(path.join(source, relative), path.join(destination, relative), {recursive: true});
    async function record(folder) {
      for (const entry of await fs.readdir(path.join(source, folder), {withFileTypes: true})) {
        const name = `${folder}/${entry.name}`;
        if (entry.isDirectory()) await record(name);
        else if (/\.(js|json|wxss|wxml)$/.test(name)) {
          const bytes = await fs.readFile(path.join(source, name));
          manifest.files.push({file: name, originalSHA256: createHash('sha256').update(bytes).digest('hex')});
        }
      }
    }
    await record(relative);
  }
  await fs.writeFile(`${destination}/pages/sub-index/brand-intro/index.json`, JSON.stringify({navigationStyle: 'custom', usingComponents: {'m-header': '/components/m-header/index', 'horitical-item': '/components/horitical-item/index'}}, null, 2) + '\n');
  for (const relative of ['components/m-textarea/index.json', 'components/tui-ui/tab/tui-tab.json', 'components/video-player/index.json', 'components/uploadPop/index.json', 'pages/sub-index/img-txt/ui/index-video.json']) {
    const config = JSON.parse(await fs.readFile(`${destination}/${relative}`, 'utf8'));
    if (config.usingComponents) config.usingComponents['sg-image'] = '/components/sg-image/index';
    await fs.writeFile(`${destination}/${relative}`, JSON.stringify(config, null, 2) + '\n');
  }
  const pagePath = `${destination}/pages/sub-index/brand-intro/index.js`;
  let page = await fs.readFile(pagePath, 'utf8');
  assert(page.includes('c: n.value + "?imageView2/1/w/600/h/400/q/85"'));
  page = page.replace('c: n.value + "?imageView2/1/w/600/h/400/q/85"', 'c: n.value.includes("q-signature=") ? n.value : n.value + "?imageView2/1/w/600/h/400/q/85"');
  await fs.writeFile(pagePath, page);
  const canonical = {...value, cover: (value.cover || '').split('?')[0], images: (value.images || []).map(url => url.split('?')[0]), videoUrl: (value.videoUrl || '').split('?')[0]};
  manifest.contentSHA256 = createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
  manifest.asset = {source: 'https://image.toshow.cc/1/homeCover/1706255911_2EFD9MOn7SXQ63deb20b7c26c953b401b14a14cf2961.png', file: 'src/assets/original/reference/introduction-video-upload.png', sha256: createHash('sha256').update(await fs.readFile('src/assets/original/reference/introduction-video-upload.png')).digest('hex')};
  await fs.writeFile(`${directory}/introduction-baseline-provenance.json`, JSON.stringify(manifest, null, 2) + '\n');
  console.log({sourcePages: 2, imageCount: manifest.imageCount, productionCompared: false});
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
