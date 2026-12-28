// Towers of old brick, whole or broken. Foot in the middle at 0, 0, 0 of the frame in use.
import { indented, lion, lotus, octagon, polygon, square } from '../kit/outline.js';
import { bellShape, rings } from '../kit/chedi.js';
import { broken, bump, clamp, lerp, noise, old, worn, wornStair } from './worn.js';
const { max, min, sin, cos, PI, abs } = Math;
/** a square with many corners; from afar one notch of the same depth has to do */
const many = (g, q, n, d) => (g.level || n < 2 ? indented(q, n, d) : indented(q, 1, d * n * 0.62));
/** What a tower is drawn from: a list of sections, one on another: { h: height, plan, prof: [[out, 0..h, sky], ...] or size: true, ink: [plaster, grass, age, mat, colour], ... options of worn() }.
 *  cut: height at which it broke off (or none), ragged: how much its edge goes up and down */
export function* tower(g, list, { seed = 1, cut, ragged = 2.5, tilt = 0.3, side, ...all } = {}) {
  let y = 0;
  for (const [i, s] of list.entries()) {
    const { h, plan, prof, ink = [], heart, ...o } = s,
      over = cut === undefined ? Infinity : cut - y;
    if (over <= 0.05) break;
    const cutHere = over < h + ragged * 0.2;
    old(g, ...ink);
    g.push().move(0, y, 0);
    yield* worn(g, plan, prof, {
      seed: seed * 13 + i,
      ...all,
      ...o,
      ...(cutHere && { top: broken(seed * 13 + i, max(0.15, min(h, over) - ragged), min(h, over), { tilt, side }), heart: max(0.2, min(h, over) - ragged * (heart ?? 0.55)) }), // prettier-ignore
    });
    g.pop();
    y += h;
    if (cutHere) return y - h + min(h, over);
  }
  return y;
}
const lift = (P, k = 0) => P.map(([d, h, s]) => [d - k, h, s]);
/** a stack of steps: n of them within the height h, each drawn in by `by` */
export const steps = (n, h, by) => Array.from({ length: n }, (_, i) => [[-i * by, (h * i) / n], [-i * by, (h * (i + 1)) / n]]).flat(); // prettier-ignore
/** The bell chedi of the old capital in sections. h: to the tip when it was whole, r: half width of its foot.
 *  base: 'square' | 'redent' | 'octagon' | 'round' for the tiers under the rings; terrace: a square plinth under all; ringBig: how high the rings under the bell stand */
export function bellTower(
  g,
  h,
  r,
  { base = 'octagon', terrace = 0.06, tiers = 2, bell = 1, ink = {}, spire = true, slim = 1 } = {},
) {
  const L = [], c = { low: [0.12, 0.6], mid: [0.25, 0.45], bell: [0.4, 0.3], top: [0.45, 0.25], ...ink }, seg = g.round_(min(40, 16 + r * 3), r, r > 5 ? 10 : 8); // prettier-ignore
  const plan = (q) => (base === 'square' ? square(2 * q) : base === 'redent' ? indented(2 * q, 2, 0.13) : base === 'octagon' ? octagon(2 * q) : polygon(q, seg)); // prettier-ignore
  let q = r;
  if (terrace) {
    const t = h * terrace;
    L.push({ h: t, plan: square(2 * r * 0.97), prof: lift(lotus(t, r * 0.035)), ink: c.low });
    q = r * 0.86;
  }
  for (let i = 0; i < tiers; i++) {
    const t = h * (0.085 - i * 0.015);
    L.push({ h: t, plan: plan(q * 0.94), prof: i ? lotus(t, q * 0.045) : lion(t, q * 0.04), ink: c.low });
    q *= 0.87;
  }
  q *= 0.93 * slim;
  // three heavy rings, a cup of petals, the bell
  const rh = h * 0.085, bh = h * 0.19 * bell, b = q * 0.8, pl = polygon(1, seg); // prettier-ignore
  L.push({ h: rh, plan: pl, size: true, prof: rings(q, q * 0.88, rh, 3, 0, 0.5), ink: c.mid, crease: 0.55, holes: 0.08 }); // prettier-ignore
  L.push({ h: bh, plan: pl, size: true, prof: [[b * 0.95, 0], [b * 1.05, h * 0.012], ...bellShape(b, bh - h * 0.016, 0.52, h * 0.016)], ink: c.bell, crease: 0.55, holes: 0.13 }); // prettier-ignore
  if (!spire) return L;
  // the square throne, the drum of short columns, the cone of rings, the plain end
  const s = b * 0.62, th = h * 0.05; // prettier-ignore
  L.push({ h: th, plan: square(s * 1.5), prof: [[0.1 * s, 0], [0.1 * s, th * 0.18], [0, th * 0.24], [0, th * 0.7], [0.1 * s, th * 0.8], [0.1 * s, th]], ink: c.top, wear: 0.05 }); // prettier-ignore
  const c0 = s * 0.62, seg2 = polygon(1, g.round_(g.fine ? 16 : 10, c0, 6)), dh = h * 0.035, used = L.reduce((a, l) => a + l.h, 0) + dh, left = h - used, ch = left * 0.62; // prettier-ignore
  L.push({ h: dh, plan: seg2, size: true, prof: [[c0 * 0.86, 0], [c0 * 0.86, dh * 0.8], [c0 * 1.05, dh * 0.85], [c0 * 1.05, dh]], ink: c.top, wear: 0.04, crease: 0.5 }); // prettier-ignore
  L.push({ h: ch, plan: seg2, size: true, prof: rings(c0, c0 * 0.3, ch, r > 5 ? 13 : 9, 0, 0.55), ink: c.top, wear: 0.03, band: 0, holes: 0.03, crease: 0.4, cell: 1 }); // prettier-ignore
  L.push({ h: left - ch, plan: seg2, size: true, prof: [[c0 * 0.3, 0], [c0 * 0.34, (left - ch) * 0.06], [c0 * 0.22, (left - ch) * 0.12], [c0 * 0.24, (left - ch) * 0.3], [c0 * 0.1, (left - ch) * 0.8], [0.03, left - ch]], ink: c.top, wear: 0.02, band: 0, holes: 0, crease: 0.4 }); // prettier-ignore
  return L;
}
/** The tapering tower with many corners: a tall base, a cell with blind doors, tiers of roof that draw in to a point. The square chedis with twelve corners and more of the later centuries.
 *  h: height, w: width of the foot */
export function redentTower(g, h, w, { n = 3, deep = 0.085, ink = {} } = {}) {
  const c = { low: [0.12, 0.55], mid: [0.3, 0.4], top: [0.42, 0.3], ...ink }, L = [], P = (q) => many(g, q, n, deep); // prettier-ignore
  let q = w;
  const add = (t, plan, prof, i, o = {}) => L.push({ h: t, plan, prof, ink: i, ...o });
  add(h * 0.035, square(w * 0.98), [[0, 0], [0, h * 0.035]], c.low); // prettier-ignore
  q *= 0.88;
  for (const k of [0.075, 0.065, 0.055]) {
    add(h * k, P(q * 0.93), lion(h * k, q * 0.03), c.low);
    q *= 0.86;
  }
  // the bell with corners, drawn as one body, and its spire
  const b = q * 0.92, bh = h * 0.2; // prettier-ignore
  add(h * 0.05, P(b), [[b * 0.05, 0], [b * 0.05, h * 0.012], [0, h * 0.016], [0, h * 0.034], [b * 0.05, h * 0.04], [b * 0.05, h * 0.05]], c.mid); // prettier-ignore
  L.push({ h: bh, plan: P(2), size: true, prof: bellShape(b * 0.44, bh, 0.55), ink: c.mid }); // prettier-ignore
  const s = b * 0.36, rest = h - L.reduce((a, l) => a + l.h, 0); // prettier-ignore
  add(rest * 0.09, square(s * 1.3), [[s * 0.1, 0], [s * 0.1, rest * 0.02], [0, rest * 0.03], [0, rest * 0.06], [s * 0.1, rest * 0.07], [s * 0.1, rest * 0.09]], c.top, { wear: 0.04 }); // prettier-ignore
  const seg = polygon(1, g.round_(16, s, 6));
  L.push({ h: rest * 0.5, plan: seg, size: true, prof: rings(s * 0.55, s * 0.17, rest * 0.5, 11, 0, 0.55), ink: c.top, wear: 0.02, band: 0, holes: 0.02, crease: 0.4, cell: 1 }); // prettier-ignore
  L.push({ h: rest * 0.41, plan: seg, size: true, prof: [[s * 0.17, 0], [s * 0.2, rest * 0.02], [s * 0.12, rest * 0.05], [s * 0.13, rest * 0.15], [0.02, rest * 0.41]], ink: c.top, wear: 0.01, band: 0, holes: 0, crease: 0.4 }); // prettier-ignore
  return L;
}
/** The prang of the old capital: tiers of base with a stair as steep as a ladder on each side, a cell with four porches, a tower like an ear of corn.
 *  h: height, w: width of the foot; base: heights of the tiers under the cell as shares of h; stairs: widths on the sides +z, +x, -z, -x (0: none); porch: how far the porches stand out
 *  n, deep: corners of the plan; base: [], porches: false: only the cell and the tower, to be set on walls of your own;
 *  jut: how far the cornice of each tier stands out, tall: height of the leaves, fine: metres between corners */
export function* prangTower(
  g,
  h,
  w,
  { seed = 1, base = [0.12, 0.105, 0.09], cell = 0.16, tiers = 7, n = 4, deep = 0.13, stairs = [1, 1, 1, 1], stairWide = 0.13, porch = 0.18, draw = 0.83, cut, ink = {}, top = true, wear = 0.16, leaves = 0.75, porches = true, leafInk = [0.5, 0.2], tall = 1, jut = 0, fine: mesh }  = {}, // prettier-ignore
) {
  const c = { low: [0.08, 0.5], mid: [0.28, 0.4], high: [0.34, 0.3], ...ink }, P = (q) => many(g, q, n, deep); // prettier-ignore
  let q = w, y = 0; // prettier-ignore
  const L = [];
  for (const k of base) {
    const t = h * k;
    L.push({ h: t, plan: P(q * 0.95), prof: lotus(t, q * 0.026, { band: 1 }), ink: c.low, wear });
    y += t;
    q *= draw;
  }
  const foot = y, b = q * 0.8, ch = h * cell; // prettier-ignore
  L.push({ h: ch, plan: P(b), prof: [[b * 0.04, 0], [b * 0.04, ch * 0.08], [0.01 * b, ch * 0.12], [0, ch * 0.2], [0, ch * 0.76], [b * 0.025, ch * 0.8], [b * 0.025, ch * 0.86], [b * 0.055, ch * 0.92], [b * 0.055, ch]], ink: c.mid, wear }); // prettier-ignore
  y += ch;
  // the ear of corn: tiers that draw in slowly at first and close quickly above
  const left = h - y, cap = left * 0.1, body = left - cap, r0 = b * 0.5 * 1.02, shape = (t) => (1 - t ** 2.6) ** 0.56 * 0.92 + 0.08 * (1 - t), prof = [], at = []; // prettier-ignore
  for (let i = 0; i < tiers; i++) {
    const k = (i / tiers) ** 0.94, e = ((i + 1) / tiers) ** 0.94, y0 = body * k, th = body * (e - k), r = r0 * max(0.3, shape(k * 0.97)), s = r0 * max(0.28, shape(e * 0.985)); // prettier-ignore
    prof.push([r * 0.95, y0], [r * 0.95, y0 + th * 0.1], [lerp(r, s, 0.4) * 0.95, y0 + th * 0.62], [s * (1.02 + jut), y0 + th * 0.74], [s * (1.03 + jut * 1.2), y0 + th * 0.9], [s * 0.97, y0 + th]); // prettier-ignore
    at.push([y + y0, th, r * 0.95]);
  }
  L.push({ h: body, plan: P(2), size: true, prof, ink: c.high, wear: wear * 0.8, holes: 0.14, bite: 0.2 });
  const e = r0 * 0.3;
  if (top) L.push({ h: cap, plan: polygon(1, 12), size: true, prof: [[e, 0], [e * 1.06, cap * 0.22], [e * 0.94, cap * 0.45], [e * 0.6, cap * 0.62], [e * 0.2, cap * 0.7], [e * 0.16, cap * 0.85], [0.04, cap]], ink: c.high, wear: 0.05 }); // prettier-ignore
  const reached = yield* tower(g, L, { seed, cut, ragged: h * 0.07, ...(mesh && { cell: mesh }) });
  // porches with what is left of their gables, and the stairs
  const dice_ = (i) => noise(i * 3.7, seed * 1.3, 0.5, 77);
  for (let i = 0; i < 4; i++) {
    g.push().turn(i * 90);
    const pw = b * 0.42, d = b * porch * (i ? 0.8 : 1.25), z = b * 0.5 + d, ph = ch * 0.92; // prettier-ignore
    if (porches && reached > foot + ch) {
      old(g, ...c.mid);
      g.push().move(0, foot, 0);
      yield* worn(g, [[pw / 2, z], [pw / 2, b * 0.3], [-pw / 2, b * 0.3], [-pw / 2, z]], [[0.08, 0], [0.08, ph * 0.08], [0, ph * 0.12], [0, ph * 0.6], [0.1, ph * 0.66], [0.1, ph * 0.72], [0, ph * 0.74]], { seed: seed * 7 + i, wear: wear * 0.7, cell: 0.7 }); // prettier-ignore
      // two gables one behind the other, like flames
      for (const [zz, k, y1] of [[z - 0.1, 1.12, 0.72], [z - d * 0.55, 1.2, 0.95]]) if (dice_(i + k) > 0.3) gable(g.push().move(0, 0, zz), pw * k, ph * y1, ph * 0.6 * k, seed + i), g.pop(); // prettier-ignore
      door(g, pw * 0.5, ph * 0.5, z + 0.02, ph * 0.06, i === 0);
      g.pop();
    }
    if (stairs[i]) {
      const sw = w * stairWide * stairs[i], z1 = w * 0.5 + sw * 0.35; // prettier-ignore
      old(g, 0.04, 0.4);
      g.push().move(0, 0, z - 0.05);
      stair(g, sw, foot, z1 - z + 0.05, seed + i);
      g.pop();
    }
    g.pop();
    yield;
  }
  // leaves of stucco that stood on every tier; many have fallen
  if (leaves && g.level)
    for (const [k, [yy, th, r]] of at.entries()) {
      if (yy + th > reached || !g.shows(th * 0.2)) break;
      old(g, ...leafInk);
      for (let i = 0; i < 4; i++) for (const [x, z, s] of [[0, 1, 1.15], [0.3, 1, 0.8], [-0.3, 1, 0.8], [0.62, 0.8, 0.8], [-0.62, 0.8, 0.8]]) if (noise(k * 2.3 + x * 5, i * 3.1, 1, seed) < leaves * 0.8) g.push().turn(i * 90).move(r * x * (1 + jut), yy - th * 0.05, r * z * (0.95 + jut * 1.25)).tilt(-7), leaf(g, r * 0.27 * s, th * 0.62 * s * tall, r * 0.08), g.pop(); // prettier-ignore
      yield;
    }
  return { foot, cell: b, reached };
}
const leaf = (g, w, h, t) => g.quad([-w / 2, 0, t], [w / 2, 0, t], [w * 0.42, h * 0.55, t * 0.8], [-w * 0.42, h * 0.55, t * 0.8], { E: false }).tri([-w * 0.42, h * 0.55, t * 0.8], [w * 0.42, h * 0.55, t * 0.8], [0, h, 0], { E: false }).both((g) => g.quad([w / 2, 0, t], [w / 2, 0, -t], [w * 0.42, h * 0.55, -t], [w * 0.42, h * 0.55, t * 0.8], { E: false })); // prettier-ignore
/** what is left of a gable of stucco: w wide, its foot at y, h high, standing in the plane z = 0 */
export function gable(g, w, y, h, seed = 1, t = 0.35) {
  const n = 5, half = Array.from({ length: n + 1 }, (_, i) => [w * 0.5 * (1 - i / n) ** 0.72, y + h * (i / n) ** 1.15]); // prettier-ignore
  const P = [...half.map(([x, q], i) => [x * (0.92 + 0.08 * noise(i, 1, seed)), q - 0.12 * noise(i, 2, seed)]), ...half.slice(0, -1).reverse().map(([x, q], i) => [-x * (0.92 + 0.08 * noise(i, 3, seed)), q - 0.2 * noise(i, 4, seed)])]; // prettier-ignore
  return g.plate(P, 0, t);
}
/** a doorway in a wall at z: open (a dark room behind) or blind */
export function door(g, w, h, z, y = 0, open = true) {
  const A = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.72], [w * 0.28, h * 0.88], [0, h], [-w * 0.28, h * 0.88], [-w / 2, h * 0.72]].map(([a, b]) => [a, b + y]); // prettier-ignore
  g.push();
  open ? g.ink('room', 0x1c1712, { p: w / 4, q: h / 8 }) : old(g, 0.75, 0.1); // the chamber behind it is drawn by skin.js
  g.plate(A, z + 0.012, 0, { back: false, ao: open ? 0.3 : 0.7 });
  if (g.fine) {
    old(g, 0.62, 0.15);
    g.both((g) => g.box(w * 0.62, y, z + 0.05, w * 0.24, h * 0.74, 0.22));
    g.box(0, y - 0.12, z + 0.08, w * 1.5, 0.14, 0.3);
  }
  return g.pop();
}
/** The memorial towers round the court of Wat Chaiwatthanaram: a cell with many corners under seven roofs that draw in to a point. doors: which sides are open (+z, +x, -z, -x) */
export function* meru(g, h, w, { seed = 1, doors = [1, 0, 0, 0], tip = 1, ink = {} } = {}) {
  const c = { low: [0.18, 0.45], mid: [0.5, 0.25], high: [0.34, 0.35], ...ink }, P = (q) => many(g, q, 3, 0.115), b = w * 0.7, L = []; // prettier-ignore
  const bh = h * 0.075, ch = h * 0.27; // prettier-ignore
  L.push({
    h: bh,
    plan: P(w * 0.95),
    prof: [
      [w * 0.025, 0],
      [w * 0.025, bh * 0.4],
      [0, bh * 0.5],
      [0, bh],
    ],
    ink: c.low,
  });
  L.push({ h: bh, plan: P(b * 1.08), prof: lotus(bh, b * 0.05, { band: 0 }), ink: c.low });
  L.push({ h: ch, plan: P(b), prof: [[b * 0.03, 0], [b * 0.03, ch * 0.05], [0, ch * 0.09], [0, ch * 0.8], [b * 0.03, ch * 0.83], [b * 0.03, ch * 0.88], [b * 0.085, ch * 0.95], [b * 0.085, ch]], ink: c.mid, wear: 0.1 }); // prettier-ignore
  const y1 = bh * 2 + ch, body = h * 0.49, prof = [], N = 7, r0 = b * 0.5, at = []; // prettier-ignore
  let y = 0;
  for (let i = 0; i < N; i++) {
    const r = r0 * lerp(0.94, 0.2, (i / N) ** 0.92), s = r0 * lerp(0.94, 0.2, ((i + 1) / N) ** 0.92), th = (body / N) * lerp(1.16, 0.84, i / (N - 1)); // prettier-ignore
    prof.push([r, y], [r * 0.98, y + th * 0.42], [r * 1.09, y + th * 0.56], [r * 1.1, y + th * 0.7], [s * 1.02, y + th * 0.98]);
    at.push([y1 + y, th, r]);
    y += th;
  }
  L.push({ h: y, plan: P(2), size: true, prof, ink: c.high, wear: 0.12, holes: 0.16, bite: 0.2 });
  const e = r0 * 0.21, left = h - y1 - y; // prettier-ignore
  L.push({ h: left, plan: polygon(1, 8, 22.5), size: true, prof: [[e, 0], [e * 1.15, left * 0.1], [e * 0.7, left * 0.18], [e * 0.95, left * 0.3], [e * 0.7, left * 0.5], [e * 0.35, left * 0.75], [0.04, left]], ink: c.high, wear: 0.04 }); // prettier-ignore
  const reached = yield* tower(g, L, { seed, cut: tip < 1 ? h * tip : undefined, ragged: h * 0.05 });
  for (let i = 0; i < 4; i++) {
    g.push()
      .turn(i * 90)
      .move(0, bh * 2, 0);
    // a porch a hand deep, with two gables of stucco over the door
    old(g, ...c.mid);
    const pw = b * 0.46;
    g.box(0, 0, b * 0.5 + 0.12, pw, ch * 0.62, 0.5, { no: 'z' });
    (gable(g.push().move(0, 0, b * 0.5 + 0.18), pw * 1.16, ch * 0.62, ch * 0.42, seed + i), g.pop());
    if (g.fine) (gable(g.push().move(0, 0, b * 0.5 + 0.42), pw * 0.86, ch * 0.62, ch * 0.28, seed + i + 9, 0.2), g.pop());
    door(g, pw * 0.5, ch * 0.56, b * 0.5 + 0.38, 0, !!doors[i]);
    g.pop();
  }
  yield;
  // small gables on every roof
  if (g.level) {
    old(g, 0.5, 0.2);
    for (const [k, [yy, th, r]] of at.entries())
      for (let i = 0; i < 4; i++)
        for (const [x, z, s] of [[0, 1, 1.3], [0.52, 0.9, 0.85], [-0.52, 0.9, 0.85]]) // prettier-ignore
          if (yy + th < reached && noise(k * 1.9 + x * 6, i * 2.7, 2, seed) < 0.62) g.push().turn(i * 90).move(r * x, yy, r * z * 1.02), leaf(g, r * 0.3 * s, th * 0.62 * s, r * 0.05 + 0.03), g.pop(); // prettier-ignore
  }
  return { reached, cell: b };
}
const stair = (g, w, h, run, seed) => wornStair(g, w, h, run, { seed, rise: 0.3, cheeks: min(0.34, w * 0.13) });
/** the low altar a row of images sits on */
export const seatOf = (g, w, d, h, plaster = 0.5) => old(g, plaster, 0.3, 0.7).box(0, 0, 0, w, h * 0.3, d).box(0, h * 0.3, 0, w * 0.9, h * 0.45, d * 0.9).box(0, h * 0.75, 0, w * 0.97, h * 0.25, d * 0.96); // prettier-ignore
/** tufts of long grass, for P.copies: model */
export const tuft = (g) => {
  if (!g.fine) return;
  g.solid(false).ink('plain', 0x6f7f3a, { age: 0.3 });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, c = cos(a), s = sin(a), l = 0.2 + 0.12 * ((i * 5) % 3), o = 0.04 + 0.02 * (i % 3); // prettier-ignore
    g.tri([c * o - s * 0.018, 0, s * o + c * 0.018], [c * o + s * 0.018, 0, s * o - c * 0.018], [c * (o + l * 0.55), l, s * (o + l * 0.55)], { E: false }); // prettier-ignore
  }
};

/** One tower out of a field of them. kind: 'bell' | 'square' (bell on a square foot) | 'redent' | 'prang'; r: half width of the foot, h: height when it was whole, left: share of it that
 *  still stands, lean: degrees out of the upright, to: towards where (degrees, 0 is +z) */
export function* ruin(
  g,
  { kind = 'bell', r, h = r * 4.4, seed = 1, left = 1, lean = 0, to = 0, ragged = h * 0.09, cell = 1.25, ink, ...o },
) {
  const cut = left < 1 ? h * left : undefined;
  // it has sunk in where it leans to: otherwise the other side of its foot would hang in the air
  g.push().move(0, -r * 1.2 * Math.sin((Math.abs(lean) * Math.PI) / 180) - 0.02, 0).turn(to).tilt(lean).turn(-to);
  if (kind === 'prang')
    yield* prangTower(g, h, r * 2, { seed, cut, n: 3, deep: 0.12, base: [0.13, 0.11, 0.09], cell: 0.17, tiers: 6, stairs: [0, 0, 0, 0], porch: 0.09, wear: 0.1, leaves: 0.6, ink, ...o }); // prettier-ignore
  else if (kind === 'redent')
    yield* tower(g, redentTower(g, h, r * 2, { n: 2, deep: 0.12, ink, ...o }), { seed, cut, ragged, cell });
  else
    yield* tower(g, bellTower(g, h, r, { base: kind === 'square' ? 'square' : 'octagon', ink, ...o }), {
      seed,
      cut,
      ragged,
      cell,
    });
  g.pop();
}
