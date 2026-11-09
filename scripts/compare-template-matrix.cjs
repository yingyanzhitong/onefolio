const fs = require('node:fs/promises');
const sharp = require('../backend/node_modules/sharp');

async function compare(a, b, destination, {cropSystemStatusBar = true, cropTopPixels} = {}) {
  const ma = await sharp(a).metadata(), mb = await sharp(b).metadata();
  if (ma.width !== mb.width || ma.height !== mb.height) throw new Error('Screenshot dimensions differ');
  // Keep the complete bottom area: dark navigation underlines are business content.
  const top = cropSystemStatusBar ? cropTopPixels ?? Math.ceil(47 * ma.width / 390) : 0;
  if (!Number.isInteger(top) || top < 0 || top >= ma.height) throw new Error('Invalid system status area');
  const roi = {left: 0, top, width: ma.width, height: ma.height - top};
  const x = await sharp(a).extract(roi).removeAlpha().raw().toBuffer();
  const y = await sharp(b).extract(roi).removeAlpha().raw().toBuffer();
  const diff = Buffer.alloc(x.length);
  let changed = 0, error = 0, ssim = 0, windows = 0;
  const luma = (buffer, i) => .299 * buffer[i] + .587 * buffer[i + 1] + .114 * buffer[i + 2];
  for (let i = 0; i < x.length; i += 3) {
    let max = 0;
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(x[i + c] - y[i + c]);
      max = Math.max(max, d); error += d; diff[i + c] = Math.min(255, d * 8);
    }
    if (max > 12) changed++;
  }
  for (let by = 0; by < roi.height; by += 8) for (let bx = 0; bx < roi.width; bx += 8) {
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, n = 0;
    for (let dy = 0; dy < 8 && by + dy < roi.height; dy++) for (let dx = 0; dx < 8 && bx + dx < roi.width; dx++) {
      const i = ((by + dy) * roi.width + bx + dx) * 3, u = luma(x, i), v = luma(y, i);
      sx += u; sy += v; sxx += u * u; syy += v * v; sxy += u * v; n++;
    }
    const mx = sx / n, my = sy / n, vx = sxx / n - mx * mx, vy = syy / n - my * my, cov = sxy / n - mx * my;
    ssim += ((2 * mx * my + 6.5025) * (2 * cov + 58.5225)) / ((mx * mx + my * my + 6.5025) * (vx + vy + 58.5225)); windows++;
  }
  await sharp(diff, {raw: {width: roi.width, height: roi.height, channels: 3}}).png().toFile(destination);
  const result = {roi, resized: false, mask: cropSystemStatusBar ? cropTopPixels === undefined ? 'Only top 47 CSS px system status area cropped; full bottom retained; no business mask' : `Only measured top ${top} image px system status area cropped; full bottom retained; no business mask` : 'Entire image compared; no crop or mask', pixelThreshold: 12, changedPixels: changed, pixels: roi.width * roi.height, changedRatio: changed / (roi.width * roi.height), meanAbsoluteChannelError: error / x.length, ssim: ssim / windows, differenceImage: destination};
  result.visualThresholdsMet = result.ssim >= .99 && result.changedRatio <= .01;
  return result;
}

module.exports = {compare};
if (require.main === module) (async () => {
  const capture = JSON.parse(await fs.readFile('evidence/visual-reference/template-matrix-capture.json', 'utf8'));
  const result = {referenceType: capture.referenceType, productionScreenshot: false, wholeAppAccepted: false, method: 'Luminance SSIM, non-overlapping 8x8 windows, population variance, K1=.01 K2=.03 L=255', cases: []};
  for (const item of capture.cases) {
    const a = item.captures.find(c => c.kind === 'restored'), b = item.captures.find(c => c.kind === 'migrated');
    const row = {templateId: item.templateId, name: item.name, geometry: [], frames: [], wholeTemplateAccepted: false};
    if (!a || !b) { row.captureIncomplete = true; result.cases.push(row); continue; }
    for (const [selector, g] of Object.entries(a.geometry)) {
      const target = b.geometry[selector];
      if (!target) {row.geometry.push({selector, missing: true}); continue;}
      const maxError = Math.max(...['width', 'height'].map(k => Math.abs(g.size[k] - target.size[k])), ...['left', 'top'].map(k => Math.abs(g.offset[k] - target.offset[k])));
      row.geometry.push({selector, source: g, target, maxError, withinTwoCSSPixels: maxError <= 2});
    }
    for (let i = 0; i < 3; i++) {
      const frame = {position: ['top', 'middle', 'bottom'][i], source: a.screenshots[i], target: b.screenshots[i]};
      if (a.sameAnimationFrameVerified && b.sameAnimationFrameVerified && !(item.templateId === 9 && i > 0)) {
        Object.assign(frame, await compare(frame.source, frame.target, `evidence/visual-reference/matrix-difference-${item.templateId}-${frame.position}.png`));
      } else {frame.visualThresholdsMet = null; frame.reason = item.templateId === 9 ? 'Animated exploration arrow not synchronized at this scroll position; pixel acceptance not evaluated' : 'Carousel/video frame not synchronized; pixel acceptance not evaluated';}
      row.frames.push(frame);
    }
    result.cases.push(row);
  }
  await fs.writeFile('evidence/visual-reference/template-matrix-comparison.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result.cases.map(c => ({id: c.templateId, geometry: c.geometry.map(g => [g.selector,g.maxError]), frames: c.frames.map(f => ({position: f.position, ssim: f.ssim, changedRatio: f.changedRatio, met: f.visualThresholdsMet}))})), null, 2));
})().catch(e => {console.error(e.message); process.exitCode = 1;});
