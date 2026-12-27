// The steps of the Erawan falls, from the lowest to the highest, in the metres of the place. The seven levels lie where the open map has them; their heights
// are read off the Copernicus heights of the valley. Where a level is a stair of pools it has several steps here.
//   at: middle of the foot of the fall; turn: where the water flows to (0: +z); y: surface of its pool; drop: height of the fall
//   w: width of its lip; pool: half width, half length, and how far its middle lies before the fall; veils: where water falls [from, to] of the lip
//   form: 'step' (a rounded sill), 'curtain' (falls free of the rock), 'domes' (smooth rocks one slides down), 'cliff'
//   front: only where the next step begins right below: how far before the fall this pool ends, on top of the sill of that one
//   fed: 'pool' where the water comes over the lip straight from the pool above, 'stream' where a brook brings it
import { RAVINE } from './bed.js';
const { sin, cos, PI, min, max, abs, hypot } = Math;
const RAD = PI / 180;
const stair = (n, { at: [x, z], turn, y, drop, back, sway = 1.5, ...o }) =>
  Array.from({ length: n }, (_, i) => {
    const a = turn * RAD, side = (i & 1 ? 1 : -1) * sway; // prettier-ignore
    return { ...o, at: [x - sin(a) * back * i + cos(a) * side, z - cos(a) * back * i - sin(a) * side], turn: turn + (i & 1 ? 3 : -3), y: y + drop * i, drop, front: i ? back - 2.4 : undefined, fed: i < n - 1 ? 'pool' : 'stream' }; // prettier-ignore
  });
export const STEPS = [
  ...stair(3, { level: 1, at: [-262, 212], turn: -28, y: -31.6, drop: 1.4, back: 13, w: 17, pool: [10.5, 7.4, 6.2], veils: [[0.1, 0.36], [0.44, 0.7], [0.78, 0.9]], form: 'step' }), // prettier-ignore
  { level: 2, at: [-101, 66], turn: -66, y: -17, drop: 1.3, w: 20, pool: [11, 6, 5], veils: [[0.16, 0.42], [0.5, 0.84]], form: 'step', fed: 'pool' }, // prettier-ignore
  { level: 2, at: [-84.8, 58.7], turn: -66, y: -15.7, drop: 3.9, w: 27, pool: [15, 9, 8], veils: [[0.12, 0.3], [0.34, 0.62], [0.68, 0.86]], form: 'curtain', front: 15.4, fed: 'stream' }, // prettier-ignore
  { level: 3, at: [-3, 2], turn: -25, y: 0, drop: 15.5, w: 21, pool: [12, 9.5, 8.4], veils: [[0.24, 0.3], [0.34, 0.52], [0.57, 0.66], [0.74, 0.78]], form: 'cliff', fed: 'stream' }, // prettier-ignore
  { level: 4, at: [26, -118], turn: -14, y: 17.5, drop: 6, w: 18, pool: [13, 10, 9], veils: [[0.2, 0.32], [0.45, 0.55], [0.7, 0.82]], form: 'domes', fed: 'stream' }, // prettier-ignore
  ...stair(5, { level: 5, at: [80, -566], turn: 14, y: 61.6, drop: 1.7, back: 12.5, w: 21, pool: [12, 7, 6], veils: [[0.1, 0.3], [0.36, 0.5], [0.58, 0.9]], form: 'step' }), // prettier-ignore
  { level: 6, at: [90, -789], turn: -45, y: 89, drop: 2.2, w: 15, pool: [9.5, 7.4, 6.2], veils: [[0.2, 0.44], [0.52, 0.8]], form: 'step', fed: 'pool' }, // prettier-ignore
  { level: 6, at: [99.9, -798.9], turn: -45, y: 91.2, drop: 6.8, w: 15, pool: [9, 7, 6], veils: [[0.24, 0.42], [0.5, 0.74]], form: 'curtain', front: 11.6, fed: 'stream' }, // prettier-ignore
  ...stair(3, { level: 7, at: [143, -833], turn: -56, y: 101.2, drop: 1.8, back: 12, w: 20, pool: [11, 7, 5.8], veils: [[0.14, 0.4], [0.5, 0.86]], form: 'step' }), // prettier-ignore
];
// the uppermost pool of the seventh lies under a wall with three heads: what gave the falls their name
Object.assign(STEPS.at(-1), { drop: 31, w: 34, pool: [13, 7, 5.8], veils: [[0.23, 0.3], [0.35, 0.385], [0.47, 0.57], [0.68, 0.71], [0.74, 0.79]], form: 'cliff', fed: 'stream' }); // prettier-ignore
/** from the metres of a step to those of the place */
export const out = ({ at, turn }, x, z) => {
  const c = cos(turn * RAD), s = sin(turn * RAD); // prettier-ignore
  return [at[0] + x * c + z * s, at[1] - x * s + z * c];
};
/** the shore of a pool: k 0..1 round it from the outlet, r = 1 on the shore. -> [x, z] in the metres of the step */
export const shore = (q, k, r = 1) => {
  const a = k * 2 * PI, seed = q.at[0] * 0.37, w = 1 + 0.09 * sin(2 * a + seed) + 0.07 * sin(3 * a + seed * 2.3) + 0.035 * sin(7 * a + seed); // prettier-ignore
  return [sin(a) * q.pool[0] * w * r, min(q.front ?? 1e9, q.pool[2] + cos(a) * q.pool[1] * w * r)];
};
/** where the pool ends downstream, on the line through its middle */
export const outlet = (q) => shore(q, 0)[1];
/** what the land has to do: a broad seat in the valley for each step, then its bank, its pool, and the terrace above the fall */
export function pads() {
  const P = [], to = (q, L) => L.map((p) => out(q, ...p).map((v) => +v.toFixed(1))), box = (q, x0, x1, z0, z1) => to(q, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); // prettier-ignore
  const add = (poly, y, soft, o) => P.push({ poly, y: +y.toFixed(2), soft, ...o });
  // the brook of the map stays out of the whole valley, ours is drawn here: its level reaches sixty metres to either side and would drown every slope
  // that goes down to a pool. It only lowers what is higher than 900 m, so it moves no ground
  P.push({ poly: [[-350, -960], [330, -960], [330, 335], [-350, 335]], y: 900, soft: 0.1, cap: true, dry: true }); // prettier-ignore
  for (const q of STEPS) add(box(q, -q.w * 0.8, q.w * 0.8, 1, outlet(q) + 3), q.y + 0.4, 14);
  // the bed of the brook falls steadily from one level to the next
  RAVINE.slice(0, 6).forEach((line, i) => {
    const up = STEPS.find((q) => q.level === i + 2), low = STEPS.findLast((q) => q.level === i + 1), T = []; // prettier-ignore
    for (let k = line.length - 1, y = low.y + low.drop + 0.1; k >= 0; k--) T[k] = y = min(up.y - 0.35, max(y + 0.1, line[k][3]));
    for (let k = 0; k + 1 < line.length; k++) {
      const [x, z, h] = line[k], [u, v, m] = line[k + 1], y = (T[k] + T[k + 1]) / 2, l = hypot(u - x, v - z), a = (5 * (v - z)) / l, b = (-5 * (u - x)) / l; // prettier-ignore
      add([[x + a, z + b], [u + a, v + b], [u - a, v - b], [x - a, z - b]].map((p) => p.map((v) => +v.toFixed(1))), y, 7); // prettier-ignore
    }
  });
  // below the first level it cuts itself a little valley as well, down to where the brook of the map takes over
  {
    const L = RAVINE[6].slice(0, 12), T = L.map((p) => p[3]); // prettier-ignore
    for (let k = 0; k < T.length; k++)
      T[k] = min(STEPS[0].y - 0.5 - 0.12 * k, T[k - 1] ?? 0, max(T[k], STEPS[0].y - 0.9 * (k + 1)));
    for (let k = 0; k + 1 < L.length; k++) {
      const [[x, z], [u, v]] = [L[k], L[k + 1]], l = hypot(u - x, v - z), w = 4.5 + 2 * sin(k * 1.9), a = (w * (v - z)) / l, b = (-w * (u - x)) / l; // prettier-ignore
      add([[x + a, z + b], [u + a, v + b], [u - a, v - b], [x - a, z - b]].map((p) => p.map((v) => +v.toFixed(1))), (T[k] + T[k + 1]) / 2, 13 + 4 * sin(k * 1.3)); // prettier-ignore
    }
  }
  // over the highest wall the brook comes out of a cleft in the mountain: it winds, opens and closes, and its floor climbs to a point at the back.
  // [along, across, half its width, height over the wall, how far its sides lean out]
  const CLEFT = [[-78, 9, 1.5, 7.5, 24], [-70, 7, 3, 6, 20], [-60, 1, 5, 4.6, 14], [-50, -5, 4, 3.4, 22], [-41, -4, 7, 2.3, 13], [-32, 2, 5.5, 1.4, 19], [-23, 3, 8, 0.8, 12], [-14, 0, 8, 0.4, 12]]; // prettier-ignore
  for (let k = 0; k + 1 < CLEFT.length; k++) {
    const [z, x, w, y, soft] = CLEFT[k], [v, u, m] = CLEFT[k + 1]; // prettier-ignore
    add(to(STEPS.at(-1), [[x - w, z], [x + w, z], [u + m, v], [u - m, v]]), STEPS.at(-1).y + 31 + y, soft); // prettier-ignore
  }
  // the shoulders of the hill on both sides of a high fall: without them its rock would stand there like a plate
  for (const q of STEPS)
    if (q.drop > 3) add(box(q, -q.w * 0.8 - 9, q.w * 0.8 + 9, -30, -9), q.y + q.drop + 0.3, 9 + q.drop * 0.5);
  for (const q of STEPS) {
    const end = outlet(q), W = q.w * 0.8; // prettier-ignore
    add(box(q, -W, W, 0.5, q.front ? end - 0.4 : end + 1.5), q.y + 0.18, q.front ? 1.6 : 2.5);
    // the way out for the brook, between banks
    if (!q.front) (add(box(q, -5, 5, end, end + 4), q.y + 0.22, 2.2), add(box(q, -1.9, 1.9, end - 2, end + 8), q.y - 0.35, 1.8));
    add(
      to(
        q,
        Array.from({ length: 14 }, (_, i) => shore(q, i / 14, 0.97)),
      ),
      q.y - 1.5,
      1,
      { pool: q.y }, // deep enough to swim in
    );
    add(box(q, -W - 2, W + 2, -15, q.drop > 3 ? -5.5 : -3.2), q.y + q.drop + (q.fed === 'pool' ? 0.1 : 0.34), 2);
  }
  // behind a sill over which one pool runs into the next the land stays under water: its bank would look out between the veils in dark points
  for (const q of STEPS) if (q.fed === 'pool') add(box(q, -q.w * 0.46, q.w * 0.46, -2.6, -0.3), q.y + q.drop - 0.3, 0.8);
  // from the seventh to the lip of the sixth it is only a few steps, and the shoulder of the lower fall would lie across the brook
  {
    const hi = STEPS.find((q) => q.level === 7), lo = STEPS.findLast((q) => q.level === 6), a = out(hi, 0, outlet(hi) + 5), b = out(lo, 0, -12), l = hypot(b[0] - a[0], b[1] - a[1]), n = 4; // prettier-ignore
    const u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, y0 = hi.y - 0.4, y1 = lo.y + lo.drop + 0.05; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const [s, t] = [(l * i) / n, (l * (i + 1)) / n], c = (d, w) => [a[0] + u * d - v * w, a[1] + v * d + u * w].map((v) => +v.toFixed(1)); // prettier-ignore
      add([c(s, -2.4), c(t, -2.4), c(t, 2.4), c(s, 2.4)], y0 + ((y1 - y0) * (i + 0.5)) / n, 4);
    }
    // where the brook spreads out over the terrace towards the lip its bed lies under water, in the shape of feeder(): level with it, the land would
    // look through in patches
    for (const q of STEPS)
      if (q.fed !== 'pool') {
        const a = (q.veils[0][0] - 0.5) * q.w, b = (q.veils.at(-1)[1] - 0.5) * q.w, m = (a + b) / 2, t = (b - a) * 0.14; // prettier-ignore
        add(to(q, [[a, -2], [b, -2], [b, -5], [m + t + 0.6, -12], [m + t, -14.5], [m - t, -14.5], [m - t - 0.6, -12], [a, -5]]), q.y + q.drop - 0.2, 1.3); // prettier-ignore
      }
  }
  // seats for the hut of the park and for the benches and stalls below it
  P.push({ x: -176, z: 197, r: 8, y: -16.6, soft: 7 }, { x: -152, z: 177.5, w: 32, d: 8, y: -14.9, soft: 6 });
  return P;
}
