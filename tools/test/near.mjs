// node tools/test/near.mjs [tile]: builds the near houses of a few hundred squares: every number finite, walls that face outwards, solids
// where the walls are, and what it costs in triangles and time
import assert from 'node:assert/strict';
import { tile } from './city.mjs';
import { Survey, LAND, build, house, openAt, square0 } from '../../js/th/houses/build.js';
import { Mason } from '../../js/th/houses/mason.js';
import { square } from '../../js/th/houses/rules.js';
const cells = (await tile(process.argv[2] || '5_6')).filter(([, D]) => D.a),
  env = openAt(0, 0.5),
  sum = {};
let shown = 0;
for (const [, D] of cells.slice(0, 3)) {
  const t0 = performance.now(),
    v = new Survey({ ...D, roads: [...(D.cars || []), ...(D.lanes || [])] }, 1250),
    ms = performance.now() - t0;
  console.log('survey', ms.toFixed(0), 'ms,', v.at.size, 'squares');
  const squares = [...v.at.keys()].filter((_, i) => i % 12 === 0);
  for (const detail of [1, 2]) {
    const T = [];
    let tris = 0,
      n = 0,
      most = 0;
    for (const q of squares) {
      const t = performance.now(),
        g = build(v, q, env, detail);
      T.push(performance.now() - t);
      if (!g) continue;
      tris += g.i.length / 3;
      most = Math.max(most, g.i.length / 3);
      n += g.count;
      for (const x of g.p) if (!Number.isFinite(x)) assert.fail('a corner that is no number in square ' + q);
      for (const x of g.solids) if (!Number.isFinite(x)) assert.fail('a solid that is no number in square ' + q);
      for (let i = 0; i < g.p.length; i += 3) assert(Math.abs(g.p[i]) < 1400 && g.p[i + 1] > -30 && g.p[i + 1] < 120 && Math.abs(g.p[i + 2]) < 1400, 'a corner far away'); // prettier-ignore
    }
    T.sort((a, b) => a - b);
    console.log(`detail ${detail}: ${n} houses, ${Math.round(tris / n)} triangles each, ${Math.round(tris / squares.length)} a square, at most ${most}; ${T[T.length >> 1].toFixed(1)} ms a square, at most ${T[T.length - 1].toFixed(0)}`); // prettier-ignore
  }
  // the roller doors of a square are the same ones at every hour, only higher or lower: roll.js compares them one by one
  let doors = 0,
    differ = 0;
  for (const q of squares) {
    const [a, b] = [0.7, 0.2].map((k) => build(v, q, { ...env, shops: [k, k, k, 0] }, 2)?.rolls || []);
    assert(a.length === b.length && a.length % 13 === 0, 'other roller doors at another hour in square ' + q);
    for (let i = 0; i < a.length; i++) {
      if (i % 13 === 0) doors++;
      if (i % 13 === 5) differ += a[i] > b[i] + 0.15 ? 1 : 0;
      else assert(Math.abs(a[i] - b[i]) < 1e-6, 'a roller door that has moved to another place');
    }
  }
  assert(!doors || differ > doors * 0.2, 'nobody shuts');
  // nothing of a yard reaches onto ground that a place made by hand wants: here every second strip of five metres
  const kept = (x) => Math.floor(x / 5) % 2 === 0,
    w = new Survey({ ...D, roads: [...(D.cars || []), ...(D.lanes || [])] }, 1250, undefined, 0, kept);
  let less = 0;
  for (const q of squares)
    for (const b of w.houses(q))
      for (const p of b.walls)
        for (const t of [-0.45, 0, 0.45])
          for (let d = 0.4; d < p.free; d += 0.6) (assert(kept(p.x + p.nz * p.l * t + p.nx * d), 'a yard on the ground of a place'), less++);
  assert(less > 100, 'no yards at all');
  // by type, and whether the way in is free of walls
  for (const q of squares)
    for (const b of v.houses(q)) {
      const m = new Mason();
      house(m, b, env, 2);
      const k = b.k + '.' + b.st + (b.tris ? 'p' : ''),
        s = (sum[k] ??= { n: 0, tris: 0, solids: 0 });
      s.n++;
      s.tris += m.i / 3;
      s.solids += m.solids.length / 8;
      if (m.solids.length === 0 && shown++ < 5) console.log('nothing to bump into:', k, b.L, b.W, b.H);
    }
}
for (const k of Object.keys(sum).sort()) console.log(k.padEnd(6), String(sum[k].n).padStart(5), 'x', Math.round(sum[k].tris / sum[k].n), 'triangles', (sum[k].solids / sum[k].n).toFixed(1), 'solids'); // prettier-ignore
// a crowd of houses: what one stands before stays full, the rest pays; settled squares stay as they are
{
  const { share, PLENTY } = await import('../../js/th/houses/share.js'),
    list = [...Array(26).keys()].map((i) => ({ d: i < 4 ? 0 : i * 6, c1: 10000, c2: 90000, has: 0 })),
    sum = () => list.reduce((n, s) => n + [0, s.c1, s.c2][s.want], 0),
    wants = () => share(list, 42).map((s) => s.want).join('');
  const first = wants();
  assert(/^2222/.test(first) && sum() <= PLENTY + 20000, first);
  for (const s of list) s.has = s.want;
  assert.equal(wants(), first);
  assert(share([{ d: 0, c1: 0, c2: 0 }, { d: 41, c1: 900, c2: 0 }, { d: 43, c1: 900, c2: 0 }], 42).map((s) => s.want).join('') === '221'); // prettier-ignore
}
// the heights that go with a square lie round it, whichever way its rows are counted
for (const q of [0, 24, 37, 600, 624]) {
  const [x, z] = square0(q, 1250),
    w = (LAND.n - 1) * LAND.step;
  for (const u of [26, w - 26]) assert.equal(square(x + u, z + u, 1250), q);
}
console.log('near houses ok');
