// 後處理：把精靈「與邊框連通的近白色」直接設為透明，清除摳底後殘留的白色毛邊。
// 只動邊框連通區，角色內部被黑線包住的白色衣服不會被波及。
const { PNG } = require('pngjs');
const fs = require('fs');
const path = require('path');

const DIR = 'C:/Users/orion.luo/WorkBuddy/2026-08-24-14-24-00/pet/sprites/sailor537/';
function nearWhite(r, g, b) {
  return r > 243 && g > 243 && b > 243;
}
for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.png')).sort()) {
  const png = PNG.sync.read(fs.readFileSync(path.join(DIR, f)));
  const { width, height, data } = png;
  const visited = new Uint8Array(width * height);
  const queue = [];
  const seed = (x, y) => {
    const i = (y * width + x) * 4;
    if (nearWhite(data[i], data[i + 1], data[i + 2]) && !visited[y * width + x]) {
      visited[y * width + x] = 1; queue.push(x, y);
    }
  };
  for (let x = 0; x < width; x++) { seed(x, 0); seed(x, height - 1); }
  for (let y = 0; y < height; y++) { seed(0, y); seed(width - 1, y); }
  let head = 0, cleared = 0;
  while (head < queue.length) {
    const x = queue[head++], y = queue[head++];
    const i = (y * width + x) * 4;
    data[i + 3] = 0; cleared++;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const ni = (ny * width + nx) * 4;
      if (visited[ny * width + nx]) continue;
      if (nearWhite(data[ni], data[ni + 1], data[ni + 2])) {
        visited[ny * width + nx] = 1; queue.push(nx, ny);
      }
    }
  }
  fs.writeFileSync(path.join(DIR, f), PNG.sync.write(png));
  console.log('cleaned', f, 'cleared', cleared);
}
console.log('all edge-cleaned');
