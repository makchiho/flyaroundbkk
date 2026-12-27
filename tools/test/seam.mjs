// node tools/test/seam.mjs [-v]: where Bangkok's own files meet the country's map, no larger road ends in nothing: every line of Bangkok's
// files within 400 m of the border is there in what is drawn (js/seam.js), and no bridge ends at another height than its neighbour
import assert from 'node:assert/strict';
import './city.mjs';
const { own } = await import('../../js/border.js'),
  { mapIndex, mapTile, has } = await import('../../js/land/mapfiles.js'),
  { table } = await import('../../js/data.js'),
  { mend } = await import('../../js/seam.js'),
  tell = process.argv.includes('-v'),
  G = 40,
  REACH = [[400, 0], [-400, 0], [0, 400], [0, -400]]; // prettier-ignore
await mapIndex('file:///th/map/');
const inside = (x, y) => own(Math.floor((x + 25500) / 5000), Math.floor((y + 30000) / 5000)),
  edge = (x, y) => REACH.some(([u, v]) => inside(x + u, y + v) !== inside(x, y));
function read(T, a, b) {
  const out = [];
  for (let k = 0, r = 0, v = 0, q = 0; k < 16; k++)
    for (let i = 0; i < T.c[k][5]; i++, r++) {
      const P = [],
        up = T.rf[r] & 4;
      for (let j = 0; j < T.rn[r]; j++, v++)
        P.push([
          a * 5000 - 25500 + ((k % 4) + 0.5) * 1250 + T.rx[v] / 10,
          b * 5000 - 30000 + ((k >> 2) + 0.5) * 1250 + T.ry[v] / 10,
          up ? T.rh[q++] / 4 : 0,
        ]);
      if (T.rc[r] < 4.5 && !(T.rf[r] & 32) && P.length > 1) out.push({ c: T.rc[r], up, P });
    }
  return out;
}
const walk = (L, f) => {
  for (let i = 1; i < L.P.length; i++) {
    const [a, b, h] = L.P[i - 1],
      [c, d, g] = L.P[i],
      l = Math.hypot(c - a, d - b);
    for (let s = 0; s < l; s += 5)
      f(a + ((c - a) * s) / l, b + ((d - b) * s) / l, h + ((g - h) * s) / l, (c - a) / l, (d - b) / l, L.up);
  }
};
const drawn = [],
  files = [];
for (let a = 0; a < 15; a++)
  for (let b = -1; b < 12; b++) {
    if (![-1, 0, 1].some((u) => [-1, 0, 1].some((v) => own(a + u, b + v) !== own(a, b)))) continue;
    if (a < 14 && b >= 0) {
      const T = await table(`file:///data/t${a}_${b}.png`);
      files.push(...read(T, a, b));
      if (own(a, b)) drawn.push(...read(mend(T, a, b), a, b));
    }
    if (!own(a, b) && has(a, b)) drawn.push(...read(await mapTile(a, b), a, b));
  }
const grid = new Map(),
  key = (x, y) => Math.floor(x / G) + '_' + Math.floor(y / G);
for (const L of drawn)
  walk(L, (...p) => edge(p[0], p[1]) && (grid.get(key(p[0], p[1]))?.push(p) || grid.set(key(p[0], p[1]), [p])));
const there = (x, y, h, dx, dy, up) =>
  [-1, 0, 1].some((u) =>
    [-1, 0, 1].some((v) =>
      grid
        .get(key(x + u * G, y + v * G))
        ?.some(
          (q) =>
            Math.hypot(q[0] - x, q[1] - y) < 9 &&
            (Math.abs(q[2] - h) < 5 || (up && q[5])) &&
            Math.abs(q[3] * dx + q[4] * dy) > 0.7,
        ),
    ),
  );
let holes = 0;
for (const L of files) {
  let gap = 0,
    at = null;
  const end = () => {
    if (gap > 40) (holes++, tell && console.log('hole', gap, 'm, class', L.c, 'at', at.slice(0, 2).map(Math.round).join()));
    gap = 0;
  };
  walk(L, (...p) => {
    if (edge(p[0], p[1]) && !there(...p)) (gap || (at = p), (gap += 5));
    else end();
  });
  end();
}
// two that meet end to end: at one height
let steps = 0;
const ends = drawn.flatMap((L) => [L.P[0], L.P[L.P.length - 1]].filter((p) => edge(p[0], p[1])).map((p) => [p, L]));
for (const [p, L] of ends) {
  if (p[2] < 1.5) continue;
  const met = ends.filter(([q, M]) => M !== L && Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5);
  if (!met.length || met.some(([q]) => Math.abs(p[2] - q[2]) > 1))
    (steps++, tell && console.log('step', p.map(Math.round).join(), met.map(([q]) => q[2]).join(' ')));
}
if (tell) console.log(drawn.length, 'roads,', holes, 'holes,', steps, 'steps');
assert.equal(holes, 0, 'a road ends at the border of Bangkok');
assert.equal(steps, 0, 'a bridge ends in the air at the border of Bangkok');
console.log('seam ok');
