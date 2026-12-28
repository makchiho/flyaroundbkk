// The evening bath of elephants in people's care: from four o'clock on they stand in the river side by side, each as deep as suits it, draw
// water, throw it over their backs, lie down in it; the calf keeps to its mother's flank. Everything by the common clock. Pure logic.
//   ford(h, w)            the bank next to a herd's place in sites.js, and where in the water each of it stands, or null
//   bathing(h, hour, m)   is it in the water now?
//   bathe(h, m, T, out)   where and what, in the words of where() in habitat.js
//   round(ford, w, seed) where the people stand who belong to it (keepers.js)
//   throwing(s, T)        how far the round of drawing and throwing is, 0 to 1; at one half the water leaves the trunk
import { dice } from '../../play/online/clock.js';
const { hypot, cos, sin, atan2, floor, PI } = Math;
const SLOT = 5.4, // metres from one to the next along the bank
  LONG = 4; // so many rounds it keeps to one thing
export const ROUND = 17, // seconds to draw water and throw it
  FROM = 16,
  TO = 18.25;
export const cared = (h) => h.id === 'elephant' && h.site && !h.site.wild;
/** the last of a herd is its calf */
export const isCalf = (h, m) => !!cared(h) && h.n > 1 && m === h.n - 1;
export function ford(h, w) {
  const { site } = h,
    deep = (E, N) => {
      const y = w.water(E, N);
      return y === null ? -1 : y - w.at(E, N);
    };
  // the nearest water one can really stand in
  let C = null;
  for (let r = 6; r < 150 && !C; r += 5)
    for (let k = 0; k < 32 && !C; k++) {
      const a = (k / 32) * 2 * PI,
        E = site.E + cos(a) * r,
        N = site.N + sin(a) * r;
      if (deep(E, N) > 0.8 && deep(E + cos(a) * 6, N + sin(a) * 6) > 0.8) C = [E, N];
    }
  if (!C) return null;
  // away from the bank: where most of the water is
  const out = (E, N) => {
    let x = 0,
      y = 0;
    for (const r of [7, 14, 21])
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 2 * PI;
        if (deep(E + cos(a) * r, N + sin(a) * r) > 0) ((x += cos(a)), (y += sin(a)));
      }
    const l = hypot(x, y) || 1;
    return [x / l, y / l];
  };
  const [nx, ny] = out(...C),
    side = floor(site.E / 128) === h.i ? 1 : -1; // the two groups of a herd to either side
  // from the bank outwards until it is as deep as wanted
  const stand = (along, want) => {
    const E = C[0] - ny * along,
      N = C[1] + nx * along;
    for (let d = -26; d < 24; d += 0.4) {
      const e = E + nx * d,
        n = N + ny * d,
        q = deep(e, n);
      if (q >= want) return deep(e + nx * 1.5, n + ny * 1.5) < want + 1.1 && [e, n, q];
    }
    return null;
  };
  const at = [],
    grown = h.n > 1 ? h.n - 1 : h.n;
  for (let m = 0; m < grown; m++) {
    const q = stand(
      side * SLOT * (m + 0.55 + 0.3 * (dice(h.seed, 51, m) - 0.5)),
      0.72 + 0.34 * dice(h.seed, 52, m) * (m ? 1 : 0.2),
    );
    if (!q) return null;
    // along the bank, half turned to it
    const turn = dice(h.seed, 53, m) < 0.5 ? 1 : -1,
      a = atan2(turn * nx, -turn * ny),
      to = atan2(-ny, -nx),
      e = atan2(sin(to - a), cos(to - a));
    at.push([q[0], q[1], a + e * (0.12 + 0.45 * dice(h.seed, 54, m))]);
  }
  if (grown < h.n) {
    // the calf between its mother and the bank, its shoulder at her foreleg
    const [E, N, a] = at[0],
      s = (-nx * -sin(a) + -ny * cos(a)) > 0 ? 1 : -1; // prettier-ignore
    at.push([E + cos(a) * 0.35 - sin(a) * s * 1.12, N + sin(a) * 0.35 + cos(a) * s * 1.12, a + 0.12 * s]);
  }
  return { at, out: [nx, ny], bank: C };
}
export const bathing = (h, hour, m) =>
  !!h.ford && hour > FROM + 0.12 * dice(h.seed, 55, m) && hour < TO + 0.1 * dice(h.seed, 56, m);
export function bathe(h, m, T, out) {
  const s = h.seed + m * 7919,
    [E, N, a] = h.ford.at[m],
    n = floor(T / (ROUND * LONG) + dice(s, 57)),
    q = dice(s, 58, n),
    calf = isCalf(h, m);
  out.E = E;
  out.N = N;
  out.yaw = a;
  out.h = out.v = 0;
  out.top = undefined;
  out.air = -1;
  out.nest = undefined;
  out.turn = n;
  out.since = 9;
  out.gone = false;
  // she who has the calf at her side does not lie down
  out.act = q < (calf ? 0.45 : m ? 0.26 : 0) ? 'soak' : q < 0.86 ? 'douse' : 'stand';
  return out;
}
export const throwing = (s, T) => (((T + dice(s, 59) * ROUND) / ROUND) % 1 + 1) % 1; // prettier-ignore
// ---- the people ----
const KEEPERS = 2,
  GUESTS = 6,
  AWAY = 9; // metres of bank between the visitors and the water: behind the rail of js/th/elephant-river
const DO = ['watch', 'photo', 'watch', 'point', 'talk', 'watch'];
/** where they stand: [[E, N, yaw, act or keeper], ...]; pure but for w */
export function round({ at, out, bank }, w, seed) {
  const [nx, ny] = out,
    L = [],
    mid = at.reduce((a, q) => [a[0] + q[0] / at.length, a[1] + q[1] / at.length], [0, 0]),
    dry = (E, N) => w.waterAt(E, N) === null;
  // the edge of the water beside a point of the bank
  const edge = (along) => {
    const E = mid[0] - ny * along,
      N = mid[1] + nx * along;
    for (let d = 0; d > -24; d -= 0.5) if (dry(E + nx * d, N + ny * d)) return [E + nx * (d - 0.7), N + ny * (d - 0.7)];
    return null;
  };
  const face = (E, N) => atan2(mid[0] - E, mid[1] - N); // as folk counts: from north, clockwise
  for (let i = 0; i < KEEPERS; i++) {
    const q = edge(i ? 9.5 : -9);
    if (q && w.free(q[0], q[1], q[0] - nx * 2, q[1] - ny * 2)) L.push([...q, face(...q), 'keeper']);
  }
  for (let i = 0; i < GUESTS; i++) {
    const q = edge((i - (GUESTS - 1) / 2) * 1.9 + dice(seed, 91, i) - 0.5 + (i > 3 ? 2.5 : 0));
    if (!q) continue;
    const d = AWAY + 1.6 * dice(seed, 92, i),
      E = q[0] - nx * d,
      N = q[1] - ny * d;
    if (dry(E, N) && !['road', 'town'].includes(w.kind(E, N))) L.push([E, N, face(E, N), DO[i]]);
  }
  return L;
}
