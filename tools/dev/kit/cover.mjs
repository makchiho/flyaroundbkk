// node tools/dev/kit/cover.mjs PLACE out.ppm: the map of what covers the ground of a place (js/th/kit/cover.js): red the height of the roof, blue-green the open sky
import { Smith } from '../../../js/th/kit/smith.js';
import { writeFileSync } from 'node:fs';
const m = await import(`../../../js/th/${process.argv[2]}/index.js`),
  s = new Smith(m.place, { grid: { x: -60, z: -60, step: 1, n: 122, m: 122, h: new Float32Array(122 * 122) } });
await s.open(m.build);
let t = performance.now();
const f = await s.far(),
  c = f.cover;
const un = (h) => {
  const e = (h >> 10) & 31,
    v = e ? (1 + (h & 1023) / 1024) * 2 ** (e - 15) : 0;
  return h & 0x8000 ? -v : v;
};
console.log(c.w, c.h, c.at, performance.now() - t);
const o = Buffer.alloc(c.w * c.h * 3);
for (let i = 0; i < c.w * c.h; i++) {
  o[i * 3] = Math.min(255, Math.max(0, un(c.sky[i * 2]) * 12));
  o[i * 3 + 1] = o[i * 3 + 2] = un(c.sky[i * 2 + 1]) * 255;
}
writeFileSync(process.argv[3], Buffer.concat([Buffer.from(`P6 ${c.w} ${c.h} 255\n`), o]));
