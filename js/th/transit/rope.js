// Whoever stands at the stern of a river boat: whistles the helmsman in, throws the rope over a bollard on the pier, holds it while people get on
// and off, and takes it in again. All of it follows from the timetable, so everybody sees and hears the same. No three.js, runs in Node.
import { HEAD, BERTH } from './berth.js';
const { floor, min, max, abs, cos, sin, hypot } = Math,
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
/** where they stand on board: under way, and at the rope (its z to the side of the pier) */
export const POSTS = { express: { rest: [-12.4, 0], work: [-13.9, 1.45] }, cross: { rest: [-5.8, 0], work: [-5.6, 1.5] } };
export const BOLLARDS = [-4.2, 4.2], // metres along a pier from its middle
  HIGH = 0.36, // a bollard
  DECK = 0.62, // of our piers, above the water
  THEIRS = 0.81, // and of those that stood there before (js/lm/river/piers.js), which have no bollards: afloat.js draws them
  SEG = 0.34; // metres of rope in one piece of the drawing
const SOON = 20,
  LATE = 9;
// the times a boat lies somewhere, in seconds after it has left the first pier: at the ends it comes in on one way and leaves on the other
function moorings(v) {
  if (v.moored) return v.moored;
  const L = [];
  for (const c of v.calls) {
    const p = L[L.length - 1];
    if (p && p.station === c.station && c.come - p.go < 1.5) p.go = c.go;
    else L.push({ station: c.station, come: c.come, go: c.go });
  }
  const a = L[0],
    z = L[L.length - 1];
  if (L.length > 1 && a.station === z.station && a.come + v.round - z.go < 1.5) ((z.go = a.go + v.round), L.shift());
  return (v.moored = L);
}
/** is boat `no` at a pier, or nearly? -> { station, in: seconds until it lies there, left: until it leaves }, or null */
export function mooring(v, no, t) {
  const x = v.since(no, t);
  for (const { station, come, go } of moorings(v))
    for (const u of [x, x + v.round, x - v.round])
      if (u > come - SOON && u < go + LATE) return { station, in: come - u, left: go - u };
  return null;
}
/** what the hand at the stern does then: work, share of the way from their rest to the rope; line, how far the rope has got to the bollard; taut */
export function doing(m) {
  if (!m) return { work: 0, line: 0, taut: 0, walk: 0 };
  const a = [m.in, SOON - 3, SOON - 6],
    here = 1 - ss(a[2], a[1], a[0]),
    gone = ss(-LATE + 3, -LATE + 6, m.left);
  return {
    work: here * gone,
    walk: (m.in > a[2] && m.in < a[1]) || (m.left > -LATE + 3 && m.left < -LATE + 6) ? 1 : 0,
    line: ss(1.5, 0.1, m.in) * ss(0.7, 2.2, m.left),
    thrown: m.in > 0,
    taut: ss(0, -2, m.in) * ss(1.8, 2.8, m.left),
  };
}
/** the whistle: [seconds until it comes in or leaves, long?], short ones while it nears, a long one when it lies there */
const IN = [[14, 0], [13.45, 0], [6, 0], [5.45, 0], [4.9, 0], [0.4, 1]], // prettier-ignore
  OUT = [[2.6, 0], [2.0, 1]]; // prettier-ignore
/** what is blown between the clock's seconds a and b */
export function whistled(v, no, a, b) {
  const m = mooring(v, no, a),
    d = b - a;
  if (!m) return [];
  const heard = (L, x) => L.filter(([s]) => x > s && x - d <= s).map(([, long]) => long);
  return [...heard(IN, m.in), ...heard(OUT, m.left)];
}
/** the bollards of a station: [E, N, foot above the water] */
export function bollards(q) {
  const c = cos(q.out),
    s = sin(q.out),
    z = q.jetty + HEAD - 0.42,
    e = q.E0 + c * z - s * q.berth * BERTH,
    n = q.N0 + s * z + c * q.berth * BERTH;
  return BOLLARDS.map((x) => [e + s * x, n - c * x, q.own ? DECK : THEIRS]);
}
/** the one nearest to E, N: [E, N, metres from there, top above the water] */
export function bollard(q, E, N) {
  let best = null;
  for (const [e, n, up] of bollards(q)) {
    const d = hypot(e - E, n - N);
    if (!best || d < best[2]) best = [e, n, d, up + HIGH];
  }
  return best;
}
/** the rope between two points (x, y, z): pieces [x, y, z, heading, pitch]. k: how far it has got, taut 0..1; thrown: it flies there in a bow */
export function pieces(a, b, k, taut, thrown) {
  const out = [];
  if (k <= 0.02) return out;
  const flat = hypot(b[0] - a[0], b[2] - a[2]),
    bow = thrown ? 0.7 * (1 - k) : -(0.05 + 0.32 * (1 - taut)) * min(1, flat / 2),
    at = (u) => {
      const w = u * k;
      return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w + bow * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * w];
    };
  const n = max(2, min(18, floor((hypot(flat, b[1] - a[1]) * k + abs(bow) * 1.6) / (SEG * 0.86)) + 1));
  let p = at(0);
  for (let i = 1; i <= n; i++) {
    const q = at(i / n),
      d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    out.push([
      (p[0] + q[0]) / 2,
      (p[1] + q[1]) / 2,
      (p[2] + q[2]) / 2,
      Math.atan2(-d[2], d[0]),
      Math.atan2(d[1], hypot(d[0], d[2])),
    ]);
    p = q;
  }
  return out;
}
