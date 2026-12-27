// What stands along the beach road beside Bangla Road: hotels with balconies over open ground floors, and low restaurants on the side of the sand.
// Outlines from the open map; storeys, fronts and names are made up.
import { any } from './grime.js';
const { PI, atan2, hypot, max, min, round, floor } = Math;
const TOWELS = [0xd8d4c8, 0x3a8aa8, 0xc85a3a, 0xe0b040, 0x5a9a6a], AWNING = [0x2a6a7a, 0xb8442e, 0x3a6a4a, 0xc89a3a]; // prettier-ignore
/** four corners of the map as a frame: middle, width, depth and turn, its front towards [x, z] */
export function frame4(c, to) {
  let best;
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4], e = c[(i + 2) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], far = hypot(m[0] - to[0], m[1] - to[1]); // prettier-ignore
    if (!best || far < best.far) best = { far, m, w: hypot(b[0] - a[0], b[1] - a[1]), d: hypot(e[0] - b[0], e[1] - b[1]) };
  }
  const x = c.reduce((s, p) => s + p[0], 0) / 4, z = c.reduce((s, p) => s + p[1], 0) / 4; // prettier-ignore
  return { x, z, w: best.w, d: best.d, turn: (atan2(best.m[0] - x, best.m[1] - z) * 180) / PI };
}
// a row of rooms with balconies along x, l long, its face at z = 0
function rooms(g, l, floors, hs, y0, wall, s) {
  const n = max(2, round(l / 3.9)), b = l / n; // prettier-ignore
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * hs;
    g.ink('wash', wall, { age: 0.55, glow: 0.3 }).box(0, y - 0.18, 0.75, l, 0.2, 1.5, { under: true, no: 'z' });
    if (!g.fine) {
      g.ink('glass', 0x4a6068, { p: 0.55, seed: any(s, f) }).quad([-l / 2 + 0.3, y + 0.1, 0.03], [l / 2 - 0.3, y + 0.1, 0.03], [l / 2 - 0.3, y + 2.3, 0.03], [-l / 2 + 0.3, y + 2.3, 0.03]); // prettier-ignore
      g.ink('wash', wall, { age: 0.5 }).box(0, y, 1.44, l, 0.85, 0.08, { no: 'xXyz' });
      continue;
    }
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * b - l / 2, q = any(s + i * 3, f); // prettier-ignore
      g.ink('glass', 0x4a6068, { p: q < 0.45 ? 0.8 : 0.05, seed: q }).quad([x - b * 0.36, y + 0.04, 0.03], [x + b * 0.36, y + 0.04, 0.03], [x + b * 0.36, y + 2.25, 0.03], [x - b * 0.36, y + 2.25, 0.03]); // prettier-ignore
      g.ink('metal', 0xd8d8d2, { age: 0.3 }).box(x, y + 0.04, 0.05, 0.06, 2.2, 0.05, { no: 'yYz' });
      if (i) g.ink('wash', wall, { age: 0.6 }).box(x - b / 2, y, 0.7, 0.14, hs - 0.18, 1.4, { no: 'yYz' });
      // the rail: bars or a pane, a towel over it, two chairs, the machine that cools the room
      g.ink('steel', 0x9a9c98).box(x, y + 0.95, 1.42, b - 0.16, 0.05, 0.06, { under: true });
      if (s % 2) g.ink('glass', 0x86a8a8, { p: 0 }).box(x, y + 0.1, 1.42, b - 0.3, 0.8, 0.02, { no: 'yYxX' });
      else for (let k = 0; k < 9; k++) g.ink('steel', 0x8a8c88).box(x + ((k + 0.5) / 9 - 0.5) * (b - 0.3), y, 1.42, 0.025, 0.95, 0.025, { no: 'yY' }); // prettier-ignore
      if (q > 0.62)
        g.ink('cloth', TOWELS[floor(q * 97) % 5], { age: 0.2 }).box(x + (q - 0.8) * 2, y + 0.36, 1.46, 0.75, 0.66, 0.03);
      if (q > 0.3) g.ink('metal', 0xc8c6ba, { age: 0.7 }).box(x + b * 0.32, y + 0.05, 0.28, 0.8, 0.55, 0.32);
      if (g.close && q < 0.6) g.ink('plain', 0xe0ddd2).box(x - b * 0.2, y + 0.4, 0.7, 0.45, 0.05, 0.45, { under: true }).box(x - b * 0.2, y + 0.45, 0.5, 0.45, 0.45, 0.05); // prettier-ignore
    }
  }
}
/** U: { w, d, floors, wall, trim, seed, sign(g, w, h) } */
export function hotel(g, U) {
  const { w, d, floors, wall, seed: s } = U, h1 = 4.4, hs = 3.15, H = h1 + floors * hs, D = d - 3.2, coat = (o) => g.ink('wash', wall, { age: 0.6, glow: 0.2, ...o }); // prettier-ignore
  // rooms look to the road and to the pools behind; plain ends with a stair of glass
  coat().box(0, h1, 0, w - 0.4, H - h1, D, { no: 'y' });
  for (const a of [0, 180]) g.push().turn(a).move(0, 0, D / 2), rooms(g, w - 0.6, floors, hs, h1 + 0.2, wall, s + a), g.pop(); // prettier-ignore
  for (const a of [90, -90]) {
    g.push()
      .turn(a)
      .move(0, 0, w / 2 - 0.19);
    g.ink('glass', 0x5a7278, { p: 0.7, seed: any(s, a) }).box(0, h1 + 0.4, 0, 2.2, H - h1 - 1.2, 0.08, { no: 'z' });
    g.ink(['paint', 'paint', 'brick'][s % 3], U.trim, { age: 0.7, p: 0.3 }).box(-D * 0.3, h1, 0, D * 0.16, H - h1 + 1.2, 0.3, { no: 'z' }); // prettier-ignore
    if (g.fine) for (let f = 1; f <= floors; f++) g.ink('concrete', 0xb8b2a6).box(0, h1 + f * hs - 0.3, 0.03, 2.4, 0.14, 0.14, { under: true }); // prettier-ignore
    g.pop();
  }
  // the ground floor: pillars, a hall behind glass, two shops, an awning, steps
  coat({ age: 0.7 }).box(0, 0, -1.6, w - 0.8, h1, D - 1.2, { no: 'yY' });
  g.ink('concrete', 0xa8a296, { age: 0.6 }).box(0, h1 - 0.4, 0, w + 0.6, 0.42, d, { under: true });
  g.ink('terrazzo', 0xb8aa98, { age: 0.3 }).box(0, -0.8, 0, w, 0.95, d);
  g.push().move(0, 0.15, D / 2 - 2.18);
  const n = max(3, round(w / 5.5)), b = (w - 1) / n; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * b - (w - 1) / 2, hall = i === n >> 1; // prettier-ignore
    g.ink('room', hall ? 0xb88a58 : [0x7a5a40, 0x4a6a6a, 0x8a4a3a][(i + s) % 3], { seed: any(s, i), p: 1 }).quad([x - b * 0.45, 0, 0.02], [x + b * 0.45, 0, 0.02], [x + b * 0.45, 3.1, 0.02], [x - b * 0.45, 3.1, 0.02]); // prettier-ignore
    if (!hall) g.ink('cloth', AWNING[(i + s) % 4], { p: 0.1, age: 0.4 }).quad([x - b * 0.46, 2.55, 1.7], [x + b * 0.46, 2.55, 1.7], [x + b * 0.46, 3.3, 0.05], [x - b * 0.46, 3.3, 0.05]).quad([x + b * 0.46, 2.54, 1.69], [x - b * 0.46, 2.54, 1.69], [x - b * 0.46, 3.29, 0.05], [x + b * 0.46, 3.29, 0.05]); // prettier-ignore
  }
  coat({ age: 0.5 });
  for (let i = 0; i <= n; i++) g.box(i * b - (w - 1) / 2, 0, 2.9, 0.5, h1 - 0.5, 0.5, { no: 'yY' });
  g.pop();
  // the roof: a parapet, water tanks, machines, a bar under thatch on every second
  const y = H + 0.02;
  g.ink('concrete', 0x9a958a, { age: 0.9 }).flat([[-w / 2 + 0.2, -D / 2], [w / 2 - 0.2, -D / 2], [w / 2 - 0.2, D / 2], [-w / 2 + 0.2, D / 2]], y); // prettier-ignore
  coat({ age: 0.8 });
  g.both((g) => g.box(w / 2 - 0.3, H, 0, 0.2, 0.95, D));
  g.box(0, H, D / 2 - 0.1, w - 0.4, 0.95, 0.2).box(0, H, -D / 2 + 0.1, w - 0.4, 0.95, 0.2);
  g.box(-w * 0.28, y, -D * 0.2, 5, 2.7, 4.2);
  if (g.fine) {
    for (let i = 0; i < 3; i++) g.at(w * 0.08 + i * 1.9, y, -D * 0.28, 0, 1, (g) => g.ink('steel', 0x7a7e80, { age: 0.6 }).box(0, 0, 0, 1.4, 0.8, 1.4).ink('glaze', [0x3a6a9a, 0xb8bcb8][s % 2], { age: 0.4 }).round([[0.7, 0.8], [0.74, 1.1], [0.74, 2.2], [0.3, 2.5], [0, 2.55]], 12)); // prettier-ignore
    for (let i = 0; i < 6; i++)
      g.ink('metal', 0xc4c2b6, { age: 0.8 }).box(w * 0.1 + (i % 3) * 1.5, y, D * 0.05 + (i > 2 ? 1.6 : 0), 1, 0.85, 0.7);
  }
  if (s % 2) g.at(w * 0.24, y, D * 0.24, 0, 1, (g) => { g.ink('teak', 0x5a4030).both((g) => g.box(2.6, 0, 1.6, 0.16, 2.6, 0.16).box(2.6, 0, -1.6, 0.16, 2.6, 0.16)); g.ink('thatch').loft([[1, 0], [0.12, 1.9]], [[-3.5, -2.5], [3.5, -2.5], [3.5, 2.5], [-3.5, 2.5]].reverse()).ink('teak', 0x6a4830).box(0, 0, -0.6, 4, 1.05, 0.6); }); // prettier-ignore
  g.at(0, H + 0.95, D / 2 + 0.1, 0, 1, (g) => {
    const l = min(w * 0.6, 12), n = round(l / 2); // prettier-ignore
    U.sign(g, l, 1.5);
    // seen from the roof: sheets of tin on a frame, held by struts, and a ladder for whoever changes the lamps
    g.ink('iron', 0xa9adab, { age: 0.45 }).box(0, 0.01, -0.13, l - 0.06, 1.48, 0.05);
    g.ink('steel', 0x7a7e80, { age: 0.6 });
    for (const y of [0.06, 1.36]) g.box(0, y, -0.2, l, 0.08, 0.08);
    for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * (l - 0.2); g.box(x, -0.95, -0.2, 0.08, 2.4, 0.08).beam([x, -0.92, -1.7], [x, 1.25, -0.24], 0.06); } // prettier-ignore
    if (!g.fine) return;
    for (const x of [-0.2, 0.2]) g.box(l * 0.3 + x, -0.95, -0.3, 0.04, 2.5, 0.04);
    for (let i = 0; i < 8; i++) g.box(l * 0.3, -0.7 + i * 0.28, -0.3, 0.4, 0.03, 0.03);
  });
}
/** a low restaurant by the sand: a deck, posts, tables, a roof of thatch in two gables, a kitchen at the back */
export function shack(g, { w, d, seed: s }) {
  const n = max(2, round(w / 9)), b = w / n, h = 2.9; // prettier-ignore
  g.ink('teak', 0x8a6a4a, { age: 0.7 }).box(0, -1.9, 0, w, 2.15, d);
  for (let i = 0; i < n; i++)
    g.at((i + 0.5) * b - w / 2, 0.25, 0, 0, 1, (g) => {
      const k = s + i, a = b * 0.5 + 0.25, e = d / 2 + 0.7, r = 2.6 + 0.5 * any(k, 2); // prettier-ignore
      g.ink('thatch', [0x8a7450, 0x7a6848, 0x94805a][k % 3], { age: 0.7 }).quad([-a, h - 0.5, e], [0, h + r, e], [0, h + r, -e], [-a, h - 0.5, -e]).quad([a, h - 0.5, -e], [0, h + r, -e], [0, h + r, e], [a, h - 0.5, e]); // prettier-ignore
      g.ink('bamboo', 0xc0a46c, { age: 0.5, glow: 0.35 }).quad([-a, h - 0.62, -e], [0, h + r - 0.12, -e], [0, h + r - 0.12, e], [-a, h - 0.62, e]).quad([a, h - 0.62, e], [0, h + r - 0.12, e], [0, h + r - 0.12, -e], [a, h - 0.62, -e]); // prettier-ignore
      g.ink('teak', 0x5a4030, { age: 0.6 });
      const m = max(2, round(d / 4.5));
      for (let j = 0; j <= m; j++) { const z = (j / m - 0.5) * (d - 0.6); g.both((g) => g.box(b / 2 - 0.2, 0, z, 0.2, h - 0.5, 0.2, { no: 'yY' })); if (g.fine) g.box(0, h - 0.62, z, b, 0.16, 0.16, { under: true }).box(0, h - 0.5, z, 0.14, r + 0.3, 0.14, { no: 'yY' }); } // prettier-ignore
      // towards the sand a low wall and rolled mats over it, so that the tables have the sea; the first bay is the kitchen
      const Z = -d / 2 + 0.2; // prettier-ignore
      g.ink('bamboo', 0xb89a60, { age: 0.6 });
      if (i)
        g.box(0, 0, Z, b - 0.4, 0.95, 0.12).ink('teak', 0x6a4c34, { age: 0.5 }).box(0, 0.95, Z, b - 0.4, 0.07, 0.3, { under: true }).ink('bamboo', 0xa88a54, { age: 0.6 }).box(0, h - 0.86, Z, b - 0.6, 0.24, 0.2, { under: true }); // prettier-ignore
      else g.box(0, 0, Z, b - 0.4, h - 0.5, 0.12);
      if (!g.fine) return;
      for (let j = 0; j < m; j++) for (const x of [-b * 0.23, b * 0.23]) { const z = ((j + 0.5) / m - 0.5) * (d - 2) + 0.6; if (any(k + j, x > 0) < 0.15) continue; g.at(x, 0, z, 8 * any(j, k), 1, (g) => { g.ink('teak', 0x7a5236, { age: 0.4 }).box(0, 0.7, 0, 1.3, 0.05, 0.8, { under: true }).both((g) => g.box(0.55, 0, 0, 0.07, 0.7, 0.6)); g.ink('teak', 0x5a3a26); for (const [p, q] of [[-0.35, 0.68], [0.35, 0.68], [-0.35, -0.68], [0.35, -0.68]]) g.box(p, 0, q, 0.38, 0.44, 0.36).box(p, 0.44, q + (q > 0 ? 0.17 : -0.17), 0.38, 0.45, 0.04); if (g.close) g.ink('plain', 0xf0ece0).box(0, 0.75, 0, 0.1, 0.12, 0.1).ink('glaze', 0x3a7a4a).round([[0.03, 0.75], [0.03, 0.95], [0.012, 1.0], [0.012, 1.06]], 6); }); } // prettier-ignore
      g.ink('lamp', 0xffc880, { glow: 0.9 }).solid(false);
      for (let j = 0; j < m; j++) g.ball(0, h - 0.9, ((j + 0.5) / m - 0.5) * (d - 1), 0.14, 0.18, 0.14, 8);
      g.solid(true);
    });
}
/** Where guests sit in it: [x, y of the seat, z, turn] in the frame of the shack, the same tables as above */
export function guests({ w, d, seed: s }) {
  const n = max(2, round(w / 9)), b = w / n, m = max(2, round(d / 4.5)), out = []; // prettier-ignore
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      for (const x of [-b * 0.23, b * 0.23]) {
        const k = s + i, z = ((j + 0.5) / m - 0.5) * (d - 2) + 0.6, X = (i + 0.5) * b - w / 2 + x; // prettier-ignore
        if (any(k + j, x > 0) < 0.15 || any(k * 5 + j, 3 + (x > 0)) < 0.35) continue;
        for (const [p, q] of [[-0.35, 0.62], [0.35, 0.62], [-0.35, -0.62], [0.35, -0.62]]) if (any(k * 7 + j * 3 + p, q + x) > 0.35) out.push([X + p, 0.69, z + q, q > 0 ? 180 : 0]); // prettier-ignore
      }
  return out;
}
