// Signals beside the line: one before every station from either side (green, yellow when the train will stop, red behind it) and one at each
// end of its platforms (green when it may go). What they show is a pure function of the timetable and the shared clock.
//   posts(line) -> [{ s, way, home, q }]     along the line        aspect(line, p, t) -> 'red' | 'green' | 'yellow'
import { passage } from './barrier.js';
import { HALF } from './waiting.js';
const HOME = 430, // metres before the station
  SOON = 95, // seconds before the train that the first one opens
  GO = 34, // and the one at the platform
  WIDEST = 190; // more than half of the longest platform and 60 m
export function posts(line) {
  if (line.signals) return line.signals;
  const out = [],
    end = line.course.len;
  for (const q of line.stations)
    for (const way of [1, -1]) {
      if (q.rank > 5) continue;
      const home = q.s - way * (HALF(q.rank) + HOME),
        out_ = q.s + way * Math.max(HALF(q.rank) + 18, 142); // long trains reach beyond short platforms
      if (home > 60 && home < end - 60) out.push({ s: home, way, home: true, q });
      if (out_ > 60 && out_ < end - 60) out.push({ s: out_, way, home: false, q });
    }
  // where stations lie close together those too near to another would only confuse. All of them in one frame: only what is near is compared
  const kept = [],
    S = [...line.stations].sort((a, b) => a.s - b.s),
    C = line.cross.map((c) => c[0]).sort((a, b) => a - b),
    taken = new Map(), // way and stretch of 160 m -> places
    first = (n, f) => {
      let a = 0;
      while (a < n) {
        const m = (a + n) >> 1;
        f(m) ? (n = m) : (a = m + 1);
      }
      return a;
    },
    crossed = (x) => {
      const i = first(C.length, (k) => C[k] > x - 14);
      return i < C.length && C[i] < x + 14;
    },
    crowded = (p) => {
      for (let i = first(S.length, (k) => S[k].s > p.s - WIDEST); i < S.length && S[i].s < p.s + WIDEST; i++)
        if (S[i] !== p.q && Math.abs(S[i].s - p.s) < HALF(S[i].rank) + 60) return true;
      return false;
    };
  for (const p of out.sort((a, b) => b.home - a.home || a.s - b.s)) {
    const k = Math.floor(p.s / 160),
      by = [k - 1, k, k + 1].flatMap((i) => taken.get(p.way * (i + 1)) || []);
    if (by.some((s) => Math.abs(s - p.s) < 160) || crossed(p.s) || crowded(p)) continue;
    const id = p.way * (k + 1);
    taken.has(id) ? taken.get(id).push(p.s) : taken.set(id, [p.s]);
    kept.push(p);
  }
  return (line.signals = kept.sort((a, b) => a.s - b.s));
}
export function aspect(line, p, t) {
  let is = 'red';
  // the trains of every line on these rails heed it
  for (const [l, x] of (p.kin ??= line.kin(p.s)))
    l.each(t, x - 3200, x + 3200, (no, way) => {
      if (way !== p.way || is !== 'red') return;
      const w = passage(l, no, way, x);
      if (!w) return;
      const left = w[0] - t;
      if (left < 0 || left > (p.home ? SOON : GO)) return;
      // will it stop at the platform?
      const at = x + p.q.s - p.s,
        v = p.home && l.ahead(no, way, t).some((a) => Math.abs(a.station.s - at) < 150);
      is = v ? 'yellow' : 'green';
    });
  return is;
}
