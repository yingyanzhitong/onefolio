const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {execFile} = require('node:child_process');
const {promisify} = require('node:util');
const {createHash} = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const run = promisify(execFile);

const directory = 'evidence/visual-reference/2026-11-05';
const scenario = process.env.HOME_NINE_SCENARIO || 'empty';
assert(['empty', 'catalog'].includes(scenario), '未登记的模板9场景');
const suite = process.env.HOME_EMPTY_SUITE || `home-nine-${scenario}`;
const sha = value => createHash('sha256').update(value).digest('hex');

(async () => {
  const homesFile = 'backend/.tmp/reference-homes.json';
  const fixturesFile = '.reference-home-weapp/fixtures/home-cases.js';
  const adapterFile = '.reference-home-weapp/service/request.js';
  const files = [homesFile, fixturesFile, adapterFile];
  const before = await Promise.all(files.map(file => fs.readFile(file, 'utf8')));
  const result = {
    startedAt: new Date().toISOString(),
    suite,
    dataOrigin: scenario === 'catalog' ? 'synthetic-catalog-qa-derived-from-public-cases-27410-and-2140' : 'synthetic-empty-qa-derived-from-public-case-27410',
    scenario,
    originalNativeCompared: false,
    originalPublicResponsesModified: false,
    d1HomeConfigurationModified: false,
    nativeMocksUsed: false,
    temporaryFiles: [],
    passed: false,
  };
  const homes = JSON.parse(before[0]);
  const cases = structuredClone(require('../.reference-home-weapp/fixtures/home-cases.js'));
  const source = cases['27410'];
  source['/opusClassify/list'] = [];
  source['/opusClassify/pageList'] = {...source['/opusClassify/pageList'], items: [], total: 0};
  source['/opus/pageList'] = {...source['/opus/pageList'], items: [], total: 0};
  if (scenario === 'catalog') {
    const original = require('../.reference-home-weapp/fixtures/home-cases.js')['27410'];
    const visibleCategories = original['/opusClassify/list'].filter(item => item.isOpen !== 1 && item.picUrl).slice(0, 2);
    assert.equal(visibleCategories.length, 2);
    source['/opusClassify/list'] = [
      ...visibleCategories,
      {...visibleCategories[0], id: 'qa-nine-cover-empty', name: '未设封面', picUrl: ''},
      {...visibleCategories[0], id: 'qa-nine-category-hidden', name: '隐藏分类', isOpen: 1},
    ];
    const examples = JSON.parse(await fs.readFile('backend/.tmp/example-references.json'));
    const serviceSnapshot = structuredClone(examples.profiles['2140'].responses['/servicePackage/pageList']);
    assert(serviceSnapshot.items.length > 4);
    serviceSnapshot.items[0].servicePackagePics = [];
    source['/servicePackage/pageList'] = serviceSnapshot;
  }
  const originalCases = JSON.parse(await fs.readFile('backend/.tmp/template-cases.json'));
  const input = {'27410': {...originalCases['27410'], responses: source}};
  const {referenceHome} = await import('./reference-home.mjs');
  homes['reference-9'] = referenceHome(input['27410']);
  const adapterMarker = "let data=snapshot[key],type='captured-public-response';";
  assert(before[2].includes(adapterMarker), '源码适配器已变化，先核对再注入空态');
  const temporary = [
    JSON.stringify(homes, null, 2) + '\n',
    'module.exports=' + JSON.stringify(cases) + ';\n',
    before[2].replace(adapterMarker, `let data=snapshot[key],type=activeId==='27410'?'synthetic-${scenario}-qa':'captured-public-response';`),
  ];
  const inputFile = `backend/.tmp/${suite}-cases.json`;
  await fs.writeFile(inputFile, JSON.stringify(input), {mode: 0o600});
  await fs.chmod(inputFile, 0o600);
  const env = {
    ...process.env,
    HOME_CAPTURE_SUITE: suite,
    HOME_BASELINE_SUITE: suite,
    HOME_TEMPLATE_IDS: '9',
    HOME_CASE_ORIGIN: result.dataOrigin,
    HOME_INPUT_CASE_FILE: inputFile,
  };
  try {
    for (const [index, file] of files.entries()) {
      await fs.writeFile(file, temporary[index]);
      result.temporaryFiles.push({file, originalSha256: sha(before[index]), temporarySha256: sha(temporary[index])});
    }
    for (const [name, script, args] of [
      ['restored', 'scripts/capture-home-baseline.cjs', []],
      ['migrated', 'scripts/capture-home-parity.cjs', ['migrated']],
      ['input', 'scripts/check-home-input-contract.mjs', []],
      ['comparison', 'scripts/compare-home-parity.cjs', []],
    ]) {
      if (name === 'migrated') {
        const mp = await automator.connect({wsEndpoint: 'ws://127.0.0.1:9422'});
        const readiness = [];
        try {
          for (let attempt = 0; attempt < 60; attempt++) {
            try {
              const page = await mp.currentPage();
              readiness.push({attempt, path: page?.path});
              if (page?.path === 'pages/home/index') break;
            } catch (error) {
              readiness.push({attempt, error: error.message});
            }
            await new Promise(resolve => setTimeout(resolve, 500));
          }
          assert.equal(readiness.at(-1)?.path, 'pages/home/index', '新版项目根目录尚未加载完成');
        } finally {
          await fs.writeFile(`${directory}/${suite}-target-readiness.json`, JSON.stringify(readiness, null, 2) + '\n');
          await mp.disconnect();
        }
      }
      try {
        const output = await run(process.execPath, [script, ...args], {env, maxBuffer: 1024 * 1024});
        await fs.writeFile(`${directory}/${suite}-${name}.log`, output.stdout + output.stderr);
      } catch (error) {
        await fs.writeFile(`${directory}/${suite}-${name}.log`, (error.stdout || '') + (error.stderr || ''));
        throw error;
      }
      console.log(suite, name);
    }
    const comparison = JSON.parse(await fs.readFile(`${directory}/${suite}-comparison.json`));
    result.visualGatePassed = comparison.localVisualGatePassed;
    const captures = await Promise.all(['restored', 'migrated'].map(kind => fs.readFile(`${directory}/${suite}-${kind}-capture.json`).then(JSON.parse)));
    result.renderedCounts = captures.map((capture, index) => ({
      kind: index === 0 ? 'restored' : 'migrated',
      categories: capture.geometry['template-9-top']['.classify-item']?.length || 0,
      services: capture.geometry['template-9-top']['.combo-item']?.length || 0,
      moreButtons: capture.geometry['template-9-top']['.more']?.length || 0,
    }));
    for (const counts of result.renderedCounts) {
      assert.equal(counts.categories, scenario === 'catalog' ? 2 : 0);
      assert.equal(counts.services, scenario === 'catalog' ? 4 : 0);
      assert.equal(counts.moreButtons, scenario === 'catalog' ? 1 : 0);
    }
    result.passed = true;
  } catch (error) {
    result.failure = error.message;
    process.exitCode = 1;
  } finally {
    result.restoredFiles = [];
    for (const [index, file] of files.entries()) {
      const current = await fs.readFile(file, 'utf8');
      if (current === temporary[index]) await fs.writeFile(file, before[index]);
      const restored = (await fs.readFile(file, 'utf8')) === before[index];
      result.restoredFiles.push({file, restored});
      if (!restored) {result.restoreFailure = '文件在测试期间变化，保留现有内容并等待核对'; process.exitCode = 1;}
    }
    await fs.writeFile(`${directory}/${suite}-scenario.json`, JSON.stringify(result, null, 2) + '\n');
  }
  console.log({suite, captured: result.passed, visualGatePassed: result.visualGatePassed, restoredFiles: result.restoredFiles.every(file => file.restored)});
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
