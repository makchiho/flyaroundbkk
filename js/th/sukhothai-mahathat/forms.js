// What the temples of Sukhothai are put together from: the lotus-bud tower, the bell chedi of Ceylon, towers with niches, columns of
// laterite, walking disciples in stucco, ponds with earthen banks and lotus. Used by all places of the old city.
import { niche, rings } from '../kit/chedi.js';
import { buddha } from '../kit/figures.js';
import { area } from '../kit/mesh.js';
import { indented, lotus, octagon, square, step } from '../kit/outline.js';
import * as ruins from '../kit/ruins.js';
import { dice, stump } from '../kit/ruins.js';
const { sin, cos, PI, max, min, round, abs, hypot, sign } = Math;
/** old brickwork, p: how much of the grey stucco is left on it, q: what grows in its joints */
// the brick and laterite of Sukhothai are browner and greyer than those of the south
export const BRICK = 0x835f4d;
const LATERITE = 0x765a4b;
export const base = (g, w, l, h, o = {}) => ruins.base(g, w, l, h, { colour: o.mat === 'laterite' ? LATERITE : BRICK, ...o });
export const ruinWall = (g, l, h, t, o) => ruins.ruinWall(g, l, h, t, { colour: BRICK, ...o });
/** draws f in a frame h times as large, but with bricks, stains and worn edges at their real size: size() alone enlarges them along with the body */
export function grown(g, h, f) {
  g.push().grow(h);
  f(g);
  return g.pop();
}
/** what fell from a wall: a low heap of earth with grass on it, lumps of masonry that still hold together, single bricks round about. r in radius */
export function rubble(g, r, n, { seed = 1, mat = 'brick', colour = BRICK, size = 0.3 } = {}) {
  if (!g.fine) return g;
  const q = ruins.dice(seed), high = 0.16 + r * 0.09, heap = (d) => high * max(0, 1 - (d / r) ** 2) ** 1.4; // prettier-ignore
  g.push().solid(false);
  g.ink('mud', 0x6b5a45, { p: 0.6, q: 0.6, age: 0.6 }).round([[r * 1.05, -0.04], [r * 0.8, heap(r * 0.8)], [r * 0.5, heap(r * 0.5)], [r * 0.2, heap(r * 0.2)], [0, high]], 13, { sz: 0.75 + 0.2 * q() }); // prettier-ignore
  for (let i = 0; i < n * 2; i++) {
    const lump = i % 5 === 0, a = q() * 2 * PI, d = r * q() ** 0.6 * (lump ? 0.7 : 1.15), s = size * (lump ? 1 + 0.9 * q() : 0.62 + 0.3 * q()), up = lump ? 0.8 : 0.42; // prettier-ignore
    g.ink(mat, colour, { p: 0.05, q: 0.5 * q(), age: 0.8 });
    g.push().move(sin(a) * d, heap(d) - s * 0.2, cos(a) * d * 0.85).turn(q() * 360).tilt((q() - 0.5) * 40).roll((q() - 0.5) * 40); // prettier-ignore
    g.box(0, 0, 0, s, s * up, s * (lump ? 0.85 : 0.5), { top: lump ? [0.62 + 0.3 * q(), 0.6 + 0.35 * q()] : 0.96 }).pop();
  }
  return g.pop();
}
/** a standing image in half relief, as the rain has left it: h high, its back on the wall at z = 0 */
export function relief(g, h, seed = 1) {
  const [ink, k] = [stucco(0xb7a88e, 0.75), 0.94 + 0.12 * ruins.dice(seed)()]; // prettier-ignore
  g.push().grow(h);
  ink(g);
  g.round([[0.13, 0], [0.12, 0.05], [0.105 * k, 0.2], [0.11, 0.42], [0.092 * k, 0.56], [0.125, 0.7], [0.12, 0.77], [0.05, 0.81], [0.04, 0.84]], 10, { sz: 0.6 }); // prettier-ignore
  g.ball(0, 0.9, 0.015, 0.058, 0.075, 0.055, 9).ball(0, 0.975, 0.005, 0.026, 0.035, 0.026, 6);
  g.tube([[-0.118, 0.75, 0.01, 0.034], [-0.155, 0.58, 0.02, 0.03], [-0.145, 0.42, 0.035, 0.024], [-0.135, 0.36, 0.04, 0.02]], 5, { smooth: 1 }); // prettier-ignore
  g.tube([[0.118, 0.75, 0.01, 0.034], [0.155, 0.6, 0.03, 0.03], [0.11, 0.58, 0.085, 0.024], [0.075, 0.67, 0.095, 0.02]], 5, { smooth: 1 }); // prettier-ignore
  return g.pop();
}
export const brick = (g, p = 0.4, q = 0.25, o = {}) => g.ink('brick', BRICK, { p, q, age: 0.7, glow: 0.95, ...o });
/** old stucco, for images: warm grey, washed by six hundred rains */
export const stucco =
  (colour = 0xcfc2aa, age = 0.42) =>
  (g, what) =>
    what === 'eye' || what === 'pupil'
      ? g.ink('wash', shade(colour, 0.76), { age: 0.3, glow: 0.7 })
      : g.ink('wash', shade(colour, what === 'robe' ? 0.97 : what === 'hair' ? 0.84 : 1), { age, glow: 0.95 });
const shade = (c, k) => [16, 8, 0].reduce((s, b) => s | (round(((c >> b) & 255) * k) << b), 0);
/** an image of the Buddha in old stucco, h to the crown */
export const image = (g, h, o = {}) => buddha(g, h, { manner: 'sukhothai', skin: stucco(o.colour, o.age), eyes: false, ...o });

/** plan of a tower w wide whose sides stand out in the middle, twenty corners: w: its width */
export const ribbed = (w) => indented(w, 2, 0.12);
/** The tower with a lotus bud, H high: three steps, two lotus bases, a slender body of many corners with small gables on top, the bud, a spire of rings */
export function lotusTower(g, H, { p = 0.72 } = {}) {
  const put = (y, plan, prof, o) => g.push().move(0, y, 0).courses(plan, prof, o).pop();
  return grown(g, H / 24.5, (g) => {
    brick(g, p * 0.55, 0.5);
    put(0, square(10.4), step(0.7, 0));
    put(0.7, square(9.5), step(0.65, 0));
    put(1.35, square(8.6), step(0.65, 0));
    brick(g, p * 0.8, 0.3);
    put(2, square(6.6), lotus(2.6, 0.55));
    put(4.6, indented(5.7, 1, 0.1), lotus(2.2, 0.42, { band: 2 }));
    brick(g, p, 0.2);
    // the body, a trifle narrower at the top, a moulding at its foot and three under its cornice
    put(6.8, indented(4.9, 3, 0.11), [[0.28, 0], [0.28, 0.25], [0.16, 0.32], [0.16, 0.5], [0, 0.62], [-0.1, 3.9], [0.02, 4], [0.02, 4.15], [-0.08, 4.22], [0.06, 4.6], [0.2, 4.72], [0.2, 4.9], [0.42, 5.1], [0.42, 5.35], [0.2, 5.4]]); // prettier-ignore
    if (g.fine)
      for (let i = 0; i < 4; i++)
        g.at(0, 6.8, 0, i * 90, 1, (g) => {
          // blind pilasters on the wide face, gables over the cornice: a large one in the middle and one at each corner
          g.both((g) => g.box(0.98, 0.6, 2.36, 0.22, 3.4, 0.16).box(1.5, 0.6, 2.1, 0.16, 3.4, 0.16));
          for (const [x, z, k] of [[0, 2.4, 1], [1.72, 2.12, 0.72], [-1.72, 2.12, 0.72]]) g.at(x, 5.36, z, 0, k, (g) => g.plate([[-0.75, 0], [0.75, 0], [0.7, 0.35], [0.38, 0.75], [0, 1.5], [-0.38, 0.75], [-0.7, 0.35]], 0, 0.22).plate([[-0.42, 0], [0.42, 0], [0.36, 0.4], [0, 1], [-0.36, 0.4]], 0.14, 0.12)); // prettier-ignore
        });
    put(12.2, indented(4, 2, 0.12), [[0, 0], [0, 0.45], [0.16, 0.55], [0.16, 0.7], [0, 0.75]]); // prettier-ignore
    // the bud on its cup of petals
    g.ink('petal', 0xb5aa96, { p: 1, age: 0.75, glow: 1 }).round([[1.5, 12.9], [2.0, 13.65]], 28); // prettier-ignore
    g.ink('wash', 0xc4b8a2, { age: 0.82, glow: 1 });
    g.round([[1.72, 13.5], [1.98, 13.9], [2.14, 14.5], [2.16, 15.1], [2.04, 15.8], [1.78, 16.5], [1.42, 17.2], [1.04, 17.85], [0.78, 18.4], [0.7, 18.7]], 34); // prettier-ignore
    g.round(rings(0.84, 0.36, 3.5, 9, 18.6, 0.5), 18);
    g.round([[0.36, 22.1], [0.42, 22.25], [0.32, 22.5], [0.3, 23.1], [0.12, 24.1], [0, 24.5]], 10); // prettier-ignore
  });
}

/** The bell chedi as it came from Ceylon, h high: square and round steps, three rings that slope like roofs, a full round bell, its square throne, the ringed cone, a long smooth end.
 *  p: stucco left on it; colour: of that stucco where it covers all (age < .7) */
export function bellChedi(g, h, { p = 0.6, q = 0.25, plinth = 2, whole = false, colour = 0xcabda6, age = 0.7, broken = 1 } = {}) {
  const ink = (k = 1, m = q) => (whole ? g.ink('wash', colour, { age, glow: 1 }) : brick(g, p * k, m, { age: max(0.6, age) }));
  return grown(g, h, (g) => {
    ink(0.6, 0.6);
    let y = 0;
    for (let i = 0; i < plinth; i++) (g.push().move(0, y, 0).courses(square(0.6 - i * 0.07), step(0.035, 0)).pop(), (y += 0.035)); // prettier-ignore
    ink(0.8);
    g.push().move(0, y, 0).courses(octagon(0.46), lotus(0.085, 0.02)).pop(); // prettier-ignore
    y += 0.085;
    ink();
    // three broad rings, each a slope over a round moulding
    let r = 0.225;
    const P = [];
    for (let i = 0; i < 3; i++) {
      P.push([r - 0.008, y], [r, y + 0.006], [r, y + 0.016], [r - 0.006, y + 0.021, 0.8], [r - 0.024, y + 0.034, 0.8]);
      y += 0.036;
      r -= 0.017;
    }
    P.push([0.162, y], [0.172, y + 0.006], [0.172, y + 0.016], [0.16, y + 0.022]);
    g.round(P, 36);
    y += 0.02;
    // the bell: upright below, a round shoulder
    g.round([[0.166, 0], [0.169, 0.008], [0.162, 0.02], [0.155, 0.05], [0.151, 0.09], [0.146, 0.125], [0.134, 0.155], [0.112, 0.178], [0.085, 0.192], [0.05, 0.2]].map(([a, b]) => [a, b + y]), 40); // prettier-ignore
    y += 0.198;
    if (broken < 0.6) return;
    g.push().move(0, y, 0).courses(square(0.115), lotus(0.042, 0.012, { band: 0 })).pop(); // prettier-ignore
    y += 0.042;
    g.round([[0.042, y], [0.042, y + 0.02], [0.062, y + 0.024], [0.064, y + 0.034], [0.05, y + 0.04]], 18); // prettier-ignore
    y += 0.038;
    const cone = 0.21 * (broken < 1 ? 0.55 : 1);
    g.round(rings(0.054, broken < 1 ? 0.038 : 0.022, cone, round(13 * (cone / 0.21)), y, 0.55), 20);
    y += cone;
    if (broken === 1) g.round([[0.022, y], [0.027, y + 0.008], [0.021, y + 0.025], [0.023, y + 0.06], [0.014, y + 0.13], [0.004, 0.985], [0, 1]], 12); // prettier-ignore
  });
}

/** A tower with a niche on each side under three storeys that draw in, a small bell and spire on top, as in the kingdoms of the north; h high. figure: an image in the niches, or a list of the sides that have one: 0 front, 1 right, 2 back, 3 left */
export function nicheTower(g, h, { p = 0.55, q = 0.3, figure = true, broken = false } = {}) {
  return grown(g, h, (g) => {
    let y = 0;
    brick(g, p * 0.6, 0.55);
    for (const [w, t] of [[0.44, 0.035], [0.39, 0.03]]) (g.push().move(0, y, 0).courses(square(w), step(t, 0)).pop(), (y += t)); // prettier-ignore
    brick(g, p, q);
    g.push().move(0, y, 0).courses(square(0.31), lotus(0.1, 0.025)).pop(); // prettier-ignore
    y += 0.1;
    // the cell
    g.push().move(0, y, 0).courses(indented(0.29, 1, 0.12), [[0.012, 0], [0.012, 0.015], [0, 0.022], [0, 0.21], [0.01, 0.216], [0.01, 0.226], [0.028, 0.24], [0.028, 0.252]]).pop(); // prettier-ignore
    for (let i = 0; i < 4; i++)
      g.at(0, y + 0.015, 0, i * 90, 1, (g) =>
        g.at(
          0,
          0,
          0.142,
          0,
          1,
          (g) =>
        niche(g, 0.15, 0.225, 0.034, { skin: (g) => brick(g, min_(p + 0.2), q), back: 0x5a4a3c, inside: figure && (figure === true || figure.includes(i)) && g.shows(0.05) ? (g) => image(g, 0.125, { pose: 'standing', hands: 'one', age: 0.6 }) : figure !== false && g.fine ? (g) => relief(g, 0.13, i + 1) : null }), // prettier-ignore
        ),
      );
    y += 0.252;
    let w = 0.25;
    brick(g, p, q + 0.1);
    for (const t of broken ? [0.07] : [0.075, 0.062, 0.05]) {
      g.push().move(0, y, 0).courses(indented(w, 1, 0.12), [[0, 0], [0, t * 0.62], [0.014, t * 0.78], [0.014, t * 0.92], [-0.01, t]]).pop(); // prettier-ignore
      if (g.shows(0.05)) for (let i = 0; i < 4; i++) g.at(0, y, 0, i * 90, 1, (g) => { for (const x of [0, 0.42, -0.42]) g.at(x * w, 0, w * 0.5 + 0.006, 0, 1, (g) => g.plate([[-0.03, 0], [0.03, 0], [0.024, t * 0.45], [0, t * 0.95], [-0.024, t * 0.45]], 0, 0.014)); }); // prettier-ignore
      y += t;
      w *= 0.78;
    }
    if (!broken) {
      const r = w * 0.52;
      g.round([[r, y], [r * 1.06, y + 0.008], [r * 0.95, y + 0.02], [r * 0.86, y + 0.045], [r * 0.7, y + 0.066], [r * 0.4, y + 0.078], ...rings(r * 0.42, r * 0.18, 0.1, 6, y + 0.08, 0.5), [0, 1]], 18); // prettier-ignore
    }
  });
}
const min_ = (x) => Math.min(0.95, x);

/** a disciple walking to the left with his hands joined, in high relief on a wall at z = 0; 1 m high */
export function disciple(g) {
  const s = stucco(0xc4b69c, 0.55);
  if (!g.fine) return (s(g, 'robe'), g.box(0, 0, 0.04, 0.24, 0.8, 0.09, { top: 0.7 }).box(-0.02, 0.8, 0.04, 0.13, 0.19, 0.1)); // prettier-ignore
  g.solid(false);
  s(g, 'robe');
  // the robe swings out behind; one leg ahead, the other pushing off
  g.sheet((u, v) => { const a = (u - 0.5) * PI, w = 0.145 - 0.05 * sin(min01(v * 1.15) * PI) + 0.05 * (1 - v) ** 2; return [sin(a) * w * (v > 0.9 ? 1 - (v - 0.9) * 5 : 1) + 0.05 * (1 - v) ** 2 - 0.02 * v, 0.14 + 0.64 * v, cos(a) * (0.1 - 0.03 * v)]; }, 9, 7); // prettier-ignore
  g.tube([[0.12, 0.72, 0.035, 0.03], [0.15, 0.5, 0.035, 0.03], [0.19, 0.24, 0.03, 0.012]], 5); // prettier-ignore
  s(g, 'skin');
  g.tube([[-0.06, 0.2, 0.05, 0.042], [-0.11, 0.03, 0.05, 0.034], [-0.2, 0.015, 0.05, 0.022]], 6).tube([[0.1, 0.2, 0.04, 0.042], [0.17, 0.07, 0.04, 0.034], [0.12, 0.015, 0.04, 0.022]], 6); // prettier-ignore
  // both arms bend to the joined hands before the breast
  g.tube([[0.09, 0.72, 0.06, 0.04], [0.06, 0.56, 0.12, 0.036], [-0.08, 0.62, 0.14, 0.03], [-0.13, 0.7, 0.13, 0.014]], 6, { smooth: 2 }); // prettier-ignore
  g.tube([[-0.02, 0.76, 0.05, 0.035], [-0.02, 0.84, 0.06, 0.032]], 6).ball(-0.03, 0.91, 0.06, 0.066, 0.085, 0.07, 8); // prettier-ignore
  return g.solid(true);
}
const min01 = (x) => Math.min(1, x);

/** a column of laterite drums, r thick and h high, with a little stucco left; its top is where it broke off */
export function pillar(g, r, h, { seed = 1, square: four = false } = {}) {
  if (four) {
    const n = max(1, round(h / 0.45)), d = dice(seed); // prettier-ignore
    g.ink('laterite', LATERITE, { age: 0.85, glow: 0.8 });
    if (!g.fine) return g.box(0, 0, 0, r * 2, h, r * 2);
    for (let i = 0; i < n; i++)
      g.box((d() - 0.5) * 0.04, (h * i) / n, (d() - 0.5) * 0.04, r * 2, h / n - 0.012, r * 2, { top: 0.985 });
    return g;
  }
  return stump(g, r, h, { seed, mat: 'laterite', colour: LATERITE, sides: 14 });
}

// ---- water ----
/** the outline of a pool as earth lies: its corners cut twice */
export const shore = (plan, n = 2) => (n ? shore(plan.flatMap(([x, z], i) => { const [a, b] = plan[(i + 1) % plan.length]; return [[x * 0.78 + a * 0.22, z * 0.78 + b * 0.22], [x * 0.22 + a * 0.78, z * 0.22 + b * 0.78]]; }), n - 1) : plan); // prettier-ignore
/** A pool in the lawn with banks of earth: water at height y. plan: its edge at the height of the lawn */
export function pond(P, g, plan, y = -0.55, { colour = 0x1c2a1e, bank = 0.8 } = {}) {
  const ring = area(plan) > 0 ? plan : [...plan].reverse(),
    line = ring.map(([x, z]) => [x, 0, z]);
  P.basin(g, ring, y, { rim: 0, colour, calm: 0.7 });
  g.push().solid(false).ink('lawn', 0x55602f, { p: 0.35, age: 0.5 });
  g.sweep([[0.25, 0.05], [0, 0.03], [-bank * 0.5, y * 0.55], [-bank, y - 0.12]], line, { closed: true, E: false }); // prettier-ignore
  return g.pop();
}
const LEAVES = [0x4d7236, 0x5a7d3c, 0x3f6a34, 0x6d8a44];
/** a patch of lotus, about 2 m across, on water at y = 0: leaves that lie and leaves that stand, a flower or a bud. pink: colour of the flowers;
 *  leaves: from afar too every leaf and flower in its place, 30 triangles instead of the 5 of one green disc */
export function lotusPatch(g, seed = 1, pink = 0xe58aa8, leaves = false) {
  const d = dice(seed);
  g.solid(false);
  if (!g.fine && !leaves) return g.ink('leaf', LEAVES[0]).round([[1, 0.04], [0, 0.06]], 7); // prettier-ignore
  for (let i = 0; i < 13; i++) {
    const a = d() * 2 * PI, R = 1.15 * d() ** 0.6, r = 0.2 + 0.17 * d(), up = i % 3 ? 0.02 + 0.01 * i * 0.3 : 0.25 + 0.4 * d(); // prettier-ignore
    g.at(cos(a) * R, up, sin(a) * R, d() * 360, 1, (g) => {
      g.tilt((d() - 0.5) * (up > 0.2 ? 26 : 4)).ink('plain', LEAVES[(d() * 4) | 0], { age: 0.3 });
      // a round leaf, sunk in the middle when it stands
      const n = 9, c = up > 0.2 ? -0.06 : 0; // prettier-ignore
      if (!g.fine) { const s = r * 0.9; return void g.tri([-s, 0, 0], [0, 0, s], [s, 0, 0], { E: false }).tri([-s, 0, 0], [s, 0, 0], [0, 0, -s], { E: false }); } // prettier-ignore
      for (let k = 0; k < n; k++) { const p = (k / n) * 6.1, q = ((k + 1) / n) * 6.1; g.tri([0, c, 0], [sin(q) * r, 0, cos(q) * r], [sin(p) * r, 0, cos(p) * r], { E: false }); } // prettier-ignore
      if (up > 0.2) g.ink('plain', 0x51683a).tube([[0, c, 0, 0.012], [0, -up - 0.1, 0, 0.012]], 3); // prettier-ignore
    });
  }
  for (let i = 0; i < 2; i++) {
    const a = d() * 2 * PI, R = 0.8 * d(), y = 0.35 + 0.35 * d(), open = d(); // prettier-ignore
    g.at(cos(a) * R, 0, sin(a) * R, d() * 360, 1, (g) => {
      if (!g.fine) { const w = open < 0.45 ? 0.05 : 0.13; g.ink('plain', pink, { age: 0 }); for (const [x, z] of [[w, 0], [0, w]]) g.tri([0, y, 0], [x, y + 0.14, z], [-x, y + 0.14, -z], { E: false }).tri([0, y, 0], [-x, y + 0.14, -z], [x, y + 0.14, z], { E: false }); return; } // prettier-ignore
      g.ink('plain', 0x51683a).tube([[0, -0.1, 0, 0.013], [0.02, y, 0, 0.011]], 3); // prettier-ignore
      g.ink('plain', pink, { age: 0 });
      if (open < 0.45) g.round([[0.015, y], [0.05, y + 0.04], [0.055, y + 0.08], [0.02, y + 0.15], [0, y + 0.17]], 7); // prettier-ignore
      else
        for (const [n, lean, l] of [[8, 58, 0.2], [6, 28, 0.19]]) // prettier-ignore
          for (let k = 0; k < n; k++) g.push().move(0.02, y, 0).turn((k * 360) / n + lean).tilt(lean).tri([0, 0, 0], [0.05, l * 0.55, 0.02], [-0.05, l * 0.55, 0.02], { E: false }).tri([-0.05, l * 0.55, 0.02], [0.05, l * 0.55, 0.02], [0, l, -0.01], { E: false }).pop(); // prettier-ignore
    });
  }
  return g.solid(true);
}
/** the same rows, but none so near the edge of the pond `plan` that its leaves lie on the bank: such a one goes in to where they have room */
export function afloat(rows, plan) {
  const side = plan.map((a, i) => [a, plan[(i + 1) % plan.length]]), area = side.reduce((s, [a, b]) => s + a[0] * b[1] - b[0] * a[1], 0); // prettier-ignore
  return rows.map(([x, y, z, turn, size]) => {
    const room = 1.55 * size;
    for (let k = 0; k < 24; k++) {
      let least = Infinity, u = 0, v = 0; // prettier-ignore
      for (const [a, b] of side) {
        const p = b[0] - a[0], q = b[1] - a[1], l = hypot(p, q), f = min(1, max(0, ((x - a[0]) * p + (z - a[1]) * q) / (l * l))); // prettier-ignore
        const s = sign(area), away = ((z - a[1]) * p - (x - a[0]) * q) * s, d = hypot(x - a[0] - p * f, z - a[1] - q * f) * (away < 0 ? -1 : 1); // prettier-ignore
        if (abs(d) < abs(least)) [least, u, v] = [d, (-q / l) * s, (p / l) * s];
      }
      if (least >= room) break;
      x += u * min(room - least + 0.02, 1);
      z += v * min(room - least + 0.02, 1);
    }
    return [x, y, z, turn, size];
  });
}
/** lotus over part of a pond: rows for P.copies. keep(x, z): 0..1, how thick it stands there */
export function lotusRows(P, plan, y, { every = 2.1, seed = 3, keep = () => 0.6 } = {}) {
  const rows = [];
  P.scatter(plan, every, (x, z, r, d) => { if (r < keep(x, z)) rows.push([x, y, z, d() * 360, 0.75 + 0.6 * d()]); }, { seed }); // prettier-ignore
  return rows;
}
/** a bicycle, leaning on its stand, its front to +z */
export function bicycle(g, colour = 0x2a6a8a) {
  const ink = (c) => g.ink('metal', c, { age: 0.2 });
  g.solid(false).push().roll(6);
  ink(0x1c1c1e);
  for (const z of [-0.52, 0.52]) g.tube(Array.from({ length: 15 }, (_, i) => [0, 0.33 + 0.31 * sin((i / 14) * 2 * PI), z + 0.31 * cos((i / 14) * 2 * PI), 0.02]), 4); // prettier-ignore
  ink(colour);
  for (const [a, b] of [[[0, 0.33, -0.52], [0, 0.3, -0.05]], [[0, 0.3, -0.05], [0, 0.85, -0.22]], [[0, 0.33, -0.52], [0, 0.75, -0.19]], [[0, 0.3, -0.05], [0, 0.72, 0.33]], [[0, 0.6, -0.15], [0, 0.78, 0.31]], [[0, 0.33, 0.52], [0, 0.98, 0.29]]]) g.tube([[...a, 0.018], [...b, 0.018]], 5); // prettier-ignore
  ink(0x2a2a2a).box(0, 0.86, -0.24, 0.16, 0.06, 0.26).tube([[-0.28, 0.98, 0.2, 0.014], [0, 1, 0.29, 0.014], [0.28, 0.98, 0.2, 0.014]], 5); // prettier-ignore
  g.ink('bamboo').box(0, 0.72, 0.5, 0.34, 0.24, 0.26, { top: 1.15, under: true });
  return g.pop().solid(true);
}
