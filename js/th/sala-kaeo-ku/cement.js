// Figures of brick and cement as at Sala Kaeo Ku: long bodies, narrow waists, pointed crowns, smiling, all of one grey that rain has striped.
// Bodies of one piece from kit/flesh.js. Everything is one unit high here and made as large as it stands by whoever calls.
import { Flesh, flip, lay, limb, trunk } from '../kit/flesh.js';
import { head } from '../kit/figures.js';
const { sin, cos, PI, max, min } = Math;
export const GREY = [0x85817a, 0x7a766e, 0x908b80, 0x827a6e];
/** the ink of all of it: what: 'skin' | 'robe' | 'hair' | 'eye' as the kit's figures ask for it */
export const cement = (k = 0, age = 0.75) => (g, what) => g.ink('concrete', what === 'eye' ? 0x4c4842 : what === 'hair' ? 0x6c675e : GREY[k % 4], { age: what === 'hair' ? min(1, age + 0.15) : age, glow: 0.5 }); // prettier-ignore
// cells over a body h metres high, in shares of its height: large on small bodies, but never so large that a trunk or an arm falls through between them
const cells = (g, h) => (g.close ? min(0.035, max(0.0135, 0.075 / h)) : g.fine ? min(0.05, max(0.022, 0.12 / h)) : h < 1.5 ? 0.075 : 0.045); // prettier-ignore
const kept = new Map(), once = (key, make) => (kept.has(key) || kept.set(key, make()), kept.get(key)); // prettier-ignore
export const skin = (g, body, h, k = 0, age) => lay(g, body, cells(g, h), [[() => cement(k, age)(g, 'skin')]]);
/** a crown of rings that ends in a spire, r wide, h high */
export function crown(g, r, h, k = 0) {
  cement(k, 0.9)(g, 'hair');
  const P = [[1.08, 0], [1.16, 0.05], [1.02, 0.09], [0.98, 0.13], [1.06, 0.16], [0.82, 0.21], [0.76, 0.27], [0.84, 0.3], [0.58, 0.36], [0.54, 0.42], [0.6, 0.45], [0.36, 0.52], [0.3, 0.6], [0.34, 0.63], [0.16, 0.74], [0.05, 0.94], [0, 1]]; // prettier-ignore
  // from afar a broad foot, a step and the spire: the same outline as near by
  if (!g.level) return void g.round([[1.16, 0], [0.8, 0.3], [0.38, 0.42]].map(([a, b]) => [a * r, b * h]), 7).round([[0.38, 0.42], [0.2, 0.68], [0, 1]].map(([a, b]) => [a * r, b * h]), 7); // prettier-ignore
  g.round(
    (g.fine ? P : P.filter((_, i) => i % 3 === 0 || i > 14)).map(([a, b]) => [a * r, b * h]),
    g.sides(18, 7),
  );
  if (!g.fine) return;
  // leaves that stand up round its foot
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; g.push().move(r * 1.08 * sin(a), h * 0.05, r * 1.08 * cos(a)).turn((a * 180) / PI).tilt(-8).plate([[-r * 0.3, 0], [r * 0.3, 0], [r * 0.22, h * 0.12], [0, h * 0.25], [-r * 0.22, h * 0.12]], 0, r * 0.1).pop(); } // prettier-ignore
}
/** a head with ears and crown on the neck at y 0; h from chin to skull */
export function face(g, h, { k = 0, spire = 1.5, manner = 'sukhothai', bare = false } = {}) {
  const ink = cement(k);
  head(g, h, { ink, manner, flame: bare ? undefined : 0 });
  if (!bare) (g.push().move(0, h * 0.78, -h * 0.03), crown(g, h * 0.4, h * spire, k), g.pop());
}
// the standing body: a skirt that falls straight, a wasp's waist, wide shoulders
const STAND = [[0.02, 0.092, 0.07, 0], [0.12, 0.084, 0.066, 0], [0.3, 0.094, 0.07, 0], [0.46, 0.112, 0.082, 0], [0.53, 0.098, 0.072, 0], [0.6, 0.066, 0.052, 0.002], [0.7, 0.096, 0.068, 0.006], [0.775, 0.118, 0.066, 0.002], [0.815, 0.09, 0.05, 0], [0.84, 0.036, 0.034, 0], [0.88, 0.032, 0.032, 0.002]]; // prettier-ignore
const SIT = [[0.02, 0.2, 0.13, 0.02], [0.1, 0.185, 0.13, 0.0], [0.2, 0.15, 0.11, -0.02], [0.33, 0.1, 0.08, -0.02], [0.48, 0.15, 0.1, -0.015], [0.6, 0.18, 0.095, -0.02], [0.66, 0.13, 0.075, -0.02], [0.7, 0.054, 0.052, -0.015], [0.76, 0.048, 0.048, -0.01]]; // prettier-ignore
/** An idol: arms: for the right side of the viewer [[elbow], [hand]] in units; the left ones mirror them unless `left` says otherwise.
 *  h is its height without the crown; hold(g, hand, i) puts something into every hand */
export function idol(
  g,
  h,
  { key, arms, left, seated = false, k = 0, spire = 1.6, hold, manner, legs = true, top, belly: round } = {},
) {
  const S = seated ? [0.165, 0.615, -0.02] : [0.105, 0.785, 0], thick = seated ? 0.044 : 0.027, R = arms, L = left ?? arms; // prettier-ignore
  const arm = ([e, w]) => limb([[...S, thick * 1.12], [...e, thick * 0.86], [...w, thick * 0.62]], 4); // prettier-ignore
  const body = once(`${key}`, () => {
    const G = [{ of: trunk(seated ? SIT : STAND) }];
    if (seated && legs) {
      const leg = limb(
        [
          [0.1, 0.09, 0.02, 0.1],
          [0.36, 0.085, 0.12, 0.085],
          [0.2, 0.07, 0.3, 0.06],
          [-0.02, 0.08, 0.31, 0.045],
        ],
        5,
      );
      G.push({ of: leg, join: 0.05 }, { of: flip(leg), join: 0.05 });
    }
    for (const a of R) G.push({ of: arm(a), join: 0.03 });
    for (const a of L) G.push({ of: flip(arm(a)), join: 0.03 });
    if (round) G.push({ of: limb([[0, 0.24, 0, round], [0, 0.28, 0.05, round]], 2), join: 0.08 }); // prettier-ignore
    return new Flesh(G, { floor: 0 });
  });
  g.push().grow(h);
  skin(g, body, h, k);
  const tall = seated ? 0.25 : 0.147;
  g.push().move(0, seated ? 0.725 : 0.853, 0.002);
  if (top) top(g, tall);
  else face(g, tall, { k, spire, manner });
  g.pop();
  cement(k, 0.9)(g, 'hair');
  if (g.fine && !seated) {
    // belt, necklace, bangles, and the folds of the skirt that hang from the belt before the legs
    g.at(0, 0.565, 0, 0, [1, 1, 0.76], (g) =>
      g.round(
        [
          [0.084, 0],
          [0.098, 0.008],
          [0.096, 0.024],
          [0.08, 0.032],
        ],
        18,
      ),
    );
    g.sheet((u, v) => { const w = 0.03 + 0.012 * (1 - v), x = (u * 2 - 1) * w; return [x, 0.07 + 0.49 * v, 0.079 + 0.012 * sin(v * PI) + 0.005 * cos(u * PI * 6)]; }, 12, 5); // prettier-ignore
    for (const r of [0.05, 0.072]) g.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * 2.7; return [...body.on(r * 1.15 * sin(a), 0.815 - r * 0.95 * cos(a), 0.07, 0.002), 0.0045]; }), 5); // prettier-ignore
  }
  const hands = [...R.map((a) => a[1]), ...L.map(([, w]) => [-w[0], w[1], w[2]])];
  hands.forEach((w, i) => {
    cement(k)(g, 'skin').ball(...w, thick * 0.95, thick * 1.15, thick * 0.8, 7);
    if (hold && g.level) (hold(g.push().move(...w), i, w), g.pop());
  });
  return g.pop();
}
// ---- the serpent ----
// one head of it: the snout looks to +z, the neck comes from below; 1 from the nape to the snout
const HEAD = () =>
  new Flesh([
    { of: limb([[0, -0.5, -0.32, 0.24], [0, -0.12, -0.26, 0.27], [0, 0.12, 0, 0.29], [0, 0.17, 0.3, 0.235], [0, 0.14, 0.58, 0.17], [0, 0.2, 0.78, 0.1]], 5) }, // prettier-ignore
    {
      of: limb(
        [
          [0, -0.14, -0.08, 0.19],
          [0, -0.17, 0.24, 0.145],
          [0, -0.19, 0.5, 0.1],
          [0, -0.16, 0.62, 0.06],
        ],
        4,
      ),
      join: 0.05,
    },
    {
      of: limb(
        [
          [0.12, 0.3, 0.18, 0.1],
          [0.12, 0.32, 0.1, 0.08],
        ],
        2,
      ),
      join: 0.04,
    },
    {
      of: limb(
        [
          [-0.12, 0.3, 0.18, 0.1],
          [-0.12, 0.32, 0.1, 0.08],
        ],
        2,
      ),
      join: 0.04,
    },
  ]);
/** h: how long the head is */
export function serpent(g, h, k = 0) {
  g.push().grow(h);
  skin(g, once('serpent', HEAD), h, k, 0.7);
  const dark = cement(k, 0.95);
  dark(g, 'hair');
  // the crest: a flame that bends back, thin at its edges, with a smaller one before and behind it
  const flame = (z, h, lean, w) => g.tube([[0, 0.3, z, w], [0, 0.3 + h * 0.35, z - lean * 0.1, w * 1.25], [0, 0.3 + h * 0.7, z - lean * 0.45, w * 0.7], [0, 0.3 + h, z - lean, 0]], 6, { smooth: g.fine ? 4 : 1, flat: 0.3, up: [1, 0, 0] }); // prettier-ignore
  flame(0.02, 0.95, 0.34, 0.2);
  flame(-0.2, 0.6, 0.38, 0.17);
  if (g.level) flame(0.24, 0.4, 0.16, 0.1);
  if (g.fine) {
    g.both((g) => g.ball(0.185, 0.3, 0.22, 0.075, 0.07, 0.085, 10).tube([[0.13, 0.36, 0.42, 0.012], [0.2, 0.42, 0.24, 0.04], [0.23, 0.44, 0.04, 0.034], [0.25, 0.56, -0.14, 0]], 6, { smooth: 3 })); // prettier-ignore
    g.both((g) => g.tube([[0.2, 0.0, 0.12, 0.05], [0.27, -0.06, -0.02, 0.06], [0.3, -0.2, -0.14, 0.04], [0.28, -0.32, -0.12, 0]], 6, { smooth: 3 })); // prettier-ignore
    // teeth and tongue
    g.ink('concrete', 0xb8b2a4, { age: 0.5 }).both((g) => {
      for (let i = 0; i < 4; i++) g.tube([[0.12 - i * 0.018, 0.01, 0.34 + i * 0.1, 0.022], [0.12 - i * 0.018, -0.09, 0.35 + i * 0.1, 0]], 4).tube([[0.09 - i * 0.012, -0.12, 0.3 + i * 0.09, 0.018], [0.09 - i * 0.012, -0.04, 0.3 + i * 0.09, 0]], 4); // prettier-ignore
    });
    g.ink('concrete', 0x8a5a4a, { age: 0.6 }).tube([[0, -0.07, 0.2, 0.05], [0, -0.05, 0.6, 0.04], [0, -0.14, 0.86, 0.03]], 5, { smooth: 2, flat: 0.4, up: [1, 0, 0] }); // prettier-ignore
    g.both((g) =>
      g.tube(
        [
          [0.08, -0.13, 0.86, 0],
          [0.03, -0.12, 0.8, 0.02],
          [0, -0.1, 0.7, 0.03],
        ],
        4,
      ),
    );
  }
  return g.pop();
}
/** the plates of the belly, up the front of a neck: line = [[x, y, z, radius], ...], front: the way its belly looks */
export function belly(g, line, k = 0) {
  if (!g.fine) return;
  cement(k, 0.9)(g, 'hair');
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = max(1, Math.round(l / (g.close ? 0.42 : 0.7))); // prettier-ignore
    for (let j = 0; j < n; j++) {
      const p = (t) => a.map((v, m) => v + (b[m] - v) * t), [x, y, z, r] = p(j / n), q = p((j + 1.12) / n), u = [q[0] - x, q[1] - y, q[2] - z]; // prettier-ignore
      const f = [0, -u[2], u[1]],
        fl = Math.hypot(...f) || 1,
        s = [u[1], -u[0], 0],
        sl = Math.hypot(...s) || 1; // forward, and to the side
      g.sheet((e, v) => { const c = (e * 2 - 1) * 0.85, R = r * (1.02 + 0.1 * (1 - v)); return [0, 1, 2].map((m) => [x, y, z][m] + u[m] * v + (f[m] / fl) * R * cos(c) + (s[m] / sl) * R * sin(c)); }, 6, 1, { E: false, ao: (e, v) => 1 - 0.4 * v }); // prettier-ignore
    }
  }
}

/** four heads that look to the four sides under one crown */
export const fourfold =
  (k, spire = 1.5) =>
  (g, h) => {
    for (let i = 0; i < 4; i++)
      (g
        .push()
        .turn(i * 90)
        .move(0, 0, h * 0.24),
        head(g, h, { ink: cement(k), flame: 0 }),
        g.pop());
    (g.push().move(0, h * 0.72, 0), crown(g, h * 0.66, h * spire, k), g.pop());
  };
// ---- the head of an elephant on the shoulders of a god: 1 from chin to skull ----
const TUSKER = () => new Flesh([
  { of: limb([[0, -0.1, -0.1, 0.3], [0, 0.45, -0.05, 0.46], [0, 0.72, 0, 0.4]], 5) },
  { of: limb([[0.2, 0.86, 0.02, 0.24], [0.16, 0.8, 0.12, 0.24]], 2), join: 0.16 },
  { of: limb([[-0.2, 0.86, 0.02, 0.24], [-0.16, 0.8, 0.12, 0.24]], 2), join: 0.16 },
  { of: limb([[0, 0.5, 0.2, 0.3], [0, 0.2, 0.5, 0.22], [0.04, -0.3, 0.6, 0.17], [0.12, -0.8, 0.56, 0.14], [0.32, -1.1, 0.6, 0.11], [0.52, -0.98, 0.66, 0.09], [0.5, -0.8, 0.68, 0.07]], 6), join: 0.12 },
]); // prettier-ignore
export function tusker(g, h, k = 0) {
  g.push().grow(h);
  skin(g, once('tusker', TUSKER), h, k);
  g.both((g) => g.sheet((u, v) => { const a = -1.5 + v * 2.9, r = 0.95 * u * (0.75 + 0.3 * sin(v * PI)); return [0.34 + r * (0.55 + 0.45 * cos(a)), 0.5 + sin(a) * r * 0.95, -0.02 - 0.22 * u + 0.07 * sin(v * 9) * u]; }, 5, 9, { thick: 0.07 })); // prettier-ignore
  g.ink('concrete', 0xa8a294, { age: 0.6 }).both((g) => g.tube([[0.22, 0.16, 0.42, 0.075], [0.3, 0.02, 0.7, 0.06], [0.3, 0.1, 0.92, 0]], 7, { smooth: 2 })); // prettier-ignore
  cement(k)(g, 'eye').both((g) => g.ball(0.31, 0.48, 0.3, 0.05, 0.05, 0.05, 7));
  g.move(0, 0.92, -0.06);
  crown(g, 0.4, 1.0, k);
  return g.pop();
}
// ---- people as they are ----
const TORSO = [[0.0, 0.1, 0.075, 0], [0.08, 0.105, 0.08, 0], [0.2, 0.082, 0.062, 0], [0.32, 0.112, 0.07, 0], [0.4, 0.1, 0.055, 0], [0.44, 0.036, 0.036, 0], [0.49, 0.032, 0.032, 0]]; // prettier-ignore
const LEGS = {
  stand: [[0.06, 0, 0, 0.07], [0.07, -0.23, 0.01, 0.052], [0.07, -0.44, -0.01, 0.036], [0.075, -0.47, 0.09, 0.03]],
  sit: [[0.06, 0.03, 0, 0.075], [0.08, 0.03, 0.24, 0.056], [0.08, -0.2, 0.26, 0.04], [0.08, -0.225, 0.35, 0.03]],
  kneel: [[0.06, 0.02, 0, 0.078], [0.09, -0.02, 0.23, 0.062], [0.08, -0.08, 0.06, 0.05], [0.07, -0.09, -0.12, 0.03]],
  lie: [[0.06, 0, 0, 0.072], [0.07, -0.24, 0.0, 0.05], [0.07, -0.45, 0.0, 0.036], [0.075, -0.48, 0.07, 0.03]],
}; // prettier-ignore
const HIP = { stand: 0.485, sit: 0.26, kneel: 0.13, lie: 0.485 };
/** someone h high when they stand; pose: stand, sit (on something 0.25 h high), kneel, lie (on the back, the head to -z); arms as for an idol, from the
 *  hip upwards; second pair of legs: a stride. hat(g): what is on the head */
export function folk(
  g,
  h,
  {
    key,
    pose = 'stand',
    arms = [
      [0.17, 0.2, 0.02],
      [0.15, 0.06, 0.07],
    ],
    left,
    k = 0,
    hat,
    skirt = false,
  } = {},
) {
  const arm = ([e, w]) => limb([[0.1, 0.385, 0, 0.034], [...e, 0.027], [...w, 0.021]], 4); // prettier-ignore
  const body = once(`f${key}`, () => {
    const leg = limb(LEGS[pose], 4);
    const G = [{ of: trunk(TORSO) }, { of: leg, join: 0.03 }, { of: flip(leg), join: 0.03 }, { of: arm(arms), join: 0.02 }, { of: flip(arm(left ?? arms)), join: 0.02 }]; // prettier-ignore
    if (skirt)
      G.push({
        of: trunk([
          [-0.4, 0.115, 0.1, 0],
          [-0.2, 0.11, 0.09, 0],
          [0.02, 0.104, 0.08, 0],
        ]),
        join: 0.02,
      });
    return new Flesh(G);
  });
  g.push().grow(h);
  if (pose === 'lie') g.move(0, 0.085, 0).tilt(-90);
  else g.move(0, HIP[pose], 0);
  skin(g, body, h, k);
  for (const [w, s] of [[arms[1], 1], [(left ?? arms)[1], -1]]) g.ball(s * w[0], w[1], w[2], 0.024, 0.028, 0.02, 6); // prettier-ignore
  g.move(0, 0.475, 0.004);
  head(g, 0.125, { ink: cement(k), flame: 0 });
  hat?.(g);
  return g.pop();
}
// ---- dogs ----
const DOG = () => new Flesh([
  { of: limb([[0, 0.5, -0.38, 0.1], [0, 0.52, -0.2, 0.115], [0, 0.54, 0.1, 0.15], [0, 0.6, 0.26, 0.13]], 5) },
  { of: limb([[0, 0.58, 0.24, 0.12], [0, 0.68, 0.36, 0.1], [0, 0.78, 0.42, 0.1]], 4), join: 0.05 },
  { of: limb([[0, 0.8, 0.43, 0.108], [0, 0.82, 0.56, 0.072], [0, 0.85, 0.7, 0.052]], 3), join: 0.03 },
  { of: limb([[0, 0.73, 0.47, 0.06], [0, 0.69, 0.6, 0.036]], 2), join: 0.03 },
  ...[[0.085, 0.2, 0.03], [-0.085, 0.2, 0.03], [0.08, -0.32, -0.06], [-0.08, -0.32, -0.06]].map(([x, z, b]) => ({ of: limb([[x, 0.46, z, 0.075], [x, 0.26, z + b, 0.045], [x, 0.04, z, 0.034], [x, 0.03, z + 0.07, 0.034]], 4), join: 0.03 })),
  { of: limb([[0, 0.56, -0.42, 0.04], [0, 0.74, -0.56, 0.032], [0, 0.9, -0.5, 0.012]], 4), join: 0.03 },
]); // prettier-ignore
export function dog(g, h = 1, k = 0) {
  g.push().grow(h);
  skin(g, once('dog', DOG), h, k);
  if (g.level) g.both((g) => g.tube([[0.06, 0.85, 0.4, 0.05], [0.085, 0.95, 0.38, 0.034], [0.095, 0.98, 0.43, 0]], 5, { flat: 0.5, up: [0, 0, 1] })), cement(k)(g, 'eye').both((g) => g.ball(0.066, 0.86, 0.54, 0.016)); // prettier-ignore
  return g.pop();
}
