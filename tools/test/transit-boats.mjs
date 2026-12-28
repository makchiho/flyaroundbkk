// Boats on schedule, without pictures: node tools/test/transit-boats.mjs
import { readFile } from 'node:fs/promises';
import { water } from './city.mjs';
import { readWater, clear, moored } from '../../js/th/transit/water.js';
import { BOATS } from '../../js/th/transit/boats.js';
import { POSTS, mooring, doing, bollard, pieces, whistled } from '../../js/th/transit/rope.js';
const base = new URL('../../js/th/transit/data/', import.meta.url),
  read = async (f) => {
    const b = await readFile(new URL(f, base));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
let bad = 0;
const ok = (c, ...m) => {
  if (!c && bad++ < 40) console.log('  FAULT', ...m);
};
const t0 = performance.now(),
  V = await readWater(read);
console.log(V.length, 'routes', (performance.now() - t0).toFixed(1), 'ms');
// the triangles of the river's surface by squares of 200 m
const squares = new Map();
for (const { p, i } of (await water()).top)
  for (let k = 0; k < i.length; k += 3) {
    const t = [i[k], i[k + 1], i[k + 2]].flatMap((q) => [p[q * 3], -p[q * 3 + 2]]),
      x = [t[0], t[2], t[4]],
      y = [t[1], t[3], t[5]];
    for (let a = Math.floor(Math.min(...x) / 200); a <= Math.max(...x) / 200; a++)
      for (let b = Math.floor(Math.min(...y) / 200); b <= Math.max(...y) / 200; b++) {
        const n = a + ' ' + b;
        squares.get(n)?.push(t) ?? squares.set(n, [t]);
      }
  }
const old = (E, N) => E > -25500 && E < 44500 && N > -30000 && N < 30000;
const wet = (E, N) =>
  (squares.get(Math.floor(E / 200) + ' ' + Math.floor(N / 200)) || []).some(([a, b, c, d, e, f]) => {
    const u = (c - a) * (N - b) - (d - b) * (E - a),
      v = (e - c) * (N - d) - (f - d) * (E - c),
      w = (a - e) * (N - f) - (b - f) * (E - e);
    return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0);
  });
for (const v of V) {
  const S = v.stations;
  console.log(
    v.id.padEnd(12),
    `${(v.len / 1000).toFixed(2)} km, ${v.boats} boats, one every ${(v.round / v.boats / 60).toFixed(1)} min, out ${(v.up.table.total / 60).toFixed(1)} min, back ${(v.down.table.total / 60).toFixed(1)}` +
      (S.some((q) => q.guess) ? ', piers guessed' : ''),
  );
  // every boat keeps going to and fro: no jumps in place, no spinning
  const was = new Map(),
    dt = 2;
  for (let t = 5e6; t < 5e6 + Math.min(4000, v.round); t += dt) {
    const seen = new Set();
    v.each(t, (no, way, k, s, sp) => {
      const b = { id: no },
        p = v.place(way, s, {}),
        o = was.get(b.id);
      ok(!seen.has(b.id), v.id, 'boat', b.id, 'is in two places');
      seen.add(b.id);
      if (o) {
        const d = Math.hypot(p.E - o.E, p.N - o.N),
          turn = Math.abs(Math.atan2(Math.sin(p.a - o.a), Math.cos(p.a - o.a)));
        ok(d < v.trade.top * dt * 1.35 + 0.5, v.id, 'jumps', d.toFixed(1), 'at', s.toFixed(0), way);
        ok(turn < 0.27 * dt, v.id, 'spins', turn.toFixed(2), 'at', s.toFixed(0), 'of', v.len.toFixed(0), way, 'v', sp.toFixed(1));
      }
      was.set(b.id, p);
    });
    ok(seen.size === v.boats, v.id, seen.size, 'boats of', v.boats, 'at', t);
  }
  // on the water all the way, also bow and stern
  if (old(S[0].E, S[0].N))
    for (const way of [1, -1])
      for (let s = 0; s <= (way > 0 ? v.up : v.down).course.len; s += 12) {
        const p = v.place(way, s, {}),
          B = v.boat;
        for (const x of [-B.half * 0.9, 0, B.half * 0.9]) {
          ok(
            wet(p.E + Math.cos(p.a) * x, p.N + Math.sin(p.a) * x),
            v.id,
            'aground at',
            s.toFixed(0),
            'way',
            way,
            'part',
            x.toFixed(0),
            `(${p.E.toFixed(0)}, ${p.N.toFixed(0)})`,
          );
        }
      }
}
// boats of all routes keep clear of each other
let close = 0,
  least = 1e9;
const worst = new Map();
for (let t = 6e6; t < 6e6 + 9000; t += 3) {
  const all = [];
  for (const v of V)
    if (old(v.stations[0].E, v.stations[0].N))
      v.each(t, (no, way, k, s) => {
        const p = v.place(way, s, {});
        all.push({ v, s, way, ...p });
      });
  for (let i = 0; i < all.length; i++)
    for (let j = 0; j < i; j++) {
      const a = all[i],
        b = all[j];
      if (Math.abs(a.E - b.E) > 60 || Math.abs(a.N - b.N) > 60) continue;
      const d = clear(a, b);
      least = Math.min(least, d);
      if (d < 0) {
        close++;
        const k = [a.v.id, b.v.id].sort().join(' and ');
        worst.set(k, (worst.get(k) || 0) + 1);
        if (process.argv[2] === k) console.log(t, a.s.toFixed(0), a.way, b.s.toFixed(0), b.way, d.toFixed(1));
      }
    }
}
// and at sea, over a whole day. Nothing gives way there: a boat may cross the course of another now and then, but none lies in another at a pier
{
  const sea = V.filter((v) => !old(v.stations[0].E, v.stations[0].N)),
    both = new Map(),
    STEP = 6;
  for (let t = 6e6; t < 6e6 + 86400; t += STEP) {
    const all = [];
    for (const v of sea) v.each(t, (no, way, k, s) => all.push({ v, ...v.place(way, s, {}) }));
    for (let i = 0; i < all.length; i++)
      for (let j = 0; j < i; j++) {
        const a = all[i],
          b = all[j];
        if (Math.abs(a.E - b.E) > 80 || Math.abs(a.N - b.N) > 80 || clear(a, b) >= 0) continue;
        const k = [a.v.id, b.v.id].sort().join(' and ');
        both.set(k, (both.get(k) || 0) + STEP);
      }
  }
  console.log('at sea, seconds a day in each other:', [...both].map((q) => q.join(' ')).join(', ') || 'none');
  for (const [k, n] of both) ok(n < 200, k, 'lie in each other for', n, 'seconds a day');
}
console.log('boats touching:', close, [...worst].map((q) => q.join(' ')).join(', '), 'least', least.toFixed(1));
const v = V[0],
  d = v.departures(v.stations[8], 5e6, 4);
console.log(d.map((q) => `${q.train.to.en} in ${(q.in / 60).toFixed(1)} min`).join('; '));
let t1 = performance.now(),
  c = 0;
for (let i = 0; i < 1000; i++) for (const v of V) v.each(1e6 + i, (no, way, k, s) => (v.place(way, s, {}), c++));
console.log(`all ${c / 1000} boats: ${((performance.now() - t1) / 1000).toFixed(4)} ms a frame`);
// where one gets on lies at the pontoon (11 m to either side of its middle) while the boat stays; a car ferry's bow is at the end of its pier
for (const v of V) {
  const d = v.boat.door[0],
    p = {};
  for (let t = 4e6; t < 4e6 + v.round; t += 5) {
    const m = mooring(v, 0, t);
    if (!m || m.in > -2 || m.left < 3) continue;
    v.each(t, (no, way, k, s) => no === 0 && v.place(way, s, p));
    const q = m.station,
      E = p.E + Math.cos(p.a) * d - q.E,
      N = p.N + Math.sin(p.a) * d - q.N,
      along = v.kind === 'car' ? Math.hypot(p.E - q.E, p.N - q.N) * 11 : Math.abs(E * Math.sin(q.out) - N * Math.cos(q.out));
    ok(along < 11, v.id, q.en, 'one would board', along.toFixed(1), 'm from the middle of the pier');
  }
}
// the rope at the stern: made fast only to a boat that lies still, never longer than a hand can throw, and one long whistle to every stop
{
  let held = 0,
    far = 0,
    most = 0;
  for (const v of V) {
    const post = POSTS[v.trade.model];
    if (!post) continue;
    const p = {},
      q = {};
    let long = 0,
      stops = 0;
    for (let t = 4e6; t < 4e6 + v.round; t += 0.25) {
      const m = mooring(v, 0, t),
        d = doing(m);
      long += whistled(v, 0, t - 0.25, t).filter(Boolean).length;
      if (m && m.in > 0 && m.in <= 0.25) stops++;
      if (d.line < 0.02) continue;
      ok(d.work > 0.99, v.id, 'rope out while nobody stands at it');
      const at = (o, x) => v.each(x, (no, way, k, s) => no === 0 && v.place(way, s, o));
      at(p, t);
      const c = Math.cos(p.a),
        s = Math.sin(p.a),
        b = [1, -1]
          .map((z) => [p.E + c * post.work[0] + s * z * post.work[1], p.N + s * post.work[0] - c * z * post.work[1]])
          .map(([E, N]) => bollard(m.station, E, N))
          .sort((a, z) => a[2] - z[2])[0];
      far = Math.max(far, b[2]);
      ok(b[2] < 6.5, v.id, m.station.en, 'bollard', b[2].toFixed(1), 'm away');
      if (d.line > 0.98) {
        held++;
        at(q, t + 0.25);
        ok(Math.hypot(q.E - p.E, q.N - p.N) < 0.1, v.id, m.station.en, 'moves at the rope');
      }
      const L = pieces([0, 1.7, 0], [b[2], 0.9, 0], d.line, d.taut, d.thrown);
      most = Math.max(most, L.length);
      ok(L.flat().every(Number.isFinite), 'a rope of', L.length);
    }
    ok(stops > 0 && long >= stops, v.id, long, 'long whistles at', stops, 'stops');
  }
  console.log('rope: held', held / 4, 's, bollard at most', far.toFixed(1), 'm away, at most', most, 'pieces');
}
// at every call one can get off: the boat lies at that pier, and at no other
{
  let n = 0;
  for (const v of V)
    for (const c of v.calls) {
      const w = v.where(0, v.phase + (c.come + c.go) / 2),
        p = v.place(w[0], w[1]);
      n++;
      ok(
        moored(v.stations, p.E, p.N) === c.station,
        v.id,
        c.station.en,
        'way',
        c.way,
        'lies at',
        moored(v.stations, p.E, p.N)?.en ?? 'no pier',
      );
    }
  console.log(n, 'calls where one can get off');
}
void BOATS;
console.log(bad ? `${bad} faults` : 'all well');
process.exit(bad ? 1 : 0);
