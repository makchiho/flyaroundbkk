// Where in a tree a flying fox hangs so that one sees it from the ground: on thin wood of the crown, few leaves before it.
//   node tools/dev/animals/twigs.mjs yang    prints the table for js/th/animals/twigs.js; again after changes to that kind in js/tree/kinds.js
import { KINDS } from '../../../js/tree/kinds.js';
import { slotOf } from '../../../js/species.js';
const kind = process.argv[2] ?? 'yang',
  { N, sets, y: H } = KINDS[kind](slotOf[kind] * 31 + 5),
  leaves = sets[1];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const planes = leaves.map((c) => ({ o: c.foot, X: c.X, Y: c.Y, n: cross(c.X, c.Y), xx: dot(c.X, c.X), yy: dot(c.Y, c.Y) }));
// how many sprays of leaves are between two points
const between = (a, b) => {
  const d = sub(b, a);
  let n = 0;
  for (const c of planes) {
    const q = dot(d, c.n);
    if (Math.abs(q) < 1e-9) continue;
    const t = dot(sub(c.o, a), c.n) / q;
    if (t < 0 || t > 1) continue;
    const e = sub([a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t], c.o),
      v = dot(e, c.Y) / c.yy;
    if (v > 0.05 && v < 0.95 && Math.abs(dot(e, c.X) / c.xx) < 0.7) n++;
  }
  return n;
};
const spots = [];
N.forEach((q, i) => {
  if (!(q.r > 0.003 && q.r < 0.12) || q.p[1] < H * 0.55 || !(q.up >= 0)) return;
  const p = [q.p[0], q.p[1] - 0.25, q.p[2]],
    from = sub(q.p, N[q.up].p);
  let clear = 0;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * 2 * Math.PI;
    clear += 0.45 ** between(p, [Math.cos(a) * 38, 1.7, Math.sin(a) * 38]);
  }
  // the outer branches before the fork, where they would all crowd
  clear /= 12;
  spots.push({
    i,
    p: q.p,
    along: Math.atan2(from[2], from[0]),
    clear,
    rank: clear + 0.3 * Math.min(1, Math.hypot(p[0], p[2]) / (0.14 * H)),
  });
});
spots.sort((a, b) => b.rank - a.rank);
const kept = [];
for (const s of spots) if (kept.length < 90 && kept.every((q) => Math.hypot(...sub(q.p, s.p)) > 0.65)) kept.push(s);
const f = (v) => +v.toFixed(3);
console.error(
  `${spots.length} places, seen from ${f(Math.min(...kept.map((q) => q.clear)))} to ${f(Math.max(...kept.map((q) => q.clear)))} of the sides, ${kept.length} kept; height ${f(H)}`,
);
console.log(JSON.stringify(kept.flatMap(({ p, along }) => [f(p[0] / H), f(p[1] / H), f(p[2] / H), +along.toFixed(1)])));
