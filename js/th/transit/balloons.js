// Hot-air balloons that go up by themselves at dawn, where the country has them: they rise out of a field one after the other, drift with the
// slow air of the morning and come down again. Where each of them is follows from the clock alone; the rest puts them on the page.
import { dice } from '../../play/online/clock.js';
const { sin, cos, min, max, PI } = Math,
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  ROUND = 2400, // seconds from one start to the next
  STRIDE = (n) => (n === 6 ? 5 : n % 2 ? 2 : 3),
  UP = 2000; // seconds in the air
// country metres of the field, metres over which they start, and which way the morning air goes
export const FIELDS = [
  { E: -166500, N: 565945, n: 9, way: 4.1 }, // Chiang Mai, north of the town
  { E: -88070, N: 675550, n: 6, way: 0.6 }, // the hills west of Chiang Rai
  { E: -223000, N: 621250, n: 3, way: 1.2 }, // Pai
  { E: 91435, N: 95990, n: 4, way: 5.6 }, // Pak Chong
];
export const DAWN = [6.2, 9.4];
const start = (f, i) => (i / f.n) * 260 + dice(f.n, i, 1) * 90;
/** balloon i of a field at t: writes { E, N, up: metres over the field, k: 0..1 of its way, a, burn: 0..1, livery } or gives false while it lies packed up */
export function where(f, i, t, out) {
  const late = start(f, i),
    n = Math.floor((t - late) / ROUND),
    u = t - late - n * ROUND;
  if (u > UP) return false;
  const r = (k) => dice(f.n * 7 + 1, i, n, k),
    top = 130 + 420 * r(2),
    lift = ss(40, 520, u) * (1 - ss(UP - 640, UP - 30, u)),
    sway = 0.16 * sin(u / 170 + r(3) * 6.3) * lift,
    // the higher, the faster and the more to the right the air goes: integrated by eye, smooth from start to end
    far = 1.1 * max(0, u - 60) * (0.55 + 0.45 * lift),
    a = f.way + 0.5 * (dice(f.n, n, 4) - 0.5) - 0.08 * lift,
    beat = (u * (0.05 + 0.02 * r(5))) % 1;
  // they start in a row across the wind, so that none drifts over another
  const across = (((i * STRIDE(f.n)) % f.n) - (f.n - 1) / 2) * 60;
  out.E = f.E + across * sin(f.way) + (r(6) - 0.5) * 12 + cos(a) * far;
  out.N = f.N - across * cos(f.way) + (r(7) - 0.5) * 12 + sin(a) * far;
  out.up = max(0, lift * top + sway * 60);
  out.a = r(8) * 2 * PI + u * 0.004 * (r(9) - 0.5);
  // short breaths of fire, longer ones while it climbs
  out.burn = beat < (u < 520 ? 0.4 : 0.14) && u < UP - 200 ? 1 : 0;
  out.k = u / UP;
  out.n = n;
  out.livery = i % 6;
  return true;
}
/** where it comes down again on that journey: [E, N] */
export function lands(f, i, n) {
  const q = {};
  where(f, i, start(f, i) + n * ROUND + UP - 1, q);
  return [q.E, q.N];
}
