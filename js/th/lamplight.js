// The lamps of the hand-made places on everything that is not of the place's own making: the player, people, animals, cars, the ground beside
// a path, houses next door, wet roads and the damp air. P.lamp() (js/th/kit/place.js) is all a place says; its own walls and floors know them
// from a map of their own (js/th/kit/glow.js). Here those round the eye go on the finest map of the town's light (js/lightmap.js), which every
// surface reads anyway: neither a texture nor a line of a shader more. In Bangkok that map is Yaowarat's, so there it is handed back.
//   shine(id, [{ E, N, y, r, s, c: [r, g, b] }, ...])   the lamps of one place: country metres, y the floor below, r how far, s how strong
//   shine(id, null)   it has gone
import { G, Q } from '../engine.js';
import { hooks } from '../hooks.js';
import { CITY } from '../city.js';
import { own } from '../border.js';
import { toCountry } from '../land/frame.js';
import { avenuesUnder, places, steps } from '../lightmap.js';
import { toHalf } from './kit/cover.js';
const { min, max, ceil, floor, sqrt, abs, round, hypot } = Math;
const WIDE = 384, // metres a side: what lies within sight of a face is in it
  HALF = WIDE / 2,
  RIM = 40, // towards its edge the lamps give way to what the avenues shed
  MOVE = 48, // so far may the eye go before it is made again
  HANG = 3, // a lamp hangs so high over its floor; what is far above it gets little
  FIRST = 120, // whoever has just come gets so many metres round the feet at once, in a fifth of the steps, and the rest after it
  AVENUE = 6; // metres to a dot of the avenues'
const sets = new Map(),
  mid = { x: 0, y: 0 };
let a = null, // colour, how high the floor is times how strong, how strong; kept, since it is made again at every fifty metres
  out = null,
  on = false,
  busy = false,
  news = false,
  when = 0;
export function shine(id, lamps) {
  if (lamps ? !lamps.length && !sets.has(id) : !sets.has(id)) return;
  lamps ? sets.set(id, lamps) : sets.delete(id);
  news = true;
}
/** what is left of a lamp at d times its reach, as in js/th/kit/glow.js */
const fall = (d, s) => {
  const e = max(0, 1 - d / 1.6);
  return ((e * e) / (0.35 + d * d * 2.2)) * (0.5 + s);
};
const near = (l, x, y, d) => max(abs(l.E - x), abs(l.N - y)) < d + l.r * 1.6;
/** how well our lamps light whoever stands at x, z of the scene, 0 to 1: little at the rim of a lamp's circle, and little from dim blue ones */
export function shines(x, z) {
  if (!on) return 0;
  const [E, M] = toCountry(x, z);
  let sum = 0;
  for (const set of sets.values())
    for (const { E: e, N: n, r, s, c } of set)
      if (abs(e - E) < r * 1.6 && abs(n - M) < r * 1.6)
        sum += fall(hypot(e - E, n - M) / r, s) * (0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2]);
  return min(1, sum / 0.5);
}
/** how much the eye at x, z of the scene is taken up by our lamps, 0 to 1: also from some way off, where their light no longer falls */
export function amid(x, z) {
  if (!sets.size) return 0;
  const [E, M] = toCountry(x, z);
  let sum = 0;
  for (const set of sets.values())
    for (const { E: e, N: n, r, s, c } of set) {
      const far = r * 1.6 + 16,
        d = hypot(e - E, n - M);
      if (d < far) sum += min(1, (far - d) / 16) * (0.5 + s) * (0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2]);
    }
  return min(1, sum / 1.5);
}
function* build(X, Y, side, CELL) {
  const N = side / CELL,
    FULL = WIDE / CELL,
    COARSE = AVENUE / CELL,
    half = side / 2,
    rim = min(RIM, half / 3),
    pause = floor((16 * 512) / N), // rows in one step
    x0 = X - half,
    y1 = Y + half,
    from = [...sets.values()].flat().filter((l) => near(l, X, Y, half));
  a ??= new Float32Array(FULL * FULL * 5);
  out ??= new Uint16Array(FULL * FULL * 4);
  yield;
  a.fill(0, 0, N * N * 5);
  let work = 0;
  for (const { E, N: M, y, r, s, c } of from) {
    const R = r * 1.6,
      i1 = min(N - 1, floor((E + R - x0) / CELL)),
      j1 = min(N - 1, floor((y1 - M + R) / CELL));
    for (let j = max(0, floor((y1 - M - R) / CELL)); j <= j1; j++)
      for (let i = max(0, floor((E - R - x0) / CELL)); i <= i1; i++) {
        const dx = x0 + (i + 0.5) * CELL - E,
          dy = y1 - (j + 0.5) * CELL - M,
          d = sqrt(dx * dx + dy * dy) / r,
          f = fall(d, s),
          k = (j * N + i) * 5;
        a[k] += c[0] * f;
        a[k + 1] += c[1] * f;
        a[k + 2] += c[2] * f;
        a[k + 3] += y * f;
        a[k + 4] += f;
      }
    if ((work += (R / CELL) ** 2) > 10000) {
      work = 0;
      yield;
    }
  }
  const n = N / COARSE + 1,
    city = avenuesUnder(x0 - (COARSE * CELL) / 2, y1 + (COARSE * CELL) / 2, COARSE * CELL, n, n),
    v = [0, 0, 0, 0];
  yield;
  for (let j = 0, k = 0, o = 0; j < N; j++) {
    const q = j / COARSE,
      b = floor(q),
      t = q - b;
    for (let i = 0; i < N; i++, k += 5, o += 4) {
      const p = i / COARSE,
        u = floor(p),
        s = p - u,
        m = (b * n + u) * 4;
      for (let c = 0; c < 4; c++)
        v[c] =
          (city[m + c] * (1 - s) + city[m + 4 + c] * s) * (1 - t) +
          (city[m + n * 4 + c] * (1 - s) + city[m + n * 4 + 4 + c] * s) * t;
      if (a[k + 4] > 1e-4) {
        // the eye gets used to a bright spot and to part of its colour, as on the place's own floor; a face, lit from several sides, sooner still
        const most = 0.3 * a[k] + 0.5 * a[k + 1] + 0.2 * a[k + 2],
          f = (min(1, (min(i, j, N - 1 - i, N - 1 - j) * CELL) / rim) * 1.35) / (1 + 2.4 * most),
          here = v[0] + v[1] + v[2],
          more = (a[k] + a[k + 1] + a[k + 2]) * f;
        v[3] = (v[3] * here + ((a[k + 3] / a[k + 4] + HANG) / 32) * more) / (here + more || 1);
        for (let c = 0; c < 3; c++) v[c] += (a[k + c] * 0.68 + most * 0.32) * f;
      }
      for (let c = 0; c < 4; c++) out[o + c] = v[c] ? toHalf(v[c]) : 0;
    }
    if (j % pause === pause - 1) yield;
  }
  yield* places({ x: x0, y: y1, cell: CELL, w: N, h: N }, out.subarray(0, N * N * 4));
}
const run = (it) => {
  busy = true;
  steps(it, () => (busy = false));
};
hooks.under.push((eye) => {
  if (busy || (!on && (G.uNight.value < 0.01 || !sets.size))) return;
  const [E, M] = toCountry(eye.x, eye.z),
    far = max(abs(E - mid.x), abs(M - mid.y)),
    now = performance.now();
  if (on && !news && far < MOVE) return;
  if (now - when < (far > HALF ? 0 : on ? 1000 : 100)) return;
  when = now;
  news = false;
  const here =
    G.uNight.value >= 0.01 &&
    !own(floor((E - CITY.grid.x) / 5000), floor((M - CITY.grid.y) / 5000)) &&
    [...sets.values()].some((s) => s.some((l) => near(l, E, M, HALF)));
  if (!here) {
    if (on) run(places(null));
    on = false;
    if (Q.slim) a = out = null;
    mid.x = E;
    mid.y = M;
    return;
  }
  const first = !on || far > HALF;
  on = true;
  const cell = Q.slim ? 1.5 : 0.75; // metres to a dot: on phones a quarter as many
  mid.x = round(E / cell) * cell;
  mid.y = round(M / cell) * cell;
  run(build(mid.x, mid.y, first ? FIRST : WIDE, cell));
  if (first) ((news = true), (when = -1e9)); // the whole of it as soon as this is done
});
