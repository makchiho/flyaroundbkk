// No road dips into a hollow dug under a railway bridge: js/th/transit/roads.js against a plain search, metre by metre along every road near by.
//   node tools/test/transit-hollows.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readLines } from '../../js/th/transit/lines.js';
import { carried, theirs } from '../../js/th/transit/way.js';
import { besetBy } from '../../js/th/transit/roads.js';
import { mapIndex, mapTile } from '../../js/land/mapfiles.js';
const at = (f) => fileURLToPath(new URL('../../' + f, import.meta.url)),
  read = async (f) => {
    const b = readFileSync(at('js/th/transit/data/' + f));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
globalThis.fetch = async (u) => new Response(readFileSync(u));
await mapIndex(at('th/map/'));
// the points of the roads in a tile, one a metre, within 80 m of E, N: [[E, N, half its width], ...]. (All points of a tile at once are too many to
// keep for the whole country)
async function points(a, b, E, N) {
  const T = await mapTile(a, b),
    out = [];
  if (!T) return out;
  const cell = T.c.flatMap((c, i) => Array(c[5]).fill(i));
  for (let r = 0, v = 0; r < T.rn.length; v += T.rn[r++]) {
    if (T.rc[r] > 7 || T.rf[r] & 52) continue;
    const X = a * 5000 - 25500 + 625 + (cell[r] % 4) * 1250 - E,
      Y = b * 5000 - 30000 + 625 + (cell[r] >> 2) * 1250 - N;
    for (let q = v; q < v + T.rn[r] - 1; q++) {
      const x = X + T.rx[q] / 10,
        y = Y + T.ry[q] / 10,
        dx = (T.rx[q + 1] - T.rx[q]) / 10,
        dy = (T.ry[q + 1] - T.ry[q]) / 10;
      if (Math.min(x, x + dx) > 80 || Math.max(x, x + dx) < -80 || Math.min(y, y + dy) > 80 || Math.max(y, y + dy) < -80)
        continue;
      const n = Math.ceil(Math.hypot(dx, dy)) || 1;
      for (let i = 0; i <= n; i++) out.push([E + x + (dx * i) / n, N + y + (dy * i) / n, T.rw[r] / 20]);
    }
  }
  return out;
}
let dug = 0,
  left = 0,
  away = 0,
  bad = 0;
const Q = [0, 0, 0, 0, 0];
for (const l of await readLines(read)) {
  await l.curve(read);
  for (const [p, q, up] of l.bridge) {
    const s = (p + q) / 2;
    if (!(up > 0) || q - p < 16 || theirs(l, s) || carried(l, s) !== 'bridge' || l.same(s)) continue;
    l.course.at(s, Q);
    const [E, N, u, v] = Q,
      half = Math.min(11, (q - p) / 2 - 6.5),
      a = Math.floor((E + 25500) / 5000),
      b = Math.floor((N + 30000) / 5000);
    if (!(await mapTile(a, b))) {
      away++;
      continue;
    }
    let near = [];
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) near = near.concat(await points(a + i, b + j, E, N));
    // m: how much further than the edge of the hollow
    const hit = (m) =>
        near.some(([x, y, r]) => {
          const [dx, dy] = [x - E, y - N];
          return Math.abs(dx * u + dy * v) < half + r + m && Math.abs(dx * v - dy * u) < 27 + r + m;
        }),
      said = await besetBy(E, N, u, v, half, 27);
    said ? left++ : dug++;
    if (!said && hit(5)) (bad++, console.log(`${l.id} km ${(s / 1000).toFixed(3)}: a road in the hollow`));
    if (said && !hit(8)) (bad++, console.log(`${l.id} km ${(s / 1000).toFixed(3)}: no road there, and yet it says so`));
  }
}
console.log(
  `${bad ? bad + ' FAULTS' : 'all well'}: ${dug} bridges may have a hollow, ${left} have a road there, ${away} without a map tile here`,
);
process.exit(bad || !dug || !left ? 1 : 0);
