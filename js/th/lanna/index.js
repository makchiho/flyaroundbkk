// What the temples of Chiang Mai and Lampang share and the kit does not have: the tall relic chedi of the north, a vihara with its carved
// front, stucco devas, a monk, strings of lanterns, a tree with its proverb. Sizes in metres; fronts look towards +z.
import { hall, offerings } from '../kit/halls.js';
import { bellShape, chattra, inkOf, rings } from '../kit/chedi.js';
import { indented, polygon, square } from '../kit/outline.js';
import { lantern } from '../kit/parts.js';
import { naga } from '../kit/figures.js';
import { COPY } from '../kit/mats.js';
const { max, min, round, sin, cos, PI, hypot } = Math;

// ---- chedis ----
/** The high waist of a northern chedi: a foot, petals that close, a wall with pairs of round bands, petals that open, a lip. out: how far foot and lip stand out; bands: where the pairs run, as shares of the wall */
export function waist(h, out, { bands = [0.3, 0.7], pair = true, lip = 0.8 } = {}) {
  const p = out * 1.25, a = p * 1.1, b = h - p * lip - out * 0.25, m = out * 0.3, t = min(0.16, h * 0.025), P = [[out, 0], [out, p * 0.3], [out * 0.86, p * 0.3], [out * 0.8, p * 0.45], [out * 0.55, p * 0.78], [out * 0.2, p], [out * 0.12, p * 1.03], [out * 0.12, p * 1.08], [0, a, 0.75]]; // prettier-ignore
  for (const c of bands)
    for (const s of pair ? [-1, 1] : [0]) {
      const y = a + (b - a) * c + s * t * 1.5;
      P.push([0, y - t, 0.75], [m * 0.7, y - t * 0.6], [m, y], [m * 0.7, y + t * 0.6], [0, y + t, 0.75]);
    }
  const q = h - b;
  P.push([0, b, 0.7], [out * 0.12, b + q * 0.05], [out * 0.2, b + q * 0.12], [out * 0.55, b + q * 0.38], [out * 0.82, b + q * 0.66], [out * 0.88, b + q * 0.72], [out, b + q * 0.72], [out, h]); // prettier-ignore
  return P;
}
/** A relic chedi of the north, built up from what it is told in metres:
 *  steps: square plinths [[width, height, how far foot and lip stand out], ...]; body: [width, height] of the many-cornered waist; tiers: [how many, radius of the lowest, radius of the last, height of all]; eight: tiers and bell eight-sided;
 *  bell: [radius, height]; spire: height from the bell to the tip of the parasol; parasol: its radius; skin, foot: materials (see chedi.js) -> { y: { body, tiers, bell, tip } } */
export function relic(
  g,
  { steps = [], body, corners = 3, step = 0.12, tiers, eight = false, bell, spire, parasol = 1.1, skin = 'gold', foot = 'wash', o = {}, footInk = {}, girdle = true }, // prettier-ignore
) {
  const ink = inkOf(skin, o), low = foot === skin ? ink : inkOf(foot, { age: 0.35, ...footInk }), at = {}; // prettier-ignore
  let y = 0;
  for (const [w, h, out = 0] of steps) {
    low(g, 'base');
    g.push().move(0, y, 0).courses(square(w - out * 2), out ? waist(h, out, { bands: h > 2.4 ? [0.5] : [], pair: false }) : [[0, 0], [0, h - 0.02], [-0.04, h]]).pop(); // prettier-ignore
    y += h;
  }
  at.body = y;
  const [w, h] = body, e = w * 0.055; // prettier-ignore
  ink(g, 'body');
  g.push().move(0, y, 0).courses(indented(w - e * 2, corners, step), waist(h, e)).pop(); // prettier-ignore
  y += h;
  at.tiers = y;
  const round_ = (Q, s = 40) => (eight ? g.push().turn(22.5).loft(Q.map(([r, ...q]) => [r / cos(PI / 8), ...q]), polygon(1, 8)).pop() : g.round(Q, s)); // prettier-ignore
  const [n, r0, r1, th] = tiers;
  for (let i = 0; i < n; i++) {
    // each a lotus base of its own with a pair of bands, drawn in a little further than the one below
    const t = th / n, r = r0 + ((r1 - r0) * i) / max(1, n - 1), a = r * 0.9, d = (k) => a + (r - a) * k; // prettier-ignore
    ink(g, 'ring');
    // on a tower hardly higher than a man the bands are a finger wide: from some metres away only their light and dark is left
    if (g.close ? g.thrift && t * g.scale < 0.3 : !g.shows(t * 0.1)) round_([[d(1), y], [d(0.8), y + t * 0.14], [d(0), y + t * 0.4, 0.75], [d(0.42), y + t * 0.53], [d(0.05), y + t * 0.585, 0.75], [d(0.42), y + t * 0.645], [d(0), y + t * 0.7, 0.75], [d(0.62), y + t * 0.92], [d(0.62), y + t]]); // prettier-ignore
    else round_([[d(1), y], [d(1), y + t * 0.13], [d(0.8), y + t * 0.15], [d(0.62), y + t * 0.24], [d(0.2), y + t * 0.36], [d(0), y + t * 0.4, 0.75], [d(0), y + t * 0.46, 0.75], [d(0.34), y + t * 0.48], [d(0.42), y + t * 0.525], [d(0.34), y + t * 0.57], [d(0.05), y + t * 0.585, 0.75], [d(0.34), y + t * 0.6], [d(0.42), y + t * 0.645], [d(0.34), y + t * 0.69], [d(0), y + t * 0.7, 0.75], [d(0.12), y + t * 0.76], [d(0.5), y + t * 0.88], [d(0.62), y + t * 0.92], [d(0.62), y + t]]); // prettier-ignore
    if (!eight || i === n - 1) round_([[d(0.62), y + t], [min(d(0.62), bell[0] * 1.15), y + t]]); // prettier-ignore
    y += t;
  }
  const [br, bh] = bell;
  ink(g, 'petal');
  g.round([[br * 0.96, y], [br * 1.1, y + bh * 0.09], [br * 0.9, y + bh * 0.1]], 36); // prettier-ignore
  y += bh * 0.09;
  at.bell = y;
  ink(g, 'bell');
  round_(bellShape(br, bh, 0.5, y, 0.5), 44);
  if (girdle && g.shows(br * 0.05)) {
    ink(g, 'ring');
    round_([[br * 0.85, y + bh * 0.5], [br * 0.9, y + bh * 0.52], [br * 0.9, y + bh * 0.57], [br * 0.82, y + bh * 0.59]], 36); // prettier-ignore
    if (!eight) for (let i = 0; i < 4; i++) g.at(0, y + bh * 0.54, 0, i * 90 + 45, 1, (g) => (ink(g, 'petal'), g.at(0, -bh * 0.1, br * 0.86, 0, 1, (g) => g.plate([[0, 0], [br * 0.12, bh * 0.06], [br * 0.16, bh * 0.12], [br * 0.08, bh * 0.18], [0, bh * 0.24], [-br * 0.08, bh * 0.18], [-br * 0.16, bh * 0.12], [-br * 0.12, bh * 0.06]], 0, br * 0.08)))); // prettier-ignore
  }
  y += bh;
  // the many-cornered throne on the bell, petals, the cone of rings, a bud, the plain needle and the parasol
  const q = br * 0.56, left = spire; // prettier-ignore
  ink(g, 'neck');
  g.push().move(0, y, 0).courses(indented(q * 1.72, 2, 0.14), waist(left * 0.085, q * 0.12, { bands: [] })).pop(); // prettier-ignore
  y += left * 0.085;
  ink(g, 'petal');
  g.round([[q * 0.62, y], [q * 0.8, y + left * 0.03], [q * 0.6, y + left * 0.034]], 24); // prettier-ignore
  y += left * 0.032;
  ink(g, 'spire');
  g.round(rings(q * 0.72, q * 0.27, left * 0.4, 11, y, 0.6), 24);
  y += left * 0.4;
  g.round([[q * 0.27, y], [q * 0.36, y + left * 0.015], [q * 0.2, y + left * 0.035], [q * 0.27, y + left * 0.07], [q * 0.22, y + left * 0.15], [q * 0.09, y + left * 0.3], [0.03, y + left * 0.32]], 14); // prettier-ignore
  g.at(0, y + left * 0.24, 0, 0, 1, (g) => chattra(g, parasol, left * 0.243, 5));
  at.tip = y + left * 0.483;
  return { y: at };
}

// ---- halls ----
/** The carved board that hangs between two columns of a porch like a pair of eyebrows (kong khio): w between the columns, d deep at its sides, its upper edge at y = 0 */
export function eyebrow(g, w, d, { mat = 'gable', colour = 0x6a1a14, o = {} } = {}) {
  const n = g.sides(9, 4), P = [[-w / 2, 0], [-w / 2, -d]], half = []; // prettier-ignore
  // from the side a quick rise, a flat brow, and a cusp that hangs in the middle
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    half.push([-w / 2 + (w / 2) * t, -d * (0.28 + 0.72 * (1 - t) ** 2.6 + 0.34 * t ** 5)]);
  }
  P.push(...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [w / 2, -d], [w / 2, 0]); // prettier-ignore
  g.ink(mat, colour, { glow: 0.8, age: 0.2, ...o }).plate(P, 0, 0.08);
  if (g.fine) g.ink('gold', undefined, { glow: 0.8, age: 0.2 }).tube([[-w / 2, -d, 0.05], ...half.map(([x, y]) => [x, y, 0.05]), ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y, 0.05]), [w / 2, -d, 0.05]], 4, { r: 0.035 }); // prettier-ignore
  return g;
}
/** A vihara of the north with its front dressed: hall() with eyebrow boards between the columns of the porch, a gilded beam under the gable, red and gold round the doors. o: as hall(); dress: 'gold' | null */
export function vihara(g, o) {
  const S = { style: 'lanna', aisles: 2, brow: 0.9, ...o },
    H = hall(g, S);
  if (!g.shows(0.25) || !S.brow) return H;
  const F = H.floor;
  for (const [way, count] of [
    [1, S.porch[0] ? (S.roof?.front ?? 2) : 0],
    [-1, S.porch[1] ? (S.roof?.back ?? 1) : 0],
  ]) {
    // prettier-ignore
    if (!count) continue;
    const k = H.roof.shape(count)[0][2] / H.roof.shape(0)[0][2], a = (S.w / 2 - 0.3) * k, b = S.w * 0.22 * k, r = S.columns?.r ?? S.w * 0.026, y = S.roof?.head ?? F + 2.5, z = S.l / 2 - 0.45; // prettier-ignore
    g.push();
    if (way < 0) g.turn(180);
    g.move(0, y - 0.05, z);
    const spans = S.aisles ? [[-a, -b], [-b, b], [b, a]] : [[-a, a]]; // prettier-ignore
    for (const [p, q] of spans) g.at((p + q) / 2, 0, 0, 0, 1, (g) => eyebrow(g, q - p - r * 2, S.brow * (q - p > a ? 1 : 0.85), { colour: S.browColour })); // prettier-ignore
    // the beam ends where the roof comes down to it
    let long = a + r * 1.2;
    while (long > b && H.under(long, z * way) < y + 0.2) long -= 0.05;
    g.ink('gold', undefined, { glow: 0.8, age: 0.25 }).box(0, 0, 0, long * 2, 0.2, 0.24, { under: true });
    g.pop();
  }
  if (S.dress !== null && S.porch[0] && g.fine) {
    // gold leaf on red lacquer over the whole front wall, left free where the doors are
    const w = H.walls.x * 2, d = { w: min(1.8, w * 0.24), h: min(S.wall * 0.68, 3.4), ...S.doors }, xs = S.front === 3 ? [-w * 0.33, 0, w * 0.33] : [0], top = min(S.wall - 0.1, d.h + 1.4); // prettier-ignore
    g.push().move(0, F, H.walls.z1 + 0.02).ink('stencil', S.dress ?? 0x6a1610, { glow: 0.7, age: 0.2 }); // prettier-ignore
    let x = -w / 2;
    const f = d.w * 0.5 + 0.26;
    for (const c of [...xs, null]) {
      const e = c === null ? w / 2 : c - f * (xs.length > 1 && c ? 0.84 : 1);
      g.quad([x, 0.5, 0], [e, 0.5, 0], [e, top, 0], [x, top, 0]);
      if (c !== null) {
        const q = c + f * (xs.length > 1 && c ? 0.84 : 1);
        g.quad([e, d.h + 0.35, 0], [q, d.h + 0.35, 0], [q, top, 0], [e, top, 0]);
        x = q;
      }
    }
    g.pop();
  }
  return H;
}
/** a square column with sharp edges and a foot, of the porches of brick halls */
export const pilaster = (g, w, h, d = w, o = {}) => g.ink('wash', undefined, { age: 0.35, glow: 0.7, ...o }).courses(square(w, d), [[w * 0.16, 0], [w * 0.16, w * 0.3], [w * 0.05, w * 0.45], [0, w * 0.5], [0, h - w * 0.5], [w * 0.06, h - w * 0.42], [w * 0.16, h - w * 0.2], [w * 0.16, h]]); // prettier-ignore

// ---- figures ----
/** A deva of stucco, h high to the tip of its crown, that stands out from a wall at z = 0: hands together, sashes flying, a leaf of light behind it */
export function deva(g, h, { mat = 'wash', colour, o = {} } = {}) {
  const ink = (m = mat, c = colour) => g.ink(m, c, { age: 0.45, glow: 0.8, ...o });
  g.push().grow(h);
  ink('stucco');
  if (g.shows(0.6)) g.plate([[0.0, 0.42], [0.17, 0.5], [0.23, 0.68], [0.17, 0.88], [0, 1.08], [-0.17, 0.88], [-0.23, 0.68], [-0.17, 0.5]], 0.012, 0.03); // prettier-ignore
  ink();
  g.round([[0.1, 0.03], [0.085, 0.14], [0.1, 0.33], [0.115, 0.44], [0.082, 0.53], [0.095, 0.62], [0.12, 0.7], [0.07, 0.755], [0.04, 0.765], [0.036, 0.79]], 10, { sz: 0.62 }); // prettier-ignore
  g.ball(0, 0.835, 0.012, 0.052, 0.06, 0.055, 9);
  g.round([[0.058, 0.862], [0.064, 0.875], [0.05, 0.89], [0.05, 0.905], [0.03, 0.93], [0.014, 0.97], [0, 1.0]], 9); // prettier-ignore
  if (g.shows(0.12)) {
    g.both((g) => {
      g.tube([[0.115, 0.69, 0.0, 0.028], [0.15, 0.58, 0.03, 0.024], [0.085, 0.57, 0.075, 0.02], [0.012, 0.645, 0.1, 0.016]], g.thrift ? 4 : 6, { smooth: g.thrift ? 1 : 2 }); // prettier-ignore
      // sashes at the hips, the hem, the feet
      g.tube([[0.09, 0.46, 0.03, 0.02], [0.16, 0.38, 0.03, 0.018], [0.15, 0.24, 0.02, 0.014], [0.22, 0.13, 0.02, 0]], g.thrift ? 4 : 5, { smooth: g.thrift ? 1 : 2, flat: 0.5 }); // prettier-ignore
      g.tube([[0.075, 0.1, 0.02, 0.018], [0.15, 0.05, 0.02, 0.012], [0.2, 0.09, 0.02, 0]], 5, { flat: 0.5 }).ball(0.045, 0.02, 0.05, 0.03, 0.02, 0.055, 7); // prettier-ignore
    });
    g.tube(
      [
        [0, 0.45, 0.06, 0.022],
        [0, 0.25, 0.075, 0.02],
        [0, 0.06, 0.075, 0.03],
      ],
      5,
      { flat: 0.4 },
    );
  }
  return g.pop();
}
/** a monk who stands, h high, his robe over the left shoulder; skin and robe: [material, colour] */
export function monk(g, h, { skin = ['bronze', 0x4a3a26], robe = ['bronze', 0x6a5230], o = {} } = {}) {
  const ink = ([m, c]) => g.ink(m, c, { age: 0.3, glow: 0.8, ...o });
  g.push().grow(h);
  ink(robe);
  g.round([[0.13, 0.05], [0.12, 0.2], [0.125, 0.42], [0.135, 0.6], [0.14, 0.74], [0.115, 0.81], [0.05, 0.845]], 14, { sz: 0.66 }); // prettier-ignore
  if (g.shows(0.1)) for (const [a, b] of [[-0.07, 0.05], [0.0, 0.085], [0.07, 0.03]]) g.tube([[a, 0.07, 0.078, 0.012], [a * 0.8, 0.35, 0.08, 0.012], [b, 0.78, 0.06, 0.008]], 4); // prettier-ignore
  g.tube(
    [
      [0.13, 0.76, 0, 0.045],
      [0.165, 0.6, 0.01, 0.042],
      [0.13, 0.48, 0.07, 0.038],
    ],
    8,
    { smooth: 2 },
  );
  ink(skin);
  g.tube([[-0.13, 0.76, 0, 0.038], [-0.165, 0.6, 0.01, 0.032], [-0.1, 0.5, 0.085, 0.026], [0.02, 0.49, 0.1, 0.024], [0.1, 0.48, 0.085, 0.022]], 8, { smooth: 2 }); // prettier-ignore
  g.tube(
    [
      [0, 0.82, 0, 0.042],
      [0, 0.88, 0.005, 0.038],
    ],
    8,
  ).ball(0, 0.925, 0.008, 0.058, 0.076, 0.068, 12);
  g.both((g) => g.ball(0.058, 0.92, 0, 0.012, 0.024, 0.016, 6).ball(0.05, 0.02, 0.04, 0.035, 0.022, 0.075, 7));
  return g.pop();
}

// ---- stairs and what stands before a chedi ----
// a flight of n steps down from height h, its top edge at z = 0, coming towards +z
export function stairs(g, w, h, n, tread = 0.31) {
  g.ink('granite', 0xa89c8c, { age: 0.35 });
  if (!g.fine) return g.quad([-w / 2, 0, n * tread], [w / 2, 0, n * tread], [w / 2, h, 0], [-w / 2, h, 0]);
  for (let i = 0; i < n; i++) g.box(0, 0, ((n - i) * tread) / 2, w, (h * (i + 1)) / n, (n - i) * tread, { no: 'z' });
  return g;
}
// the low wall beside such a flight; with a naga lying on it, or plain
export function balustrade(g, x, h, n, t, beast, tread = 0.31) {
  const l = n * tread;
  g.ink('wash', undefined, { age: 0.3, glow: 0.7 });
  g.push().move(x, 0, 0).turn(-90).plate([[-0.1, 0], [l + 0.9, 0], [l + 0.9, 0.42], [l + 0.1, 0.46], [0.1, h + 0.36], [-0.1, h + 0.36]], 0, t * 1.7).pop(); // prettier-ignore
  if (beast) g.at(x, 0, 0, 0, 1, (g) => naga(g, [[0, h + 0.36 + t * 0.5, -0.3], [0, h + 0.36 + t * 0.5, 0.1], [0, h * 0.5 + 0.42 + t * 0.6, l * 0.52], [0, 0.48 + t * 0.6, l + 0.15], [0, 0.44 + t * 0.6, l + 0.5]], t * 0.72, beast.head, { heads: beast.heads, skin: beast.skin, colour: beast.colour })); // prettier-ignore
  return g;
}
// a gilded parasol of tiers on a pole
export function parasol(g, h, r) {
  g.push().solid(false).ink('gold', undefined, { age: 0.15, glow: 1 }).tube([[0, 0, 0, 0.05], [0, h, 0, 0.03]], 6); // prettier-ignore
  for (let i = 0; i < 3; i++) { const k = 1 - i * 0.27, y = h * 0.72 + i * r * 0.52; g.round([[r * k, y - 0.16 * k], [r * k * 1.01, y], [r * k * 0.55, y + r * 0.2], [0.03, y + r * 0.3]], 14); } // prettier-ignore
  return g
    .round(
      [
        [0.05, h],
        [0.09, h + 0.1],
        [0, h + 0.4],
      ],
      6,
    )
    .pop();
}
// a stand for candles and incense before the chedi
export function incense(g) {
  g.ink('bronze', undefined, { age: 0.3 }).round([[0.34, 0], [0.24, 0.1], [0.14, 0.3], [0.2, 0.52], [0.42, 0.74], [0.44, 0.84], [0.38, 0.84], [0.34, 0.72], [0, 0.7]], 18); // prettier-ignore
  g.both((g) => g.at(1.15, 0, 0, 0, 1, (g) => (g.ink('metal', 0x7a1c14).box(0, 0, 0, 1.1, 0.8, 0.5), g.at(0, 0.8, 0, 0, 1, (g) => offerings(g, 0.9))))); // prettier-ignore
}

// ---- small things ----
/** a paper lantern on a bent cane stuck in the ground, h metres high, hanging out towards +z */
export function caneLantern(g, h = 1.7, d = 0.34, colour = 0xf6e2b4) {
  g.ink('bamboo', 0x9a8448, { age: 0.4 }).tube([[0, -0.1, 0, 0.024], [0, h * 0.6, -0.05, 0.02], [0, h, 0.12, 0.014], [0, h + 0.03, 0.42, 0.009]], g.sides(6, 4), { smooth: g.fine ? 2 : 0 }); // prettier-ignore
  return g.at(0, h + 0.02, 0.4, 0, 1, (g) => lantern(g, d, colour));
}
/** strings of paper lanterns between posts or eaves. lines: [[x, y, z], [x, y, z]] each; every so many metres a lantern; sag: how far a string hangs. Colours in turn */
export function lanternStrings(
  P,
  name,
  lines,
  {
    every = 1.1,
    sag = 0.5,
    d = 0.42,
    colours = [0xe8c050, 0xd85a3a, 0xf0e8d8, 0x6aa05a, 0xe08ab0, 0x5a8ac0],
    far = 260,
    near = 40,
  } = {},
) {
  // prettier-ignore
  const rows = [];
  lines.forEach(([a, b], k) => {
    const l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = max(1, round(l / every)); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      rows.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t, (i * 47) % 90, 1, colours[(i + k) % colours.length]]); // prettier-ignore
    }
  });
  P.copies(name, { near, far }, (g) => lantern(g, d, COPY), rows);
  return (g) => {
    if (!g.fine) return;
    g.push().solid(false).ink('plain', 0x2a2622);
    for (const [a, b] of lines) g.tube(Array.from({ length: 7 }, (_, i) => ((t) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t - (k === 1 ? sag * 4 * t * (1 - t) : 0)))(i / 6)), 3, { r: 0.012 }); // prettier-ignore
    g.pop();
  };
}
/** a low fence of posts and rails along points [x, z] with lotus buds, as round a chedi */
export function fence(P, g, line, { h = 1, every = 1.6, mat = 'wash', colour, top = 'gold', close = true, gaps = [] } = {}) {
  const L = close ? [...line, line[0]] : line;
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / (g.fine ? every : max(6, every)))); // prettier-ignore
    for (let k = 0; k < n; k++) {
      const p = [0, 1].map((e) => a[e] + ((b[e] - a[e]) * k) / n), q = [0, 1].map((e) => a[e] + ((b[e] - a[e]) * (k + 1)) / n), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], y = P.ground(...p), Y = P.ground(...q); // prettier-ignore
      if (gaps.some(([x, z, r]) => hypot(m[0] - x, m[1] - z) < r)) continue;
      g.ink(mat, colour, { age: 0.35 });
      if (!g.fine) {
        g.beam([p[0], y + h * 0.5, p[1]], [q[0], Y + h * 0.5, q[1]], 0.06, h * 0.7);
        continue;
      }
      g.box(p[0], y - 0.1, p[1], 0.16, h + 0.1, 0.16);
      for (const t of [0.3, 0.8]) g.beam([p[0], y + h * t, p[1]], [q[0], Y + h * t, q[1]], 0.07, 0.1);
      g.ink(top, undefined, { age: 0.3 }).at(p[0], y + h, p[1], 0, 1, (g) => g.round([[0.05, 0], [0.085, 0.05], [0.07, 0.13], [0, 0.22]], 8)); // prettier-ignore
    }
  }
  return g;
}
/** round lamp-lit flower bed or hedge: a ring of clipped leaves r metres in radius */
export const hedge = (g, line, w = 0.6, h = 0.6, colour = 0x47682c, flowers = 0) => {
  g.push().solid(false).ink('leaf', colour, { q: flowers });
  for (let i = 1; i < line.length; i++) g.beam([line[i - 1][0], line[i - 1][2] ?? h / 2, line[i - 1][1]], [line[i][0], line[i][2] ?? h / 2, line[i][1]], w, h); // prettier-ignore
  return g.pop();
};
export const circle = (r, n = 24, x = 0, z = 0, from = 0, to = 360) => Array.from({ length: n }, (_, i) => ((a) => [x + sin(a) * r, z + cos(a) * r])(((from + ((to - from) * i) / (to - from >= 360 ? n : n - 1)) * PI) / 180)); // prettier-ignore
export const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; // prettier-ignore

/** how far away a part of a place is still drawn finely: P.part(name, { near: far(P, 260) }, ...). A phone holds all that is fine on its card and shows nothing of it
 *  on a hall sixty metres off, so there the long distances are drawn in */
export const far = (P, near) => (P.small && near > 60 ? Math.round(45 + near * 0.22) : near);
