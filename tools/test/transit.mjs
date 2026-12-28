// The timetable of the railways, without pictures: node tools/test/transit.mjs
import { readFile } from 'node:fs/promises';
import { readLines } from '../../js/th/transit/lines.js';
import { railTop } from '../../js/th/transit/grade.js';
import { slabbed } from '../../js/th/transit/way.js';
const base = new URL('../../js/th/transit/data/', import.meta.url),
  read = async (f) => {
    const b = await readFile(new URL(f, base));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
let bad = 0;
const ok = (c, ...m) => {
  if (!c && bad++ < 40) console.log('  FAULT', ...m);
};
const lines = await readLines(read);
for (const L of lines) {
  const t0 = performance.now();
  await L.load(read);
  const ms = performance.now() - t0,
    P = L.plan,
    forced = P.meets.filter((m) => !m.station).length;
  console.log(
    L.id.padEnd(10),
    `${(L.len / 1000).toFixed(0)} km, ${ms.toFixed(0)} ms, meets ${P.meets.length} (${forced} without a station), end to end ${(P.total / 3600).toFixed(1)} h, ` +
      `${((L.len / P.total) * 3.6).toFixed(0)} km/h, table ${P.tables.map((t) => t.S.length).join(' ')}`,
  );
  // smooth: no jump in place or speed
  for (const T of P.tables)
    for (let i = 1; i < T.S.length; i++) {
      ok(T.T[i] >= T.T[i - 1] - 1e-6, L.id, T.id, 'time runs back at', T.S[i], T.T[i] - T.T[i - 1]);
      const a = (T.V[i] - T.V[i - 1]) / Math.max(1e-6, T.T[i] - T.T[i - 1]);
      ok(Math.abs(a) < (L.city ? 1 : 0.8) || T.T[i] - T.T[i - 1] < 0.02, L.id, T.id, 'pulls', a.toFixed(2), 'at', T.S[i]);
      const mean = (T.S[i] - T.S[i - 1]) / Math.max(1e-6, T.T[i] - T.T[i - 1]),
        half = (T.V[i] + T.V[i - 1]) / 2;
      ok(T.T[i] === T.T[i - 1] || Math.abs(mean - half) < 0.3, L.id, T.id, 'speed and way disagree at', T.S[i], mean, half);
    }
}
// Nobody meets anybody on a single track, not even trains of two lines on the same one
const T = 40000,
  LEN = 200;
let checked = 0,
  close = Infinity;
for (const L of lines) {
  if (L.city) continue;
  for (let t = T; t < T + 3 * L.plan.H; t += 7) {
    const seen = [];
    L.each(t, 0, L.len, (no, way, kind, s, v) => seen.push([s, way, v]));
    if (L.id === 'ubon')
      lines.find((q) => q.id === 'nongkhai').each(t, 0, 250000, (no, way, kind, s, v) => seen.push([s, way, v]));
    seen.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < seen.length; i++) {
      const [a, wa] = seen[i - 1],
        [b, wb] = seen[i];
      if (wa === wb) {
        if (b - a < 900 && a > 1000 && b < L.len - 1000) ok(false, L.id, 'follows too close', b - a, 'at', a);
        continue;
      }
      if (b - a > LEN) continue;
      checked++;
      const m = L.apart(a),
        n = L.apart(b);
      // a carriage is 2.82 m wide: in the hall at Bangkok the tracks lie as close as they can
      ok(m > 1.7 && n > 1.7, L.id, 'face to face at', a.toFixed(0), b.toFixed(0), 'tracks', m.toFixed(1), n.toFixed(1), 't', t);
    }
  }
}
console.log('trains side by side checked', checked);
const N = lines.find((q) => q.id === 'north'),
  cm = N.stations.at(-1),
  d = N.departures(
    N.stations.find((q) => q.en === 'Phitsanulok'),
    5e6,
    6,
  );
console.log(d.map((q) => `${q.train.kind} to ${q.train.to.en} in ${(q.in / 60).toFixed(1)} min`).join('; '));
console.log(
  'ahead',
  N.ahead(d[0].no, d[0].way, 5e6)
    .slice(0, 5)
    .map((q) => `${q.station.en} ${(q.in / 60).toFixed(1)}`)
    .join(', '),
  cm.en,
);
let t1 = performance.now(),
  c = 0;
for (let i = 0; i < 1000; i++) for (const L of lines) L.each(1e6 + i, 100000, 106000, () => c++);
console.log('all lines, 6 km each:', ((performance.now() - t1) / 1000).toFixed(4), 'ms a frame');
// in the new central station the trains stand on the rails somebody else has built, beside platforms 3 and 4, and not in a tunnel
const hall = await import('../../js/lm/aphiwat/plan.js');
let there = 0;
for (const L of lines) {
  if (!L.hand.slab) continue;
  there++;
  const top = (s) => railTop(L, s, () => 0);
  ok(Math.abs(top(100) - hall.LOW - 0.15) < 0.02, L.id, 'height of the rails', top(100));
  // no steeper than a goods train can climb, and carried all the way
  for (let s = 0; s < L.hand.slab.at(-1)[0] + 200; s += 10) {
    ok(Math.abs(top(s + 100) - top(s)) < 2.5, L.id, 'too steep at', s, top(s + 100) - top(s));
    ok(top(s) < 2 || slabbed(L, s), L.id, 'nothing under the rails at', s, top(s));
  }
  ok(!L.tunnel?.some(([a]) => a < 600), L.id, 'goes through a tunnel in the hall');
  for (let s = 0; s < 270; s += 10) {
    const P = L.course.at(s, [0, 0, 0, 0, 0]),
      [, t] = hall.local(P[0], P[1]),
      d = L.apart(s);
    ok(
      Math.abs(t - d - hall.RAILS[5]) < 0.6 && Math.abs(t + d - hall.RAILS[6]) < 0.6,
      L.id,
      'beside the rails of the hall at',
      s,
      t - d,
      t + d,
    );
  }
}
ok(there >= 4, 'lines from Krung Thep Aphiwat:', there);
// and no column of the upper deck stands in the way of a train
{
  const src = await readFile(new URL('../../js/lm/aphiwat/decks.js', import.meta.url), 'utf8'),
    frames = Function('return ' + src.match(/FRAMES = (\[[\s\S]*?\n\]);/)[1])(),
    P = [0, 0, 0, 0, 0];
  for (const L of lines.filter((l) => ['north', 'south'].includes(l.id)))
    for (let s = 270; s < 1300; s += 2) {
      L.course.at(s, P);
      for (const k of [1, -1]) {
        const d = L.apart(s) * k,
          [x, t] = hall.local(P[0] - P[3] * d, P[1] + P[2] * d);
        for (const [y, , , ...C] of frames)
          for (const c of C) ok(Math.hypot(x - y, t - c) > 2.6, L.id, 'a column on the track at', y, c);
      }
    }
}
console.log(bad ? `${bad} faults` : 'all well');
process.exit(bad ? 1 : 0);
