// The red rock of Phu Thok as sums, for the stone, the walkways on it and whoever stands there. Metres of the place: x east, z south, y over its zero.
// Where it stands and how high it is comes from the open heights, which know one point in some 30 m; the ring of about 460 m follows the 400 m that are
// told of the sixth level. Every ledge, every overhang and the place of each stair is guessed.
import { noise as wave, clamp, smooth } from '../../land/noise.js';
const noise = (x, y, k) => 0.5 + 0.5 * wave(x, y, k);
const { hypot, max, min, sin, cos, atan2, PI, floor, ceil } = Math;
// the middle of the rock from its southern to its northern end, and half its width
const SPINE = [[52, -20], [63, -52], [66, -78], [64, -106], [58, -135]], W = 35; // prettier-ignore
const RING = (() => {
  const P = [], side = (k) => SPINE.map(([x, z], i) => { const a = SPINE[max(0, i - 1)], b = SPINE[min(SPINE.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [x - ((b[1] - a[1]) / l) * W * k, z + ((b[0] - a[0]) / l) * W * k]; }); // prettier-ignore
  const turn = ([x, z], from, to) => Array.from({ length: 15 }, (_, i) => from + ((to - from) * (i + 1)) / 16).map((a) => [x + W * sin(a), z + W * cos(a)]); // prettier-ignore
  const E = side(1),
    O = side(-1).reverse(),
    dir = (p, q) => atan2(p[0] - q[0], p[1] - q[1]); // east going north, then west going south
  const S = SPINE[0], N = SPINE[SPINE.length - 1]; // prettier-ignore
  const a0 = dir(E[0], S), a1 = dir(E[E.length - 1], N), a2 = dir(O[0], N) + 2 * PI, a3 = dir(O[O.length - 1], S); // prettier-ignore
  P.push(...turn(S, 0, a0), ...E, ...turn(N, a1, a2), ...O, ...turn(S, a3, 0), [S[0], S[1] + W]);
  // even steps of about a metre, and the corners worn off
  let run = [0];
  for (let i = 1; i <= P.length; i++)
    run.push(run[i - 1] + hypot(P[i % P.length][0] - P[i - 1][0], P[i % P.length][1] - P[i - 1][1]));
  const long = run[P.length], n = floor(long), Q = []; // prettier-ignore
  for (let k = 0, i = 0; k < n; k++) {
    const s = (k * long) / n;
    while (run[i + 1] < s) i++;
    const f = (s - run[i]) / (run[i + 1] - run[i] || 1), a = P[i], b = P[(i + 1) % P.length]; // prettier-ignore
    Q.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  const soft = Q.map((_, i) => { let x = 0, z = 0; for (let j = -8; j <= 8; j++) { const p = Q[(i + j + n) % n]; ((x += p[0] / 17), (z += p[1] / 17)); } return [x, z]; }); // prettier-ignore
  return soft.map(([x, z], i) => { const a = soft[(i + n - 3) % n], b = soft[(i + 3) % n], l = hypot(b[0] - a[0], b[1] - a[1]); return [x, z, -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); // prettier-ignore
})();
/** once round, metres; s runs from the southern end over the east, the northern end and the west */
export const LONG = RING.length;
/** s metres along the ring, d metres outside it: [x, z, outward x, outward z] */
export function at(s, d = 0) {
  s = ((s % LONG) + LONG) % LONG;
  const i = floor(s), f = s - i, a = RING[i], b = RING[(i + 1) % LONG], q = [0, 1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f); // prettier-ignore
  return [q[0] + q[2] * d, q[1] + q[3] * d, q[2], q[3]];
}
const between = (s, a, b, soft) => { const m = (a + b) / 2, h = (b - a) / 2, d = Math.abs(((s - m + LONG * 1.5) % LONG) - LONG / 2); return smooth(h + soft, h, d); }; // prettier-ignore
export const NORTH = LONG / 2 + 3;
export const FOOT = -23,
  FOUR = -10,
  FIVE = 0,
  SIX = 9; // the floors of the levels three to six // prettier-ignore
export const HALL = [LONG - 74, LONG - 36]; // where the fifth level goes deep into the rock
export const PLANKS = [22, 238]; // where there is no ledge for the sixth level, only planks
/** how deep the ledge of the fifth level goes in, and that of the sixth */
export const deep5 = (s) => Math.max(3.1 + 5.6 * between(s, ...HALL, 6) + 1.4 * noise(at(s)[0] / 11, at(s)[1] / 11, 81) * (1 - between(s, ...HALL, 6)), 3 - wall(s, FIVE - 0.05)); // prettier-ignore
export const deep6 = (s) => { const k = 1 - between(s, ...PLANKS, 5); return Math.max(1.9 * k - 0.4, k * 2.3 - wall(s, SIX - 0.05)); }; // prettier-ignore
// buttresses and bays, the same from top to bottom
const bay = (x, z) => 5 * (noise(x / 34, z / 34, 82) - 0.5) + 2.2 * (noise(x / 11, z / 11, 83) - 0.5);
// the wall without its ledges: height, metres outside the ring
const WALL = [[-40, 9], [-27, 3.6], [-22.6, 1.3], [-19.6, 0.9], [-17, 2.4], [-12, 1.7], [-10.2, 0.9], [-7.4, 0.7], [-5, 1.9], [-1, 2.9], [0, 2.7], [4.7, 1.5], [7, 1.3], [8.8, 0.7], [11.5, 0.5], [13.2, 1.1], [15, 0.2]]; // prettier-ignore
// every 9 to 20 m a joint; what lies between two of them has lost a slab here and there, with sharp edges
const slab = (s, y) => {
  const c = LONG / 32, q = s / c + 0.35 * wave(y / 9, 3, 101), i = floor(q), f = q - i, r = floor((y + 60) / 6.5 + 1.2 * noise(i, 3, 102)), lost = noise(i * 7.7, r * 5.3, 103); // prettier-ignore
  return (
    -0.5 * smooth(0.07, 0, min(f, 1 - f)) * noise(y / 5, i, 104) -
    0.9 * smooth(0.5, 0.62, lost) * smooth(0.02, 0.09, min(f, 1 - f))
  );
};
// clefts in the crown and in the foot; between the fourth and the sixth level the wall stays whole for whoever walks there: [s, half its width, metres deep]
const CLEFTS = [[24, 4, 2.6], [58, 5, 3.6], [101, 4, 2.4], [148, 6, 4.2], [203, 4, 3], [246, 5, 2.6], [322, 6, 4], [361, 4, 2.4], [404, 5, 3.6], [440, 4, 2.4]]; // prettier-ignore
export const cleft = (s) => { s = ((s % LONG) + LONG) % LONG; let c = 0; for (const [a, w, d] of CLEFTS) c = max(c, d * smooth(w, 0.6, Math.abs(s - a) + 0.8 * wave(s / 2.1, a, 105))); return c; }; // prettier-ignore
/** how far the wall stands out at s, y */
export function wall(s, y) {
  s = ((s % LONG) + LONG) % LONG;
  const seam = smooth(0, 3, min(s, LONG - s)); // what runs along s fades where the ring closes
  const [x, z] = at(s);
  let i = 0;
  while (i < WALL.length - 2 && WALL[i + 1][0] < y) i++;
  const [a, b] = [WALL[i], WALL[i + 1]], f = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), k = f * f * (3 - 2 * f); // prettier-ignore
  // hard and soft beds, running a little uphill; flutes where the rain comes down
  const bed = y + 1.4 * noise(x / 50, z / 50, 84);
  return (
    a[1] + (b[1] - a[1]) * k + bay(x, z) +
    0.55 * (noise(bed / 1.1, 4.2, 85) - 0.5) +
    0.8 * (noise(x / 3.7 + 9, z / 3.7, 86 + floor(y / 40)) - 0.5) * (0.4 + 0.6 * noise(x / 9, y / 7, 87)) +
    0.5 * (noise(s / 1.3, y / 1.5, 88) - 0.5) * seam +
    // joints from top to bottom, and slabs that broke away between them
    slab(s, y) * seam - cleft(s) * (smooth(11, 14.5, y) + 0.75 * smooth(-12, -15, y)) + 1.7 * wave(x / 13, z / 13, 106) * smooth(10.8, 13, y) + 1.3 * wave(x / 17, z / 17, 107) * smooth(-12, -16, y)
  ); // prettier-ignore
}
/** the back of the rock, d metres outside the ring (minus W is its middle) */
export function top(s, d) {
  const [x, z] = at(s, d),
    e = clamp(1 + (d - 0.2) / W, 0, 1); // 0 in the middle, 1 at the edge // prettier-ignore
  return (
    26.5 -
    4.5 * e * e -
    6.6 * e ** 7 +
    (1.6 * (noise(x / 14, z / 14, 89) - 0.5) + 0.5 * (noise(x / 4, z / 4, 90) - 0.5)) * smooth(1, 0.86, e) -
    cleft(s) * smooth(0.6, 0.95, e) +
    1.5 * wave(x / 19, z / 19, 108) * smooth(0.98, 0.8, e)
  );
}
/** where a walkway at height y may begin: nothing of the rock stands out further from there to over one's head */
export function clearOf(s, y, h = 2.2) {
  let d = -99;
  for (let i = -2; i <= 2; i++) for (let q = y - 0.3; q <= y + h; q += 0.5) d = max(d, wall(s + i * 0.7, q));
  return d + 0.08;
}
/** the skin of the rock in strips one above the other: { name, colour, n: points up at one a metre, f(s, v) -> [d, y] } */
// where the brows over the fifth and the sixth level begin: up and down along the rock
const brow5 = (s) => 4.7 + 1.5 * noise(at(s)[0] / 13, at(s)[1] / 13, 109), brow6 = (s) => 11.5 + 2 * noise(at(s)[0] / 11, at(s)[1] / 11, 110); // prettier-ignore
const of = (y, s) => (typeof y === 'function' ? y(s) : y);
const up = (y0, y1) => (s, v) => { const a = of(y0, s), y = a + (of(y1, s) - a) * v; return [wall(s, y), y]; }; // prettier-ignore
const flat = (y, deep) => (s, v) => { const d = wall(s, y - 0.05), [x, z] = at(s, d); return [d + (-deep(s) - d) * v, y + 0.1 * (noise(x / 2, z / 2, 91) - 0.5) * smooth(0, 0.15, v) - 0.06 * (1 - v)]; }; // prettier-ignore
const lift = (y, s) => (y === FIVE ? 0.9 * between(s, ...HALL, 6) : 0); // the hall is higher
const back = (y, h, deep) => (s, v) => [min(wall(s, y - 0.05), -deep(s)) + 0.35 * (noise(s / 2.2, v * 2, 92) - 0.5) * sin(PI * v), y + (h + lift(y, s)) * v]; // prettier-ignore
const roof = (y0, brow, deep) => (s, v) => { const y1 = brow(s), o = wall(s, y1), i = min(wall(s, y0 - 0.05), -deep(s)); const q = y0 + lift(FIVE, s) * (y0 < SIX); return [i + (o - i) * v, q + (y1 - q) * v ** 1.6 + 0.4 * (noise(s / 3, v * 3, 93) - 0.5) * sin(PI * v)]; }; // prettier-ignore
export const STRIPS = [
  { n: 13, colour: 0x8a5138, f: up(-40, -27) },
  { n: 10, colour: 0xa35f3f, f: up(-27, -17) },
  { n: 7, colour: 0xb06a45, f: up(-17, -10) },
  { n: 10, colour: 0x9c573a, f: up(-10, FIVE) },
  { n: 6, colour: 0xa8714e, f: flat(FIVE, deep5) },
  { n: 3, colour: 0xa86444, f: back(FIVE, 3.4, deep5) },
  { n: 5, colour: 0x8a4a34, f: roof(3.4, brow5, deep5) },
  { n: 4, colour: 0xb4714c, f: up(brow5, SIX) },
  { n: 2, colour: 0xa8714e, f: flat(SIX, deep6) },
  { n: 3, colour: 0xa5603f, f: back(SIX, 2.4, deep6) },
  { n: 2, colour: 0x8f5038, f: roof(11.4, brow6, deep6) },
  { n: 4, colour: 0xab6b49, f: up(brow6, 15) },
  { n: 36, colour: 0x8f6a50, f: (s, v) => { const o = wall(s, 15), d = o + (-W + 0.3 - o) * v; return [d, 15 + (top(s, d) - 15) * smooth(0, 0.05, v)]; } }, // the back, dull with lichen and soil // prettier-ignore
]; // prettier-ignore
/** a line round the rock d metres outside its ring, for pads and clearings */
export const outline = (d, step = 14) => Array.from({ length: ceil(LONG / step) }, (_, i) => at(i * step, d).slice(0, 2).map(Math.round)); // prettier-ignore
// ---- the chapel's own rock, off the northern end ----
export const PILLAR = at(NORTH, 27).slice(0, 2);
/** angle and height -> how wide it is */
export const pillar = (a, y) => {
  const t = clamp((y + 34) / 34, 0, 1);
  return 11 - 7.5 * smooth(0, 0.72, t) + 5 * smooth(0.7, 0.97, t) - 0.5 * smooth(0.97, 1, t) + 1.4 * (noise(cos(a) * 1.6 + 5, sin(a) * 1.6 + 5, 94) - 0.5) + 0.5 * (noise(y / 1.2, 7, 95) - 0.5) + 0.4 * (noise(a * 3 + 9, y / 3, 96) - 0.5) * (1 - Math.abs(a) / PI); // prettier-ignore
};
