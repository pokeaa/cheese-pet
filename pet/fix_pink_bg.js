const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const file = process.argv[2];
if (!file) { console.error('Usage: node fix_pink_bg.js <png>'); process.exit(1); }

const buf = fs.readFileSync(file);
const png = PNG.sync.read(buf);
const { width, height, data } = png;

function isPinkish(r, g, b) {
  return r > 220 && g > 130 && b > 130;
}

const visited = new Uint8Array(width * height);
const queue = [];
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    if (x !== 0 && x !== width - 1 && y !== 0 && y !== height - 1) continue;
    const idx = y * width + x;
    const i = idx * 4;
    if (!visited[idx] && isPinkish(data[i], data[i+1], data[i+2])) {
      visited[idx] = 1; queue.push(x, y);
    }
  }
}

let head = 0, changed = 0;
while (head < queue.length) {
  const x = queue[head++], y = queue[head++];
  const idx = y * width + x;
  const i = idx * 4;
  data[i] = 255; data[i+1] = 0; data[i+2] = 255; changed++;
  for (const [nx, ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
    const nidx = ny * width + nx;
    if (visited[nidx]) continue;
    const ni = nidx * 4;
    if (isPinkish(data[ni], data[ni+1], data[ni+2])) {
      visited[nidx] = 1; queue.push(nx, ny);
    }
  }
}

fs.writeFileSync(file, PNG.sync.write(png));
console.log('fixed', path.basename(file), 'changed', changed);
