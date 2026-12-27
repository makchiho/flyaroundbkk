// What stands round the goods of a market: tables, scales, lamps, crates, tags with prices, parasols, stoves. Fronts look towards +z, 0 is the ground.
import { dice } from '../kit/ruins.js';
import { COPY } from '../kit/mats.js';
import { lot, shade, THEMES } from './goods.js';
const { max, min, round, floor, sin, cos, PI } = Math;
export const CLOTHS = [0xc8483a, 0x3a6a9a, 0x3f8a5a, 0xd8a83a, 0xb8b4a4, 0x8a9a5a, 0xc87a4a, 0x5a7a9a, 0xd8d2c0, 0x9a4a5a]; // sun-bleached
export const PLASTIC = [0xc83428, 0x2a62a8, 0x2f8a4a, 0xe0b428, 0xd8628a, 0x3aa0a8];
/** a table w wide and d deep, its top at h; skirt: colour of a cloth in front of it or 0 */
export function table(g, w, d, h = 0.75, { mat = 'teak', colour = 0x8a6a48, skirt = 0 } = {}) {
  g.ink(mat, colour, { q: 1, age: 0.6 }).box(0, h - 0.035, 0, w, 0.035, d, { under: true });
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box((x * (w - 0.08)) / 2, 0, (z * (d - 0.08)) / 2, 0.05, h - 0.035, 0.05, { no: 'Y' }); // prettier-ignore
  if (skirt) g.ink('cloth', skirt, { p: 0.02, age: 0.3 }).quad([-w / 2, h * 0.35, d / 2 + 0.01], [w / 2, h * 0.35, d / 2 + 0.01], [w / 2, h, d / 2 + 0.01], [-w / 2, h, d / 2 + 0.01], { p: [0.05, 0.05, 0, 0] }); // prettier-ignore
  return g;
}
/** goods of one theme side by side over w by d metres, their floor at 0; R: half the width of a basket; low: only what is flat enough for a train to pass over; skip: share of the places left empty */
const TALL = new Set('lotus orchids bottles pineapple rice brownRice beans peanuts driedChilli driedShrimp pepper papaya durian folded coconut greenCoconut melon'.split(' ')); // prettier-ignore
export function spread(g, theme, w, d, seed = 0, { R = 0.21, low = false, step = 0, tags = null, skip = 0.03 } = {}) {
  const r = dice(seed * 17 + 5), list = THEMES[theme].filter((n) => !low || !TALL.has(n)), nx = max(1, floor((w + 0.04) / (R * 2.3))), nz = max(1, floor((d + 0.06) / (R * 2.05))), at = floor(r() * list.length); // prettier-ignore
  for (let k = 0; k < nz; k++)
    for (let i = 0; i < nx; i++) {
      const name = list[(at + i + k * 3 + (r() < 0.2 ? 1 : 0)) % list.length], q = r(), s = R * (0.94 + 0.12 * r()); // prettier-ignore
      if (q < skip) continue;
      g.at(((i + 0.5) / nx - 0.5) * w + (r() - 0.5) * 0.03, (nz - 1 - k) * step, (0.5 - (nz - 1 - k + 0.5) / nz) * d + (r() - 0.5) * 0.02, (r() - 0.5) * 14, 1, (g) => {
        if (step && g.fine && k < nz - 1) g.ink('teak', 0x8a6a48, { q: 1, age: 0.6 }).box(0, -step, 0, (w / nx) * 0.98, step - 0.004, (d / nz) * 0.98);
        lot(g, name, s, floor(q * 97));
        if (tags && g.fine && (i * 2 + k + seed) % 3 === 0) tag(tags, g.push().move(s * 0.5, 0.02, s * 0.95), PRICES[floor(r() * PRICES.length)]), g.pop();
      }); // prettier-ignore
    }
  return g;
}
export const PRICES = [
  '20.-',
  '3 โล 100',
  '40.-',
  'กก. 60',
  '25.-',
  'สดๆ',
  '10.-',
  '2 ถุง 50',
  'กองละ 20',
  'หวานเจี๊ยบ',
  '50.-',
  'กก. 80',
];
/** a card with a price on a stick; P: the place, for its lettering */
export function tag(P, g, text, w = 0.13) {
  if (!g.close) return g.ink('plain', 0xf4efe0).quad([-w / 2, 0.05, 0.02], [w / 2, 0.05, 0.02], [w / 2, 0.05 + w * 0.6, 0], [-w / 2, 0.05 + w * 0.6, 0]); // prettier-ignore
  g.ink('bamboo').box(0, 0, -0.01, 0.008, 0.08, 0.006);
  return g.at(0, 0.05, 0, 0, w / 1.7, (g) => P.sign(g.tilt(-8), [text], 1.7, 1, { back: [0xf6f0dc, 0xf0d84a, 0xf4b8a8][text.length % 3], ink: 0xb01c18, frame: false, thick: 0, weight: 700 })); // prettier-ignore
}
/** scales with a round dial and a pan, 0.55 high */
export function scales(g, colour = 0xd8641a) {
  if (!g.fine) return g;
  g.ink('metal', colour, { age: 0.15 }).loft([[1, 0], [1, 0.03], [0.62, 0.08], [0.72, 0.34], [0.4, 0.42]], [[0.13, 0.09], [0.13, -0.09], [-0.13, -0.09], [-0.13, 0.09]], { lid: true }); // prettier-ignore
  g.at(0, 0.23, 0.062, 0, 1, (g) => {
    g.tilt(84).ink('plain', 0xf2efe4).round([[0.092, 0.004], [0, 0.006]], 18).ink('steel').round([[0.1, -0.01], [0.1, 0.012], [0.092, 0.012], [0.092, 0.004]], 18); // prettier-ignore
    if (g.close) g.ink('plain', 0x2a2a2a).box(0.0, 0.007, -0.03, 0.005, 0.002, 0.07);
  });
  return g.ink('steel').tube([[0, 0.42, 0, 0.012], [0, 0.47, 0, 0.012]], 5).round([[0.02, 0.47], [0.13, 0.475], [0.17, 0.51], [0.165, 0.512], [0.12, 0.482], [0, 0.48]], 16); // prettier-ignore
}
/** a bulb under a red plastic shade that hangs from 0, 0, 0 on l metres of wire: it makes meat and fish look fresh */
export function bulb(g, l = 0.5, colour = 0xc8281c) {
  if (!g.fine) return g;
  g.push().solid(false).ink('plain', 0x1a1a1a).tube([[0, 0, 0, 0.004], [0, -l, 0, 0.004]], 3, { caps: false }); // prettier-ignore
  g.ink('glaze', colour, { age: 0.1 }).round(
    [
      [0.14, -l - 0.14],
      [0.05, -l - 0.02],
      [0.03, -l],
    ],
    12,
  );
  return g
    .ink('lamp', 0xfff0d0)
    .ball(0, -l - 0.12, 0, 0.035, 0.045, 0.035, 8)
    .pop();
}
/** crates and foam boxes, n high */
export function crates(g, n = 3, seed = 0) {
  const r = dice(seed * 13 + 3);
  let y = 0;
  for (let i = 0; i < n; i++) {
    const foam = r() < 0.4, h = foam ? 0.32 : 0.27, c = PLASTIC[floor(r() * PLASTIC.length)]; // prettier-ignore
    g.at((r() - 0.5) * 0.05, y, (r() - 0.5) * 0.05, (r() - 0.5) * 10, 1, (g) => {
      g.ink('plain', foam ? 0xe6e4da : c, { age: 0.45 }).box(0, 0, 0, 0.56, h, 0.38);
      if (foam) g.box(0, h - 0.05, 0, 0.6, 0.05, 0.42, { under: true });
      else if (g.fine) g.ink('plain', shade(c, 0.5)).box(0, 0.05, 0, 0.565, 0.045, 0.385, { no: 'Y' }).box(0, 0.14, 0, 0.565, 0.045, 0.385, { no: 'Y' }); // prettier-ignore
    });
    y += h;
  }
  return g;
}
/** a line of things for sale that hang from a beam l long at 0, 0, 0: bags of snacks, strings of garlic, shirts */
export function hanging(g, l, kind = 'bags', seed = 0) {
  const r = dice(seed * 29 + 11), n = max(2, round(l / (kind === 'shirts' ? 0.36 : 0.2))); // prettier-ignore
  g.push().solid(false);
  if (kind === 'shirts') g.ink('steel').tube([[-l / 2, 0, 0, 0.012], [l / 2, 0, 0, 0.012]], 4); // prettier-ignore
  for (let i = 0; i < n; i++)
    g.at(((i + 0.5) / n - 0.5) * l, 0, (r() - 0.5) * 0.06, (r() - 0.5) * 30, 1, (g) => {
      const c = [0xd83a4a, 0xe8b830, 0x2a7ab0, 0x3a9a5a, 0xe8e2d4, 0xd86aa0, 0x6a4a9a, 0x2a3a5a][floor(r() * 8)];
      if (kind === 'shirts') {
        const w = 0.24, h = 0.6, o = { p: [0.05, 0.05, 0, 0], E: false }; // prettier-ignore
        g.turn(62 + r() * 40).ink('cloth', c, { age: 0.05 });
        g.quad([-w, -h, 0], [w, -h, 0], [w * 0.9, -0.05, 0], [-w * 0.9, -0.05, 0], o);
        for (const s of [-1, 1]) g.quad([s * w * 0.9, -0.24, 0], [s * w * 1.5, -0.2, 0.01], [s * w * 1.3, -0.08, 0.01], [s * w * 0.6, -0.04, 0], { E: false }); // prettier-ignore
        if (g.close && r() < 0.6) g.ink('plain', shade(c, r() < 0.5 ? 1.6 : 0.45)).quad([-w * 0.5, -0.36, 0.004], [w * 0.5, -0.36, 0.004], [w * 0.5, -0.16, 0.004], [-w * 0.5, -0.16, 0.004], { E: false }); // prettier-ignore
      } else if (kind === 'garlic') {
        g.ink('plain', 0xb8a070).tube([[0, 0, 0, 0.004], [0, -0.42, 0, 0.004]], 3, { caps: false }); // prettier-ignore
        const N = g.close ? 11 : 5;
        for (let k = 0; k < N; k++) g.ink('plain', [0xe4dccb, 0xd4c8b4, 0xd9c6c4][k % 3]).ball(0.026 * sin(k * 2.4), -0.08 - (k * 0.36) / N, 0.026 * cos(k * 2.4), g.close ? 0.031 : 0.036, 0.03, g.close ? 0.031 : 0.036, g.close ? 9 : 6); // prettier-ignore
      } else {
        const h = 0.18 + 0.14 * r(), y = -0.06 - (i % 2) * 0.16; // prettier-ignore
        g.ink('plain', c, { age: 0 }).box(0, y - h, 0, 0.15, h, 0.045, { top: [0.9, 0.2], under: true });
        if (g.close) g.ink('plain', shade(c, 1.6)).quad([-0.045, y - h * 0.7, 0.024], [0.045, y - h * 0.7, 0.024], [0.045, y - h * 0.4, 0.019], [-0.045, y - h * 0.4, 0.019], { E: false }); // prettier-ignore
      }
    });
  return g.pop();
}
/** a plastic stool */
export const stool = (g, c = 0xc83428, h = 0.42) => g.ink('plain', c, { age: 0.25 }).box(0, h - 0.03, 0, 0.29, 0.03, 0.29, { under: true }).each([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.12, 0, b * 0.12]), (g) => g.box(0, 0, 0, 0.045, h - 0.03, 0.045, { no: 'Y' })); // prettier-ignore
/** a charcoal stove of clay with a wok, a grill or a pot of broth on it; glows */
export function stove(g, what = 'wok') {
  g.ink('glaze', 0x9a5a38, { age: 0.5 }).round([[0.15, 0], [0.2, 0.05], [0.23, 0.26], [0.2, 0.27], [0.17, 0.2]], 14); // prettier-ignore
  g.ink('plain', 0x2a1c14)
    .round(
      [
        [0.17, 0.19],
        [0, 0.2],
      ],
      12,
    )
    .ink('lamp', 0xff5a18, { p: 1 });
  if (g.close)
    for (let i = 0; i < 9; i++) g.ball(0.1 * sin(i * 2.4) * ((i % 3) / 2.4), 0.2, 0.1 * cos(i * 2.4) * ((i % 3) / 2.4), 0.02, 0.012, 0.022, 5); // prettier-ignore
  else
    g.round(
      [
        [0.08, 0.205],
        [0, 0.21],
      ],
      8,
    );
  if (what === 'wok') g.ink('metal', 0x2a2826, { age: 0.3 }).round([[0.05, 0.25], [0.2, 0.31], [0.29, 0.4], [0.3, 0.4], [0.2, 0.3], [0.05, 0.265], [0, 0.262]], 18); // prettier-ignore
  if (what === 'pot') g.ink('steel', undefined, { age: 0.2 }).round([[0.2, 0.27], [0.23, 0.3], [0.23, 0.55], [0.25, 0.56], [0.22, 0.55]], 18).ink('glaze', 0x9a6a3a).round([[0.22, 0.52], [0, 0.525]], 14); // prettier-ignore
  if (what === 'grill') {
    g.ink('metal', 0x3a3836, { age: 0.5 });
    for (let i = -4; i <= 4; i++) g.box(i * 0.06, 0.29, 0, 0.008, 0.008, 0.5 * cos(i * 0.28));
  }
  return g;
}
/** an awning drawn open over 1 metre each way: its hinge along x at 0, 0, the front edge at z = 1. Folded by the size of its copy: z small, y large */
export function awning(g, stripes = false, colour = COPY) {
  const n = g.close ? 26 : g.fine ? 18 : 2, m = stripes ? 6 : 1, from = g.n; // prettier-ignore
  // it hangs a little between its poles, and the folds it was laid in last time stay in it
  const Y = (u, x) => -0.38 * u - 0.05 * sin(PI * u) * (1 - (x * 2) ** 2 * 0.6) + (0.02 * sin(u * 3.5 * 2 * PI + sin(x * 7) * 0.7) + 0.009 * sin(u * 23 + x * 11)) * min(1, u * 5) * min(1, (1 - u) * 6) - 0.016 * u * u * sin((x + 0.5) * 3 * PI) ** 2; // prettier-ignore
  const N = (u, x) => { const e = 0.004, a = (Y(u, x) - Y(u, x + e)) / e, b = (Y(u, x) - Y(u + e, x)) / e, l = Math.hypot(a, b, 1); return [a / l, 1 / l, b / l]; }; // prettier-ignore
  for (let k = 0; k < m; k++) {
    const a = k / m - 0.5, b = (k + 1) / m - 0.5; // prettier-ignore
    g.ink('cloth', stripes && k & 1 ? 0xe8e2d2 : colour, { age: 0.25 });
    const nx = m > 1 ? 1 : g.fine ? 5 : 1;
    for (let e = 0; e < nx; e++)
      for (let i = 0; i < n; i++) {
        const u0 = i / n, u1 = (i + 1) / n, x0 = a + ((b - a) * e) / nx, x1 = a + ((b - a) * (e + 1)) / nx, w = [0.02, 0.02, 0.02, 0.02]; // prettier-ignore
        g.quad([x0, Y(u1, x0), u1], [x1, Y(u1, x1), u1], [x1, Y(u0, x1), u0], [x0, Y(u0, x0), u0], { E: false, p: w, N: [N(u1, x0), N(u1, x1), N(u0, x1), N(u0, x0)] }); // prettier-ignore
      }
  }
  // the hem that hangs from its front edge
  if (g.fine) for (let i = 0; i < 9; i++) { const a = i / 9 - 0.5, b = (i + 1) / 9 - 0.5; g.ink('cloth', stripes && i & 1 ? 0xe8e2d2 : colour, { age: 0.3 }).quad([a + 0.012, Y(1, a) - 0.075, 1.002], [b - 0.012, Y(1, b) - 0.075, 1.002], [b, Y(1, b), 1], [a, Y(1, a), 1], { E: false, p: [0.025, 0.025, 0.02, 0.02] }); } // prettier-ignore
  for (let i = from * 2; i < g.n * 2; i++) g.W[i] *= 3; // a finer weave: it is drawn two or three times as large
  return g;
}
/** a strut from 0, 0, 0 to 0, 1, 1; the size of its copy gives where it really ends */
export const strut = (g) => g.ink('plain', 0xb8a47c, { age: 0.5 }).quad([-0.014, 0, 0.0], [0.014, 0, 0.0], [0.014, 1, 1], [-0.014, 1, 1], { E: false }).quad([0, 0, -0.009], [0, 0, 0.009], [0, 1, 1.009], [0, 1, 0.991], { E: false }); // prettier-ignore
/** a market parasol 1 metre from its middle to its rim, 1 metre from rim to tip */
export function parasol(g) {
  const n = 8;
  g.push().solid(false);
  for (let i = 0; i < n; i++)
    g.ink('cloth', i & 1 ? 0xe8e0cc : COPY, { age: 0.25 }).at(0, 0, 0, (i * 360) / n, 1, (g) => {
      const w = Math.tan(PI / n);
      g.quad([-w, 0, 1], [w, 0, 1], [w * 0.5, 0.62, 0.5], [-w * 0.5, 0.62, 0.5], { p: [0.03, 0.03, 0, 0], E: false }).tri([-w * 0.5, 0.62, 0.5], [w * 0.5, 0.62, 0.5], [0, 1, 0], { E: false }); // prettier-ignore
      if (g.fine) g.quad([-w, -0.16, 1.0], [w, -0.16, 1.0], [w, 0, 1], [-w, 0, 1], { p: [0.12, 0.12, 0.03, 0.03], E: false });
    });
  return g.pop();
}
