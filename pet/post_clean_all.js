const { PNG } = require('pngjs');
const fs = require('fs');
const path = require('path');

function nearWhite(r, g, b) {
  return r > 243 && g > 243 && b > 243;
}
function cleanDir(dir) {
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.png')).sort()) {
    const p = path.join(dir, f);
    const png = PNG.sync.read(fs.readFileSync(p));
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
    fs.writeFileSync(p, PNG.sync.write(png));
    console.log('cleaned', path.relative(path.join(__dirname, 'sprites'), p), 'cleared', cleared);
  }
}
for (const pet of ['sailor537', '537', 'travel537']) {
  cleanDir(path.join(__dirname, 'sprites', pet));
}
console.log('all edge-cleaned');
