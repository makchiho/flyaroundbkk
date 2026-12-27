// What the temples of Kamphaeng Phet are made of: laterite, dug from the ground here, dark and full of holes. Images of which the stucco has gone and
// the core of courses is left, a fence of standing stones, the chedi with lions, the one with elephants, small towers in every state.
import { niche, rings } from '../kit/chedi.js';
import { indented, lotus, octagon, square, step } from '../kit/outline.js';
import { dice } from '../kit/ruins.js';
import * as S from '../sukhothai-mahathat/forms.js';
import { stone, lime } from '../si-satchanalai/guard.js';
const { sin, cos, PI, max, min, hypot, round } = Math;
const put = (g, y, plan, prof, o) => g.push().move(0, y, 0).courses(plan, prof, o).pop();

// Half the breadth, half the depth and how far forward the middle lies, by height, of a seated image 1 high: from the waist over shoulders and neck to the crown
// prettier-ignore
const BODY = [[0.1, 0.2, 0.15, 0.01], [0.2, 0.18, 0.13, 0], [0.32, 0.16, 0.112, -0.01], [0.44, 0.186, 0.12, -0.01], [0.54, 0.225, 0.118, -0.015], [0.6, 0.222, 0.1, -0.02], [0.645, 0.15, 0.085, -0.02], [0.68, 0.078, 0.074, -0.012], [0.715, 0.076, 0.08, 0], [0.75, 0.094, 0.102, 0.008], [0.82, 0.108, 0.115, 0.006], [0.89, 0.106, 0.115, 0], [0.945, 0.085, 0.092, -0.006], [0.975, 0.052, 0.055, -0.008], [1, 0.045, 0.046, -0.008], [1.04, 0.018, 0.018, -0.008]];
const at = (h) => { let i = BODY.findIndex((b) => b[0] >= h); if (i < 1) i = i < 0 ? BODY.length - 1 : 1; const a = BODY[i - 1], b = BODY[i], t = min(1, max(0, (h - a[0]) / (b[0] - a[0]))), q = t * t * (3 - 2 * t); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * q); }; // prettier-ignore
/** A seated image of the Buddha as six hundred rains have left it: the core of laterite, its edges gone soft, h high, looking to +z. state 0: nearly whole,
 *  with some of its stucco, 1: the face gone, 2: without its head, 3: legs and the lower half of the body */
export function core(g, h, state = 0, seed = 1) {
  const top = [1.04, 0.985, 0.672, 0.37][state], k = 0.6 + 0.35 * state; // prettier-ignore
  // what the water took: broad hollows, small pits, and a line where one course lies on the next
  const wear = (x, y, z) => k * (0.011 * sin(9 * x + seed * 2.1 + 3 * y) * cos(11 * y + 7 * z + seed) + 0.006 * sin(31 * x + seed) * sin(27 * y + 1.7 * seed) * cos(29 * z)) - 0.006 * max(0, cos((y * 2 * PI) / 0.118)) ** 6; // prettier-ignore
  g.push().grow(h);
  const ink = () => stone(g, 0.35, { p: [0.4, 0.14, 0.1, 0.02][state] });
  ink();
  // the crossed legs: broad at the knees, the feet folded in between
  const LEGS = [[0, 1.02], [0.06, 1.05], [0.12, 1], [0.17, 0.84], [0.205, 0.6], [0.215, 0]]; // prettier-ignore
  g.sheet(
    (u, v) => {
      const q = v * (LEGS.length - 1), i = min(LEGS.length - 2, q | 0), t = q - i, y = LEGS[i][0] + (LEGS[i + 1][0] - LEGS[i][0]) * t, R = LEGS[i][1] + (LEGS[i + 1][1] - LEGS[i][1]) * t, a = u * 2 * PI, c = sin(a), f = cos(a), side = Math.abs(c) ** 0.8 * Math.sign(c); // prettier-ignore
      const x = side * 0.43 * R, z = 0.09 + f * (f > 0 ? 0.2 - 0.05 * (1 - c * c) : 0.2) * R, w = 1 + 2.2 * wear(x, y, z); // prettier-ignore
      return [x * w, y * (1 + 0.12 * (c * c - 0.5)), z * w];
    },
    26,
    7,
    // the stone keeps its courses: laid on by the way round and up, in metres
    { wrap: true, U: (u, v) => [(u - 0.5) * 2.2 * h, v * 0.4 * h] },
  );
  g.sheet(
    (u, v) => {
      const a = u * 2 * PI, slope = state === 3 ? 0.05 * sin(a + seed) : 0, y = 0.1 + (top - 0.1 + slope) * min(1, v / 0.96), [w, d, z] = at(y), c = sin(a), f = cos(a); // prettier-ignore
      let r = v > 0.96 ? 0.001 : 1 + wear(c, y, f) / max(0.1, w * 1.1);
      // a chin and a brow are still to be guessed at
      if (state < 2 && y > 0.72 && y < 0.95 && f > 0.3) r += (f - 0.3) * (0.1 * Math.exp(-(((y - 0.752) / 0.02) ** 2)) + (state ? 0.02 : 0.1) * Math.exp(-(((y - 0.84) / 0.03) ** 2)) * Math.exp(-((c / 0.24) ** 2)) - 0.05 * Math.exp(-(((y - 0.868) / 0.016) ** 2))); // prettier-ignore
      return [c * w * r, y, z + f * d * r];
    },
    22,
    state > 1 ? 20 : 34,
    { wrap: true, U: (u, v) => [(u - 0.5) * 1.05 * h, (0.1 + (top - 0.1) * v) * h] },
  );
  if (state < 3) {
    // the arms lie close: the right hand over the knee towards the earth, the left in the lap
    g.tube([[-0.195, 0.575, -0.015, 0.062], [-0.25, 0.46, -0.005, 0.06], [-0.272, 0.34, 0.03, 0.055], [-0.262, 0.25, 0.13, 0.046], [-0.25, 0.17, 0.25, 0.036]], 9, { smooth: 2, caps: true }); // prettier-ignore
    if (state < 2 || seed % 2) g.tube([[0.195, 0.575, -0.015, 0.062], [0.25, 0.46, -0.005, 0.06], [0.27, 0.34, 0.03, 0.055], [0.19, 0.26, 0.14, 0.047], [0.04, 0.235, 0.18, 0.04]], 9, { smooth: 2, caps: true }); // prettier-ignore
  }
  if (state < 2 && g.shows(0.05)) g.both((g) => g.tube([[0.104, 0.87, -0.004, 0.012], [0.115, 0.8, 0, 0.018], [0.107, 0.73, 0.004, 0.012]], 5, { smooth: 1 })); // prettier-ignore
  return g.pop();
}
/** a pedestal of laterite w by d and h high, foot and rim */
export const pedestal = (g, w, d, h) => stone(g, 0.45).courses(square(w, d), [[0.16, 0], [0.16, h * 0.24], [0.04, h * 0.32], [0, h * 0.4], [0, h * 0.66], [0.06, h * 0.72], [0.14, h * 0.82], [0.14, h]]); // prettier-ignore

/** a fence of standing stones along a line, as round every temple here: pillars side by side under a rail of stone, some leaning, some gone. gates: [x, z, half the opening, turn]; `piers: false`: another stretch sets their piers */
export function* fence(P, g, line, gates, seed = 1, h = 1.25, piers = true) {
  for (let k = 0; k + 1 < line.length; k++) {
    const [a, b] = [line[k], line[k + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, turn = (Math.atan2(-v, u) * 180) / PI, r = dice(seed * 31 + k); // prettier-ignore
    const every = g.fine ? 0.62 : 3.1, n = round(l / every), w = l / n; // prettier-ignore
    let low = 0; // stones of the rail are missing for a while
    stone(g, 0.55);
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * w, x = a[0] + u * s, z = a[1] + v * s, q = [r(), r(), r()]; // prettier-ignore
      if (gates.some((o) => hypot(o[0] - x, o[1] - z) < o[2])) continue;
      const y = P.ground(x, z);
      if (!g.fine) {
        g.at(x, y - 0.2, z, turn, 1, (g) => g.box(0, 0, 0, w, h * 0.95, 0.34));
        continue;
      }
      if (q[0] < 0.018) low = 2 + round(q[1] * 7);
      const gone = low > 0 && q[2] < 0.35;
      low--;
      g.at(x, y - 0.25, z, turn + (q[1] - 0.5) * 5, 1, (g) => {
        if (low >= 0) g.roll((q[2] - 0.5) * 9);
        g.box(0, 0, 0, w * 0.74, gone ? 0.5 : h + 0.25 - (low >= 0 ? q[1] * 0.4 : 0.22), 0.34, { top: 0.93 });
        if (low < 0) g.box(0, h + 0.03, 0, w + 0.01, 0.24, 0.46, { top: [1, 0.8] });
      });
    }
    yield;
  }
  for (const [x, z, half, turn = 0] of piers ? gates : [])
    g.at(x, P.ground(x, z), z, turn, 1, (g) => {
      // the piers of a gate stand taller, with a cap like a small roof
      for (const s of [-1, 1]) g.at(s * (half + 0.1), 0, 0, 0, 1, (g) => stone(g, 0.5).courses(square(0.85), [[0.12, -0.3], [0.12, 0.25], [0, 0.32], [0, 1.75], [0.14, 1.85], [0.14, 2.05], [-0.12, 2.3], [-0.3, 2.55]])); // prettier-ignore
    });
}
/** One of the lions that carried the great chedi in its niche: upright, chest out, forepaws set wide. state 0: worn, 1: without a head, 2: a lump */
export function lion(g, state = 0) {
  stone(g, 0.35).box(0, 0, 0.16, 0.66, 0.1, 0.62);
  if (state === 2) return g.box(0.02, 0.1, 0.05, 0.44, 0.3, 0.4, { top: 0.8 }).box(-0.03, 0.4, 0, 0.36, 0.24, 0.3, { top: 0.7 });
  lime(g, 0.86, 0x877c6c);
  g.tube([[0, 0.2, -0.05, 0.2], [0, 0.42, 0.04, 0.215], [0, 0.66, 0.12, 0.2], [0, 0.84, 0.13, 0.15]], 10, { smooth: 2 }); // prettier-ignore
  g.both((g) => g.tube([[0.14, 0.68, 0.16, 0.085], [0.19, 0.42, 0.26, 0.075], [0.2, 0.18, 0.3, 0.07], [0.2, 0.12, 0.36, 0.075]], 7, { smooth: 1, caps: true }).ball(0.2, 0.22, 0, 0.1, 0.15, 0.17, 7)); // prettier-ignore
  if (state) return stone(g, 0.2).ball(0, 0.88, 0.12, 0.14, 0.09, 0.13, 7);
  g.ball(0, 0.98, 0.15, 0.17, 0.17, 0.17, 10).tube([[0, 0.97, 0.26, 0.12], [0, 0.95, 0.37, 0.095]], 8, { caps: true, flat: 0.75 }); // prettier-ignore
  if (g.shows(0.05)) {
    g.both((g) => g.ball(0.07, 1.03, 0.3, 0.03).tube([[0.14, 1.08, 0.12, 0.05], [0.17, 1.17, 0.1, 0.01]], 5)); // prettier-ignore
    for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.475; g.tube([[sin(a) * 0.17, 0.97 + cos(a) * 0.16, 0.12, 0.04], [sin(a) * 0.25, 0.97 + cos(a) * 0.23, 0.08, 0]], 4); } // prettier-ignore
  }
  return g;
}
export const LIONS = { w: 13, y: 0.55, h: 2.75 }; // the storey of the lions: breadth, floor, height
/** The great chedi: lions below, seated images in the ring above them, the full bell of Kamphaeng Phet and its cone of rings. Without what stands in the niches */
export function* great(g) {
  const { w, y, h } = LIONS;
  put(g.push(), 0, stone(g, 0.6) && square(w + 3.4), step(y, 0)).pop();
  stone(g, 0.45);
  // the wall lies back behind the niches; foot and cornice stand out over them
  put(g, y, square(w), [[0.34, 0], [0.34, 0.22], [0.2, 0.3], [-0.42, 0.34], [-0.42, h - 0.62], [0.1, h - 0.5], [0.22, h - 0.4], [0.22, h - 0.22], [0.42, h - 0.14], [0.42, h]]); // prettier-ignore
  for (let s = 0; s < 4; s++)
    g.at(0, y, 0, s * 90, 1, (g) => {
      for (let i = 0; i <= 8; i++) g.box((i - 4) * (w / 8 - 0.03), 0.3, w / 2 - 0.24, 0.42, h - 0.9, 0.5, { top: 0.96 });
    });
  yield;
  let q = y + h;
  S.brick(g, 0.5, 0.45);
  put(g, q, octagon(11.4), lotus(0.95, 0.3));
  q += 0.95;
  // the ring of the sixteen images
  g.push().move(0, q, 0);
  S.brick(g, 0.62, 0.35).round([[4.75, 0], [4.75, 0.28], [4.45, 0.36], [4.15, 0.4], [4.12, 1.95], [4.5, 2.05], [4.62, 2.12], [4.62, 2.36], [4.35, 2.42], [4.1, 2.7], [3.5, 2.8]], 48).pop(); // prettier-ignore
  yield;
  q += 2.75;
  g.push().move(0, q, 0);
  // three rings, the bell, its square throne, the cone
  S.brick(g, 0.7, 0.3);
  let R = 3.72, t = 0; // prettier-ignore
  const T = [];
  for (let i = 0; i < 3; i++) (T.push([R - 0.1, t], [R, t + 0.08], [R, t + 0.25], [R - 0.1, t + 0.34, 0.8], [R - 0.3, t + 0.46, 0.8]), (t += 0.5), (R -= 0.24)); // prettier-ignore
  g.round(T, 44);
  const B = [[2.95, 0], [3.0, 0.12], [2.9, 0.3], [2.72, 0.8], [2.62, 1.5], [2.56, 2.1], [2.38, 2.65], [2.02, 3.05], [1.55, 3.3], [0.95, 3.42]]; // prettier-ignore
  g.round(B.map(([a, b]) => [a, b + t]), 48); // prettier-ignore
  if (g.shows(0.2)) for (let i = 0; i < 24; i++) g.at(0, t + 0.12, 0, i * 15, 1, (g) => g.at(0, 0, 2.93, 0, 1, (g) => (g.tilt(-10), g.plate([[-0.36, 0], [0.36, 0], [0.3, 0.3], [0, 0.72], [-0.3, 0.3]], 0.05, 0.1)))); // prettier-ignore
  t += 3.4;
  put(g, t, square(2.1), lotus(0.8, 0.22, { band: 0 })); // prettier-ignore
  t += 0.8;
  g.round([[0.8, t], [0.8, t + 0.4], [1.05, t + 0.46], [1.08, t + 0.62], [0.85, t + 0.72]], 20); // prettier-ignore
  g.round(rings(0.95, 0.34, 3.5, 11, t + 0.7, 0.55), 22);
  return g.round([[0.34, t + 4.1], [0.42, t + 4.25], [0.3, t + 4.5], [0.3, t + 5], [0.14, t + 5.7], [0, t + 5.9]], 12).pop(); // prettier-ignore
}
/** height at which the sixteen images sit, and how far out */
export const RING = { y: LIONS.y + LIONS.h + 0.95 + 0.36, r: 4.12 };
/** a shallow niche of brick for one of the sixteen */
export const alcove = (g) => niche(g, 1.3, 2.05, 0.42, { skin: (g) => S.brick(g, 0.6, 0.3), back: 0x5a4d40 });

export const HERD = { w: 11.4, y: 0.45, h: 2.5 };
/** what is left of the chedi of the elephants: their storey, two rings above it, and where the bell stood a mound with grass on it */
export function* herd(g) {
  const { w, y, h } = HERD;
  put(g, 0, stone(g, 0.6) && square(w + 3.6), step(y, 0));
  stone(g, 0.45);
  put(g, y, square(w), [[0.2, 0], [0.2, 0.2], [0, 0.26], [0, h - 0.55], [0.16, h - 0.46], [0.16, h - 0.28], [0.4, h - 0.2], [0.4, h]]); // prettier-ignore
  for (let s = 0; s < 4; s++) g.at(0, y, 0, s * 90, 1, (g) => { for (let i = 0; i <= 8; i++) g.box((i - 4) * (w / 8 - 0.02), 0.2, w / 2 + 0.12, 0.34, h - 0.8, 0.34, { top: 0.95 }); }); // prettier-ignore
  yield;
  const q = y + h;
  S.brick(g, 0.35, 0.6);
  put(g, q, octagon(9.4), step(0.5, 0));
  g.push().move(0, q + 0.5, 0).round([[4.3, 0], [4.3, 0.25], [4.05, 0.35], [4.0, 0.95], [4.2, 1.02], [4.2, 1.25], [3.6, 1.32], [3.55, 1.9], [3.7, 1.98], [3.66, 2.2], [3, 2.25]], 40).pop(); // prettier-ignore
  // the mound: broken courses, none round any more
  const r = dice(17);
  for (let i = 0; i < 6; i++) g.at((r() - 0.5) * 0.5, q + 2.7 + i * 0.26, (r() - 0.5) * 0.5, r() * 40, 1, (g) => g.round([[2.9 - i * 0.42, 0], [2.9 - i * 0.42, 0.2], [2.7 - i * 0.42, 0.3]], 9, { sx: 1, sz: 0.86 + 0.2 * r() })); // prettier-ignore
  g.ink('lawn', 0x66702f, { p: 0.5 }).round([[1.9, q + 3.6], [1.2, q + 4.25], [0, q + 4.45]], 9); // prettier-ignore
}
/** Small chedis 4 m wide in the forms that stand here, each as time left it. kind: 'bell' (eight-sided steps, the bell, no top), 'ring' (steps and rings only), 'corner' (a cell of many corners), 'foot' */
export function small(g, kind) {
  stone(g, 0.55);
  put(g, 0, square(4), step(0.35, 0));
  put(g, 0.35, square(3.4), [[0.12, 0], [0.12, 0.14], [0, 0.2], [0, 0.55], [0.12, 0.62], [0.12, 0.8]]); // prettier-ignore
  if (kind === 'foot') {
    const r = dice(5);
    for (let i = 0; i < 4; i++) g.at((r() - 0.5) * 0.4, 1.15 + i * 0.17, (r() - 0.5) * 0.4, r() * 30, 1, (g) => g.box(0, 0, 0, 2.5 - i * 0.55, 0.17, 2.3 - i * 0.5)); // prettier-ignore
    return g;
  }
  S.brick(g, 0.45, 0.5);
  if (kind === 'corner') {
    put(g, 1.15, indented(2.7, 2, 0.13), lotus(0.75, 0.18));
    put(g, 1.9, indented(2.2, 2, 0.13), [[0.08, 0], [0.08, 0.15], [0, 0.22], [0, 1.35], [0.1, 1.45], [0.2, 1.6], [0.2, 1.75]]); // prettier-ignore
    put(g, 3.65, indented(1.8, 2, 0.13), [[0, 0], [0, 0.45], [0.12, 0.55], [0.1, 0.7]]); // prettier-ignore
    return g.round([[0.7, 4.35], [0.72, 4.5], [0.6, 4.95], [0.4, 5.2], [0.22, 5.3], [0.24, 5.5], [0.1, 5.75], [0, 5.8]], 12); // prettier-ignore
  }
  for (const [w, y] of [[3, 1.15], [2.65, 1.6], [2.3, 2.05]]) put(g, y, octagon(w), lotus(0.45, 0.09, { band: 0 })); // prettier-ignore
  g.round([[1.02, 2.5], [1.08, 2.56], [1.06, 2.7], [0.96, 2.8], [1.0, 2.86], [0.98, 3], [0.88, 3.1]], 20); // prettier-ignore
  if (kind === 'ring') return S.brick(g, 0.1, 0.8).round([[0.86, 3.05], [0.8, 3.35], [0.55, 3.5], [0, 3.62]], 9); // prettier-ignore
  return g.round([[0.9, 3.08], [0.93, 3.14], [0.84, 3.3], [0.79, 3.7], [0.76, 4.05], [0.66, 4.35], [0.46, 4.55], [0.2, 4.62], [0, 4.6]], 22); // prettier-ignore
}
/** The chedi of Wat Phra That on its base of 15 m: laterite below, brick and stucco above, eight-sided steps and a small bell high up */
export function* relic(g) {
  stone(g, 0.5);
  put(g, 0, square(15), step(0.6, 0));
  put(g, 0.6, square(13.8), [[0.25, 0], [0.25, 0.35], [0, 0.45], [0, 1.9], [0.2, 2.0], [0.2, 2.25], [0.4, 2.35], [0.4, 2.6]]); // prettier-ignore
  yield;
  let y = 3.2;
  S.brick(g, 0.72, 0.35);
  for (const [w, h] of [[11.8, 1.35], [10, 1.25], [8.4, 1.15], [7, 1.05]]) (put(g, y, octagon(w), lotus(h, 0.24)), (y += h)); // prettier-ignore
  yield;
  const T = [];
  let R = 3.05;
  for (let i = 0; i < 3; i++) (T.push([R - 0.08, y], [R, y + 0.07], [R, y + 0.22], [R - 0.08, y + 0.3, 0.8], [R - 0.24, y + 0.4, 0.8]), (y += 0.44), (R -= 0.2)); // prettier-ignore
  S.brick(g, 0.85, 0.2).round(T, 40);
  g.round([[2.36, 0], [2.4, 0.1], [2.3, 0.28], [2.14, 0.8], [2.05, 1.5], [1.98, 2.0], [1.76, 2.45], [1.4, 2.72], [0.85, 2.88]].map(([a, b]) => [a, b + y]), 44); // prettier-ignore
  // petals of a lotus carved round the foot of the bell
  if (g.shows(0.18)) for (let i = 0; i < 22; i++) g.at(0, y + 0.08, 0, (i * 360) / 22, 1, (g) => g.at(0, 0, 2.36, 0, 1, (g) => (g.tilt(-10), g.plate([[-0.31, 0], [0.31, 0], [0.26, 0.28], [0, 0.62], [-0.26, 0.28]], 0.04, 0.08)))); // prettier-ignore
  y += 2.86;
  put(g, y, square(1.75), lotus(0.7, 0.2, { band: 0 }));
  y += 0.7;
  g.round([[0.66, y], [0.66, y + 0.35], [0.9, y + 0.42], [0.92, y + 0.56], [0.72, y + 0.66]], 18); // prettier-ignore
  g.round(rings(0.82, 0.26, 3.6, 12, y + 0.64, 0.55), 20);
  g.round([[0.26, y + 4.2], [0.34, y + 4.35], [0.24, y + 4.6], [0.24, y + 5.2], [0.1, y + 6], [0, y + 6.3]], 12); // prettier-ignore
}
/** two feet on a pedestal: all that is left of an image that stood some eight metres high */
export function feet(g) {
  pedestal(g, 3.4, 2.6, 0.9);
  g.move(0, 0.9, 0);
  // what is left of the wall that held it up, broken off higher on one side
  stone(g, 0.3).box(-0.35, 0, -0.85, 1.9, 1.5, 0.45, { top: [0.86, 0.9] });
  g.box(0.85, 0, -0.85, 0.75, 0.9, 0.45, { top: [0.8, 0.9] });
  for (const s of [-1, 1])
    g.at(s * 0.46, 0, 0, s * 5, 1, (g) => {
      const top = s < 0 ? 1.15 : 0.72;
      lime(g, 0.8, 0x8d8272);
      // the foot: high at the ankle, broad and flat where the toes begin
      const F = [[-0.42, 0.15, 0.2], [-0.34, 0.23, 0.36], [-0.12, 0.25, 0.5], [0.14, 0.26, 0.36], [0.42, 0.3, 0.24], [0.66, 0.33, 0.18], [0.8, 0.3, 0.13]]; // prettier-ignore
      g.sheet(
        (u, v) => {
          const q = v * (F.length - 1), i = min(F.length - 2, q | 0), t = q - i, [z, w, h] = F[i].map((a, k) => a + (F[i + 1][k] - a) * t), a = u * 2 * PI, c = cos(a); // prettier-ignore
          return [w * Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.7, h * max(0, 0.5 + 0.5 * c) ** 0.8, z];
        },
        18,
        14,
        { wrap: true, flip: true },
      );
      g.ball(0, 0.1, -0.36, 0.17, 0.12, 0.1, 9);
      for (let i = 0; i < 5; i++) {
        const x = -s * (0.235 - i * 0.117), r = i ? 0.058 : 0.074, z = 0.8 - i * 0.012; // prettier-ignore
        g.tube([[x, 0.075, z - 0.1, r], [x, 0.07, z + 0.08, r], [x, 0.058, z + 0.17, r * 0.72]], 7, { smooth: 1, caps: true }); // prettier-ignore
      }
      // the shin, and the core that shows where it broke
      g.round([[0.225, 0.3], [0.2, 0.5], [0.215, top - 0.12], [0.2, top]], 12, { sz: 1.1 }); // prettier-ignore
      stone(g, 0.2).round([[0.17, top - 0.05], [0.16, top + 0.12], [0.08, top + 0.2], [0, top + 0.17]], 8); // prettier-ignore
    });
  return g;
}
