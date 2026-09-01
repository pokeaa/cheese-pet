const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const input = process.argv[2];
const output = process.argv[3];
if (!input || !output) {
  console.error('Usage: node to_white_bg.js <input.png> <output.png>');
  process.exit(1);
}

const data = fs.readFileSync(input);
const png = PNG.sync.read(data);
for (let y = 0; y < png.height; y++) {
  for (let x = 0; x < png.width; x++) {
    const idx = (png.width * y + x) << 2;
    const a = png.data[idx + 3];
    if (a === 0) {
      png.data[idx] = 255;
      png.data[idx + 1] = 255;
      png.data[idx + 2] = 255;
      png.data[idx + 3] = 255;
    }
  }
}
const buf = PNG.sync.write(png);
fs.writeFileSync(output, buf);
console.log('Wrote', output);
