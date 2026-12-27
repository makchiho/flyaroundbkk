// node tools/dev/trees/feet.mjs : how wide each tree stands at shin height (.2 to .6 m), as a share of the solid trunk (GIRTH in js/species.js):
// for the table FOOT there. Taken from the drawn model, eight directions, the wider half of them.
import { grow } from '../../../js/grow.js';
import { SPECIES, GIRTH } from '../../../js/species.js';
const out = SPECIES.map((s, slot) => {
  if (!GIRTH[slot]) return 0;
  const g = grow(slot),
    H = g.H ?? s.H,
    { p, k, i } = g.arm,
    far = new Array(16).fill(0);
  // where the wood crosses the height of .4 m
  for (let t = 0; t < i.length; t += 3)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      const u = i[t + a],
        v = i[t + b];
      if (k[u * 4 + 2] < 40) continue;
      const y0 = p[u * 3 + 1] - 0.4,
        y1 = p[v * 3 + 1] - 0.4;
      if (y0 * y1 > 0 || y0 === y1) continue;
      const q = y0 / (y0 - y1),
        x = p[u * 3] + (p[v * 3] - p[u * 3]) * q,
        z = p[u * 3 + 2] + (p[v * 3 + 2] - p[u * 3 + 2]) * q,
        w = Math.floor((Math.atan2(z, x) / 6.2832 + 1) * 16) % 16;
      far[w] = Math.max(far[w], Math.hypot(x, z));
    }
  const f = far.sort((a, b) => b - a)[5] / (GIRTH[slot] * H);
  console.log(
    s.id.padEnd(11),
    'H',
    H,
    'solid',
    (GIRTH[slot] * H).toFixed(2),
    'drawn',
    far
      .slice(0, 16)
      .filter((_, j) => j % 3 === 0)
      .map((x) => x.toFixed(2))
      .join(' '),
    'foot',
    f.toFixed(2),
  );
  return +Math.max(1, f).toFixed(1);
});
console.log(JSON.stringify(out));
