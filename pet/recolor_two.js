// 只把 sleep/roll 兩張白底來源的「邊框連通白底」轉成洋紅，保留角色內部白色短靴
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

function isBg(r, g, b) {
  if (r > 215 && g > 215 && b > 215) return true;            // 純白
  if (b > 185 && g > 165 && r < 212 && (b - r) > 12) return true; // 淡青天空
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max - min < 20 && min > 190) return true;             // 淡灰白
  if (r > 230 && b > 230 && g < 180) return true;           // 洋紅/粉紫
  return false;
}

function recolorOne(file) {
  const buf = fs.readFileSync(file);
  const png = PNG.sync.read(buf);
  const { width, height, data } = png;
  const visited = new Uint8Array(width * height);
  const queue = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x !== 0 && x !== width - 1 && y !== 0 && y !== height - 1) continue;
      const idx = y * width + x;
      const i = idx * 4;
      if (!visited[idx] && isBg(data[i], data[i + 1], data[i + 2])) {
        visited[idx] = 1;
        queue.push(x, y);
      }
    }
  }
  let head = 0;
  while (head < queue.length) {
    const x = queue[head++], y = queue[head++];
    const idx = y * width + x;
    const i = idx * 4;
    data[i] = 255; data[i + 1] = 0; data[i + 2] = 255;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const nidx = ny * width + nx;
      if (visited[nidx]) continue;
      const ni = nidx * 4;
      if (isBg(data[ni], data[ni + 1], data[ni + 2])) { visited[nidx] = 1; queue.push(nx, ny); }
    }
  }
  fs.writeFileSync(file, PNG.sync.write(png));
  console.log('recolored', path.basename(file));
}

const PETS = ['sailor537', '537', 'travel537', 'bread537', 'cheese', 'leopard', 'abyssinian'];
const args = process.argv.slice(2);
const pet = (args[0] && PETS.includes(args[0])) ? args.shift() : 'sailor537';
const states = args.length ? args : ['sleep', 'roll'];
for (const s of states) {
  const f = path.join(__dirname, 'generated-images', `${pet}_${s}.png`);
  if (!fs.existsSync(f)) { console.log('skip (missing)', pet + '/' + s); continue; }
  recolorOne(f);
}
