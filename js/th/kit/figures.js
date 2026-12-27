// Figures: images of the Buddha, and the beasts and giants that keep the gates. All look towards +z and stand on 0, 0, 0 of the frame in use.
// Images of the Buddha are drawn after the old canon: calm, broad shouldered, narrow waisted, without a bone or a muscle.
import { curve } from './mesh.js';
import { aim, bodyOf, cellOf, hand } from './image.js';
const { sin, cos, PI, exp, abs, max, min, round, hypot, asin } = Math;
const bell = (x, s) => exp(-((x / s) ** 2)),
  ease = (a, b, x) => {
    const t = min(1, max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
// nobody finds shelter under it, whatever its shoulders overhang
const solid = (f) =>
  function (g, ...a) {
    g.figure(() => f(g, ...a));
    return g;
  };
// ---- the head ----
// height above the chin, half width, depth to the front, depth to the back; the crown is at 4.86
const FORM = [
  [-0.12, 0.3, 0.62, 0.3], [0.06, 0.72, 1.06, 0.6], [0.4, 1.04, 1.27, 0.95], [0.95, 1.36, 1.38, 1.3], [1.6, 1.53, 1.42, 1.5], [2.35, 1.6, 1.44, 1.62],
  [2.95, 1.56, 1.38, 1.6], [3.45, 1.34, 1.18, 1.4], [3.82, 0.98, 0.9, 1.04], [4.02, 0.8, 0.76, 0.84], [4.4, 0.74, 0.72, 0.74], [4.7, 0.5, 0.5, 0.5], [4.86, 0.26, 0.26, 0.26],
]; // prettier-ignore
function form(t) {
  let i = 0;
  while (i < FORM.length - 2 && t > FORM[i + 1][0]) i++;
  const [a, b, c, d] = [FORM[max(i - 1, 0)], FORM[i], FORM[i + 1], FORM[min(i + 2, FORM.length - 1)]],
    h = c[0] - b[0],
    s = min(1, max(0, (t - b[0]) / h));
  return [1, 2, 3].map((k) => {
    const m0 = ((c[k] - a[k]) / (c[0] - a[0] || 1)) * h, m1 = ((d[k] - b[k]) / (d[0] - b[0] || 1)) * h; // prettier-ignore
    return b[k] * (1 + 2 * s) * (1 - s) ** 2 + m0 * s * (1 - s) ** 2 + c[k] * s * s * (3 - 2 * s) + m1 * s * s * (s - 1);
  });
}
// the lines of the face at the distance a from its middle: the edge of the lowered lid, the brow, which runs into the nose, and the closed mouth
const lid = (a) => { const e = min(1, max(0, (a - 0.26) / 0.82)); return 1.94 - 0.075 * sin(PI * e) + 0.06 * e; }, // prettier-ignore
  slit = (a) => 0.055 * sin(PI * min(1, max(0, (a - 0.26) / 0.82))) ** 0.7,
  brow = (a) => 2.66 - (a < 0.66 ? 0.34 * ((0.66 - a) / 0.53) ** 2 : 0.3 * ((a - 0.66) / 0.6) ** 2),
  mouth = (x) => 1.03 + 0.1 * (x / 0.52) ** 2;
// what stands out from the plain oval at x (to the side) and t (up): nose, brows, eyes under heavy lids, cheeks, a faint smile, chin
function relief(x, t) {
  const a = abs(x),
    w = 0.12 + 0.12 * ease(2.2, 1.5, t),
    q = ((a - 0.67) / 0.47) ** 2 + ((t - 2.03) / 0.28) ** 2,
    L = lid(a),
    M = mouth(x),
    lips = ease(0.56, 0.16, a);
  let h = (0.1 + 0.36 * ease(2.5, 1.5, t)) * bell(x, w) * ease(1.28, 1.44, t) * ease(2.8, 2.35, t);
  h += 0.11 * bell(a - 0.22, 0.1) * bell(t - 1.5, 0.11) - 0.12 * bell(a - 0.6, 0.38) * bell(t - 2.33, 0.15);
  h +=
    0.07 *
    bell(t - brow(a), 0.05 + 0.07 * ease(0.5, 0.15, a) + 0.06 * ease(0.8, 1.2, a)) *
    ease(1.34, 0.9, a) *
    ease(0.04, 0.34, a);
  h += 0.13 * ease(1.05, 0.15, q) + 0.018 * ease(L - 0.035, L, t) * ease(1.1, 0.75, q) - 0.03 * bell(t - L - 0.27, 0.035) * ease(1.15, 0.95, a) * ease(0.24, 0.42, a); // prettier-ignore
  h += 0.1 * bell(a - 0.72, 0.4) * bell(t - 1.35, 0.4) + 0.09 * bell(x, 0.5) * bell(t - 1.0, 0.24) - 0.05 * bell(x, 0.4) * bell(t - 0.7, 0.1); // prettier-ignore
  h += lips * (0.08 * bell(t - M - 0.085 + 0.025 * bell(x, 0.08), 0.065) + 0.095 * ease(0.5, 0.1, a) * bell(t - M + 0.11, 0.085)) - 0.065 * bell(t - M, 0.028) * ease(0.6, 0.5, a) - 0.05 * bell(a - 0.58, 0.07) * bell(t - 1.14, 0.08); // prettier-ignore
  return h + 0.1 * bell(x, 0.34) * bell(t - 0.42, 0.24);
}
// how much light reaches the hollows of the face
const hollow = (x, t) => 1 - 0.45 * bell(abs(x) - 0.3, 0.2) * bell(t - 2.2, 0.22) - 0.35 * bell(t - mouth(x), 0.04) * ease(0.62, 0.5, abs(x)) - 0.3 * bell(x, 0.3) * bell(t - 1.3, 0.09); // prettier-ignore
// rows of the net lie closer where the eyes and the mouth are
const ROWS = [[0, -0.12], [0.1, 0.62], [0.36, 1.3], [0.45, 1.7], [0.8, 2.35], [1, 3.02]]; // prettier-ignore
const row = (v) => { let i = 0; while (i < ROWS.length - 2 && v > ROWS[i + 1][0]) i++; const [a, b] = [ROWS[i], ROWS[i + 1]]; return (a[1] + 0.12 + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0])) / 3.14; }; // prettier-ignore
const norm = (v) => { const l = hypot(...v) || 1; return v.map((q) => q / l); }; // prettier-ignore
const hairline = (f) => 3.02 - 0.95 * ease(0.75, 1.5, abs(f)) - 1.1 * ease(1.6, 2.6, abs(f)) - 0.1 * bell(f, 0.2);
// the hair: rows of small curls, each a knob, one row set between those of the next; the first follows the hairline
function curls(g, skin, rows, sides) {
  const high = 1.9 / rows,
    knob = (f, t, r) => {
      const c = skin(f, t, 0.045), a = skin(f + 0.02, t, 0.045), b = skin(f, t + 0.02, 0.045); // prettier-ignore
      const X = norm(a.map((q, k) => q - c[k])), Y = norm(b.map((q, k) => q - c[k])), Z = norm([X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]); // prettier-ignore
      const top = g.v(c.map((q, k) => q + Z[k] * r * 0.85), Z, 0, 0, undefined, 1), rim = []; // prettier-ignore
      for (let q = 0; q < sides; q++) {
        const w = (q / sides) * 2 * PI, d = X.map((p, k) => p * cos(w) + Y[k] * sin(w)); // prettier-ignore
        rim.push(g.v(c.map((p, k) => p + d[k] * r), d.map((p, k) => p * 0.9 + Z[k] * 0.45), cos(w) * r, sin(w) * r, undefined, 0.55)); // prettier-ignore
      }
      for (let q = 0; q < sides; q++) g.face(top, rim[q], rim[(q + 1) % sides]);
    };
  // along the hairline, evenly by length
  for (let f = -PI, last = null, far = high; f < PI; f += 0.01) {
    const p = skin(f, hairline(f));
    if (last) far += hypot(...p.map((q, k) => q - last[k]));
    last = p;
    if (far >= high) (knob(f, hairline(f) + 0.02, high * 0.56), (far = 0));
  }
  for (let j = 0, t = 4.8; t > 0.9; j++, t -= high * 0.94) {
    const [w, a, b] = form(t), n = max(6, round((PI * (w + (a + b) / 2)) / (high * 1.02))); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const f = ((i + (j % 2) / 2) / n) * 2 * PI - PI;
      if (t > hairline(f) + high * 0.75) knob(f, t, high * 0.56);
    }
  }
}
/** a head, from the chin at y = 0 to the crown at h; flame: height of what rises from it; manner: sukhothai (oval, tall flame), ayutthaya, lanna (round, with a lotus bud), khmer (square, a cone of rings) */
export function head(g, h, { ink, manner = 'sukhothai', flame, eyes = true } = {}) {
  const wide = { sukhothai: 0.94, ayutthaya: 1.02, lanna: 1.08, khmer: 1.12 }[manner] ?? 1, k = h / 4.86; // prettier-ignore
  const skin = (f, t, o = 0) => {
      const [w, z0, z1] = form(t), x = sin(f) * w, c = cos(f); // prettier-ignore
      return [x + sin(f) * o, t, c * (c > 0 ? z0 : z1) + c * o + (c > 0 ? relief(x, t) * min(1, c * 2.5) : 0)];
    },
    at = (x, t, o = 0) => skin(asin(max(-1, min(1, x / form(t)[0]))), t, o);
  g.push().grow(k * wide, k, k);
  const plain = !g.shows(0.7),
    fineFace = g.shows(0.16),
    tall = 4.86 * g.scale,
    small = tall < 1, // the head of an image below four metres or so: fewer and larger curls do
    F = (u) => {
      const s = u * 2 - 1;
      if (!plain) return abs(s) < 0.72 ? s * 1.6 : (s > 0 ? 1 : -1) * (1.152 + ((abs(s) - 0.72) / 0.28) * (PI - 1.152)); // most of the steps lie over the face
      return PI * (0.52 * s + 0.48 * s * s * s);
    };
  ink(g, 'skin');
  if (plain) {
    g.sheet((u, v) => skin((u * 2 - 1) * PI, -0.12 + 4.98 * v), 9, 7);
  } else {
    const n = fineFace ? (tall < 0.42 ? 22 : small ? 28 : 40) : tall > 0.3 ? 26 : 18, T = (u, v) => -0.12 + (hairline(F(u)) + 0.12) * row(v); // prettier-ignore
    g.sheet((u, v) => skin(F(u), T(u, v)), n, fineFace ? (tall < 0.42 ? 18 : small ? 22 : 32) : tall > 0.3 ? 20 : 13, {
      U: (u, v) => [F(u) * 1.5 * k, T(u, v) * k],
      ao: (u, v) => (abs(F(u)) < 1.3 ? hollow(sin(F(u)) * form(T(u, v))[0], T(u, v)) : 1),
    });
    ink(g, 'hair');
    const cap = (f, v, o) => { const t = hairline(f); return skin(f, t + (4.86 - t) * v, o); }; // prettier-ignore
    g.sheet((u, v) => cap((u * 2 - 1) * PI, v, 0.05), ...(g.close ? [16, 6] : [24, 9]), {
      U: (u, v) => [(u * 2 - 1) * 4.7 * k, v * 2 * k],
    });
    if (fineFace) curls(g, skin, g.close ? (tall < 0.42 ? 11 : small ? 14 : 19) : 11, g.close ? (small ? 4 : 5) : 4);
  }
  ink(g, 'hair');
  const fl = flame ?? { sukhothai: 1.75, ayutthaya: 1.5, lanna: 0.7, khmer: 0.9 }[manner] ?? 1.5; // prettier-ignore
  if (fl > 0) {
    if (manner === 'lanna')
      g.round([[0.26, 4.78], [0.3, 4.86], [0.24, 4.93], [0.3, 5.06], [0.22, 5.26], [0.1, 4.8 + fl * 0.92], [0.025, 4.86 + fl], [0, 4.9 + fl]], 14); // prettier-ignore
    else {
      g.round([[0.26, 4.78], [0.3, 4.9], [0.22, 5.03], [0.13, 5.08 + fl * 0.08], [0.18, 5.08 + fl * 0.2], [0.14, 5.05 + fl * 0.4], [0.07, 5 + fl * 0.65], [0.02, 4.86 + fl * 0.93], [0, 4.86 + fl]], 14); // prettier-ignore
      if (g.shows(0.25)) g.ring(4, (g) => g.tube([[0, 5.05, 0.13, 0.06], [0, 5.08 + fl * 0.2, 0.21, 0.055], [0, 5.05 + fl * 0.42, 0.13, 0.035], [0, 5.05 + fl * 0.58, 0.16, 0]], 5)); // prettier-ignore
    }
  }
  ink(g, 'skin');
  for (const s of [1, -1]) {
    const ear = (y, o, z, r) => [s * (form(max(y, 0.9))[0] + o), y, z, r];
    if (g.shows(0.35)) {
      g.tube([ear(1.75, 0.0, 0.25, 0.06), ear(2.2, 0.06, 0.3, 0.1), ear(2.62, 0.12, 0.05, 0.11), ear(2.5, 0.2, -0.3, 0.11), ear(1.9, 0.2, -0.36, 0.11), ear(1.2, 0.16, -0.16, 0.12), ear(0.45, 0.2, 0.0, 0.15), ear(-0.1, 0.2, 0.06, 0.12), ear(-0.2, 0.2, 0.06, 0)], 7, { smooth: 2 }); // prettier-ignore
      g.tube([ear(2.35, 0.02, 0, 0.16), ear(1.8, 0.04, -0.06, 0.2), ear(1.1, 0.06, 0, 0.1), ear(0.7, 0.1, 0.02, 0.02)], 5); // prettier-ignore
    }
    if (!eyes || !g.shows(0.13)) continue;
    // the edge of the lid, lowered to three quarters, and in its shadow a sliver of the eye: the gaze rests on the floor in front
    const m = g.close ? 14 : 8, E = Array.from({ length: m + 1 }, (_, i) => 0.27 + (0.8 * i) / m); // prettier-ignore
    g.tube(E.map((a, i) => [...at(s * a, lid(a) + 0.012, 0.008), 0.004 + 0.009 * sin((PI * i) / m)]), 5); // prettier-ignore
    ink(g, 'eye');
    for (let i = 0; i < m; i++) {
      const [a, b] = s > 0 ? [E[i], E[i + 1]] : [E[i + 1], E[i]];
      g.quad(at(s * a, lid(a) - slit(a), 0.012), at(s * b, lid(b) - slit(b), 0.012), at(s * b, lid(b), 0.01), at(s * a, lid(a), 0.01), { E: false }); // prettier-ignore
    }
    ink(g, 'skin');
  }
  if (ink.paint && g.shows(0.13)) {
    // painted lips lie on the modelled ones
    ink(g, 'lip');
    const edge = (x) => ease(0.54, 0.12, abs(x)), up = (x) => mouth(x) + (0.15 - 0.03 * bell(x, 0.08)) * edge(x), low = (x) => mouth(x) - 0.19 * edge(x) ** 1.3; // prettier-ignore
    g.sheet((u, v) => { const x = (u * 2 - 1) * 0.53; return at(x, low(x) + (up(x) - low(x)) * v, 0.006); }, 14, 9, { E: false }); // prettier-ignore
  }
  return g.pop();
}
// ---- the body: rings of [height, half width, half depth, middle in z], smooth from one to the next ----
const skinOf = (S, sq = 2.3) => {
  const C = curve(S, 5), m = C.length - 1; // prettier-ignore
  return (u, v) => {
    const p = v * m, i = min(m - 1, p | 0), f = p - i, [y, a, b, z] = C[i].map((q, k) => q + (C[i + 1][k] - q) * f), t = -u * 2 * PI + PI / 2, c = cos(t), s = sin(t), e = (abs(c) ** sq + abs(s) ** sq) ** (-1 / sq); // prettier-ignore
    return [c * e * a, y, z + s * e * b];
  };
};
// five toes of one length, as the canon has it: across x, along z, from z0
const toes = (g, z0, y, r = 0.0058) => { if (g.shows(r * 1.5)) for (let i = -2; i < 3; i++) g.tube([[i * r * 1.9, y, z0 - r * 2, r], [i * r * 1.9, y, z0 + r * 2, r], [i * r * 1.9, y, z0 + r * 3.4, r * 0.8], [i * r * 1.9, y, z0 + r * 4, r * 0.2]], 6); }; // prettier-ignore
const INK = {
  gold: { skin: ['gilt', undefined, {}], robe: ['gilt', undefined, { age: 0.3 }], hair: ['gilt', undefined, { age: 0.35 }] },
  bronze: { skin: ['bronze', 0x7a5a30, {}], robe: ['bronze', 0x6a4c28, {}], hair: ['bronze', 0x54401f, {}] },
  stone: { skin: ['sandstone', 0xa8977f, { age: 0.8 }], robe: ['sandstone', 0x9c8a73, { age: 0.8 }], hair: ['sandstone', 0x8d7c66, { age: 0.9 }] },
  white: { skin: ['wash', 0xf5f2ea, { age: 0.12 }], robe: ['wash', 0xf2eee4, { age: 0.15 }], hair: ['wash', 0xefeade, { age: 0.15 }] },
  brick: { skin: ['brick', undefined, { p: 0.8, q: 0.1, age: 0.6 }], robe: ['brick', undefined, { p: 0.7, q: 0.1, age: 0.6 }], hair: ['brick', undefined, { p: 0.7, q: 0.2, age: 0.6 }] },
}; // prettier-ignore
const inks = (skin, robe, o = {}) => {
  if (typeof skin === 'function') return skin;
  const T = INK[skin] || INK.gold;
  const dip = (g, what) => {
    if (what === 'eye')
      return g.ink('plain', { stone: 0x7d6d58, brick: 0x7d6d58, white: 0x6e5a48 }[skin] ?? 0x8a744e, { glow: 0.2 }); // in the shadow of the lid
    if (what === 'lip' && skin === 'white') return g.ink('plain', 0xb8604a, { glow: 0.5 });
    if (what === 'robe' && robe) return g.ink('cloth', robe, { glow: 0.6 });
    const [m, c, q] = T[what] || T.skin;
    return g.ink(m, c, { glow: 0.85, age: 0.12, ...q, ...o });
  };
  dip.paint = skin === 'white';
  return dip;
};
/** An image of the Buddha, h metres high to the crown of the head (the flame comes on top).
 *  pose: 'earth' (seated, the right hand touching the earth), 'meditation' (seated, both hands in the lap), 'standing' (hands: 'both' raised, 'one', the right, or 'down'), 'walking' (as at Sukhothai),
 *  'reclining' (length h, lying on its right side, head to -x). skin: gold bronze stone white brick; robe: a colour, for a cloth over the shoulder.
 *  shoulder: 0.85 to 1.25, how much wider than usual the shoulders of a seated image are */
export const buddha = (g, h, o) => g.nook((g) => image(g, h, o), 1.5 + 0.8 * min(5, h * g.scale));
const image = solid(function (
  g,
  h,
  { pose = 'earth', skin = 'gold', robe, manner = 'sukhothai', flame, base = 0, eyes, hands, shoulder, o } = {},
) {
  const ink = inks(skin, undefined, o);
  g.push();
  if (base) {
    throne(g, h * (pose === 'standing' || pose === 'walking' ? 0.34 : 1.02), h * (pose === 'standing' ? 0.34 : 0.62), h * base, {
      o,
    });
    g.move(0, h * base, 0);
  }
  g.grow(h);
  const cell = cellOf(g, h),
    whole = cell && bodyOf(g, ink, pose, cell, { robe, hands, shoulder });
  if (whole) crown(g, ink, pose, { manner, flame, eyes });
  else if (pose === 'earth' || pose === 'meditation') seated(g, ink, pose, { robe, manner, flame, eyes });
  else if (pose === 'reclining') reclining(g, ink, { manner, flame, eyes });
  else upright(g, ink, pose, { robe, manner, flame, eyes, hands });
  return g.pop();
});
// the head on a body of image.js
function crown(g, ink, pose, o) {
  if (pose === 'reclining') head(g.push().move(-0.322, 0.158, 0.004).roll(62), 0.148, { ink, ...o });
  else if (pose === 'earth' || pose === 'meditation') head(g.push().move(0, 0.722, 0.012), 0.278, { ink, ...o });
  else head(g.push().move(0, 0.872, 0.004), 0.147, { ink, ...o });
  g.pop();
}
/** a throne of lotus petals w wide, d deep, h high */
export function throne(g, w, d, h, { o, mat = 'gold' } = {}) {
  const n = g.sides(28, 10), P = Array.from({ length: n }, (_, i) => { const t = -(i / n) * 2 * PI, c = cos(t), s = sin(t), e = (abs(c) ** 3 + abs(s) ** 3) ** (-1 / 3); return [(c * e * w) / 2, (s * e * d) / 2]; }), k = min(w, d) * 0.07; // prettier-ignore
  g.ink(mat, undefined, { glow: 0.7, age: 0.15, ...o }).courses(P, [[k, 0], [k, h * 0.12], [k * 0.6, h * 0.16]], { lid: false }); // prettier-ignore
  g.ink('petal', undefined, { glow: 0.7, age: 0.15, ...o }).courses(P, [[-k * 0.6, h * 0.5], [k * 0.6, h * 0.16]].reverse(), { lid: false }).courses(P, [[-k * 0.6, h * 0.52], [k * 0.5, h * 0.9]], { lid: false }); // prettier-ignore
  g.ink(mat, undefined, { glow: 0.7, age: 0.15, ...o }).courses(P, [[k * 0.5, h * 0.9], [k * 0.62, h * 0.93], [k * 0.5, h]]); // prettier-ignore
}
const TORSO = [[0.06, 0.21, 0.15, -0.05], [0.12, 0.185, 0.14, -0.045], [0.2, 0.152, 0.112, -0.04], [0.28, 0.146, 0.104, -0.035], [0.37, 0.168, 0.114, -0.03], [0.46, 0.202, 0.124, -0.026], [0.54, 0.222, 0.122, -0.028], [0.6, 0.216, 0.104, -0.034], [0.64, 0.17, 0.082, -0.036], [0.664, 0.1, 0.068, -0.034], [0.69, 0.064, 0.06, -0.028], [0.74, 0.058, 0.057, -0.02]]; // prettier-ignore
// the robe: its edge from the left shoulder under the right arm, and the folded cloth over the left shoulder
function robeOver(g, ink, S, robe, y0, dy = 0) {
  const f = skinOf(S, 2.3);
  // turning u so that it starts at the front: u = .5 is the back
  const p = (a, y, o) => { const u = ((-a % 1) + 1) % 1, v0 = 0.02; let lo = 0, hi = 1; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; f(u, m)[1] < y ? (lo = m) : (hi = m); } const q = f(u, max(v0, lo)), r = hypot(q[0], q[2] + 0.03) || 1; return [q[0] * (1 + o / r), q[1] + dy, (q[2] + 0.03) * (1 + o / r) - 0.03]; }; // prettier-ignore
  if (robe) {
    // coloured cloth leaves the right shoulder bare: below that line it lies over the skin of the seated, above it is skin over the cloth of the standing
    const up = y0 > 0.5, line = (a) => max(up ? 0.62 : 0.34, min(up ? 0.84 : 0.6, (up ? 0.82 : 0.585) + (up ? 1.4 : 1.1) * p(a, y0, 0)[0])); // prettier-ignore
    up ? ink(g, 'skin') : g.ink('cloth', robe, { glow: 0.6 });
    g.sheet((u, v) => { const y = line(-u); return p(-u, up ? y + (0.89 - y) * v : 0.03 + (y - 0.03) * v, 0.005); }, 20, 8, { wrap: true }); // prettier-ignore
  }
  ink(g, 'robe');
  if (robe) g.ink('cloth', robe, { glow: 0.6 });
  // the band that hangs over the left shoulder down to the navel. In front a = 0, the figure's left, at +x, is a = -.25
  g.sheet((u, v) => p(-0.115 - 0.028 + (u - 0.5) * 0.075 + 0.02 * v, y0 + (0.632 - y0) * v, 0.011), 3, 9, { thick: 0.004 });
  if (!g.shows(0.02)) return;
  const L = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    L.push([...p(-0.13 + 0.36 * t, 0.625 - 0.2 * t ** 0.8, 0.004), 0.0055]);
  }
  g.tube(L, 5);
}
function seated(g, ink, pose, o) {
  const cloth = () => (ink(g, 'robe'), o.robe && g.ink('cloth', o.robe, { glow: 0.6 })),
    dressed = () => (o.robe ? cloth() : ink(g, 'skin'));
  ink(g, 'skin');
  g.sheet(skinOf(TORSO), 22, 16, { wrap: true });
  dressed();
  // the legs lie one on the other, soles up
  g.both((g) => g.tube([[0.0, 0.1, -0.05, 0.07], [0.09, 0.1, -0.045, 0.113], [0.24, 0.098, 0.05, 0.108], [0.36, 0.088, 0.14, 0.088], [0.425, 0.078, 0.2, 0.07]], 10, { smooth: 3 })); // prettier-ignore
  g.tube([[0.43, 0.072, 0.19, 0.068], [0.33, 0.052, 0.27, 0.062], [0.14, 0.046, 0.33, 0.052], [-0.05, 0.05, 0.33, 0.044], [-0.17, 0.052, 0.3, 0.04]], 9, { smooth: 3 }); // prettier-ignore
  g.tube([[-0.43, 0.08, 0.19, 0.068], [-0.34, 0.098, 0.265, 0.064], [-0.16, 0.122, 0.305, 0.056], [0.04, 0.142, 0.285, 0.046], [0.16, 0.152, 0.245, 0.04]], 9, { smooth: 3 }); // prettier-ignore
  ink(g, 'skin');
  g.tube(
    [
      [0.15, 0.152, 0.25, 0.034],
      [0.22, 0.166, 0.22, 0.04],
      [0.29, 0.172, 0.18, 0.034],
      [0.335, 0.172, 0.155, 0.016],
    ],
    7,
    { flat: 0.6, up: [0, 0, 1] },
  ); // the foot
  // cloth that falls between the knees
  cloth();
  g.sheet((u, v) => [(u - 0.5) * (0.2 + 0.14 * (1 - v)), 0.004 + 0.075 * v, 0.355 + 0.05 * (1 - v) * sin(PI * u) + 0.005 * sin(u * 20)], 8, 3); // prettier-ignore
  ink(g, 'skin');
  const arm = [[0.1, 0.598, -0.036, 0.03], [0.168, 0.598, -0.036, 0.052], [0.234, 0.572, -0.037, 0.0575], [0.281, 0.49, -0.044, 0.051], [0.3, 0.4, -0.03, 0.045]]; // prettier-ignore
  if (pose === 'earth') {
    // over the shin, the fingers down to the earth
    g.push().size(-1, 1, 1).tube([...arm, [0.32, 0.33, 0.04, 0.042], [0.342, 0.265, 0.155, 0.034], [0.345, 0.222, 0.258, 0.027], [0.345, 0.21, 0.275, 0.025]], 9, { smooth: 3 }); // prettier-ignore
    hand(aim(g.move(0.345, 0.218, 0.268), [0, -0.82, 0.57], [0, -0.57, -0.82]), 0.92, 0.1);
    g.pop();
  }
  // a hand that lies open in the lap, the right one on the left
  const lap = (dy) => {
    dy ? ink(g, 'skin') : dressed();
    g.tube([...arm, [0.262, 0.29, 0.05, 0.041], [0.16, 0.22 + dy, 0.15, 0.033], [0.075, 0.202 + dy, 0.19, 0.026]], 9, { smooth: 3 }); // prettier-ignore
    ink(g, 'skin');
    hand(aim(g.push().move(0.09, 0.204 + dy, 0.192), [-1, 0, 0.14], [0, 1, 0]), 0.95, 0.25);
    g.pop();
  };
  lap(0);
  if (pose !== 'earth') (g.push().size(-1, 1, 1), lap(0.022), g.pop());
  robeOver(g, ink, TORSO, o.robe, 0.3);
  g.at(0, 0.722, 0.012, 0, 1, (g) => head(g, 0.278, { ink, ...o }));
}
// standing: one share of h is the whole height to the crown; the head goes into it six and a half times
const STAND = [[0.0, 0.082, 0.05, 0], [0.06, 0.086, 0.054, 0], [0.2, 0.092, 0.058, 0.004], [0.34, 0.1, 0.064, 0.006], [0.45, 0.108, 0.07, 0.0], [0.505, 0.112, 0.073, -0.004], [0.56, 0.1, 0.066, -0.004], [0.62, 0.09, 0.057, 0], [0.68, 0.1, 0.063, 0.002], [0.74, 0.122, 0.069, 0.002], [0.785, 0.126, 0.062, -0.003], [0.812, 0.1, 0.05, -0.006], [0.828, 0.06, 0.042, -0.006], [0.842, 0.04, 0.037, -0.002], [0.862, 0.036, 0.036, 0.002]]; // prettier-ignore
function upright(g, ink, pose, o) {
  const walk = pose === 'walking';
  ink(g, 'robe');
  if (o.robe) g.ink('cloth', o.robe, { glow: 0.6 });
  // the robe falls straight and flares a little at its hem; the body shows through it. Walking, the hips swing to the side of the standing leg
  const S = STAND.map(([y, a, b, z]) => [y + 0.035, a, b, z]), f = skinOf(S, 2.2), sway = (y) => (walk ? 0.028 * sin(PI * min(1, y / 0.9)) * (y < 0.8 ? 1 : (0.95 - y) / 0.15) : 0); // prettier-ignore
  g.sheet((u, v) => { const p = f(u, v), y = p[1], w = y < 0.42 ? (0.42 - y) / 0.42 : 0; return [p[0] * (1 + 0.32 * w) + sway(y) + (walk ? 0.03 * w : 0), y, p[2] * (1 + 0.1 * w) + (walk ? 0.02 * w * sin(p[0] * 14) : 0)]; }, 22, 26, { wrap: true }); // prettier-ignore
  // wings of the robe at both sides
  if (g.shows(0.02)) g.both((g, s) => g.sheet((u, v) => { const y = 0.075 + 0.46 * v, w = 0.1 + 0.075 * (1 - v) ** 0.7 * (0.35 + 0.65 * u); return [w + s * sway(y), y - 0.02 * u * (1 - v), -0.006 - 0.02 * u * (1 - v)]; }, 2, 8, { thick: 0.006 })); // prettier-ignore
  ink(g, 'skin');
  const foot = (x, z, lift, t) => g.at(x, 0, z, t, 1, (g) => (g.tube([[0, 0.05 + lift * 1.6, -0.03, 0.024], [0, 0.022 + lift, -0.022, 0.027], [0, 0.016 + lift * 0.4, 0.03, 0.026], [0, 0.011, 0.075, 0.024], [0, 0.009, 0.092, 0.016], [0, 0.008, 0.1, 0.003]], 7, { smooth: 2, up: [1, 0, 0], flat: 1.25 }), toes(g, 0.093, 0.008))); // prettier-ignore
  if (walk) (foot(-0.045, 0.05, 0, 4), foot(0.06, -0.075, 0.035, 0));
  else (foot(-0.042, 0.012, 0, -6), foot(0.042, 0.012, 0, 6));
  // arms: hanging, the left one raised with the palm forward, or both raised as when calming the sea
  const raised = (s) => {
    g.push().size(s, 1, 1).tube([[0.055, 0.812, -0.004, 0.02], [0.1, 0.813, -0.004, 0.0315], [0.137, 0.793, -0.006, 0.0325], [0.16, 0.73, -0.012, 0.028], [0.168, 0.674, -0.006, 0.026], [0.166, 0.654, 0.03, 0.0235], [0.16, 0.672, 0.074, 0.0195], [0.155, 0.704, 0.099, 0.0165], [0.154, 0.722, 0.104, 0.016]], 8, { smooth: 3 }); // prettier-ignore
    hand(aim(g.move(0.154, 0.72, 0.104), [0, 1, 0.06], [0, -0.06, 1]), 0.58, 0.1);
    g.pop();
  };
  const hanging = (s) => {
    g.push().size(s, 1, 1).tube([[0.055, 0.812, -0.004, 0.02], [0.1, 0.813, -0.004, 0.0315], [0.137, 0.793, -0.006, 0.0325], [0.168, 0.71, -0.012, 0.028], [0.182, 0.62, -0.01, 0.025], [0.188, 0.54, 0.004, 0.021], [0.186, 0.47, 0.018, 0.0155]], 8, { smooth: 3 }); // prettier-ignore
    hand(aim(g.move(0.186, 0.475, 0.018), [0, -1, 0.12], [-1, 0, 0]), 0.6, 0.25);
    g.pop();
  };
  if (walk) (raised(1), hanging(-1));
  else if (o.hands === 'down') (hanging(1), hanging(-1));
  else if (o.hands === 'one') (raised(-1), hanging(1));
  else (raised(1), raised(-1));
  robeOver(g, ink, S.map(([y, a, b, z]) => [y, a, b, z]).slice(5), o.robe, 0.56);
  g.at(0, 0.872, 0.004, 0, 1, (g) => head(g, 0.147, { ink, ...o }));
}
// lying on the right side, the head on the right hand, h long from the crown to the soles; the face towards +z
function reclining(g, ink, o) {
  ink(g, 'robe');
  // sections along the body: x, middle height, half height, half depth. Smooth all the way from the shoulder to the hem
  const S = [[-0.3, 0.115, 0.03, 0.03], [-0.285, 0.125, 0.085, 0.05], [-0.25, 0.133, 0.118, 0.064], [-0.2, 0.128, 0.122, 0.068], [-0.12, 0.103, 0.1, 0.062], [-0.05, 0.09, 0.088, 0.06], [0.03, 0.1, 0.099, 0.07], [0.1, 0.1, 0.1, 0.072], [0.22, 0.085, 0.085, 0.064], [0.34, 0.07, 0.07, 0.054], [0.45, 0.062, 0.061, 0.048], [0.47, 0.062, 0.05, 0.04]], C = curve(S, 5), m = C.length - 1; // prettier-ignore
  g.sheet((u, v) => { const p = v * m, i = min(m - 1, p | 0), q = p - i, [x, y, a, b] = C[i].map((c, k) => c + (C[i + 1][k] - c) * q), t = u * 2 * PI, c = cos(t), s = sin(t), e = (abs(c) ** 2.4 + abs(s) ** 2.4) ** (-1 / 2.4); return [x, y + s * e * a, -c * e * b]; }, 20, 40, { wrap: true }); // prettier-ignore
  ink(g, 'skin');
  // the feet, one on the other, soles upright
  for (const y of [0.034, 0.092]) {
    g.push().move(0.482, y, 0).roll(90);
    g.tube([[0, 0.006, -0.05, 0.008], [0, 0.004, -0.044, 0.02], [0, 0, -0.03, 0.0265], [0, -0.004, 0.01, 0.026], [0, -0.01, 0.05, 0.027], [0, -0.014, 0.066, 0.022], [0, -0.016, 0.072, 0.006]], 8, { smooth: 2, up: [1, 0, 0] }); // prettier-ignore
    toes(g, 0.072, -0.016);
    g.pop();
  }
  // the left arm lies along the side
  g.tube([[-0.262, 0.16, 0.004, 0.02], [-0.262, 0.212, 0.008, 0.034], [-0.215, 0.24, 0.02, 0.0315], [-0.12, 0.213, 0.034, 0.025], [-0.02, 0.19, 0.04, 0.021], [0.06, 0.197, 0.036, 0.0155]], 9, { smooth: 3 }); // prettier-ignore
  hand(aim(g.push().move(0.055, 0.199, 0.036), [1, -0.04, 0], [0, -1, 0]), 0.62, 0.15);
  g.pop();
  // the right arm rests on its elbow, and the head on its palm
  g.tube([[-0.24, 0.06, 0.01, 0.02], [-0.27, 0.042, 0.03, 0.031], [-0.305, 0.028, 0.048, 0.028], [-0.345, 0.025, 0.05, 0.0255], [-0.368, 0.045, 0.038, 0.022], [-0.376, 0.085, 0.02, 0.018], [-0.376, 0.112, 0.01, 0.0165]], 9, { smooth: 3 }); // prettier-ignore
  hand(aim(g.push().move(-0.376, 0.11, 0.01), [-0.883, 0.469, 0], [0.469, 0.883, 0]), 0.62, 0.05, -1);
  g.pop();
  g.tube(
    [
      [-0.27, 0.125, 0, 0.044],
      [-0.305, 0.15, 0.002, 0.036],
      [-0.33, 0.165, 0.002, 0.036],
    ],
    9,
    { smooth: 2 },
  ); // the neck
  g.push().move(-0.322, 0.158, 0.004).roll(62).turn(0);
  head(g, 0.148, { ink, ...o });
  g.pop();
}
// ---- those who keep the gates ----
/** A naga along points [[x, y, z], ...] from the tail to the neck, whose neck then rises h and carries one, three, five or seven heads that look along the last stretch.
 *  r: radius of the body. skin: 'scales' (glazed), 'mosaic', 'gold', 'wash' or a colour of the scales */
export const naga = solid(function (
  g,
  line,
  r,
  h,
  { heads = 5, skin = 'scales', colour = 0x2f8a54, belly = 0xe0b84a, trim = 'gold', wave = 0, o = {} } = {},
) {
  const c = { glow: 0.6, age: 0.25, ...o }, body = (g) => (skin === 'gold' ? g.ink('gold', undefined, c) : g.ink(skin, skin === 'wash' ? undefined : colour, c)), gilt = (g) => g.ink(trim, trim === 'gold' ? undefined : belly, c); // prettier-ignore
  const face = (g) => (skin === 'scales' || skin === 'mosaic' ? g.ink('glaze', colour, c) : body(g)); // scales would run over a head like stripes
  let L = line;
  if (wave) {
    // the body rises and falls in humps
    const Q = curve(line, 8);
    let s = 0;
    L = Q.map(
      (p, i) => (
        (s += i ? hypot(p[0] - Q[i - 1][0], p[1] - Q[i - 1][1], p[2] - Q[i - 1][2]) : 0),
        [p[0], p[1] + abs(sin((s * PI) / (r * 7))) * wave, p[2]]
      ),
    );
  }
  const n = L.length, e = L[n - 1], b = L[n - 2], d = [e[0] - b[0], 0, e[2] - b[2]], l = hypot(d[0], d[2]) || 1, f = [d[0] / l, d[2] / l]; // prettier-ignore
  body(g);
  g.tube(L.map((p, i) => [p[0], p[1], p[2], r * min(1, 0.12 + (i / (n - 1)) * 5)]), 9, { smooth: L.length > 12 ? 1 : 3, up: [0, 1, 0] }); // prettier-ignore
  // crest along the back
  if (g.shows(r * 0.5)) {
    gilt(g);
    const Q = curve(L, 3),
      gap = r * (g.close ? 1.3 : 1.9); // near by a closed row, one flame behind the other
    let s = 0;
    for (let i = 1; i < Q.length; i++) {
      // evenly along the body, wherever its points lie
      const a = Q[i - 1], z = Q[i], k = hypot(z[0] - a[0], z[1] - a[1], z[2] - a[2]), first = gap - s; // prettier-ignore
      s = (s + k) % gap;
      if (k < 1e-6) continue;
      const u = [(z[0] - a[0]) / k, (z[1] - a[1]) / k, (z[2] - a[2]) / k], R = r * min(1, 0.12 + (i / Q.length) * 5) * 0.95, flat = max(0.05, hypot(u[0], u[2])), N = [(-u[0] * u[1]) / flat, flat, (-u[2] * u[1]) / flat]; // prettier-ignore
      for (let t = first; t <= k; t += gap) {
        const q = a.map((v, m) => v + ((z[m] - v) * t) / k);
        // k along the back, j square to it, w across, in thicknesses of the body
        const at = (k, j, w = 0) => [q[0] + (u[0] * k + N[0] * j + (u[2] / flat) * w) * R, q[1] + (u[1] * k + N[1] * j) * R, q[2] + (u[2] * k + N[2] * j - (u[0] / flat) * w) * R], A = at(-0.9, 1), B = at(0.9, 1), C = at(-1.5, 1.95); // prettier-ignore
        if (g.close) {
          // a flame that bends back at its tip
          g.tube([[...at(0.45, 0.72), R * 0.5], [...at(0.05, 1.12), R * 0.4], [...at(-0.75, 1.5), R * 0.25], [...at(-1.35, 1.72), R * 0.11], [...at(-1.75, 2.12), 0]], 4, { flat: 0.34, up: [u[2] / flat, 0, -u[0] / flat] }); // prettier-ignore
        } else {
          const S = at(0, 1, 0.22),
            T = at(0, 1, -0.22);
          for (const [a, b] of [[A, S], [S, B], [B, T], [T, A]]) g.tri(a, b, C, { E: false }); // prettier-ignore
        }
      }
    }
  }
  // the neck: up and forward, and the heads in a fan
  g.push()
    .move(e[0], e[1], e[2])
    .turn((Math.atan2(f[0], f[1]) * 180) / PI);
  body(g);
  const neck = [[0, 0, -r * 0.6, r], [0, r * 0.1, r * 1.2, r * 1.08], [0, h * 0.22, r * 2.3, r * 1.12], [0, h * 0.45, r * 2.1, r * 1.15], [0, h * 0.62, r * 1.7, r * 1.1]]; // prettier-ignore
  g.tube(neck, 10, { smooth: 3 });
  gilt(g);
  if (g.shows(r * 0.4)) scutes(g, curve(neck, 8), r);
  const m = heads >> 1;
  for (let i = -m; i <= m; i++) {
    const k = 1 - abs(i) * (0.62 / (m + 1)), a = -i * (heads > 5 ? 15 : 21); // prettier-ignore
    g.push()
      .move(i * r * 0.5, h * 0.54, r * 1.7 - abs(i) * r * 0.12)
      .roll(a);
    nagaHead(g, r * 0.62 * (heads === 1 ? 1.5 : 1), h * 0.46 * k, body, face, gilt);
    g.pop();
  }
  return g.pop();
});
// the plates of the belly, up the front of a neck along C = [[x, y, z, radius], ...]: each bent round it, its lower edge lying on the next one
function scutes(g, C, r) {
  const S = [0];
  for (let i = 1; i < C.length; i++) S.push(S[i - 1] + hypot(C[i][1] - C[i - 1][1], C[i][2] - C[i - 1][2]));
  const all = S[S.length - 1], from = all * 0.24, n = max(5, round((all - from) / (r * (g.close ? 0.42 : 0.6)))), each = (all - from) / n; // prettier-ignore
  const on = (s, a, up) => {
    let i = 0;
    while (i < C.length - 2 && s > S[i + 1]) i++;
    const t = min(1, (s - S[i]) / (S[i + 1] - S[i] || 1)), [y, z, q] = [1, 2, 3].map((k) => C[i][k] + (C[i + 1][k] - C[i][k]) * t), e = C[max(0, i - 1)], f = C[min(C.length - 1, i + 2)], u = f[1] - e[1], v = f[2] - e[2], l = hypot(u, v) || 1, R = q + up; // prettier-ignore
    return [sin(a) * R, y - (v / l) * cos(a) * R, z + (u / l) * cos(a) * R];
  };
  for (let i = 0; i < n; i++) {
    const s0 = from + i * each, wide = 0.78 - 0.16 * (i / n); // prettier-ignore
    g.sheet((u, v) => { const a = (u * 2 - 1) * wide; return on(min(all, s0 + each * (1.18 * v - 0.12 * cos((u * 2 - 1) * 1.5))), a, r * (0.11 * (1 - v) + 0.02) * (0.35 + 0.65 * cos((u * 2 - 1) * 1.45))); }, 6, 2, { E: false, ao: (u, v) => 1 - 0.45 * v }); // prettier-ignore
  }
}
// a tongue of flame, thin from side to side: points [x, y, z, half width] in units of r
const lick = (g, r, P, n = 4, flat = 0.42) => g.tube(P.map((p) => p.map((q) => q * r)), n, { smooth: 1, flat, up: [1, 0, 0] }); // prettier-ignore
/** r: half as thick as the head is; h: from its root to the tip of a crest, or nearly. face: the ink of its smooth skin */
function nagaHead(g, r, h, body, face, gilt) {
  const Y = h * 0.66, tube = (P, n, o) => g.tube(P.map((p) => p.map((q) => q * r)), n, o); // prettier-ignore
  body(g);
  g.tube([[0, 0, 0, r * 1.15], [0, Y * 0.45, r * 0.05, r * 0.95], [0, Y - r * 0.9, r * 0.2, r * 0.86], [0, Y - r * 0.3, r * 0.6, r * 0.7]], g.close ? 6 : 8, { smooth: g.close ? 1.3 : 2 }); // prettier-ignore
  g.push().move(0, Y, 0);
  // skull and upper jaw, the snout a little raised
  face(g);
  tube([[0, -0.9, -0.45, 0.3], [0, -0.35, 0, 0.85], [0, 0.1, 0.6, 0.92], [0, 0.15, 1.2, 0.76], [0, 0, 1.9, 0.54], [0, 0.05, 2.5, 0.4], [0, 0.22, 2.9, 0.28], [0, 0.42, 3.1, 0]], g.close ? 7 : 9, { smooth: g.close ? 1.3 : 2, up: [1, 0, 0], flat: 0.92 }); // prettier-ignore
  if (!g.shows(r * 0.5)) {
    gilt(g);
    lick(g, r, [[0, 0.5, 0.4, 0.3], [0, 1.6, 0.2, 0.42], [0, 3.9, -0.1, 0]], 4); // prettier-ignore
    return void g.pop();
  }
  tube([[0, -0.85, 0.4, 0.6], [0, -1.15, 1.2, 0.42], [0, -1.3, 1.9, 0.28], [0, -1.2, 2.3, 0.17], [0, -1.05, 2.5, 0]], g.close ? 5 : 7, { smooth: g.close ? 1 : 2 }); // prettier-ignore
  g.ink('plain', 0x8a2018, { glow: 0.4 });
  tube(
    [
      [0, -0.6, 0.8, 0.42],
      [0, -0.74, 1.5, 0.3],
      [0, -0.86, 2.15, 0],
    ],
    4,
  );
  // the crest: tongues of flame one behind the other, swept up and back
  gilt(g);
  lick(g, r, [[0, 0.5, 0.5, 0.22], [0, 1.5, 0.35, 0.44], [0, 2.7, -0.15, 0.27], [0, 3.9, -0.05, 0]]); // prettier-ignore
  lick(g, r, [[0, 0.2, -0.2, 0.25], [0, 1.1, -0.75, 0.38], [0, 2.1, -1.05, 0.2], [0, 2.9, -0.9, 0]]); // prettier-ignore
  lick(g, r, [[0, 0.65, 1.25, 0.12], [0, 1.3, 1.1, 0.27], [0, 2.1, 0.75, 0]]); // prettier-ignore
  lick(g, r, [[0, -0.8, -0.6, 0.2], [0, -0.1, -1.25, 0.3], [0, 0.9, -1.45, 0]]); // prettier-ignore
  if (g.shows(r * 0.3))
    lick(
      g,
      r,
      [
        [0, 0.35, 2.45, 0.06],
        [0, 0.6, 2.9, 0.2],
        [0, 1.05, 3.0, 0.14],
        [0, 1.3, 2.7, 0],
      ],
      4,
      0.7,
    ); // the curl on the nose // prettier-ignore
  g.both((g) => {
    // brows that run out in a flame, fins behind the jaw
    tube([[0.25, 0.72, 1.8, 0], [0.5, 0.74, 1.35, 0.16], [0.68, 0.88, 0.8, 0.2], [0.78, 1.25, 0.2, 0.12], [0.72, 1.7, -0.15, 0]], 4, { smooth: 1 }); // prettier-ignore
    lick(g, r, [[0.62, -0.7, 0.6, 0.08], [0.9, -0.35, -0.1, 0.28], [1.15, 0.5, -0.5, 0]]); // prettier-ignore
    if (!g.shows(r * 0.2)) return;
    tube(
      [
        [0.72, -0.35, 0.7, 0.02],
        [0.62, -0.32, 1.2, 0.08],
        [0.46, -0.34, 1.9, 0.085],
        [0.33, -0.2, 2.5, 0.075],
        [0.16, 0.08, 2.95, 0.03],
      ],
      3,
    ); // the lip // prettier-ignore
    g.ink('plain', 0xf4efe0);
    tube([[0.36, -0.3, 2.25, 0.11], [0.36, -0.92, 2.34, 0]], 2); // prettier-ignore
    tube([[0.24, -1.05, 1.95, 0.09], [0.27, -0.5, 2.05, 0]], 2); // prettier-ignore
    // an almond in a gilt rim, looking out from under the brow
    const lid = g.close ? 7 : 5, E = Array.from({ length: lid }, (_, i) => { const a = (i / lid) * 2 * PI, u = cos(a); return [0.66 - 0.05 * u, 0.4 + sin(a) * 0.13 * (1 - 0.35 * u * u), 1.32 + 0.24 * u, 0.045]; }); // prettier-ignore
    g.ink('plain', 0xe6d3a0).ball(r * 0.56, r * 0.4, r * 1.32, r * 0.13, r * 0.14, r * 0.23, 5);
    g.ink('glaze', 0x100c0a).ball(r * 0.645, r * 0.41, r * 1.35, r * 0.07, r * 0.115, r * 0.105, 5);
    gilt(g);
    tube(E, 2, { closed: true, caps: false });
    tube([E[E.length - 1], E[0]], 2, { caps: false });
  });
  g.pop();
}
// four round toes with claws
function paw(g, x, z) {
  g.ball(x, 0.035, z, 0.056, 0.042, 0.062, 9);
  if (g.shows(0.03))
    for (let i = 0; i < 4; i++) g.ball(x - 0.039 + i * 0.026, 0.024, z + 0.052 - abs(i - 1.5) * 0.008, 0.0165, 0.026, 0.028, 7);
}
/** A singha, the lion before the temples of the north: seated on its haunches, mouth open, chest out. h: height */
export const singha = (g, h, o) => g.nook((g) => lion(g, h, o), 1.5 + 0.8 * min(5, h * g.scale));
const lion = solid(function (g, h, { skin = 'wash', colour, trim = 'gold', o = {} } = {}) {
  const c = { glow: 0.7, age: 0.35, ...o }, body = () => g.ink(skin, colour, c), gilt = () => g.ink(trim, trim === 'gold' ? undefined : colour, c); // prettier-ignore
  g.push().grow(h);
  body();
  g.tube([[0, 0.16, -0.24, 0.13], [0, 0.26, -0.16, 0.165], [0, 0.4, -0.02, 0.165], [0, 0.54, 0.08, 0.17], [0, 0.66, 0.1, 0.14], [0, 0.76, 0.12, 0.12]], 12, { smooth: 3 }); // prettier-ignore
  g.both((g) => {
    // haunch and hind foot, straight foreleg
    g.ball(0.13, 0.16, -0.16, 0.09, 0.16, 0.17, 10).tube([[0.15, 0.06, -0.12, 0.06], [0.16, 0.038, 0.0, 0.045], [0.16, 0.035, 0.04, 0.04]], 7); // prettier-ignore
    g.tube([[0.06, 0.56, 0.08, 0.05], [0.1, 0.49, 0.12, 0.085], [0.125, 0.33, 0.17, 0.062], [0.125, 0.14, 0.175, 0.05], [0.125, 0.04, 0.18, 0.052]], 8, { smooth: 2 }); // prettier-ignore
    for (const [x, z] of [[0.125, 0.2], [0.16, 0.05]]) paw(g, x, z); // prettier-ignore
  });
  // the head: a broad muzzle, jaws apart
  g.ball(0, 0.82, 0.12, 0.13, 0.13, 0.13, 12);
  g.tube([[0, 0.84, 0.18, 0.1], [0, 0.842, 0.28, 0.088], [0, 0.855, 0.325, 0.074], [0, 0.862, 0.35, 0.045], [0, 0.864, 0.358, 0]], 9, { flat: 0.7, smooth: 2 }).tube([[0, 0.75, 0.16, 0.08], [0, 0.72, 0.25, 0.064], [0, 0.722, 0.295, 0.05], [0, 0.728, 0.315, 0.028], [0, 0.73, 0.32, 0]], 8, { flat: 0.6, smooth: 2 }); // prettier-ignore
  if (g.shows(0.05)) {
    g.ink('plain', 0x8a2018, { glow: 0.4 }).ball(0, 0.775, 0.22, 0.06, 0.035, 0.08, 8);
    gilt();
    // mane of flames, brows, tail along the back, bells round the neck
    for (const [n, R, y, z, s] of [
      [9, 0.135, 0.8, 0.06, 0.13],
      [11, 0.165, 0.68, 0.05, 0.12],
      [11, 0.175, 0.56, 0.02, 0.1],
    ])
      // prettier-ignore
      for (let i = 0; i < n; i++) {
        const a = ((i / (n - 1)) * 1.5 + 0.75 - 0.0) * PI + PI / 2 - PI * 0.5, x = cos(a) * R, q = sin(a) * R; // prettier-ignore
        // each flame flat against the neck, broad in the middle, its tip curling outwards; every other one is longer
        const e = s * (i % 2 ? 1.12 : 0.92), F = [[0.86, -0.035, 0.012], [0.98, 0, 0.042], [1.09, 0.42, 0.046], [1.1, 0.78, 0.022], [1.24, 1.02, 0]].map(([k, v, w]) => [x * k, y + (v < 0 ? v : v * e), z + q * k, w]); // prettier-ignore
        g.tube(F, 4, { smooth: g.close ? 1 : 0, flat: 0.5, up: [-sin(a), 0, cos(a)] });
      }
    g.tube([[0, 0.12, -0.34, 0.03], [0, 0.3, -0.36, 0.035], [0, 0.5, -0.24, 0.04], [0, 0.66, -0.2, 0.05], [0, 0.8, -0.24, 0]], 6, { smooth: 2 }); // prettier-ignore
    g.both((g) => g.tube([[0.004, 0.905, 0.31, 0], [0.028, 0.912, 0.262, 0.017], [0.09, 0.93, 0.2, 0.026], [0.14, 0.95, 0.1, 0]], 5).ball(0.075, 0.875, 0.215, 0.026).tube([[0.11, 0.9, 0.06, 0.04], [0.15, 0.98, 0.04, 0.0]], 5)); // prettier-ignore
    // the nose curls up between two whisker locks
    g.tube([[0, 0.93, 0.27, 0.014], [0, 0.922, 0.335, 0.03], [0, 0.905, 0.366, 0.024], [0, 0.888, 0.366, 0]], 6, { smooth: 2 }).both((g) => g.ball(0.026, 0.9, 0.352, 0.019).tube([[0.045, 0.875, 0.345, 0.012], [0.085, 0.87, 0.31, 0.014], [0.115, 0.9, 0.26, 0.01], [0.125, 0.93, 0.25, 0]], 4, { smooth: 2 })); // prettier-ignore
    if (g.shows(0.03))
      for (let i = -3; i <= 3; i++) g.ball(sin(i * 0.3) * 0.17, 0.5 - cos(i * 0.3) * 0.02, 0.09 + cos(i * 0.3) * 0.17, 0.022);
    g.ink('plain', 0xf4efe0).both((g) => g.tube([[0.05, 0.8, 0.31, 0.016], [0.05, 0.765, 0.32, 0]], 4).tube([[0.045, 0.745, 0.28, 0.014], [0.045, 0.78, 0.29, 0]], 4)); // prettier-ignore
    g.ink('glaze', 0x101010).both((g) => g.ball(0.078, 0.877, 0.237, 0.013));
  }
  return g.pop();
});
/** An elephant, h high at the shoulder. half: only the front half that comes out of a wall at z = 0, as round the bases of old chedis. skin: 'wash', 'brick', 'stucco', 'bronze' ... */
export const elephant = solid(function (
  g,
  h,
  { skin = 'wash', colour, half = false, trunk = 'down', o = {}, saddle = false } = {},
) {
  g.push()
    .grow(h)
    .ink(skin, colour, { glow: 0.7, age: 0.5, ...(skin === 'brick' && { p: 0.75, q: 0.1 }), ...o });
  const z0 = half ? 0 : 0.55;
  g.push().move(0, 0, half ? 0.12 : 0);
  if (half) g.tube([[0, 0.68, -0.2, 0.3], [0, 0.69, 0.1, 0.3], [0, 0.7, 0.26, 0.26]], 12, { smooth: 2 }); // prettier-ignore
  else g.tube([[0, 0.66, -0.62, 0.12], [0, 0.68, -0.55, 0.24], [0, 0.69, -0.3, 0.31], [0, 0.67, 0, 0.325], [0, 0.7, 0.2, 0.3], [0, 0.74, 0.34, 0.24]], 12, { smooth: 2 }); // prettier-ignore
  g.both((g) => {
    g.tube([[0.08, 0.74, 0.18, 0.1], [0.15, 0.6, 0.2, 0.145], [0.17, 0.35, 0.22, 0.105], [0.17, 0.08, 0.22, 0.1], [0.17, 0, 0.23, 0.12]], 9, { smooth: 2 }); // prettier-ignore
    if (!half) g.tube([[0.08, 0.76, -0.36, 0.11], [0.15, 0.6, -0.41, 0.165], [0.17, 0.36, -0.45, 0.115], [0.17, 0.1, -0.47, 0.1], [0.17, 0, -0.46, 0.12]], 9, { smooth: 2 }); // prettier-ignore
  });
  // head with its two domes, ears, trunk, tusks
  g.tube([[0, 0.8, 0.3, 0.22], [0, 0.86, 0.45, 0.215], [0, 0.8, 0.6, 0.17], [0, 0.66, 0.68, 0.11]], 11, { smooth: 2 }); // prettier-ignore
  g.both((g) => g.ball(0.085, 1.0, 0.44, 0.1, 0.09, 0.12, 9));
  const T = trunk === 'up' ? [[0, 0.72, 0.66, 0.11], [0, 0.5, 0.78, 0.085], [0, 0.42, 0.94, 0.07], [0, 0.56, 1.08, 0.055], [0, 0.8, 1.1, 0.045], [0, 0.94, 1.02, 0.035]] : [[0, 0.74, 0.65, 0.115], [0, 0.55, 0.73, 0.09], [0, 0.36, 0.75, 0.075], [0, 0.18, 0.74, 0.06], [0, 0.07, 0.78, 0.05], [0, 0.07, 0.86, 0.042]]; // prettier-ignore
  g.tube(T, 9, { smooth: 3 });
  if (g.shows(0.12)) {
    g.both((g) => g.sheet((u, v) => { const a = -0.9 + v * 2.3, r = 0.27 * u * (0.8 + 0.35 * sin(v * PI)); return [0.2 + r * 0.42 + 0.02, 0.82 + sin(a) * r - 0.03 * u, 0.42 - cos(a) * r * 0.9]; }, 4, 7, { thick: 0.014 })); // prettier-ignore
    g.both((g) => g.ink('plain', 0xefe6d0, { glow: 0.6 }).tube([[0.1, 0.66, 0.62, 0.032], [0.12, 0.56, 0.78, 0.028], [0.11, 0.58, 0.93, 0]], 6, { smooth: 2 })); // prettier-ignore
    if (g.shows(0.04)) g.ink('glaze', 0x1a1410).both((g) => g.ball(0.165, 0.86, 0.56, 0.018));
    if (saddle && !half) g.ink('cloth', 0xa01c1c, { glow: 0.6 }).sheet((u, v) => { const a = (u - 0.5) * 3.0; return [sin(a) * 0.35, 0.69 + cos(a) * 0.345, 0.12 - 0.42 * v]; }, 10, 3); // prettier-ignore
  }
  void z0;
  g.pop();
  return g.pop();
});
/** A yaksha, the giant that guards a gate, both hands on the club before it. h: height without the crown's spire. colour: its skin and its coat of mosaic */
export const yaksha = solid(function (g, h, { colour = 0x1f7a4e, coat = 0x8a2a5a, crown = 'gold', o = {} } = {}) {
  const c = { glow: 0.8, age: 0.15, ...o }, skin = () => g.ink('glaze', colour, c), cloth = (q = coat) => g.ink('china', q, c), gilt = () => g.ink(crown, undefined, c); // prettier-ignore
  g.push().grow(h);
  // legs apart, knees out, in greaves of mosaic
  g.both((g) => {
    cloth(colour);
    g.tube([[0.05, 0.47, 0, 0.05], [0.09, 0.41, 0, 0.092], [0.16, 0.29, 0.06, 0.085], [0.155, 0.17, 0.02, 0.062], [0.14, 0.05, 0, 0.046]], 9, { smooth: 2 }); // prettier-ignore
    gilt();
    g.tube(
      [
        [0.14, 0.05, -0.02, 0.055],
        [0.14, 0.03, 0.07, 0.045],
        [0.14, 0.07, 0.15, 0.02],
        [0.14, 0.11, 0.15, 0],
      ],
      7,
    ); // the shoe with its tip turned up
    if (g.shows(0.03)) g.round([[0.066, 0], [0.074, 0.01], [0.066, 0.02]].map(([r, y]) => [r, y + 0.13]), 10); // prettier-ignore
  });
  // the skirt of the coat, belt, chest, collar
  cloth();
  g.sheet(skinOf([[0.3, 0.19, 0.12, 0], [0.36, 0.17, 0.12, 0], [0.45, 0.125, 0.1, 0], [0.5, 0.12, 0.095, 0], [0.58, 0.15, 0.11, 0], [0.66, 0.17, 0.11, 0], [0.71, 0.14, 0.085, 0], [0.735, 0.06, 0.06, 0], [0.76, 0.055, 0.055, 0.01]], 2.3), 18, 14, { wrap: true }); // prettier-ignore
  gilt();
  if (g.shows(0.03)) {
    for (const [y, a, b, t] of [[0.475, 0.128, 0.104, 0.02], [0.31, 0.196, 0.126, 0.018], [0.695, 0.15, 0.098, 0.03]]) g.at(0, y, 0, 0, [1, 1, b / a], (g) => g.round([[a, -t], [a + 0.008, 0], [a, t]], 18)); // prettier-ignore
    g.plate(
      [
        [-0.05, 0.47],
        [0.05, 0.47],
        [0.075, 0.34],
        [0.05, 0.2],
        [0, 0.16],
        [-0.05, 0.2],
        [-0.075, 0.34],
      ],
      0.128,
      0.02,
    ); // the panel that hangs in front
  }
  // bands of gold: round the limbs, and crossed over the chest
  const band = (g, [x, y, z], to, r, t = 0.012) => {
    aim(g.push().move(x, y, z), to, [0, 0, 1]);
    g.round([[r, -t], [r + t * 0.55, -t * 0.5], [r + t * 0.3, 0], [r + t * 0.55, t * 0.5], [r, t]], 12); // prettier-ignore
    g.pop();
  };
  if (g.shows(0.02)) {
    g.both((g) => {
      band(g, [0.158, 0.205, 0.032], [0.1, 1, 0.4], 0.073);
      band(g, [0.146, 0.09, 0.006], [0.1, 1, 0.2], 0.056);
      band(g, [0.236, 0.585, 0.026], [-0.3, 1, -0.45], 0.05);
      band(g, [0.092, 0.488, 0.185], [1, 0.12, -0.42], 0.0345);
      g.tube([[-0.13, 0.69, 0.075, 0.008], [-0.07, 0.64, 0.113, 0.0085], [0.02, 0.55, 0.106, 0.0085], [0.1, 0.49, 0.07, 0.008]], 5, { smooth: 2 }); // prettier-ignore
      // flaps of the coat at the hips
      g.tube([[0.12, 0.46, 0.02, 0.03], [0.2, 0.41, 0.0, 0.03], [0.25, 0.42, -0.02, 0.016], [0.275, 0.46, -0.03, 0]], 6, { smooth: 2, flat: 0.4 }); // prettier-ignore
    });
    g.ball(0, 0.59, 0.108, 0.026, 0.03, 0.016, 10);
    // rows of scales on the panel in front
    for (let i = 0; i < 4; i++) g.at(0, 0.42 - i * 0.055, 0.139, 0, 1, (g) => g.ball(0, 0, 0, 0.03, 0.02, 0.008, 8));
  }
  // arms, hands on the club
  g.both((g) => {
    cloth();
    g.tube([[0.07, 0.68, 0, 0.03], [0.14, 0.69, 0, 0.052], [0.215, 0.64, 0, 0.052], [0.245, 0.55, 0.05, 0.043]], 8, { smooth: 2 }); // prettier-ignore
    g.tube([[0.245, 0.55, 0.05, 0.043], [0.16, 0.5, 0.15, 0.036], [0.05, 0.485, 0.2, 0.03]], 8, { smooth: 2 }); // prettier-ignore
    gilt();
    g.tube(
      [
        [0.17, 0.735, -0.02, 0.05],
        [0.215, 0.76, -0.02, 0.03],
        [0.24, 0.81, -0.02, 0],
      ],
      5,
    ); // points of the shoulders
    skin();
    g.ball(0.035, 0.485, 0.205, 0.035, 0.04, 0.035, 7);
  });
  gilt();
  g.round([[0.03, 0], [0.042, 0.02], [0.034, 0.06], [0.026, 0.3], [0.024, 0.5], [0.036, 0.52], [0.03, 0.55], [0, 0.57]].map(([r, y]) => [r, y]), 8, {}) && 0; // prettier-ignore
  // head: round eyes, a wide mouth with fangs, the tall crown
  g.push().move(0, 0.75, 0.01);
  skin();
  g.ball(0, 0.075, 0.01, 0.083, 0.09, 0.085, 12);
  if (g.shows(0.04)) {
    g.ink('plain', 0xf4efe2, { glow: 0.6 }).both((g) => g.ball(0.033, 0.095, 0.082, 0.018, 0.017, 0.012, 8));
    g.ink('plain', 0x1a1210).both((g) => g.ball(0.033, 0.094, 0.093, 0.008));
    g.ink('plain', 0xa02018, { glow: 0.5 }).tube([[-0.045, 0.04, 0.072, 0], [-0.02, 0.03, 0.09, 0.011], [0.02, 0.03, 0.09, 0.011], [0.045, 0.04, 0.072, 0]], 5); // prettier-ignore
    g.ink('plain', 0xf4efe2).both((g) => g.tube([[0.036, 0.035, 0.084, 0.006], [0.042, 0.064, 0.088, 0]], 4)); // prettier-ignore
    skin();
    g.ball(0, 0.065, 0.095, 0.017, 0.014, 0.014, 7).both((g) => g.tube([[0.012, 0.118, 0.09, 0.006], [0.04, 0.126, 0.086, 0.009], [0.07, 0.115, 0.06, 0]], 5)); // prettier-ignore
  }
  gilt();
  g.round([[0.09, 0.118], [0.098, 0.13], [0.092, 0.146], [0.08, 0.15], [0.082, 0.172], [0.064, 0.178], [0.066, 0.2], [0.046, 0.21], [0.048, 0.23], [0.03, 0.245], [0.022, 0.29], [0.01, 0.35], [0, 0.42]], 12); // prettier-ignore
  if (g.shows(0.05))
    g.both((g) =>
      g.tube(
        [
          [0.085, 0.07, 0.0, 0.015],
          [0.105, 0.13, -0.01, 0.018],
          [0.1, 0.2, -0.02, 0],
        ],
        5,
      ),
    ); // flames at the ears
  g.pop();
  return g.pop();
});
