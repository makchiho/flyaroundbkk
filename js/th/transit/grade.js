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
  REACH = 300,
  MOUTH = 30; // metres before a tunnel where the height of its mouth is taken
/** tunnels through hills, not the short ones under a street or a runway: there the line does not follow the land */
export const bored = (line) =>
  (line.bored ??= (line.city ? [] : line.tunnel || []).filter(
    ([a, b]) => a > 100000 && b - a > 100 && !(line.id === 'south' && a < 300000),
  ));
const through = (line, s) => bored(line).find(([a, b]) => s > a - MOUTH && s < b + MOUTH);
export async function ready(line, i, H) {
  line.course.at(i * KNOT, P);
  const [E, N] = P,
    r = REACH + 40;
  if (old(E - r, N - r) && old(E + r, N + r)) return;
  await H.rough?.();
  await H.need(E - r, N - r, E + r, N + r);
  for (const [a, b] of bored(line))
    if (i * KNOT > a - REACH - KNOT && i * KNOT < b + REACH + KNOT)
      for (const s of [a - MOUTH, b + MOUTH]) {
        line.course.at(s, P);
        await H.need(P[0] - 40, P[1] - 40, P[0] + 40, P[1] + 40);
      }
}
function level(line, s, H) {
  line.course.at(s, P);
  const wet = H.water(P[0], P[1]),
    y = H.even(P[0], P[1]);
  return wet === null ? y : Math.max(y, wet + 2.5);
}
export function knot(line, i, H) {
  let h = 0,
    w = 0;
  for (let k = -4; k <= 4; k++) {
    const s = Math.max(0, Math.min(line.len, (i + k * 0.75) * KNOT));
    // over a river the line keeps to the height of the banks; through a hill it goes straight from one mouth to the other
    const q = 5 - Math.abs(k),
      hole = through(line, s),
      [a, b] = hole ? [hole[0] - MOUTH, hole[1] + MOUTH] : [0, 0];
    h += q * (hole ? level(line, a, H) + ((level(line, b, H) - level(line, a, H)) * (s - a)) / (b - a) : level(line, s, H));
    w += q;
  }
  return h / w;
}
const smooth = (t) => t * t * (3 - 2 * t);
// crossings of roads in the city that has always been flat, where the streets do not climb
// Only those near s are looked up, each once: a long line has hundreds
const SLOPE = 45,
  WIDE = 60; // more than half of the widest road
function dip(line, s) {
  const L = line.cross;
  if (!L?.length || s < L[0][0] - SLOPE - WIDE || s > L[L.length - 1][0] + SLOPE + WIDE) return 0;
  const flat = (line.flat ??= new Int8Array(L.length)); // 0 not asked yet, 1 yes, -1 no
  let a = 0,
    b = L.length;
  while (a < b) {
    const m = (a + b) >> 1;
    L[m][0] < s - SLOPE - WIDE ? (a = m + 1) : (b = m);
  }
  let d = 1e9;
  for (; a < L.length && L[a][0] <= s + SLOPE + WIDE; a++) {
    const [at, , w, rank] = L[a];
    if (rank < 1) continue;
    const far = Math.max(Math.abs(s - at) - w / 2 - 3, 0);
    if (far >= Math.min(d, SLOPE)) continue;
    if (!flat[a]) {
      line.course.at(at, P);
      flat[a] = old(P[0], P[1]) ? 1 : -1;
    }
    if (flat[a] > 0) d = far;
  }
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
  // on the slab of a viaduct of Bangkok there is no ballast under the rails, and in the hall at its beginning they lie in the floor
  if (line.hand?.slab && up > 0) {
    const roof = smooth(Math.max(0, Math.min(1, (line.hand.roof + 60 - s) / 60)));
    return a + (b - a) * smooth(t) + up + OVER - (0.27 + 0.2 * roof) * Math.min(1, up);
  }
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
