// The boards of the great terminal (js/lm/aphiwat): which trains leave next, from which track and in how many minutes, by the same timetable by
// which they run.
import { RAILS, O as AT, local } from '../../lm/aphiwat/plan.js';
import { KINDS } from './lines.js';
const NAME = 'Krung Thep Aphiwat',
  MANY = 8;
/** the lines of the board: [[minutes, where to in both scripts, track, kind], ...] */
export function rows(lines, t) {
  const P = [0, 0, 0, 0, 0],
    out = [];
  for (const l of lines) {
    const q = l.course && l.stations.find((s) => s.en === NAME);
    if (!q) continue;
    for (const d of l.departures(q, t, MANY + 4)) {
      if (!d.train.to || d.train.kind === 'freight') continue;
      l.course.at(q.s, P);
      const left = l.rails ? l.track(q.s, d.way)[0] : l.apart(q.s) * d.way,
        across = local(P[0] - P[3] * left, P[1] + P[2] * left)[1];
      let k = 0;
      RAILS.forEach((r, i) => Math.abs(r - across) < Math.abs(RAILS[k] - across) && (k = i));
      out.push({ in: d.in, row: [d.in < 60 ? 'ออก Now' : String(Math.floor(d.in / 60)), d.train.to.th, d.train.to.en, String(k + 1), KINDS[d.train.kind].th] }); // prettier-ignore
    }
  }
  return out
    .sort((a, b) => a.in - b.in)
    .slice(0, MANY)
    .map((q) => q.row);
}
/** once a frame; put(rows) paints them */
export function keeper(lines, put) {
  let wait = 0,
    was = '';
  return (dt, eye, t, O) => {
    if ((wait -= dt) > 0) return;
    wait = 1;
    if (Math.hypot(eye.x + O.x - AT[0], -eye.z - O.z - AT[1]) > 700) return;
    const now = rows(lines(), t),
      key = now.join();
    if (key === was || !now.length) return;
    was = key;
    put(now);
  };
}
