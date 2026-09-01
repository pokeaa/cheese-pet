// 检查 sailor537 各張精靈「腳」是否在底部：測量最底部不透明像素與畫布底的間距
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const SPRITE_DIR = 'C:/Users/orion.luo/WorkBuddy/2026-08-24-14-24-00/pet/sprites/sailor537/';
const SRC_DIR = 'C:/Users/orion.luo/WorkBuddy/2026-08-24-14-24-00/pet/generated-images/';
const states = ['idle','happy','love','angry','surprise','eat','sleep','roll','hang','wave','shy','jump','dance','beach','travel'];

// 站立型姿勢：腳應在底部；roll(蜷球)/hang(吊起) 例外
const STANDING = new Set(['idle','happy','love','angry','surprise','eat','wave','shy','jump','dance','beach','travel']);

function bottomGapOfPng(png, isSource) {
  const { width, height, data } = png;
  let maxRow = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (isSource) {
        // 來源圖：背景是洋紅(255,0,255)或近白；角色像素非洋紅
        const r = data[i], g = data[i+1], b = data[i+2];
        const isMag = r > 200 && g < 60 && b > 200;
        if (!isMag) { maxRow = y; break; }
      } else {
        if (data[i+3] > 10) { maxRow = y; break; }
      }
    }
  }
  const gap = maxRow < 0 ? height : (height - 1 - maxRow);
  return { height, maxRow, gap, frac: gap / height };
}

console.log('=== PROCESSED (實際顯示) ===');
for (const s of states) {
  const fp = path.join(SPRITE_DIR, s + '.png');
  if (!fs.existsSync(fp)) { console.log(`${s.padEnd(10)} MISSING`); continue; }
  const png = PNG.sync.read(fs.readFileSync(fp));
  const { height, gap, frac } = bottomGapOfPng(png, false);
  const flag = (!STANDING.has(s)) ? '(非站立,免檢)' : (frac > 0.14 ? '  <<< 可能沒腳' : '');
  console.log(`${s.padEnd(10)} H=${height} bottomGap=${gap}px (${(frac*100).toFixed(1)}%)${flag}`);
}

console.log('\n=== SOURCE (出圖原始, 看腳有沒有被畫出/被裁) ===');
for (const s of states) {
  const fp = path.join(SRC_DIR, `sailor537_${s}.png`);
  if (!fs.existsSync(fp)) { console.log(`${s.padEnd(10)} (no source)`); continue; }
  const png = PNG.sync.read(fs.readFileSync(fp));
  const { height, gap, frac } = bottomGapOfPng(png, true);
  const flag = (!STANDING.has(s)) ? '(非站立)' : (frac > 0.12 ? '  <<< 原始圖腳就靠底/被裁風險' : '');
  console.log(`${s.padEnd(10)} H=${height} charBottomGap=${gap}px (${(frac*100).toFixed(1)}%)${flag}`);
}
