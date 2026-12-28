// The houses of the old market street: what the merchants of the teak time built, Burmese, Chinese and northern carpenters side by side. Seven kinds, made up
// from what such houses have in common; no single house is copied. The front stands at z = 0 and looks to +z, w wide, d deep, the ground at y = 0.
import { COPY } from '../kit/mats.js';
import { dice } from '../kit/ruins.js';
import { planks } from '../kit/reliefs.js';
import { barge, fan, lace, rail, spandrel } from './fret.js';
const { max, min, round, floor, sin, cos, PI } = Math;
const F = 0.32, // the floor over the street
  H0 = 3.55, // the ground floor
  H1 = 3.05;
const arc = (x, y, a, rise, n) => Array.from({ length: n + 1 }, (_, i) => [x - a * cos((i / n) * PI), y + rise * sin((i / n) * PI)]); // prettier-ignore

/** boards one over the other, w wide from x0, y0 to y1, on the plane z */
function clap(g, ink, x0, x1, y0, y1, z, r) {
  ink('teak', { age: 0.4 });
  const by = g.close ? 0.19 : 0.38;
  for (let y = y0; y < y1 - 0.03; y += by) {
    const t = min(y1, y + by), i = floor(r() * 10), v = (2 - planks(i) + (r() < 0.5 ? 0.5 : 0)) * 3.2, l = min(1.5, (x1 - x0) * 0.6); // prettier-ignore
    g.quad([x0, y, z + 0.022], [x1, y, z + 0.022], [x1, t, z + 0.004], [x0, t, z + 0.004], { U: [[(i + 0.04) * 0.16, v], [(i + 0.04) * 0.16, v + l], [(i + 0.96) * 0.16, v + l], [(i + 0.96) * 0.16, v]] }); // prettier-ignore
  }
}
/** a pair of leaves with slats, hinged at both sides of an opening w x h, its foot at y = 0; ajar in degrees; near: do people ever come close to it */
function leaves(g, ink, w, h, ajar, slats = true, near = true) {
  for (const s of [-1, 1])
    g.at((s * w) / 2, 0, 0.03, s * ajar, 1, (g) => {
      const c = (-s * w) / 4, l = w / 2 - 0.012; // prettier-ignore
      ink();
      g.box(c, 0, 0, l, h, 0.035);
      if (!g.close || !near) return;
      const n = slats ? max(4, round(h / 0.15)) : 3;
      // shut, only the outside is seen; thrown open against the wall, only the inside
      for (const q of ajar < 10 ? [1] : ajar >= 140 ? [-1] : [-1, 1]) for (let i = 0; i < n; i++) g.box(c, 0.05 + (i * (h - 0.1)) / n, q * 0.024, l - 0.12, slats ? 0.05 : (h - 0.34) / n, 0.02, { no: (q > 0 ? 'z' : 'Z') + (slats ? 'xX' : '') }); // prettier-ignore
    });
}
/** the dark behind a window, and a lamp in some */
function behind(g, w, h, lit, z = -0.16) {
  g.ink('plain', lit ? 0x74583a : 0x2a221c, { glow: lit ? 0.5 : 0 }).quad(
    [-w / 2, 0, z],
    [w / 2, 0, z],
    [w / 2, h, z],
    [-w / 2, h, z],
  );
  if (lit && g.fine) g.ink('lamp', 0xffc680).ball(0, h - 0.45, z + 0.06, 0.09, 0.1, 0.03, 7);
}
/** what one sees through open doors: shelves, a counter, a lamp */
function room(g, w, d, h, trade, r) {
  g.ink('tiles', 0xa86a4c, { age: 0.4 }).quad([-w / 2, 0.01, 0], [w / 2, 0.01, 0], [w / 2, 0.01, -d], [-w / 2, 0.01, -d]);
  g.ink('paint', 0xd6c9a6, { age: 0.5 }).quad([-w / 2, 0, -d], [w / 2, 0, -d], [w / 2, h, -d], [-w / 2, h, -d]).both((g) => g.quad([w / 2, 0, -d], [w / 2, 0, 0], [w / 2, h, 0], [w / 2, h, -d])); // prettier-ignore
  g.ink('teak', 0x6a4a30, { age: 0.3 }).quad([-w / 2, h, 0], [-w / 2, h, -d], [w / 2, h, -d], [w / 2, h, 0]);
  for (const [x, z] of [[-0.24, -1.4], [0.22, -3.2]]) g.ink('lamp', 0xffcf8a).ball(x * w, h - 0.62, z, 0.12, 0.13, 0.12, 8); // prettier-ignore
  if (!g.fine) return;
  g.ink('rope', 0x2a2420)
    .box(-0.24 * w, h - 0.5, -1.4, 0.014, 0.5, 0.014)
    .box(0.22 * w, h - 0.5, -3.2, 0.014, 0.5, 0.014);
  const c = { cloth: [0x8a2f3a, 0x2f4a7a, 0xd8a83a, 0xe4dcc8, 0x3f6a4a, 0x7a3a6a], china: [0xf0ece0, 0x3a5f9a, 0xe8e2d0, 0x8aa8b8], jars: [0x6a4a30, 0x3a5a4a, 0xa8703a, 0xd8c8a0], tea: [0x9a3a2a, 0xc89a4a, 0x3f5a3a, 0xe0d4b8] }[trade], pick = () => c[floor(r() * c.length)]; // prettier-ignore
  g.both((g) => {
    for (let k = 0; k < 4; k++) {
      g.ink('teak', 0x7a5636, { age: 0.3 }).box(w / 2 - 0.24, 0.4 + k * 0.52, -d * 0.52, 0.42, 0.035, d * 0.72);
      for (let i = 0, n = floor(d * 1.9); i < n; i++) {
        const z = -d * 0.18 - (i + 0.5) * ((d * 0.7) / n), y = 0.435 + k * 0.52; // prettier-ignore
        if (trade === 'cloth') g.ink('cloth', pick()).box(w / 2 - 0.24, y, z, 0.32, 0.1 + 0.24 * r(), 0.28, { no: 'Xzy' });
        else if (g.close)
          g.ink('glaze', pick()).at(w / 2 - 0.24, y, z, 0, 1, (g) => g.round(g.thrift ? (i < n / 3 ? [[0.06, 0], [0.1, 0.09], [0.09, 0.2], [0.045, 0.25]] : [[0.08, 0], [0.097, 0.15], [0.045, 0.25]]) : [[0.06, 0], [0.1, 0.09], [0.09, 0.2], [0.045, 0.25], [0.06, 0.29]], g.thrift ? 3.6 : 6, { lid: true })); // prettier-ignore
        else g.ink('glaze', pick()).box(w / 2 - 0.24, y, z, 0.17, 0.26, 0.17, { no: 'Xzy' });
      }
    }
  });
  g.at(0, 0, -d + 0.02, 0, 1, (g) => { g.ink('plain', 0x2a201a).box(w * 0.22, 0, 0, 0.95, 2.05, 0.02); g.ink('cloth', c[0]).box(w * 0.22 - 0.2, 0.25, 0.03, 0.5, 1.75, 0.03); g.ink('teak', 0x5a3a26).box(w * 0.22, 2.05, 0.02, 1.15, 0.1, 0.06); for (let i = 0; i < 4; i++) g.ink('teak', 0x4a3020).box(-w * 0.4 + i * 0.62, 1.45 + 0.12 * (i % 2), 0.02, 0.46, 0.58, 0.03).ink('plain', [0xd8ccb0, 0xb8a888, 0xe0d8c8, 0xc8b490][i]).box(-w * 0.4 + i * 0.62, 1.51 + 0.12 * (i % 2), 0.04, 0.36, 0.46, 0.01); }); // prettier-ignore
  g.ink('teak', 0x8a6240, { age: 0.25 }).box(0, 0, -d * 0.55, w * 0.42, 0.95, 0.6).ink('teak', 0x4a3020).box(0, 0.95, -d * 0.55, w * 0.46, 0.05, 0.72); // prettier-ignore
  for (let i = 0; i < 5; i++) g.ink(trade === 'cloth' ? 'cloth' : 'glaze', pick()).box(-w * 0.17 + i * w * 0.085, 1.0, -d * 0.55, 0.22, 0.08 + 0.14 * r(), 0.26); // prettier-ignore
}
/** a roof with its ridge along x: from z0 (front) to z1, eaves at y; hip: metres by which the ridge is shorter on each side */
function saddle(g, skin, w, z0, z1, y, rise, hip = 0) {
  const m = (z0 + z1) / 2, a = w / 2, b = a - hip, Y = y + rise; // prettier-ignore
  skin();
  g.quad([-a, y, z0], [a, y, z0], [b, Y, m], [-b, Y, m]).quad([a, y, z1], [-a, y, z1], [-b, Y, m], [b, Y, m]);
  if (hip) g.both((g) => g.tri([a, y, z0], [a, y, z1], [b, Y, m]));
  if (!g.level) return;
  // the underside of the eaves, and the ridge
  g.ink('teak', 0x5a4030, { age: 0.8 }).quad([a, y - 0.04, z0], [-a, y - 0.04, z0], [-b, Y - 0.04, m], [b, Y - 0.04, m]).quad([-a, y - 0.04, z1], [a, y - 0.04, z1], [b, Y - 0.04, m], [-b, Y - 0.04, m]); // prettier-ignore
  if (hip) g.both((g) => g.tri([a, y - 0.04, z1], [a, y - 0.04, z0], [b, Y - 0.04, m]));
  skin(0.7);
  g.tube(
    [
      [-b, Y, m, 0.11],
      [b, Y, m, 0.11],
    ],
    6,
  );
  if (hip)
    g.both((g) =>
      g.tube(
        [
          [a, y + 0.03, z0, 0.08],
          [b, Y, m, 0.1],
          [a, y + 0.03, z1, 0.08],
        ],
        5,
      ),
    );
}
/** a roof with its ridge along z, from front to back */
function pitch(g, skin, w, z0, z1, y, rise) {
  const a = w / 2, Y = y + rise; // prettier-ignore
  skin();
  g.both((g) => g.quad([a, y, z0], [a, y, z1], [0, Y, z1], [0, Y, z0]));
  if (!g.level) return;
  g.ink('teak', 0x5a4030, { age: 0.8 }).both((g) => g.quad([0, Y - 0.05, z0], [0, Y - 0.05, z1], [a, y - 0.05, z1], [a, y - 0.05, z0])); // prettier-ignore
  skin(0.7);
  g.tube(
    [
      [0, Y, z0, 0.1],
      [0, Y, z1, 0.1],
    ],
    6,
  );
}
/** kind: 'gable' | 'long' | 'stucco' | 'narrow' | 'villa'; open: is the shop open; lace: 0..2; lower, wood, trim, roof: colours; mat: of the roof */
export function house(
  g,
  {
    kind = 'gable',
    w = 9.6,
    d = 15,
    seed = 1,
    open = true,
    trade = 'cloth',
    kindOf = 0,
    lower = 0xe9dfc6,
    wood = COPY,
    trim = 0xefe6d0,
    leaf = 0x3f6a58,
    roof = 0x8f4e38,
    mat = 'pantile',
  },
) {
  // prettier-ignore
  const r = dice(seed * 71 + 5), teak = (m = 'teak', o = {}) => g.ink(m, wood, { age: 0.3, ...o }), edge = (m = 'teak', o = {}) => g.ink(m === 'teak' ? 'plain' : m, trim, { age: 0.16, glow: 0.35, ...o }), doors = (o = {}) => g.ink('paint', leaf, { age: 0.16, ...o }), wall = (o = {}) => g.ink('paint', lower, { age: 0.26 + 0.08 * (seed % 3), glow: 0.4, ...o }), skin = (k = 0.45) => g.ink(mat, roof, { age: k }); // prettier-ignore
  const masonry = kind === 'stucco' || kind === 'villa', H = F + H0 + H1, y1 = F + H0, T = 0.24; // prettier-ignore
  // the plinth with a step along the street, the side walls and the back
  g.ink('concrete', 0xa59d8e, { age: 0.6 }).box(0, -0.6, -d / 2 + 0.3, w, 0.6 + F, d + 0.6, { no: 'Z' });
  if (g.level) g.box(0, -0.4, 0.85, w * 0.5, 0.56, 0.5);
  const up = masonry ? wall : teak;
  if (!g.level) {
    wall().box(0, F, -d / 2, w, H0, d, { no: 'yY' });
    up().box(0, y1, -d / 2, w, H1, d, { no: 'yY' });
  } else {
    wall().both((g) => g.box(w / 2 - T / 2, F, -d / 2, T, H0, d, { no: 'yY' })).box(0, F, -d + T / 2, w, H0, T, { no: 'yY' }); // prettier-ignore
    up().both((g) => g.box(w / 2 - T / 2, y1, -d / 2, T, H1, d, { no: 'yY' })).box(0, y1, -d + T / 2, w, H1, T, { no: 'yY' }); // prettier-ignore
    if (g.fine)
      for (const s of [-1, 1])
        g.at((s * w) / 2, 0, -d / 2, s * 90, 1, (g) => {
          if (!masonry) clap(g, teak, -d / 2, d / 2, y1, H - 0.05, 0, r);
          for (const k of [-0.3, 0, 0.3]) g.at(k * d, y1 + 0.85, 0.03, 0, 1, (g) => { behind(g, 0.9, 1.35, r() < 0.3, 0.005); leaves(g, doors, 0.9, 1.35, r() < 0.5 ? 3 : 150, true, !(g.thrift && k * s > 0)); edge().box(0, 1.35, 0.04, 1.1, 0.08, 0.1).box(0, -0.08, 0.04, 1.1, 0.08, 0.12); }); // prettier-ignore
        });
  }
  if (g.fine)
    g.at(0, 0, -d, 180, 1, (g) => {
      for (const k of [-0.33, 0, 0.33]) g.at(k * w, y1 + 0.85, 0.03, 0, 1, (g) => { behind(g, 0.95, 1.4, r() < 0.3, 0.005); leaves(g, doors, 0.95, 1.4, r() < 0.5 ? 3 : 150, true, !g.thrift); edge().box(0, 1.4, 0.04, 1.15, 0.08, 0.1).box(0, -0.08, 0.04, 1.15, 0.08, 0.12); }); // prettier-ignore
      g.at(-w * 0.2, F, 0.03, 0, 1, (g) => {
        behind(g, 1.2, 2.2, false, 0.005);
        leaves(g, doors, 1.2, 2.2, 4, true, !g.thrift); // a phone draws this finely only for who stands before the front, a house's depth away
        edge().box(0, 2.2, 0.04, 1.4, 0.1, 0.1);
      });
    });
  // ---- the ground floor to the street: bays with folding doors, between piers of brick with arches or posts of teak ----
  const n = max(2, round(w / 2.9)), b = (w - 0.3) / n, arched = kind !== 'long' && kind !== 'narrow', dh = 2.45, X = (i) => -w / 2 + 0.15 + (i + 0.5) * b, dw = b * (arched ? 0.74 : 0.86); // prettier-ignore
  if (!g.level)
    for (let i = 0; i < n; i++) g.ink('room', 0x4a3424, { seed: ((seed + i) * 0.137) % 1 }).quad([X(i) - dw / 2, F, 0.03], [X(i) + dw / 2, F, 0.03], [X(i) + dw / 2, F + dh, 0.03], [X(i) - dw / 2, F + dh, 0.03]); // prettier-ignore
  else {
    const m = g.sides(12, 6), rise = arched ? dw * 0.36 : 0, top = F + dh + rise, P = [[-w / 2, F]]; // prettier-ignore
    for (let i = 0; i < n; i++) P.push([X(i) - dw / 2, F], ...(arched ? arc(X(i), F + dh, dw / 2, rise, m) : [[X(i) - dw / 2, F + dh + 0.55], [X(i) + dw / 2, F + dh + 0.55]]), [X(i) + dw / 2, F]); // prettier-ignore
    P.push([w / 2, F], [w / 2, y1], [-w / 2, y1]);
    (arched ? wall : kind === 'long' ? teak : wall)().plate(P, 0, T);
    for (let i = 0; i < n; i++)
      g.at(X(i), F, -T * 0.5, 0, 1, (g) => {
        const shut = !open || (n > 2 && i === (seed % 2 ? 0 : n - 1));
        if (shut) {
          behind(g, dw, dh, false, -0.05);
          for (let k = 0; k < 4; k++) g.at((k - 1.5) * (dw / 4), 0, (k % 2) * 0.014, 0, 1, (g) => { doors().box(0, 0, 0, dw / 4 - 0.012, dh, 0.045); if (g.fine) { g.box(0, 0.16, 0.03, dw / 4 - 0.14, 0.75, 0.02); for (let j = 0; j < (g.close ? 9 : 4); j++) g.box(0, 1.08 + (j * 1.25) / (g.close ? 9 : 4), 0.028, dw / 4 - 0.14, g.close ? 0.07 : 0.16, 0.02, { no: 'zxX' }); } }); // prettier-ignore
        } else for (const s of [-1, 1]) for (const k of [0, 1]) g.at(s * (dw / 2 - 0.05 - k * 0.06), 0, 0.2 + k * 0.012, s * (82 - k * 5), 1, (g) => { doors().box((-s * dw) / 8, 0, 0, dw / 4, dh, 0.04); if (g.close) for (const q of [-1, 1]) for (let j = 0; j < 9; j++) g.box((-s * dw) / 8, 1.08 + j * 0.14, q * 0.028, dw / 4 - 0.14, 0.07, 0.02, { no: 'xX' }); }); // prettier-ignore
        // over the doors: a fan with coloured glass in the arch, else a grille of slats
        edge().box(0, dh, 0, dw, 0.09, 0.09);
        if (arched) {
          for (let k = 0; k < 6; k++) { const A = arc(0, dh + 0.06, dw / 2 - 0.03, rise - 0.07, 6); g.ink('glass', [0xc8963a, 0x3f7a5a, 0xa84a3a, 0x3a6a8a][(k + i) % 4], { p: 1, glow: 0.5 }).tri([0, dh + 0.06, -0.02], [...A[k + 1], -0.02], [...A[k], -0.02]); } // prettier-ignore
          if (g.fine) for (let k = 1; k < 6; k++) { const a = (k / 6) * PI; edge().beam([0, dh + 0.06, 0], [cos(a) * (dw / 2 - 0.03), dh + 0.06 + sin(a) * (rise - 0.05), 0], 0.035, 0.035); } // prettier-ignore
        } else if (g.fine)
          for (let k = 0, q = round(dw / (g.close ? 0.13 : 0.3)); k < q; k++) edge().box(-dw / 2 + ((k + 0.5) * dw) / q, dh + 0.09, 0, 0.04, 0.46, 0.04, { no: 'yY' }); // prettier-ignore
        else edge().box(0, dh + 0.09, -0.03, dw, 0.46, 0.02);
      });
    // piers with a foot and a capital, a band over them; posts of teak where the front is of wood
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + 0.15 + i * b, k = i === 0 ? 0.08 : i === n ? -0.08 : 0; // prettier-ignore
      if (arched)
        edge('paint').box(x + k, F, 0.05, 0.42, 0.3, 0.2).box(x + k, F + 0.3, 0.03, 0.32, dh - 0.45, 0.14).box(x + k, F + dh - 0.15, 0.06, 0.46, 0.1, 0.22).box(x + k, F + dh - 0.05, 0.08, 0.54, 0.08, 0.26); // prettier-ignore
      else teak('teak', { age: 0.5 }).box(x + k, F - 0.02, 0.05, 0.22, H0, 0.24);
    }
    edge(arched ? 'paint' : 'teak').box(0, y1 - 0.16, 0.06, w + 0.06, 0.16, 0.22);
    if (g.fine && arched) edge('paint').box(0, y1 - 0.26, 0.05, w, 0.05, 0.14);
    if (open) g.at(0, F, -T, 0, 1, (g) => room(g, w - 0.5, min(d - 1, 5.5), H0 - 0.25, trade, r));
  }
  if (kind === 'stucco') stucco(g, { w, d, y1, H, seed, wall, edge, doors, skin, r });
  else if (kind === 'villa') villa(g, { w, d, y1, H, kindOf, wall, edge, doors, skin, r });
  else timber(g, { kind, w, d, y1, H, kindOf, teak, edge, doors, skin, wall, r });
}
/** the upper floor of wood with its gallery, and the roof over it */
function timber(g, { kind, w, d, y1, H, kindOf, teak, edge, doors, skin, wall, r }) {
  const out = kind === 'narrow' ? 1.15 : 1.7, n = max(2, round(w / 2.3)), b = w / n; // prettier-ignore
  if (g.level) {
    // the wall behind the gallery with doors of two leaves
    const dw = min(1.25, b * 0.62), dh = 2.15, at = Array.from({ length: n }, (_, i) => -w / 2 + (i + 0.5) * b), P = [[-w / 2, y1]]; // prettier-ignore
    for (const x of at) P.push([x - dw / 2, y1], [x - dw / 2, y1 + dh], [x + dw / 2, y1 + dh], [x + dw / 2, y1]);
    P.push([w / 2, y1], [w / 2, H], [-w / 2, H]);
    teak().plate(P, 0, 0.12);
    if (g.fine) for (let i = 0; i <= n; i++) clap(g, teak, i ? at[i - 1] + dw / 2 + 0.07 : -w / 2, i < n ? at[i] - dw / 2 - 0.07 : w / 2, y1 + 0.02, H - 0.55, 0, r); // prettier-ignore
    for (const x of at)
      g.at(x, y1, 0, 0, 1, (g) => {
        behind(g, dw, dh, r() < 0.4);
        const q = r();
        leaves(g, doors, dw, dh, q < 0.35 ? 4 : 70 + 90 * r());
        edge().box(0, dh, 0.03, dw + 0.2, 0.09, 0.1).both((g) => g.box(dw / 2 + 0.05, 0, 0.03, 0.1, dh, 0.08)); // prettier-ignore
        if (g.fine) g.at(0, dh + 0.32, 0.06, 0, 1, (g) => lace(g, edge, dw, 0.24, 2));
      });
    // the gallery: joists, floor, posts, rail, arches of fretwork
    const m = max(2, round(w / 3)), c = (w - 0.2) / m, top = H - 0.42; // prettier-ignore
    teak('teak', { age: 0.5 }).box(0, y1 - 0.12, out / 2, w, 0.12, out, { under: true });
    edge().box(0, y1 - 0.2, out, w + 0.06, 0.24, 0.07);
    if (g.fine) g.at(0, y1 - 0.2, out + 0.01, 0, 1, (g) => lace(g, edge, w, 0.27, (kindOf + 1) % 3, true));
    for (let i = 0; i <= m; i++) {
      const x = -w / 2 + 0.1 + i * c;
      edge().box(x, y1, out - 0.08, 0.13, top - y1, 0.13);
      if (g.fine) g.box(x, y1 + 0.94, out - 0.08, 0.18, 0.08, 0.18).box(x, top - 0.78, out - 0.08, 0.18, 0.07, 0.18);
      // under it struts on the front of the house; on the street itself nothing stands
      if (g.fine) teak('teak', { age: 0.5 }).tube([[x, y1 - 1.25, 0.12, 0.05], [x, y1 - 0.75, out * 0.42, 0.055], [x, y1 - 0.16, out - 0.15, 0.05]], g.thrift ? 4 : 5, { smooth: g.thrift ? 1.4 : 3 }); // prettier-ignore
    }
    edge().box(0, top, out - 0.08, w, 0.14, 0.12);
    for (let i = 0; i < m; i++) {
      const x = -w / 2 + 0.1 + (i + 0.5) * c;
      g.at(x, y1 + 0.02, out - 0.08, 0, 1, (g) => rail(g, edge, c - 0.13, 0.9, kindOf % 2));
      g.at(x, top, out - 0.08, 0, 1, (g) => spandrel(g, edge, c - 0.13, 0.72, kindOf % 2));
    }
    g.both((g) => { edge().box(w / 2 - 0.1, y1 + 0.86, out / 2, 0.08, 0.07, out - 0.2); if (g.fine) for (let i = 1; i < 7; i++) g.box(w / 2 - 0.1, y1, (i * out) / 7, 0.04, 0.86, 0.04, { no: 'yY' }); }); // prettier-ignore
  } else edge().quad([-w / 2, y1 - 0.2, out], [w / 2, y1 - 0.2, out], [w / 2, y1 + 0.85, out], [-w / 2, y1 + 0.85, out]);
  // ---- the roofs ----
  const e = out + 0.45, y = H - 0.3; // prettier-ignore
  if (kind === 'gable') {
    const rise = w * 0.42, a = w / 2 + 0.55, Y = y + (rise * a) / (w / 2); // prettier-ignore
    pitch(g, skin, a * 2, e, -d - 0.5, y, Y - y);
    // the gable stands over the front of the gallery, boarded, with a fan in it
    const face = [[-w / 2, y], [w / 2, y], [0, y + rise]]; // prettier-ignore
    teak()
      .plate(face, out - 0.1, 0.1)
      .plate(face, -d + 0.1, 0.1);
    if (g.fine) for (let q = 0.16; q < rise - 0.4; q += g.close ? 0.2 : 0.4) teak('teak', { age: 0.7 }).box(0, y + q, out - 0.045, (w - 0.1) * (1 - q / rise), 0.025, 0.02); // prettier-ignore
    if (g.level) {
      g.at(0, y + 0.42, out - 0.02, 0, 1, (g) => { g.ink('plain', 0x2a201a).plate(arc(0, 0, w * 0.16, w * 0.16, 10).reverse(), -0.012, 0.02); fan(g, edge, w * 0.165, 9); edge().box(0, -0.1, 0.02, w * 0.38, 0.09, 0.09); }); // prettier-ignore
      g.at(0, y + 0.08, out - 0.03, 0, 1, (g) => edge().box(0, -0.06, 0, w, 0.14, 0.1));
      for (const s of [-1, 1]) barge(g, edge, s < 0 ? [-a, y] : [0, Y], s < 0 ? [0, Y] : [a, y], e + 0.02, 0.4, kindOf % 3);
      // the spike on top, with a drop hanging under it
      edge().at(0, Y - 0.5, e + 0.03, 0, 1, (g) => g.round([[0, -0.25], [0.06, -0.12], [0.03, 0], [0.05, 0.4], [0.09, 0.55], [0.04, 0.7], [0.075, 0.85], [0.03, 1.0], [0, 1.45]], g.sides(8, 4))); // prettier-ignore
    }
  } else {
    const rise = (d + e) * 0.27, wide = w + (kind === 'narrow' ? -0.1 : 0.9); // prettier-ignore
    if (kind === 'narrow') {
      // between walls of brick that rise over the roof against fire
      saddle(g, skin, wide, e, -d - 0.5, y, rise);
      const m = (e - d - 0.5) / 2, t = y + 0.5; // prettier-ignore
      wall({ age: 0.7 }).both((g) => g.at(w / 2 - 0.13, 0, 0, 90, 1, (g) => g.plate([[-0.35, 0], [d + 0.1, 0], [d + 0.1, t], [-m + 1.2, t + rise], [-m - 1.2, t + rise], [-0.35, t]], 0, 0.28))); // prettier-ignore
      if (g.level) edge('paint', { age: 0.7 }).both((g) => g.beam([w / 2 - 0.13, t + rise + 0.05, m - 1.25], [w / 2 - 0.13, t + rise + 0.05, m + 1.25], 0.4, 0.1).beam([w / 2 - 0.13, t + rise + 0.05, m + 1.25], [w / 2 - 0.13, t + 0.05, 0.38], 0.4, 0.1).beam([w / 2 - 0.13, t + rise + 0.05, m - 1.25], [w / 2 - 0.13, t + 0.05, -d - 0.12], 0.4, 0.1)); // prettier-ignore
    } else {
      saddle(g, skin, wide, e, -d - 0.5, y, rise, 2.6);
      // a small gable in the middle of the long front
      const q = min(3.6, w * 0.3), k = q * 0.48, y2 = y + 0.12; // prettier-ignore
      g.at(0, 0, 0, 0, 1, (g) => {
        const back = e - ((k + 0.25) / rise) * ((e + d + 0.5) / 2);
        skin();
        g.both((g) => g.quad([q / 2 + 0.3, y2 - 0.15, e + 0.12], [q / 2 + 0.3, y2 - 0.15, e - 0.3], [0, y2 + k + 0.05, back - 0.3], [0, y2 + k + 0.05, e + 0.12])); // prettier-ignore
        teak().plate(
          [
            [-q / 2, y2 - 0.1],
            [q / 2, y2 - 0.1],
            [0, y2 + k - 0.06],
          ],
          e - 0.1,
          0.08,
        );
        if (!g.level) return;
        g.at(0, y2 + 0.12, e - 0.04, 0, 1, (g) => fan(g, edge, q * 0.24, 7));
        for (const s of [-1, 1]) barge(g, edge, s < 0 ? [-q / 2 - 0.3, y2 - 0.15] : [0, y2 + k + 0.05], s < 0 ? [0, y2 + k + 0.05] : [q / 2 + 0.3, y2 - 0.15], e + 0.13, 0.26, 1); // prettier-ignore
        edge().at(0, y2 + k - 0.2, e + 0.13, 0, 1, (g) => g.round([[0.03, -0.2], [0.05, 0.3], [0.08, 0.4], [0.03, 0.5], [0, 0.95]], g.sides(7, 4))); // prettier-ignore
      });
    }
    if (g.level) {
      edge().box(0, y - 0.13, e - 0.02, wide - (kind === 'narrow' ? 0.5 : 0), 0.15, 0.05);
      g.at(0, y - 0.12, e - 0.01, 0, 1, (g) => lace(g, edge, wide - (kind === 'narrow' ? 0.5 : 0), 0.34, kindOf % 3));
    }
  }
}
/** the Chinese merchant's front of brick: tall windows with half-round tops, pilasters, a parapet with a swung crown */
function stucco(g, { w, d, y1, H, seed, wall, edge, doors, skin, r }) {
  const n = max(3, round(w / 2.3)), b = w / n, ww = b * 0.5, wh = 1.75, X = (i) => -w / 2 + (i + 0.5) * b, foot = y1 + 0.55, top = H + 0.55, m = g.sides(10, 5); // prettier-ignore
  const holes = Array.from({ length: n }, (_, i) => [[X(i) + ww / 2, foot], ...arc(X(i), foot + wh - ww / 2, ww / 2, ww / 2, m).reverse(), [X(i) - ww / 2, foot]]); // prettier-ignore
  const c = w * 0.21, crown = [[-w / 2, y1], [w / 2, y1], [w / 2, top], [c * 1.5, top], [c * 1.25, top + 0.12], [c, top + 0.5], ...arc(0, top + 0.55, c * 0.8, 0.75, m).reverse(), [-c, top + 0.5], [-c * 1.25, top + 0.12], [-c * 1.5, top], [-w / 2, top]]; // prettier-ignore
  wall().plate(crown, 0, 0.26, { holes: g.level ? holes.map((h) => h.slice().reverse()) : [] });
  if (!g.level)
    for (let i = 0; i < n; i++) g.ink('glass', 0x2a3438, { p: 0.4 }).quad([X(i) - ww / 2, foot, 0.02], [X(i) + ww / 2, foot, 0.02], [X(i) + ww / 2, foot + wh, 0.02], [X(i) - ww / 2, foot + wh, 0.02]); // prettier-ignore
  else {
    for (let i = 0; i < n; i++)
      g.at(X(i), foot, 0, 0, 1, (g) => {
        behind(g, ww, wh, r() < 0.35, -0.2);
        const flat = wh - ww / 2;
        leaves(g, doors, ww, flat, r() < 0.4 ? 3 : 165);
        for (let k = 0; k < 4; k++) { const A = arc(0, flat, ww / 2, ww / 2, 4); g.ink('glass', [0xc8963a, 0x3f7a5a, 0xa84a3a, 0x3a6a8a][(k + i) % 4], { p: 1, glow: 0.5 }).tri([0, flat, -0.1], [...A[k + 1], -0.1], [...A[k], -0.1]); } // prettier-ignore
        const bow = arc(0, flat, ww / 2 + 0.06, ww / 2 + 0.06, m).map(([x, y]) => [x, y, 0.03, 0.055]);
        edge('paint')
          .tube(bow, 5)
          .box(0, -0.12, 0.08, ww + 0.36, 0.12, 0.26);
        if (g.fine) g.box(0, wh + 0.02, 0.05, 0.16, 0.24, 0.14).both((g) => g.box(ww / 2 + 0.08, 0, 0.03, 0.09, flat, 0.07));
        if (g.close) g.ink('stucco', 0xf2ead6, { age: 0.3 }).box(0, -0.45, 0.03, ww + 0.1, 0.26, 0.05);
      });
    for (let i = 0; i <= n; i++) edge('paint').box(-w / 2 + i * b + (i === 0 ? 0.13 : i === n ? -0.13 : 0), y1, 0.04, 0.24, H - y1 + 0.1, 0.14).box(-w / 2 + i * b + (i === 0 ? 0.13 : i === n ? -0.13 : 0), H - 0.1, 0.06, 0.36, 0.16, 0.22); // prettier-ignore
    edge('paint').box(0, H + 0.08, 0.1, w + 0.12, 0.1, 0.36).box(0, H + 0.18, 0.14, w + 0.2, 0.08, 0.46).box(0, y1 + 0.02, 0.06, w + 0.08, 0.1, 0.24); // prettier-ignore
    // the crown: a rim, a wreath, urns at both ends
    g.tube([[c * 1.5, top, 0.05, 0.06], [c * 1.25, top + 0.14, 0.05, 0.06], [c, top + 0.52, 0.05, 0.06], ...arc(0, top + 0.55, c * 0.8, 0.77, m).reverse().map(([x, y]) => [x, y, 0.05, 0.06]), [-c, top + 0.52, 0.05, 0.06], [-c * 1.25, top + 0.14, 0.05, 0.06], [-c * 1.5, top, 0.05, 0.06]], 5); // prettier-ignore
    g.both((g) => g.at(w / 2 - 0.25, top, -0.1, 0, 1, (g) => g.box(0, 0, 0, 0.42, 0.2, 0.42).move(0, 0.2, 0).round([[0.09, 0], [0.07, 0.1], [0.2, 0.32], [0.21, 0.45], [0.12, 0.56], [0.15, 0.6], [0.05, 0.75], [0, 0.85]], g.sides(10, 5)))); // prettier-ignore
    if (g.fine) {
      g.ink('stucco', 0xf4ecd8, { age: 0.3 }).plate(arc(0, top + 0.3, c * 0.62, 0.78, 10).reverse(), 0.05, 0.05);
      edge('paint').at(0, top + 0.62, 0.09, 0, 1, (g) => g.tube(Array.from({ length: 13 }, (_, i) => [0.27 * cos((i / 12) * 2 * PI), 0.27 * sin((i / 12) * 2 * PI), 0, 0.045]), 5).ball(0, 0, 0, 0.13, 0.13, 0.05, 8)); // prettier-ignore
    }
    // a band of small arches under the roof
    if (g.fine)
      for (let i = 0, k = round(w / 0.3); i < k; i++)
        edge('paint').box(-w / 2 + ((i + 0.5) * w) / k, H - 0.05, 0.13, 0.12, 0.13, 0.1);
  }
  saddle(g, skin, w - 0.1, -0.2, -d - 0.5, H - 0.05, d * 0.24);
  wall({ age: 0.6 }).both((g) => g.tri([w / 2 - 0.02, H - 0.05, -0.1], [w / 2 - 0.02, H - 0.05, -d], [w / 2 - 0.02, H + d * 0.23, (-0.7 - d) / 2])); // prettier-ignore
}
/** a white house of a timber agent: windows with shutters, a porch with a balcony, a low roof on all four sides */
function villa(g, { w, d, y1, H, kindOf, wall, edge, doors, skin, r }) {
  const n = max(3, round(w / 2.6)), b = w / n, ww = 1.0, wh = 1.7, X = (i) => -w / 2 + (i + 0.5) * b, foot = y1 + 0.75, out = 2.4, pw = w * 0.4; // prettier-ignore
  wall().plate([[-w / 2, y1], [w / 2, y1], [w / 2, H], [-w / 2, H]], 0, 0.24, { holes: g.level ? Array.from({ length: n }, (_, i) => [[X(i) - ww / 2, foot], [X(i) + ww / 2, foot], [X(i) + ww / 2, foot + wh], [X(i) - ww / 2, foot + wh]]) : [] }); // prettier-ignore
  if (g.level) {
    for (let i = 0; i < n; i++) g.at(X(i), foot, 0, 0, 1, (g) => { behind(g, ww, wh, r() < 0.4, -0.2); leaves(g, doors, ww, wh, r() < 0.3 ? 4 : 168); edge('paint').box(0, wh, 0.05, ww + 0.3, 0.14, 0.16).box(0, wh + 0.14, 0.07, ww + 0.42, 0.06, 0.22).box(0, -0.12, 0.06, ww + 0.3, 0.12, 0.2); }); // prettier-ignore
    for (const s of [-1, 1]) for (let k = 0; k < 14; k++) edge('paint').box(s * (w / 2 - 0.12), F + k * 0.47, 0.02, k % 2 ? 0.34 : 0.5, 0.42, 0.1); // prettier-ignore
    edge('paint')
      .box(0, y1 - 0.04, 0.06, w + 0.1, 0.16, 0.24)
      .box(0, H - 0.12, 0.08, w + 0.14, 0.14, 0.3);
    // the porch on four columns
    g.both((g) => { for (const z of [out - 0.2, 0.35]) edge('paint').at(pw / 2 - 0.2, 0, z, 0, 1, (g) => g.box(0, -0.3, 0, 0.5, 0.3 + F, 0.5).move(0, F, 0).round([[0.2, 0], [0.2, 0.1], [0.15, 0.18], [0.165, 1.2], [0.13, H0 - 0.65], [0.19, H0 - 0.55], [0.2, H0 - 0.45]], g.sides(12, 6))); }); // prettier-ignore
    edge('paint')
      .box(0, y1 - 0.45, out / 2, pw, 0.45, out, { under: true })
      .box(0, y1, out / 2, pw + 0.2, 0.09, out + 0.12);
    g.ink('concrete', 0xb8ae9c, { age: 0.5 }).box(0, -0.4, out / 2 + 0.2, pw + 0.1, 0.4 + F * 0.5, out);
    g.at(0, y1 + 0.09, out - 0.08, 0, 1, (g) => rail(g, edge, pw, 0.85, 0));
    g.both((g) => g.at(pw / 2 - 0.05, y1 + 0.09, out / 2, 90, 1, (g) => rail(g, edge, out - 0.2, 0.85, 0)));
    if (g.fine) g.at(0, y1 - 0.45, out + 0.01, 0, 1, (g) => lace(g, edge, pw, 0.3, kindOf % 3, true));
  }
  saddle(g, skin, w + 1.7, 0.85, -d - 0.85, H, w * 0.24, (d + 1.7) * 0.42);
  if (g.level) { edge().box(0, H - 0.12, 0.83, w + 1.66, 0.15, 0.05); g.at(0, H - 0.1, 0.84, 0, 1, (g) => lace(g, edge, w + 1.6, 0.3, 1)); g.ink('paint', 0xf0ead8, { age: 0.4 }).quad([w / 2 + 0.8, H - 0.02, 0.8], [-w / 2 - 0.8, H - 0.02, 0.8], [-w / 2 - 0.8, H - 0.02, 0], [w / 2 + 0.8, H - 0.02, 0]); } // prettier-ignore
}
export const KINDS = [
  { kind: 'gable', w: 9.6, d: 15, seed: 1, trade: 'china', kindOf: 0, lower: 0xeadfc4, leaf: 0x3c5c4c, trim: 0xf0e8d4, roof: 0x8f4e38 },
  { kind: 'stucco', w: 10.4, d: 16, seed: 2, trade: 'cloth', lower: 0xd9b878, trim: 0xf6eeda, leaf: 0x34524e, roof: 0x8a4a36 },
  { kind: 'long', w: 13.2, d: 12, seed: 3, trade: 'jars', kindOf: 1, trim: 0xb58a58, leaf: 0x6a4630, roof: 0x7e4a3a },
  { kind: 'narrow', w: 6.6, d: 15, seed: 4, trade: 'tea', kindOf: 2, lower: 0xe6d9bc, trim: 0xd8c08c, leaf: 0x5c2a20, roof: 0x9a9388, mat: 'iron' },
  { kind: 'gable', w: 7.8, d: 14, seed: 5, trade: 'tea', open: false, kindOf: 2, lower: 0xb9cbbd, trim: 0xf2ecdc, leaf: 0x56402e, roof: 0x9a9388, mat: 'iron' },
  { kind: 'stucco', w: 8.2, d: 14, seed: 6, trade: 'jars', lower: 0xe8e2d2, trim: 0xc9a27a, leaf: 0x6a4630, roof: 0x7e4a3a },
  { kind: 'villa', w: 11.4, d: 11, seed: 7, open: false, kindOf: 0, lower: 0xf0ebdc, trim: 0xfaf6ea, leaf: 0x3a6a5a, roof: 0x8f4e38 },
  { kind: 'plain', w: 7.4, d: 12, seed: 8, below: 'planks', above: 'shutters', roof: 0x9a938a },
  { kind: 'plain', w: 8.8, d: 13, seed: 9, below: 'cafe', above: 'gallery', roof: 0x8a5a40 },
]; // prettier-ignore
