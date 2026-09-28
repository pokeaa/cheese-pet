// 把各宠物的状态图源抠成透明，并裁掉底部 10%（去水印/留白）
// 要求：图源必须是纯洋红/纯色背景，猫身颜色与背景差异大。
// 算法：
//   1. 从四个角采样背景色（中位数，抗水印/噪点）。
//   2. 全图标记“背景色像素”（紧容差）。
//   3. 从图像边框 BFS，只把与背景连通的外部背景变透明（不会误删猫身）。
//   4. 再找出被猫身包围的封闭背景洞，也去掉。
//   5. 最后裁掉底部 10%。
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const SRC = path.join(__dirname, '..', 'generated-images');
const OUT = path.join(__dirname, 'sprites');
fs.mkdirSync(OUT, { recursive: true });

const PETS = {
  cheese: ['idle', 'happy', 'sleep', 'surprise', 'eat', 'roll', 'angry', 'love', 'hang', 'wave', 'shy', 'jump', 'dance'],
  leopard: ['idle', 'happy', 'sleep', 'surprise', 'eat', 'roll', 'angry', 'love', 'hang', 'wave', 'shy', 'jump', 'dance'],
  abyssinian: ['idle', 'happy', 'sleep', 'surprise', 'eat', 'roll', 'angry', 'love', 'hang', 'wave', 'shy', 'jump', 'dance'],
  sailor537: ['idle', 'happy', 'love', 'angry', 'surprise', 'eat', 'sleep', 'roll', 'hang', 'wave', 'shy', 'jump', 'dance', 'beach', 'travel'],
  travel537: ['idle', 'happy', 'sleep', 'surprise', 'eat', 'roll', 'angry', 'love', 'hang', 'wave', 'shy', 'jump', 'dance', 'beach', 'travel', 'walk'],
  '537': ['idle', 'happy', 'love', 'angry', 'surprise', 'eat', 'sleep', 'roll', 'hang', 'wave', 'shy', 'jump', 'dance', 'beach', 'travel'],
  bread537: ['idle', 'happy', 'love', 'angry', 'surprise', 'eat', 'sleep', 'roll', 'hang', 'wave', 'shy', 'jump', 'dance', 'beach', 'travel', 'walk', 'pat'],
};

// 每通道容差：纯洋红底用 18 足够紧，能保住猫身细节；同时包容轻微压缩/反锯齿
const TOL = 18 * 18 * 3;
const CROP_BOTTOM = 0.10;

function diff2(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2, dg = g1 - g2, db = b1 - b2;
  return dr * dr + dg * dg + db * db;
}

function median(arr) {
  arr.sort((a, b) => a - b);
  const n = arr.length;
  return n % 2 ? arr[(n - 1) / 2] : Math.round((arr[n / 2 - 1] + arr[n / 2]) / 2);
}

// 从四角 16x16 块采样背景色
function sampleBg(data, width, height) {
  const rs = [], gs = [], bs = [];
  const patches = [[20, 20], [width - 36, 20], [20, height - 36], [width - 36, height - 36]];
  for (const [cx, cy] of patches) {
    if (cx < 0 || cy < 0) continue;
    for (let y = cy; y < cy + 16 && y < height; y++) {
      for (let x = cx; x < cx + 16 && x < width; x++) {
        const i = (y * width + x) * 4;
        rs.push(data[i]); gs.push(data[i + 1]); bs.push(data[i + 2]);
      }
    }
  }
  return [median(rs), median(gs), median(bs)];
}

function processOne(pet, name) {
  const file = path.join(SRC, `${pet}_${name}.png`);
  if (!fs.existsSync(file)) {
    console.log(`✗ ${pet}/${name} source missing: ${file}`);
    return;
  }
  const buf = fs.readFileSync(file);
  const png = PNG.sync.read(buf);
  const { width, height, data } = png;

  const [br, bg, bb] = sampleBg(data, width, height);

  // 背景色掩码
  const bgLike = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const idx = y * width + x;
      if (diff2(data[i], data[i + 1], data[i + 2], br, bg, bb) <= TOL) {
        bgLike[idx] = 1;
      }
    }
  }

  // BFS：从所有边框上的背景色像素出发，标记外部背景
  const visited = new Uint8Array(width * height);
  const queue = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x !== 0 && x !== width - 1 && y !== 0 && y !== height - 1) continue;
      const idx = y * width + x;
      if (bgLike[idx] && !visited[idx]) {
        visited[idx] = 1;
        queue.push(x, y);
      }
    }
  }

  let head = 0;
  while (head < queue.length) {
    const x = queue[head++];
    const y = queue[head++];
    const idx = y * width + x;
    const i = idx * 4;
    data[i + 3] = 0; // 外部背景透明

    const neighbors = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const nidx = ny * width + nx;
      if (visited[nidx] || !bgLike[nidx]) continue;
      visited[nidx] = 1;
      queue.push(nx, ny);
    }
  }

  // 填充封闭背景洞：背景色像素但未被 BFS 访问到 = 被猫身包围
  let holes = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (bgLike[idx] && !visited[idx]) {
        data[idx * 4 + 3] = 0;
        holes++;
      }
    }
  }

// 裁掉底部 CROP_BOTTOM（依寵物調整：sailor537 腳在底部，少裁）
const CROP_BOTTOM_MAP = { cheese: 0.10, leopard: 0.10, abyssinian: 0.10, sailor537: 0.02, travel537: 0.02, '537': 0.02, bread537: 0.02 };
const cropBottom = CROP_BOTTOM_MAP[pet] ?? 0.10;
const newH = Math.floor(height * (1 - cropBottom));
  const out = new PNG({ width, height: newH });
  for (let y = 0; y < newH; y++) {
    data.copy(out.data, y * width * 4, y * width * 4, (y + 1) * width * 4);
  }

  const petOut = path.join(OUT, pet);
  fs.mkdirSync(petOut, { recursive: true });
  const outBuf = PNG.sync.write(out);
  const outPath = path.join(petOut, `${name}.png`);
  fs.writeFileSync(outPath, outBuf);
  console.log(`✓ ${pet}/${name} bg=(${br},${bg},${bb}) holes=${holes} -> ${width}x${newH}, ${outBuf.length}B`);
}

for (const [pet, states] of Object.entries(PETS)) {
  for (const s of states) processOne(pet, s);
}
console.log('all done');
