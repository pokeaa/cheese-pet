const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const size = 16;
const png = new PNG({ width: size, height: size });

function set(x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const i = (y * size + x) * 4;
  png.data[i] = r; png.data[i + 1] = g; png.data[i + 2] = b; png.data[i + 3] = a;
}

function fillCircle(cx, cy, rad, r, g, b) {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= rad * rad) set(x, y, r, g, b);
    }
  }
}

// 16x16 图标：奶油色圆底 (#FFF8E7) + 棕色小 "C" (#8B5A3C)
fillCircle(7.5, 7.5, 7.2, 255, 248, 231);
// 画一个开口向右的小 C
const cColor = [139, 90, 60];
const centerX = 7.5, centerY = 7.5, outerR = 4.5, innerR = 2.5;
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const dx = x - centerX, dy = y - centerY;
    const d2 = dx * dx + dy * dy;
    if (d2 <= outerR * outerR && d2 >= innerR * innerR && x < centerX + 1) {
      set(x, y, cColor[0], cColor[1], cColor[2]);
    }
  }
}
// 开口处擦除一点形成 C
for (let y = 4; y < 12; y++) {
  for (let x = 8; x < 10; x++) {
    if ((y - 7.5) * (y - 7.5) <= 4) {
      // 半透明融合到底色
      const i = (y * size + x) * 4;
      png.data[i] = 255; png.data[i + 1] = 248; png.data[i + 2] = 231;
    }
  }
}

fs.writeFileSync(path.join(__dirname, 'tray.png'), PNG.sync.write(png));
console.log('tray.png generated');
