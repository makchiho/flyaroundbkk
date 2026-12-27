// Sam Phan Bok, the three thousand holes: the sandstone in the bed of the Mekong, as one sum for the land, for the fine sheet round the eye
// (js/land/patch.js), for the feet and for the water. Metres of the place: x east, z south, 0 is the river in the dry season.
// Where rock, pools and channel lie is measured (bed.js). How high the rock stands and the holes of less than 10 m are worked out by rule.
//   height(x, z, fine)   the rock; fine: with the holes of less than two metres. null where the river never comes
//   part(x, z)           0 outside the bed .. 1 well within it
//   water(x, z)          height of the water that belongs to this point, whether it reaches it or not
//   sand(x, z)           0..1
import { noise, hash, clamp, smooth, mix } from '../../land/noise.js';
import { W, H, WEST, NORTH, SIDE, RUNS } from './bed.js';
const { floor, hypot, min, max, cos, sin } = Math;
export const DX = 761.2,
  DN = 23.2; // the place's origin in the squares of bed.js, metres east and north // prettier-ignore
export const box = [WEST - DX, DN - NORTH, WEST - DX + W * SIDE, DN - NORTH + H * SIDE];

// ---- how high the river stands ----
// middle of each month, metres over the dry season. The rise of some seven metres is guessed: enough for all but the highest rock
const TIDE = [0.15, 0, 0, 0.05, 0.3, 1.6, 4.2, 6.4, 6.6, 3.4, 0.9, 0.3];
export function tideOf(day) {
  const m = ((((day - 15) / 365.25) * 12) % 12 + 12) % 12, i = floor(m); // prettier-ignore
  return mix(TIDE[i], TIDE[(i + 1) % 12], smooth(0, 1, m - i));
}
const today = (t = new Date(Date.now() + 7 * 36e5)) => (t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5;
let tide = tideOf(today());
/** how high the river stands today */
export const river = () => tide;
export const setTide = (y) => (tide = y); // for tests and pictures

// ---- the squares ----
let wet, bed, pale, far, off, land, lake, levels; // prettier-ignore
function open() {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', of = {}, n = W * H, K = new Uint8Array(n); // prettier-ignore
  for (let i = 0; i < 64; i++) of[A[i]] = i;
  for (let i = 0, q = 0; i < RUNS.length; i++) {
    const v = of[RUNS[i]], l = v & 15 || of[RUNS[++i]] * 64 + of[RUNS[++i]]; // prettier-ignore
    K.fill(v >> 4, q, (q += l));
  }
  // soft edges: every square with its neighbours
  const blur = (f) => {
    const o = new Float32Array(n);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        let s = 0, w = 0; // prettier-ignore
        for (let b = -1; b < 2; b++)
          for (let a = -1; a < 2; a++) {
            const u = min(W - 1, max(0, i + a)), v = min(H - 1, max(0, j + b)), k = (a ? 1 : 3) * (b ? 1 : 3); // prettier-ignore
            s += k * f(K[v * W + u]);
            w += k;
          }
        o[j * W + i] = s / w;
      }
    return o;
  };
  wet = blur((k) => +(k === 3));
  bed = blur((k) => +(k > 0));
  pale = blur((k) => +(k === 2));
  // waters that hang together; the largest is the river
  lake = new Int16Array(n).fill(-1);
  const size = [];
  for (let q = 0; q < n; q++) {
    if (K[q] !== 3 || lake[q] >= 0) continue;
    const id = size.length, L = [q]; // prettier-ignore
    lake[q] = id;
    for (let c = 0; c < L.length; c++) {
      const p = L[c], i = p % W; // prettier-ignore
      for (const t of [i && p - 1, i < W - 1 && p + 1, p >= W && p - W, p < n - W && p + W])
        if (t && K[t] === 3 && lake[t] < 0) ((lake[t] = id), L.push(t));
    }
    size.push(L);
  }
  const river = size.reduce((a, l, i) => (l.length > size[a].length ? i : a), 0);
  // metres to the river, and to the bed
  const away = (is) => {
    const f = new Float32Array(n).fill(1e4), near = (q, t, d) => f[t] + d < f[q] && (f[q] = f[t] + d); // prettier-ignore
    for (let q = 0; q < n; q++) if (is(q)) f[q] = 0;
    for (let q = W + 1; q < n; q++) (near(q, q - 1, 10), near(q, q - W, 10), near(q, q - W - 1, 14), near(q, q - W + 1, 14));
    for (let q = n - W - 2; q >= 0; q--) (near(q, q + 1, 10), near(q, q + W, 10), near(q, q + W + 1, 14), near(q, q + W - 1, 14));
    return f;
  };
  far = away((q) => lake[q] === river);
  off = away((q) => K[q] > 0);
  land = away((q) => K[q] === 0);
  levels = size.map((L, i) =>
    i === river
      ? 0
      : max(0, min(...L.map((q) => top(WEST - DX + ((q % W) + 0.5) * SIDE, DN - NORTH + (floor(q / W) + 0.5) * SIDE))) - 0.75),
  );
  // the squares round a pool know it too
  for (let r = 0; r < 3; r++) {
    const was = lake.slice();
    for (let q = W + 1; q < n - W - 1; q++)
      if (was[q] < 0) for (const t of [q - 1, q + 1, q - W, q + W]) if (was[t] >= 0) lake[q] = was[t];
  }
}
// a table between its squares
function read(f, x, z) {
  const u = clamp((x + DX - WEST) / SIDE - 0.5, 0, W - 1.001), v = clamp((z - DN + NORTH) / SIDE - 0.5, 0, H - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * W + i; // prettier-ignore
  return mix(mix(f[q], f[q + 1], a), mix(f[q + W], f[q + W + 1], a), b);
}
const within = (x, z) => x > box[0] && z > box[1] && x < box[2] && z < box[3];
export function part(x, z) {
  if (!within(x, z)) return 0;
  if (!bed) open();
  const rim = min(x - box[0], z - box[1], box[2] - x, box[3] - z); // beyond the squares the river lies as the map has it
  return smooth(0.3, 0.75, read(bed, x, z)) * smooth(0, 60, rim);
}
export const sand = (x, z) =>
  within(x, z) ? (bed || open(), smooth(0.45, 0.8, read(pale, x, z) + 0.25 * noise(x / 7, z / 7, 5))) : 0;

// ---- the rock without its holes ----
// It rises from the river to the banks in flat steps, as sandstone does. Along the current, from north-west to south-east, it is worn into backs.
function top(x, z) {
  const d = min(400, read(far, x, z)), a = x * 0.77 + z * 0.64, b = z * 0.77 - x * 0.64; // prettier-ignore
  let h = 1.9 + 2.4 * smooth(0, 260, d) + 0.9 * noise(x / 90, z / 90, 11) + 0.75 * noise(a / 46, b / 17, 12);
  const q = h / 0.85, i = floor(q); // prettier-ignore
  h = mix(h, (i + smooth(0.55, 0.95, q - i)) * 0.85, 0.55);
  // and up to the foot of the bank
  return max(0.7, h) + 3.6 * smooth(48, 6, read(land, x, z)) ** 1.5;
}
const skin = (x, z) => 0.3 * noise(x / 8.5, z / 6.5, 13) + 0.1 * noise(x / 2.3, z / 2.3, 14);

// ---- the holes ----
// Two sorts of squares with at most one hole in each. Where they run into each other they make the figures people give names to.
const holes = (side, r0, r1, share, seed) => ({ side, r0, r1, share, seed });
const BIG = holes(9.5, 1.1, 4.1, 0.72, 31), SMALL = holes(2.9, 0.46, 1.05, 0.55, 57); // prettier-ignore
/** made by hand: [x, z, r, depth]; the first of a figure gives the water its height */
export const FIGURES = [
  [[-151, 24, 2.3, 1.5], [-153.2, 21.6, 1.25, 1.5], [-148.8, 21.6, 1.25, 1.5]], // the mouse with the round ears
  [[-122, 41, 1.5, 1.3], [-120.1, 41, 1.5, 1.3], [-121.05, 42.3, 1.45, 1.3], [-121.05, 43.4, 0.8, 1.3]], // the heart
]; // prettier-ignore
const at = { h: 0, w: -1e9, d: 9 };
function one(x, z, cx, cz, r, deep, long, turn, wob, level) {
  const c = cos(turn), s = sin(turn), u = ((x - cx) * c + (z - cz) * s) / long, v = (z - cz) * c - (x - cx) * s; // prettier-ignore
  const l = hypot(u, v);
  if (l > r + 2.2) return;
  const d = l / (r * (1 + wob * noise(x / (r * 0.9), z / (r * 0.9), 21)));
  // upright walls, a lip worn round, a floor like a bowl
  at.h = max(at.h, deep * (smooth(1 + max(0.12, 0.16 / r), 1 - max(0.2, 0.2 / r), d) * 0.86 + 0.14 * max(0, 1 - d * d)));
  // the hole one stands in says how high its water is; where two have run together, the higher one
  const e = l < r ? 0 : l - r;
  if (l < r + 1.9 && (e < at.d || (e === 0 && level > at.w))) ((at.w = level), (at.d = e));
}
function strew(x, z, o) {
  const i = floor(x / o.side), j = floor(z / o.side); // prettier-ignore
  for (let b = -1; b < 2; b++)
    for (let a = -1; a < 2; a++) {
      const I = i + a, J = j + b, k = hash(I, J, o.seed); // prettier-ignore
      if (
        k >
        o.share *
          max(
            smooth(-0.55, 0.2, noise((I * o.side) / 48, (J * o.side) / 48, 33)),
            smooth(110, 50, hypot(I * o.side + 135, J * o.side - 40)),
          )
      )
        continue;
      const p = hash(I, J, o.seed + 1), q = hash(I, J, o.seed + 2), t = hash(I, J, o.seed + 3), cx = (I + 0.2 + 0.6 * p) * o.side, cz = (J + 0.2 + 0.6 * q) * o.side, r = o.r0 + (o.r1 - o.r0) * t * t; // prettier-ignore
      if (hypot(x - cx, z - cz) > r * 1.6 + 2.2) continue;
      // no holes in the pools, nor on the lip of the river
      if (read(wet, cx, cz) > 0.12) continue;
      const deep = min(0.35 + r * (0.55 + 0.5 * p), 2.1), full = top(cx, cz) - 0.14 - deep * (q > 0.25 ? 0.12 + 0.35 * p : 0.85); // prettier-ignore
      one(x, z, cx, cz, r, deep, 1 + 0.55 * q, 0.7 + (p - 0.5) * 1.6, 0.16, full);
    }
}
let lastX = NaN, lastZ = NaN, lastF = null, lastH = 0, lastW = 0; // prettier-ignore
function sum(x, z, fine) {
  if (x === lastX && z === lastZ && fine === lastF) return;
  if (!bed) open();
  lastX = x;
  lastZ = z;
  lastF = fine;
  // the outlines of the squares, worn by the water
  const X = x + 5 * noise(x / 23, z / 23, 1) + 1.6 * noise(x / 6, z / 6, 2), Z = z + 5 * noise(x / 23, z / 23, 3) + 1.6 * noise(x / 6, z / 6, 4); // prettier-ignore
  const w = read(wet, X, Z), base = top(x, z); // prettier-ignore
  const q = min(H - 1, max(0, floor((Z - DN + NORTH) / SIDE))) * W + min(W - 1, max(0, floor((X + DX - WEST) / SIDE))), id = lake[q], pool = id < 0 ? 0 : levels[id]; // prettier-ignore
  at.h = 0;
  at.w = -1e9;
  at.d = 9;
  const dry = smooth(0.42, 0.2, w);
  if (dry > 0) {
    strew(x, z, BIG);
    if (fine) strew(x, z, SMALL);
    for (const f of FIGURES) {
      const [cx, cz] = f[0];
      if (hypot(x - cx, z - cz) > 9) continue;
      // no other hole in the figure
      const k = smooth(5, 6.5, hypot(x - cx, z - cz));
      at.h *= k;
      if (k < 0.5) ((at.w = -1e9), (at.d = 9));
      const l = top(cx, cz) - 0.5;
      for (const [u, v, r, deep] of f) one(x, z, u, v, r, deep, 1, 0, 0.03, l);
    }
  }
  const deep = pool > 0.01 ? 1.5 : 2 + 6 * smooth(0.6, 1, w);
  // the rock round a hole is always higher than its water
  const face = max(base + skin(x, z), dry > 0 ? at.w + 0.07 : -9);
  lastH = mix(face - at.h * dry, pool - deep, smooth(0.38, 0.6, w));
  lastW = w > 0.2 ? pool : max(at.w, 0);
}
export function height(x, z, fine = false) {
  sum(x, z, fine);
  return lastH;
}
/** colours of the water, what is lost to red, green and blue in a metre and what comes back out of the deep: clear and green in the dry
 *  months, brown with earth when the river is high */
export const hue = () => {
  const k = smooth(0.6, 3, tide);
  return {
    murk: [mix(0.62, 1.5, k), mix(0.24, 1.9, k), mix(0.42, 2.6, k)],
    body: [mix(0.022, 0.2, k), mix(0.075, 0.112, k), mix(0.05, 0.058, k)],
  };
};
/** colour of the stone, as the ground's picture has it: grey-brown rock, and pale sand */
export function tint(x, z) {
  const s = sand(x, z), g = 0.9 + 0.22 * noise(x / 31, z / 19, 7) + 0.1 * noise(x / 6, z / 6, 8); // prettier-ignore
  return [mix(158, 214, s) * g, mix(139, 184, s) * g, mix(121, 143, s) * g];
}
/** 1 on the strip of land beside the bed that the map still has under water, falling to 0 further inland */
export function shoulder(x, z) {
  if (!within(x, z)) return 0;
  if (!bed) open();
  const rim = min(x - box[0], z - box[1], box[2] - x, box[3] - z);
  return smooth(130, 80, read(off, x, z)) * smooth(60, 140, rim);
}
/** the river of the season runs out into that of the map at both ends */
export function water(x, z) {
  sum(x, z, lastF ?? false);
  const rim = min(x - box[0], z - box[1], box[2] - x, box[3] - z);
  return max(lastW, tide * smooth(0, 600, rim));
}
export const count = () => (bed || open(), levels.length);
