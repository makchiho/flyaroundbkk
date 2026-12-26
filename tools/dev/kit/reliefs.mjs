// node tools/dev/kit/reliefs.mjs out.ppm [NAME ...]: the reliefs of the materials as lit tiles, light from the upper left; says which are slow to work out
import { relief } from '../../../js/th/kit/reliefs.js';
import { LAYERS } from '../../../js/th/kit/mats.js';
import fs from 'fs';
const [file, ...some] = process.argv.slice(2),
  names = some.length ? some : LAYERS,
  N = 512;
const t0 = Date.now();
const out = [];
for (const k of names) {
  const t = Date.now();
  const a = relief(k, N);
  out.push(a);
  if (Date.now() - t > 60) console.log(k, Date.now() - t, 'ms');
}
console.log('all', Date.now() - t0);
// shaded preview: light from upper left
const W = Math.min(6, names.length),
  H = Math.ceil(names.length / W),
  S = 256 * W,
  T = 256 * H,
  o = Buffer.alloc(S * T * 3);
names.forEach((k, q) => {
  const a = out[q],
    X = (q % W) * 256,
    Y = ((q / W) | 0) * 256;
  for (let j = 0; j < 256; j++)
    for (let i = 0; i < 256; i++) {
      let s = [0, 0, 0, 0];
      for (let b = 0; b < 2; b++)
        for (let c = 0; c < 2; c++) {
          const p = ((N - 1 - (j * 2 + b)) * N + i * 2 + c) * 4;
          for (let e = 0; e < 4; e++) s[e] += a[p + e] / 4;
        }
      const sx = (s[0] / 255 - 0.5) * 4,
        sy = (s[1] / 255 - 0.5) * 4,
        l = 1 / Math.hypot(sx, sy, 1),
        d = Math.max(0, (-(-sx * 0.5 + 0) * -1 * 0 + sx * 0.5 - sy * 0.55 * 1 + 0.7) * l);
      const v = (s[2] / 255) * 2 * 0.55 * (0.25 + d);
      const m = s[3] / 255;
      const r = [v * 255, v * (255 - 60 * m), v * (255 - 110 * m)];
      const p = ((Y + j) * S + X + i) * 3;
      for (let e = 0; e < 3; e++) o[p + e] = Math.max(0, Math.min(255, r[e]));
    }
});
fs.writeFileSync(file, Buffer.concat([Buffer.from(`P6 ${S} ${T} 255\n`), o]));
