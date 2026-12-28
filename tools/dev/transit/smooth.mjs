// How smoothly one is carried: node tools/dev/transit/smooth.mjs [line ...]
// One train of every line from end to end, thirty pictures a second, seen from a seat at the end of its second carriage: jumps of its speed from picture to
// picture as m/s2, across, up and along, its turning in degrees/s2, and where the worst are. Ends with 1 if one is felt as a jerk.
import { root } from './stub.mjs';
const { O } = await import(root + 'js/land/frame.js'),
  M = await import(root + 'js/th/transit/index.js'),
  { consist } = await import(root + 'js/th/transit/consist.js'),
  { CARS } = await import(root + 'js/th/transit/cars.js'),
  { transit } = M,
  want = process.argv.slice(2),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  LIMIT = { across: 4, up: 4, along: 3, turn: 25 };
let now = 3e7,
  bad = 0;
transit.time = () => now;
await M.init();
while (!transit.boats || !transit.fields) await wait(20);
for (const l of transit.lines) {
  if (want.length && !want.includes(l.id)) continue;
  if (!l.course) ((l.asked ??= M.ask('line', { line: l.id }).then((d) => l.take(d))), await l.asked);
  if (!l.plan) {
    console.log(l.id, 'has no timetable');
    continue;
  }
  for (const way of [1, -1]) {
    // the first train that sets out from its end after now
    const S = l.stations,
      q = S[way > 0 ? 1 : S.length - 2],
      d = l.departures(q, now, 30).find((d) => d.way === way && d.train.kind !== 'freight');
    if (!d) continue;
    const con = consist(l, l.kindOf(d.no), d.no, way),
      c = con.cars[Math.min(1, con.cars.length - 1)],
      m = CARS[c.name],
      out = { E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0 },
      P = [],
      w = [0, 0, 0],
      worst = { across: [], up: [], along: [], turn: [] };
    let last = null;
    for (let t = d.at - 20, n = 0; n < 30 * 5400; t += 1 / 30, n++) {
      const v = l.where(d.no, way, t, w);
      if (!v) break;
      M.placeCar(l, way, v[0], c.at, m.bogies, out);
      const x = 8,
        u = [out.E + Math.cos(out.a) * x, out.N + Math.sin(out.a) * x, out.h + Math.sin(out.pitch) * x + 2, out.a, v[0]];
      P.push(u);
      if (P.length > 3) P.shift();
      if (P.length < 3) continue;
      const D = [0, 1, 2].map((i) => (P[2][i] - 2 * P[1][i] + P[0][i]) * 900),
        cs = Math.cos(out.a),
        sn = Math.sin(out.a),
        wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)),
        now_ = {
          along: D[0] * cs + D[1] * sn,
          across: -D[0] * sn + D[1] * cs,
          up: D[2],
          turn: ((wrap(P[2][3] - P[1][3]) - wrap(P[1][3] - P[0][3])) * 900 * 180) / Math.PI,
        };
      // what is felt is the change of it: an even curve is none
      if (last)
        for (const k in worst) {
          const j = Math.abs(now_[k] - last[k]);
          if (j > LIMIT[k]) worst[k].push([j, v[0]]);
        }
      last = now_;
    }
    const say = [];
    if (!l.city) worst.up = []; // the heights of the ground are not here
    for (const k in worst) {
      const L = worst[k].sort((a, b) => b[0] - a[0]),
        at = [];
      for (const [j, s] of L) if (at.length < 4 && !at.some((o) => Math.abs(o[1] - s) < 60)) at.push([j, s]);
      if (at.length) say.push(`${k} ${L.length}x: ${at.map(([j, s]) => `${j.toFixed(0)} at ${s.toFixed(0)}`).join(', ')}`);
    }
    if (say.length) bad++;
    console.log(l.id, way > 0 ? 'out ' : 'back', say.join(' | ') || 'smooth');
  }
}
console.log(bad ? `${bad} ways with jerks` : 'smooth ok');
process.exit(bad ? 1 : 0);
