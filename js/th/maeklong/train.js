// Where the train is, and what the market does about it: a pure function of the clock, so everybody sees the same.
import { clock } from '../../play/online/clock.js';
import { LINE, S0 } from './track.js';
const { min, max, abs } = Math;
const ease = (t) => ((t = max(0, min(1, t))), t * t * (3 - 2 * t));
const LENGTH = 63; // a railcar at each end and a carriage between
let line = null,
  consist = null;
/** the timetable belongs to js/th/transit; in the viewer, where there is none, a train of our own goes to and fro */
export function listen(P) {
  if (P.flat || typeof document === 'undefined') return;
  import('../transit/index.js').then(({ transit }) => (line = () => transit.lines.find((l) => l.id === LINE))).catch(() => {});
  import('../transit/consist.js').then((m) => (consist = m.consist)).catch(() => {});
}
const out = [];
/** the trains near the market: [[from, to, speed, way]], u of their two ends, m/s, way: 1 when it leaves towards growing u */
export function trains(P, t = clock.time()) {
  out.length = 0;
  if (P.flat) return [show(t)];
  const l = line?.();
  if (l?.plan)
    l.each(t, S0 - 330, S0 + 240, (no, way, kind, s, v) => {
      const half = (consist?.(l, l.kindOf(no), no, way).len ?? LENGTH) / 2,
        u = S0 - s;
      out.push([u - half, u + half, abs(v ?? 4), -way]);
    });
  return out;
}
const RUN = 74,
  STAY = 20; // seconds: a short round for the viewer // prettier-ignore
export function show(now) {
  const t = globalThis.trainAt ?? now, // a moment to look at
    k = ((t % (2 * RUN + 2 * STAY)) + 2 * RUN + 2 * STAY) % (2 * RUN + 2 * STAY),
    A = 180, B = -103, u = k < RUN ? A + ((B - A) * k) / RUN : k < RUN + STAY ? B : k < 2 * RUN + STAY ? B + ((A - B) * (k - RUN - STAY)) / RUN : A; // prettier-ignore
  return [u - LENGTH / 2, u + LENGTH / 2, k < RUN || (k > RUN + STAY && k < 2 * RUN + STAY) ? 4 : 0, k < RUN + STAY / 2 ? -1 : 1];
}
/** how far a stall at u has drawn itself back: 0 open, 1 the train is passing. late: 0..1, some are slower than others */
export function drawnBack(T, u, late = 0) {
  let c = 0;
  for (const [a, b, v, way] of T) {
    const q = min(1, v / 2), // a train that stands makes nobody move
      ahead = way > 0 ? u - b : a - u, // metres from its front to us
      behind = way > 0 ? a - u : u - b;
    if (ahead <= 0 && behind <= 0) return 1;
    if (ahead > 0) c = max(c, 1 - ease((ahead - (9 + 3 * (1 - late)) * q) / (13 * q + 0.01)));
    else c = max(c, 1 - ease((behind - 1.5 - 5 * late) / 9));
  }
  return c;
}
