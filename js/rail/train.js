// What the stations here must know of the trains: when one last stood at a platform. The trains themselves are those of js/th/transit, which run through
// the whole city on the clock that all players share; they lend this file their lines when they have them.
import { uniforms } from './shape.js';
const HEAD = 210, // seconds from one train to the next as the people on the platforms count them; the real beat of a line is a little off
  DWELL = 24,
  TRUE = 60; // so many seconds after a train came to stand their clock is the true one, and then makes up for the difference
// open 0..1, by the seconds since the train stopped; `still`: how long it goes on standing
const doors = (since, still = DWELL - since) => Math.max(0, Math.min((since - 1) / 1.5, (still - 2) / 1.5, 1));
export { HEAD, DWELL, doors };
// of the line made here: which line of the city, and which way
const RUNS = { A: ['sukhumvit', -1], B: ['sukhumvit', 1], C: ['silom', 1], D: ['silom', -1] };
let lent = null; // { line(id), time(), cars(f), rows() }
export const lend = (q) => (lent = q);
/** The clock of a platform on track `key` beside x, y: call the result for the seconds since a train last stopped there, 0..HEAD; with m = 2 since every
 *  second train stopped, 0..2 HEAD. null until the trains are there */
export function platform(key, x, y) {
  const [id, way] = RUNS[key],
    l = lent?.line(id);
  if (!l) return null;
  const q = l.stations.reduce((a, b) => (Math.hypot(b.E - x, b.N - y) < Math.hypot(a.E - x, a.N - y) ? b : a)),
    H = l.plan.H;
  return (m = 1) => {
    const s = l.since(q, way, lent.time(), m),
      n = Math.floor(s / H),
      r = s - n * H;
    return n * HEAD + (r < TRUE ? r : TRUE + ((r - TRUE) * (HEAD - TRUE)) / (H - TRUE));
  };
}
/** the nearest cars light up what they pass */
export function update(eye) {
  const close = [];
  lent?.cars((x, y, z, a, v, first) => {
    const d = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
    if (d < 420) close.push([d, x, y + 2.2, z, first ? 1 : 0, Math.cos(a), -Math.sin(a)]);
  });
  close.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < 8; i++) {
    const q = close[i];
    q ? uniforms.uCar.value[i].set(q[1], q[2], q[3], q[4]) : uniforms.uCar.value[i].set(0, -999, 0, 0);
    if (q) uniforms.uWay.value[i].set(q[5], q[6]);
  }
}
/** for others who want to know, js/sound/metro.js above all: every train near by as { id, x, y, h, speed, half, mine }, its middle, y to the north; and of
 *  the stop before it or where it stands: due (seconds until then) or since (seconds since), dwell, and stop [x, y, h] */
export const list = () => lent?.rows() ?? [];
