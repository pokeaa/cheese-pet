// 校验 sailor537 的源图与已部署精灵的真实像素状态
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const STATES = ['idle','happy','love','angry','surprise','eat','sleep','roll','hang','wave','shy','jump','dance','beach','travel'];
const SRC = path.join(__dirname, 'generated-images');
const SPR = path.join(__dirname, 'sprites', 'sailor537');

function cornerMedianColor(png) {
  const { width, height, data } = png;
  const rs = [], gs = [], bs = [];
  const patches = [[20,20],[width-36,20],[20,height-36],[width-36,height-36]];
  for (const [cx,cy] of patches) {
    for (let y=cy; y<cy+16 && y<height; y++)
      for (let x=cx; x<cx+16 && x<width; x++) {
        const i=(y*width+x)*4; rs.push(data[i]); gs.push(data[i+1]); bs.push(data[i+2]);
      }
  }
  rs.sort((a,b)=>a-b); gs.sort((a,b)=>a-b); bs.sort((a,b)=>a-b);
  const m = a => a.length%2 ? a[(a.length-1)/2] : Math.round((a[a.length/2-1]+a[a.length/2])/2);
  return [m(rs), m(gs), m(bs)];
}
function cornerAlphaAvg(png) {
  const { width, height, data } = png;
  let s=0,n=0;
  const patches = [[10,10],[width-20,10],[10,height-20],[width-20,height-20]];
  for (const [cx,cy] of patches)
    for (let y=cy; y<cy+10 && y<height; y++)
      for (let x=cx; x<cx+10 && x<width; x++) { s+=data[(y*width+x)*4+3]; n++; }
  return Math.round(s/n);
}
function countPx(png, pred) {
  const { data } = png; let c=0;
  for (let i=0;i<data.length;i+=4) if (pred(data[i],data[i+1],data[i+2],data[i+3])) c++;
  return c;
}
const isBoot = (r,g,b,a) => a>0 && r>215 && g>215 && b>215;
const isPink = (r,g,b,a) => a>0 && r>230 && b>230 && g<180;
const isOpaque = (r,g,b,a) => a>0;

console.log('=== SOURCES (generated-images) ===');
console.log('state        cornerRGB        recolored?  bootPx(white)');
for (const s of STATES) {
  const f = path.join(SRC, `sailor537_${s}.png`);
  if (!fs.existsSync(f)) { console.log(s.padEnd(12), 'MISSING'); continue; }
  const png = PNG.sync.read(fs.readFileSync(f));
  const [r,g,b] = cornerMedianColor(png);
  const recol = (r>230 && b>230 && g<100) ? 'MAGENTA' : (r>215&&g>215&&b>215?'WHITE(raw)':'other');
  const boot = countPx(png, isBoot);
  console.log(s.padEnd(12), `(${r},${g},${b})`.padEnd(16), recol.padEnd(12), String(boot));
}

console.log('\n=== DEPLOYED SPRITES (sprites/sailor537) ===');
console.log('state        cornerAlpha  bootPx     pinkPx   opaquePx');
for (const s of STATES) {
  const f = path.join(SPR, `${s}.png`);
  if (!fs.existsSync(f)) { console.log(s.padEnd(12), 'MISSING'); continue; }
  const png = PNG.sync.read(fs.readFileSync(f));
  const ca = cornerAlphaAvg(png);
  const boot = countPx(png, isBoot);
  const pink = countPx(png, isPink);
  const op = countPx(png, isOpaque);
  console.log(s.padEnd(12), String(ca).padEnd(12), String(boot).padEnd(10), String(pink).padEnd(9), String(op));
}
