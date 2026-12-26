// Signals beside the line: one before every station from either side (green, yellow when the train will stop, red behind it) and one at each
// end of its platforms (green when it may go). What they show is a pure function of the timetable and the shared clock.
//   posts(line) -> [{ s, way, home, q }]     along the line        aspect(line, p, t) -> 'red' | 'green' | 'yellow'
import { passage } from './barrier.js';
import { HALF } from './waiting.js';
const HOME = 430, // metres before the station
  SOON = 95, // seconds before the train that the first one opens
  GO = 34; // and the one at the platform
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
  // where stations lie close together those too near to another would only confuse
  const kept = [];
  for (const p of out.sort((a, b) => b.home - a.home || a.s - b.s))
    if (!line.stations.some((q) => q !== p.q && Math.abs(q.s - p.s) < HALF(q.rank) + 60) && !kept.some((k) => k.way === p.way && Math.abs(k.s - p.s) < 160) && !line.cross.some((c) => Math.abs(c[0] - p.s) < 14)) kept.push(p); // prettier-ignore
  return (line.signals = kept.sort((a, b) => a.s - b.s));
}
export function aspect(line, p, t) {
  let is = 'red';
  line.each(t, p.s - 3200, p.s + 3200, (no, way) => {
    if (way !== p.way || is !== 'red') return;
    const w = passage(line, no, way, p.s);
    if (!w) return;
    const left = w[0] - t;
    if (left < 0 || left > (p.home ? SOON : GO)) return;
    // will it stop at the platform?
    const v = p.home && line.ahead(no, way, t).some((a) => a.station === p.q);
    is = v ? 'yellow' : 'green';
  });
  return is;
}
