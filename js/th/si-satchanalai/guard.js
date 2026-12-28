// Wat Chang Lom: the elephants round the foot, in the four states six hundred years have left them in, and the great bell above.
import { niche, rings } from '../kit/chedi.js';
import { lotus, octagon, square, step } from '../kit/outline.js';
import { dice } from '../kit/ruins.js';
import * as S from '../sukhothai-mahathat/forms.js';
const { sin, cos, PI, max, min } = Math;
export const LATERITE = 0x6f5344,
  STUCCO = 0x94897a;
export const stone = (g, q = 0.45, o = {}) => g.ink('laterite', LATERITE, { q, age: 0.85, glow: 0.95, ...o });
export const lime = (g, age = 0.72, colour = STUCCO) => g.ink('wash', colour, { age, glow: 1 });
/** a square terrace of laterite w wide and h high with a foot and a cornice */
export const terrace = (g, w, h, l = w, { out = 0.22, p } = {}) =>
  (p ? S.brick(g, p, 0.4) : stone(g)).courses(square(w, l), [[out, 0], [out, 0.22], [out * 0.5, 0.26], [out * 0.5, 0.46], [0, 0.5], [0, h - 0.5], [out * 0.5, h - 0.44], [out * 0.5, h - 0.28], [out, h - 0.24], [out, h]]); // prettier-ignore

// a number that seems chosen at random, -1..1, but runs on smoothly and closes after a whole turn
const rough = (a, k) => 0.5 * sin(a * 3 + k * 1.7) + 0.3 * sin(a * 7 - k * 2.3) + 0.2 * sin(a * 12 + k * 4.1);
/** where a limb has broken off: a ragged collar of stucco round a core of stone that has crumbled. c: middle of the break, d: the way it pointed
 *  (up or down and forward), r: how thick; shell: is there stucco left round it */
function broken(g, [cx, cy, cz], [dy, dz], r, seed, shell = true) {
  // a and d are at right angles, the third way is x
  const l = Math.hypot(dy, dz), y = dy / l, z = dz / l, at = (a, q, h) => [cx + cos(a) * q, cy - sin(a) * q * z + h * y, cz + sin(a) * q * y + h * z]; // prettier-ignore
  const n = g.sides(18, 9), turn = (u) => -u * 2 * PI; // prettier-ignore
  if (shell && g.fine) lime(g, 0.88).sheet((u, v) => { const a = turn(u); return at(a, r * (1.03 - 0.05 * v), -0.35 * r + v * r * (0.5 + 0.42 * rough(a, seed))); }, n, 2, { thick: r * 0.13, wrap: true }); // prettier-ignore
  stone(g, 0.1);
  return g.sheet((u, v) => { const a = turn(u), q = 1 - v; return at(a, r * 0.93 * q * (1 + 0.1 * rough(a, seed + 3)), r * (0.62 * (1 - q * q) + 0.3 * rough(a + q * 2, seed + 5) * min(1, q * 2.2) - 0.1)); }, n, 4, { wrap: true }); // prettier-ignore
}
// the outline of an ear from where it leaves the brow, round behind, to where it comes back at the cheek: [up, forward]
const EAR = [[1, 0.5], [1.09, 0.385], [1.09, 0.21], [0.98, 0.08], [0.82, 0.05], [0.65, 0.12], [0.545, 0.23], [0.6, 0.35], [0.71, 0.44], [0.8, 0.5]]; // prettier-ignore
/** an ear that lies back against the shoulder, on the side s; torn 0..1: how much of its edge has gone */
function ear(g, s, seed, torn) {
  const outline = (v) => { const t = v * (EAR.length - 1), i = min(EAR.length - 2, Math.floor(t)), f = t - i, p = (k) => EAR[max(0, min(EAR.length - 1, i + k))]; return [0, 1].map((k) => { const [a, b, c, d] = [p(-1)[k], p(0)[k], p(1)[k], p(2)[k]]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }); }; // prettier-ignore
  const skin = (u, v) => {
    const bite = torn * 0.5 * max(0, rough(v * 2.1 + 0.6, seed + 2) - 0.12) + 0.03 * torn * (1 + rough(v * 7, seed)); // prettier-ignore
    const [y, z] = outline(v), k = u * (1 - sin(PI * v) * bite), dy = (y - 1 + 0.2 * v) * k, dz = (z - 0.5) * k, far = Math.hypot(dy, dz) / 0.47; // prettier-ignore
    // it stands away the more the further it is from the head, is hollow in the middle, and rolls over along its upper edge; soft folds run outwards
    const x = 0.212 + 0.185 * far ** 0.85 - 0.03 * sin(PI * min(1, far)) + 0.03 * k ** 5 * far * max(0, 1 - v * 2.2) + 0.008 * far * sin(v * 17 + seed); // prettier-ignore
    return [s * x, 1 - 0.2 * v + dy, 0.5 + dz];
  };
  g.sheet(skin, 5, 15, { thick: 0.022 });
  // the edge is as thick as a finger, and worn round
  if (g.fine) g.tube(Array.from({ length: g.close ? 34 : 18 }, (_, i, L) => { const v = i / ((g.close ? 34 : 18) - 1), q = skin(1, v); return [q[0] - s * 0.009, q[1], q[2], 0.0165 + 0.004 * rough(v * 9, seed + 1)]; }), 7); // prettier-ignore
}

/** One who has carried the chedi, h high at the shoulder, its back to a wall behind it, looking to +z.
 *  state 0: whole but for its tusks; 1: the trunk and an ear gone; 2: the stucco off the body; 3: only courses of stone. fine: with harness, for the corners */
export function guard(g, h, state = 0, { seed = 1, harness = false } = {}) {
  const r = dice(seed), skin = (k = 0) => (k ? stone(g, 0.2) : lime(g, 0.84 + 0.07 * state)); // prettier-ignore
  g.push().grow(h);
  const legs = [[0.2, 0.27], [0.2, -0.46]]; // prettier-ignore
  if (state === 3) {
    // the core: drums for the legs, courses for the body, each a little off the last
    stone(g, 0.5);
    for (const [x, z] of legs) for (const s of [-1, 1]) { const n = z > 0 && s > 0 ? 2 : 4; for (let i = 0; i < n; i++) g.box(s * x + (r() - 0.5) * 0.02, i * 0.115, z + (r() - 0.5) * 0.02, 0.25, 0.11, 0.27); } // prettier-ignore
    g.box(0, 0.46, -0.32, 0.66, 0.15, 0.68, { under: true })
      .box(0.02, 0.61, -0.4, 0.6, 0.15, 0.56)
      .box(0, 0.76, -0.5, 0.5, 0.13, 0.38);
    return g.pop();
  }
  const bare = state === 2;
  // the body, broad and level, for it carries
  skin(bare);
  g.tube([[0, 0.66, -0.78, 0.3], [0, 0.69, -0.5, 0.345], [0, 0.7, -0.1, 0.355], [0, 0.72, 0.18, 0.33], [0, 0.78, 0.36, 0.26]], 13, { smooth: 2, flat: 1.04 }); // prettier-ignore
  // legs like columns, a ring at the ankle, toes
  for (const [x, z] of legs)
    for (const s of [-1, 1]) {
      skin(bare && (z < 0 || s > 0));
      g.at(s * x, 0, z, 0, 1, (g) => {
        g.round([[0.155, 0], [0.16, 0.03], [0.14, 0.09], [0.128, 0.16], [0.132, 0.36], [0.158, 0.5], [0.165, 0.6], [0.13, 0.72], [0.05, 0.78]], 12); // prettier-ignore
        if (!bare && g.shows(0.05)) {
          g.round(rings(0.142, 0.14, 0.05, 2, 0.115, 0.5), 12);
          if (z > 0) for (const a of [-0.6, 0, 0.6]) g.ball(sin(a) * 0.15, 0.03, cos(a) * 0.15, 0.032, 0.035, 0.024, 6);
        }
      });
    }
  // the head: two domes, a high brow, cheeks where the tusks came out
  skin(bare && r() < 0.5);
  g.tube([[0, 0.86, 0.26, 0.25], [0, 0.94, 0.42, 0.27], [0, 0.9, 0.55, 0.235], [0, 0.81, 0.65, 0.17], [0, 0.72, 0.72, 0.11], [0, 0.66, 0.76, 0.07], [0, 0.63, 0.775, 0.02]], 14, { smooth: 2 }); // prettier-ignore
  // the lower lip, a soft point under the trunk
  if (g.fine) g.tube([[0, 0.76, 0.46, 0.12], [0, 0.66, 0.56, 0.088], [0, 0.575, 0.625, 0.055], [0, 0.525, 0.66, 0.03], [0, 0.508, 0.672, 0.008]], 11, { smooth: 3, flat: 1.1 }); // prettier-ignore
  g.both((g) => g.ball(0.095, 1.09, 0.46, 0.115, 0.1, 0.13, 9).ball(0.105, 0.74, 0.62, 0.075, 0.09, 0.09, 7));
  if (g.shows(0.06)) {
    // stumps of the tusks, each broken at another length, eyes under heavy lids
    for (const s of [-1, 1]) {
      const l = 0.55 + 0.45 * r(), end = [0.15 + 0.015 * l, 0.66 - 0.03 * l, 0.76 + 0.1 * l]; // prettier-ignore
      lime(g, 0.84 + 0.07 * state).tube([[s * 0.12, 0.76, 0.6, 0.06], [s * 0.15, 0.66, 0.76, 0.05], [s * end[0], end[1], end[2], 0.043]], 9, { smooth: 2 }); // prettier-ignore
      broken(g, [s * end[0], end[1], end[2]], [-0.28, 0.96], 0.043, seed * 3 + s, false);
    }
    skin(bare);
    g.both((g) =>
      g.ball(0.2, 0.93, 0.61, 0.036, 0.03, 0.04, 8).tube(
        [
          [0.13, 0.99, 0.68, 0.02],
          [0.2, 0.985, 0.63, 0.03],
          [0.235, 0.95, 0.55, 0.014],
        ],
        6,
        { smooth: 2 },
      ),
    );
  }
  const trunk = [[0, 0.82, 0.66, 0.125], [0, 0.66, 0.78, 0.098], [0, 0.44, 0.82, 0.082], [0, 0.22, 0.8, 0.07], [0, 0.07, 0.8, 0.075], [0, 0.03, 0.88, 0.06], [0, 0.09, 0.94, 0.045]]; // prettier-ignore
  skin(bare);
  const stump = state ? trunk.slice(0, bare ? 2 : 3) : trunk;
  g.tube(stump, 11, { smooth: 3, caps: !state });
  if (state) { const [x, y, z, q] = stump.at(-1), [, y0, z0] = stump.at(-2); broken(g, [x, y, z], [y - y0, z - z0], q, seed, !bare); } // prettier-ignore
  // ears that lie back against the shoulder
  if (!bare && g.shows(0.12)) {
    lime(g, 0.7);
    for (const s of state ? [r() < 0.5 ? -1 : 1] : [-1, 1]) ear(g, s, seed + s, state ? 1 : 0.2);
  }
  if (harness && state < 2 && g.shows(0.04)) {
    // those at the corners wear bands with rosettes about brow, neck and breast
    lime(g, 0.7, 0xa89c88);
    for (const [y, z, a, b, lean] of [[0.71, -0.06, 0.372, 0.362, 4], [0.92, 0.38, 0.262, 0.262, 16]]) // prettier-ignore
      g.at(0, y, z, 0, 1, (g) => (g.tilt(lean), g.tube(Array.from({ length: 19 }, (_, i) => [sin((i / 18) * 2 * PI) * a, cos((i / 18) * 2 * PI) * b, 0, 0.024]), 5), g.both((g) => { for (const q of [1.1, 1.7, 2.3]) g.ball(sin(q) * a, cos(q) * b, 0.01, 0.05, 0.05, 0.028, 8); }))); // prettier-ignore
  }
  return g.pop();
}
/** what stood before each of them: a bud of lotus in stucco on a stalk of stone */
export function offering(g) {
  stone(g, 0.3).box(0, 0, 0, 0.42, 0.16, 0.42);
  return lime(g, 0.75).round([[0.13, 0.16], [0.17, 0.22], [0.1, 0.28], [0.17, 0.42], [0.19, 0.55], [0.15, 0.7], [0.06, 0.84], [0, 0.9]], 10); // prettier-ignore
}
/** a post for a lamp, four-sided, of laterite */
export const post = (g) => stone(g, 0.35).courses(square(0.4), [[0.06, 0], [0.06, 0.18], [0, 0.2], [0, 1.05], [0.07, 1.1], [0.07, 1.25], [0, 1.3], [-0.1, 1.5]]); // prettier-ignore

export const FOOT = 0.4, // height of the pavement they stand on
  FIRST = 4.1, // the terrace above their heads
  SECOND = 6.9, // the one above the niches
  WALL = 25; // width of the wall they stand against
/** the chedi without its elephants, niches and images */
export function* mount(P, g) {
  stone(g, 0.6).courses(square(31), [
    [0, -0.6],
    [0, FOOT],
    [-0.1, FOOT],
  ]);
  g.at(0, FOOT, 0, 0, 1, (g) => terrace(g, WALL, FIRST - FOOT, WALL, { out: 0.2 }));
  // scraps of the stucco that once covered the wall behind them
  if (g.fine) {
    const r = dice(41);
    lime(g, 0.95, 0x857a6b);
    for (let i = 0; i < 4; i++) g.at(0, 0, 0, i * 90, 1, (g) => { for (let k = 0; k < 7; k++) { const x = (r() - 0.5) * (WALL - 4), y = FOOT + 1 + r() * 1.7, w = 0.5 + r() * 1.3, h = 0.3 + r() * 0.6; g.plate(Array.from({ length: 9 }, (_, q) => { const a = (q / 9) * 2 * PI, k = 0.7 + 0.45 * r(); return [x + cos(a) * w * k, y + sin(a) * h * k]; }), WALL / 2 + 0.015, 0.03); } }); // prettier-ignore
  }
  yield;
  g.at(0, FIRST, 0, 0, 1, (g) => terrace(g, 18.4, SECOND - FIRST, 18.4));
  yield;
  g.push().move(0, SECOND, 0);
  stone(g, 0.6).courses(square(15.4), step(0.55, 0));
  g.move(0, 0.55, 0).courses(square(14.2), step(0.5, 0));
  g.move(0, 0.5, 0);
  S.brick(g, 0.55, 0.5).courses(octagon(12.8), lotus(1.5, 0.4));
  g.move(0, 1.5, 0);
  yield;
  const H = 18.6;
  S.bellChedi(g, H, { p: 0.66, q: 0.42, plinth: 0 });
  // round the neck of the spire seventeen disciples walk, as at Sukhothai
  const y = 0.405 * H + 0.75; // the throne on the bell ends there
  S.brick(g, 0.85, 0.15).round([[1.36, y - 0.1], [1.36, y], [1.18, y + 0.04], [1.16, y + 0.95], [1.34, y + 1], [1.34, y + 1.14], [0.7, y + 1.3]], 28); // prettier-ignore
  if (g.shows(0.3)) for (let i = 0; i < 17; i++) g.at(0, y + 0.04, 0, (i * 360) / 17, 1, (g) => g.at(0, 0, 1.15, 0, 0.88, S.disciple)); // prettier-ignore
  g.pop();
}
/** where the elephants stand: rows [x, y, z, turn, size, state] */
export function herd() {
  const out = [], r = dice(23), d = WALL / 2 + 1.02, STATE = [0, 1, 1, 2, 1, 3, 2, 1, 0, 2]; // prettier-ignore
  for (let side = 0; side < 4; side++) {
    const a = (side * PI) / 2, put = (u, v, turn, size, state) => out.push([u * cos(a) + v * sin(a), FOOT, v * cos(a) - u * sin(a), side * 90 + turn, size, state]); // prettier-ignore
    const X = side ? [-10, -7.5, -5, -2.5, 0, 2.5, 5, 7.5, 10] : [-10.6, -8.3, -6, -3.7, 3.7, 6, 8.3, 10.6]; // the stair takes the place of one
    for (const x of X) put(x, d, 0, 1, STATE[max(0, (r() * STATE.length) | 0)]);
    put(d + 0.35, d + 0.35, 45, 1.22, [0, 1, 0, 1][side] + 4);
  }
  return out;
}
/** twenty niches on the terrace, five to a side: rows for P.copies; image: how far the images in them stand forward */
export const niches = (out = 0) =>
  Array.from({ length: 20 }, (_, i) => {
    const a = (((i / 5) | 0) * PI) / 2, u = ((i % 5) - 2) * 3.4, v = 9.2 + out; // prettier-ignore
    return [u * cos(a) + v * sin(a), FIRST, v * cos(a) - u * sin(a), ((i / 5) | 0) * 90];
  });
export const alcove = (g) => (stone(g, 0.3).box(0, 0, 0.75, 2.1, 0.34, 1.5), g.at(0, 0.34, 0, 0, 1, (g) => niche(g, 2.2, 2.75, 1.15, { skin: (g) => S.brick(g, 0.5, 0.35), back: 0x6a5e4e }))); // prettier-ignore
