const fs = require('node:fs/promises');
const {compare} = require('./compare-template-matrix.cjs');
(async () => {
  const capture = JSON.parse(await fs.readFile('evidence/visual-reference/menu8-capture.json', 'utf8'));
  const a = capture.captures.find(c => c.kind === 'restored'), b = capture.captures.find(c => c.kind === 'migrated');
  if (!a || !b) throw new Error('Both menu captures required');
  const result = {referenceType: capture.referenceType, productionScreenshot: false, wholeTemplateAccepted: false, frames: []};
  result.geometryMatches = JSON.stringify(a.geometry) === JSON.stringify(b.geometry);
  result.flowsMatch = a.initialCategories === b.initialCategories && a.collapsedCategories === 0 && b.collapsedCategories === 0 && a.expandedCategories === b.expandedCategories && a.closed && b.closed && a.filteredItems === b.filteredItems && a.filteredItems > 0 && JSON.stringify(a.selectedCategories) === JSON.stringify(b.selectedCategories);
  for (let i = 0; i < 3; i++) {
    const state = ['open', 'collapsed', 'closed'][i];
    result.frames.push({state, ...await compare(a.screenshots[i], b.screenshots[i], `evidence/visual-reference/menu8-difference-${state}.png`)});
  }
  await fs.writeFile('evidence/visual-reference/menu8-comparison.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result.frames.map(f => ({state: f.state, ssim: f.ssim, changedRatio: f.changedRatio, met: f.visualThresholdsMet}))));
})().catch(e => {console.error(e.message); process.exitCode = 1;});
