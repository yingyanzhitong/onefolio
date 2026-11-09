const sharp = require('../backend/node_modules/sharp');

async function readArrowPoses(file, wrappers, windowWidth) {
  const {data, info} = await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const scale = info.width / windowWidth;
  const poses = [];
  for (const [index, box] of wrappers.entries()) {
    if (box.top < 0 || box.bottom * scale > info.height) continue;
    const left = Math.max(0, Math.floor((box.left - 8) * scale));
    const right = Math.min(info.width, Math.ceil((box.right + 8) * scale));
    const top = Math.max(0, Math.floor((box.top - 2) * scale));
    const bottom = Math.min(info.height, Math.ceil((box.bottom + 2) * scale));
    let minX = right, maxX = -1, minY = bottom, maxY = -1, darkPixels = 0;
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const offset = (y * info.width + x) * info.channels;
        if (Math.max(data[offset], data[offset + 1], data[offset + 2]) >= 140) continue;
        darkPixels++;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
    poses.push({
      index,
      wrapper: box,
      analysisRegion: {left, right, top, bottom},
      darkPixelThreshold: 140,
      darkPixels,
      detected: darkPixels > 0,
      bounds: darkPixels ? {
        left: minX / scale,
        top: minY / scale,
        width: (maxX - minX + 1) / scale,
        height: (maxY - minY + 1) / scale,
      } : null,
    });
  }
  return poses;
}

function matchArrowPoses(source, target) {
  if (!source || source.length !== target.length) return {passed: false, reason: 'visible-arrow-count'};
  const comparisons = source.map((previous, index) => {
    const current = target[index];
    if (!previous.detected || !current.detected || previous.index !== current.index) {
      return {index, passed: false, reason: 'arrow-not-detected-or-index-mismatch'};
    }
    const positionAndSizeErrors = ['left', 'top', 'width', 'height'].map(key => Math.abs(previous.bounds[key] - current.bounds[key]));
    const rightError = Math.abs(previous.bounds.left + previous.bounds.width - current.bounds.left - current.bounds.width);
    const bottomError = Math.abs(previous.bounds.top + previous.bounds.height - current.bounds.top - current.bounds.height);
    const maxError = Math.max(...positionAndSizeErrors, rightError, bottomError);
    return {index: previous.index, source: previous.bounds, target: current.bounds, maxError, passed: maxError <= 1};
  });
  return {passed: comparisons.every(item => item.passed), comparisons};
}

module.exports = {readArrowPoses, matchArrowPoses};
