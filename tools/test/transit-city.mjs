// The trains of the city: at every end the one that comes is the one that leaves, on the same track; no two are ever closer than a train's length and a
// half; they stand in the middle of their platforms; no track leaps. node tools/test/transit-city.mjs
import { readFile } from 'node:fs/promises';
import { readLines } from '../../js/th/transit/lines.js';
import { layout, gates } from '../../js/th/transit/halls.js';
import { bendOf } from '../../js/th/transit/city.js';
import { hallOf, doorsAt } from '../../js/th/transit/passengers.js';
const read = async (f) => {
    const b = await readFile(new URL('../../js/th/transit/data/' + f, import.meta.url));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  },
  bad = [],
  Q = [0, 0, 0, 0, 0],
  halls = JSON.parse(new TextDecoder().decode(await read('halls.json'))),
  decks = JSON.parse(new TextDecoder().decode(await read('decks.json')));
for (const l of (await readLines(read)).filter((l) => l.city)) {
  await l.load(read);
  l.tracks(decks[l.id]);
  // at every station both tracks lie beside their platform, neither in it nor a step away
  for (const o of halls.filter((h) => h.line === l.id)) {
    const q = l.stations.find((q) => q.en === o.en && Math.hypot(q.E - o.E, q.N - o.N) < 130),
      { plat } = layout(o),
      c = Math.cos(o.a),
      s = Math.sin(o.a);
    if (!q) {
      bad.push(`${l.id}: no train stops at ${o.en}`);
      continue;
    }
    // and the barrier is open at every door
    const G = gates(o),
      h = hallOf(q, halls);
    for (const way of [1, -1]) if (doorsAt(h, q, 1, way).some((x) => !G.some(([a, b]) => x > a + 0.8 && x < b - 0.8))) bad.push(`${l.id} ${o.en}: a door behind the barrier`); // prettier-ignore
    for (const way of [1, -1])
      for (const x of [-42, -20, 0, 20, 42]) {
        l.course.at(q.s + x, Q);
        const [k, h] = l.lie(q.s + x, way),
          E = Q[0] - Q[3] * k - o.E,
          N = Q[1] + Q[2] * k - o.N,
          X = E * c + N * s,
          z = E * s - N * c + bendOf(o, X),
          gap = plat.some(([a, b]) => z > a && z < b) ? -9 : Math.min(...plat.map(([a, b]) => (a > z ? a - z : z - b))) - 1.56;
        if (gap < -0.15 || gap > 0.45 || Math.abs(h - 0.35 - o.up) > 0.25) bad.push(`${l.id} ${o.en}: ${gap.toFixed(2)} m from train to platform at ${x} ${way}, ${(h - 0.35 - o.up).toFixed(2)} m too high`); // prettier-ignore
      }
  }
  const P = l.plan,
    n = P.back,
    S = l.stations,
    where = (no, way, t) => {
      const w = l.where(no, way, t);
      return w && [w[0], ...l.track(w[0], way)];
    };
  let leap = 0,
    at = '',
    steep = 0,
    close = 1e9;
  // both turns
  for (const [a, b, t] of [
    [0, n, P.phase + (n * P.H) / 2],
    [n, n, P.phase + n * P.H],
  ].map(([a, b, t], i) => [[a, i ? -1 : 1], [b, i ? 1 : -1], t])) {
    // prettier-ignore
    const p = where(...a, t - 0.01),
      q = where(...b, t + 0.01);
    if (!p || !q || p.some((v, i) => Math.abs(v - q[i]) > 0.05)) bad.push(`${l.id}: turns from ${p} to ${q}`);
  }
  for (const way of [1, -1])
    for (let s = -200; s < l.len; s += 2) {
      const a = l.track(s, way),
        b = l.track(s + 2, way);
      if (a[1] < 0 || b[1] < 0) continue;
      // how far it turns within the length of a car
      const [x, y, z] = [s - 10, s, s + 10].map(
          (s) => (l.course.at(s, Q), ((o) => [Q[0] - Q[3] * o, Q[1] + Q[2] * o])(l.track(s, way)[0])),
        ),
        turn = Math.atan2(z[1] - y[1], z[0] - y[0]) - Math.atan2(y[1] - x[1], y[0] - x[0]),
        bend = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 57.3;
      if (bend > leap) ((leap = bend), (at = `${Math.round(s)} ${way}`));
      steep = Math.max(steep, Math.abs(a[1] - b[1]) / 2);
    }
  if (leap > 10) bad.push(`${l.id}: the track turns by ${leap.toFixed(1)} degrees in 10 m at ${at}`);
  for (let t = 0; t < P.H * 2; t += 5) {
    const on = [[], []];
    l.each(t, -1e4, 1e6, (no, way, k, s) => on[way > 0 ? 0 : 1].push(s));
    for (const A of on) (A.sort((a, b) => a - b), A.forEach((s, i) => i && (close = Math.min(close, s - A[i - 1])))); // prettier-ignore
  }
  if (close < 130) bad.push(`${l.id}: two trains ${close.toFixed(0)} m apart`);
  for (const q of S)
    for (const way of [1, -1]) {
      if (q === (way > 0 ? S[0] : S[S.length - 1]) && !(l.hand.tail && way > 0)) continue;
      const w = l.arrivals(q, 1000, 6).find((a) => a.way === way);
      if (!w) (bad.push(`${l.id}: nothing comes to ${q.en}`), 0);
      else if (Math.abs(l.where(w.no, way, w.at + 1)[0] - q.s) > 0.02 || !l.stay(w.no, way, w.at + 1)) bad.push(`${l.id}: beside ${q.en}`);
      else if (Math.abs(l.since(q, way, w.at + 1) - 1) > 0.01) bad.push(`${l.id} ${q.en}: the clock of the platform is wrong by ${l.since(q, way, w.at + 1) - 1}`); // prettier-ignore
    }
  let trains = 0;
  l.each(500, -1e4, 1e6, () => trains++);
  console.log(`${l.id.padEnd(10)} every ${P.H.toFixed(1)} s, ${((n * P.H) / 120).toFixed(0)} min one way, ${trains} trains, never closer than ${close.toFixed(0)} m, steepest ${(steep * 100).toFixed(1)} %, turns ${leap.toFixed(1)} degrees in 10 m at ${at}, changes over ${l.over} m from the ends`); // prettier-ignore
}
if (bad.length) (console.log(bad.join('\n')), process.exit(1));
console.log('all well');
