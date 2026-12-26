// How high the rails lie: a pure function of the line and the land, so that the page, the workers that lay the roads across and the tests all
// say the same. The land is levelled out over some hundred metres; where a road of old Bangkok crosses, the track dips to its asphalt.
//   knot(line, i, H)          the land's height at the knots 100 m apart; H: js/land/height.js with the tiles there loaded (await ready())
//   await ready(line, i, H)
//   railTop(line, s, h)       h(i): the knots; metres above the sea of the top of the rails
import { old } from '../../land/height.js';
export const KNOT = 100,
  OVER = 0.62, // rails above the ground
  FLUSH = 0.05; // and above the asphalt of a road
const P = [0, 0, 0, 0, 0],
  REACH = 300;
export async function ready(line, i, H) {
  line.course.at(i * KNOT, P);
  const [E, N] = P,
    r = REACH + 40;
  if (old(E - r, N - r) && old(E + r, N + r)) return;
  await H.rough?.();
  await H.need(E - r, N - r, E + r, N + r);
}
export function knot(line, i, H) {
  let h = 0,
    w = 0;
  for (let k = -4; k <= 4; k++) {
    const s = Math.max(0, Math.min(line.len, (i + k * 0.75) * KNOT));
    line.course.at(s, P);
    // over a river the line keeps to the height of the banks
    const q = 5 - Math.abs(k),
      wet = H.water(P[0], P[1]),
      y = H.even(P[0], P[1]);
    h += q * (wet === null ? y : Math.max(y, wet + 2.5));
    w += q;
  }
  return h / w;
}
const smooth = (t) => t * t * (3 - 2 * t);
// crossings of roads in the city that has always been flat, where the streets do not climb
function dips(line) {
  const D = [];
  for (const [s, , w, rank] of line.cross || []) {
    if (rank < 1) continue;
    line.course.at(s, P);
    if (old(P[0], P[1])) D.push(s - w / 2 - 3, s + w / 2 + 3);
  }
  return D;
}
const SLOPE = 45;
function dip(line, s) {
  const D = (line.dips ??= dips(line));
  if (!D.length || s < D[0] - SLOPE || s > D[D.length - 1] + SLOPE) return 0;
  let a = 0,
    b = D.length / 2 - 1;
  while (a < b) {
    const m = (a + b + 1) >> 1;
    D[2 * m] <= s ? (a = m) : (b = m - 1);
  }
  let d = 1e9;
  for (const k of [a, a + 1]) if (2 * k < D.length) d = Math.min(d, Math.max(D[2 * k] - s, s - D[2 * k + 1], 0));
  return d < SLOPE ? smooth(1 - d / SLOPE) : 0;
}
export function usual(line, s, h) {
  const c = line.course;
  if (c.h) return c.at(s, P)[4];
  const x = Math.max(0, Math.min(line.len, s)) / KNOT,
    i = Math.floor(x),
    t = x - i,
    a = h(i),
    b = h(i + 1),
    up = line.raised(s);
  return a + (b - a) * smooth(t) + up + OVER - (up > 1 ? 0 : dip(line, s) * (OVER - FLUSH));
}
export function railTop(line, s, h) {
  const { bare, high, rails, low } = line.hand;
  if (bare && s > bare - 100) {
    // flush with the ground that others have laid there
    const l = low + h.land(line, s),
      t = Math.min(1, (s - bare + 100) / 100);
    return t < 1 ? l * t + (1 - t) * usual(line, s, h) : l;
  }
  if (high) {
    const [a, b] = rails,
      t = Math.max(0, 1 - Math.max(a - s, s - b, 0) / 100),
      k = smooth(t);
    return k ? high * k + usual(line, s, h) * (1 - k) : usual(line, s, h);
  }
  return usual(line, s, h);
}
