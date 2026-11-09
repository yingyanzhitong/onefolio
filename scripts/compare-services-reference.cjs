const fs = require('node:fs/promises');
const {compare} = require('./compare-template-matrix.cjs');
(async () => {
  const capture = JSON.parse(await fs.readFile('evidence/visual-reference/services-capture.json', 'utf8'));
  const result = {referenceType: capture.referenceType, productionScreenshot: false, wholeFeatureAccepted: false, cases: []};
  for (const c of capture.cases) {
    const a = c.captures.find(x => x.kind === 'restored'), b = c.captures.find(x => x.kind === 'migrated');
    if (!a || !b) continue;
    const row = {templateId: c.templateId, entry: a.entry, itemCountMatches: a.itemCount === b.itemCount, namesMatch: JSON.stringify(a.names) === JSON.stringify(b.names), pricesMatch: JSON.stringify(a.prices) === JSON.stringify(b.prices), geometry: [], frames: [], wholeFeatureAccepted: false};
    for (const [selector, g] of Object.entries(a.geometry)) {
      const target = b.geometry[selector];
      if (!target) {row.geometry.push({selector, missing: true}); continue;}
      const maxError = Math.max(...['width','height'].map(k => Math.abs(g.size[k]-target.size[k])), ...['left','top'].map(k => Math.abs(g.offset[k]-target.offset[k])));
      row.geometry.push({selector, source: g, target, maxError, withinTwoCSSPixels: maxError <= 2});
    }
    for (let i=0; i<3; i++) {
      const position = ['top','middle','bottom'][i];
      row.frames.push({position, source: a.screenshots[i], target: b.screenshots[i], ...await compare(a.screenshots[i],b.screenshots[i],`evidence/visual-reference/services-difference-${c.templateId}-${position}.png`)});
    }
    result.cases.push(row);
  }
  await fs.writeFile('evidence/visual-reference/services-comparison.json',JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result.cases.map(c=>({template:c.templateId,items:c.itemCountMatches,names:c.namesMatch,prices:c.pricesMatch,geometryFailures:c.geometry.filter(g=>!g.withinTwoCSSPixels).map(g=>[g.selector,g.maxError]),frames:c.frames.map(f=>({position:f.position,ssim:f.ssim,diff:f.changedRatio,met:f.visualThresholdsMet}))})),null,2));
})().catch(e=>{console.error(e.message);process.exitCode=1});
