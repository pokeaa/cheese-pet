// 校验任意 pet 的已部署精灵：透明角 / 白靴 / 洋紅殘留
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const PET = process.argv[2] || '537';
const STATES = (process.argv[3] ? process.argv.slice(3) :
  ['idle','happy','love','angry','surprise','eat','sleep','roll','hang','wave','shy','jump','dance','beach','travel','walk']);
const SPR = path.join(__dirname, 'sprites', PET);
if (!fs.existsSync(SPR)) { console.log('no sprite dir for', PET); process.exit(0); }
function cornerAlphaAvg(png){const{width,height,data}=png;let s=0,n=0;
  const p=[[10,10],[width-20,10],[10,height-20],[width-20,height-20]];
  for(const[cx,cy]of p)for(let y=cy;y<cy+10&&y<height;y++)for(let x=cx;x<cx+10&&x<width;x++){s+=data[(y*width+x)*4+3];n++;}return Math.round(s/n);}
function count(png,pred){const{data}=png;let c=0;for(let i=0;i<data.length;i+=4)if(pred(data[i],data[i+1],data[i+2],data[i+3]))c++;return c;}
const isBoot=(r,g,b,a)=>a>0&&r>215&&g>215&&b>215;
const isPink=(r,g,b,a)=>a>0&&r>230&&b>230&&g<180;
console.log(`=== ${PET} sprites ===`);
console.log('state       cornerA  bootPx   pinkPx');
for(const s of STATES){
  const f=path.join(SPR,`${s}.png`);
  if(!fs.existsSync(f))continue;
  const png=PNG.sync.read(fs.readFileSync(f));
  const ca=cornerAlphaAvg(png),boot=count(png,isBoot),pink=count(png,isPink);
  const flag=(ca>0||pink>0||boot<2000)?'  <-- CHECK':'';
  console.log(s.padEnd(11),String(ca).padEnd(8),String(boot).padEnd(8),String(pink)+flag);
}
