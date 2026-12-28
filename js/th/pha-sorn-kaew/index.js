// Wat Pha Sorn Kaew. Plan: outlines of the open map (terrace of the images, octagon of the chedi, road); shapes after photographs of
// photodharma.net (CC BY-SA), which were looked at and not copied: patterns, rosettes and the ring of glass at the stairs are made up here.
// Guessed: all heights (no source found), the rooms inside, how the ground falls away behind the terrace.
import { head } from '../kit/figures.js';
import { altar } from '../kit/halls.js';
import { bench } from '../kit/parts.js';
export { place } from './place.js';
const { min, max, sin, cos, sqrt, abs, PI, round, floor } = Math;
const TAN = 0xd2b08a, BROWN = 0x9a6a4a, PALE = 0xf6f5f1; // prettier-ignore
const HZ = -15,
  F = 4,
  H1 = 6,
  H2 = 9.8; // the hall of the images: middle, court, its two terraces above the court
const CH = [-71.5, 10, 87, 149.7]; // the chedi: place, height, the way its front looks
const snow = (g, o) => g.ink('wash', PALE, { age: 0.05, glow: 1, ...o });
const tan = (g, o) => g.ink('paint', TAN, { age: 0.3, glow: 0.9, ...o });
const glassy = (g, c = 0xd89a20, o) => g.ink('mosaic', c, { age: 0.1, glow: 0.9, ...o });
const shards = (g, c = 0xe8dcc8, o) => g.ink('china', c, { age: 0.15, glow: 0.9, ...o });
const SHERDS = [0xc8302c, 0xe8b828, 0x2a6ab0, 0x2f8a5a, 0xe07a9a, 0xf0e8d8, 0x6a3a8a, 0xe88a30, 0x58b0c0]; // prettier-ignore
const polar = (r, a, y) => [r * sin(a), y, r * cos(a)]; // angle from the front, growing to the right
const disc = (r, n) => Array.from({ length: n }, (_, i) => [r * sin((i / n) * 2 * PI), r * cos((i / n) * 2 * PI)]);
export function build(P) {
  P.flood(0xfff2dc, 1.7, 95);
  P.part('largest image', { near: 420, close: 40 }, (g) => images(g, 0, 1));
  P.part('four images', { near: 320, close: 36 }, (g) => images(g, 1, 5));
  P.part('hall', { near: 220, close: 16 }, hall);
  P.part('hall within', { near: 50, close: 10 }, within);
  P.part('stairs', { near: 160, close: 16 }, stairs);
  P.part('court', { near: 200, close: 0 }, (g) => court(P, g));
  const buds = [], drops = [], pearls = []; // prettier-ignore
  const ring = (n, r, y, s, o = 0) => { for (let i = 0; i < n; i++) { const a = ((i + o) / n) * 2 * PI; if (y === F + H1 && r > 15 && cos(a) > 0.985) continue; buds.push([r * sin(a), y, HZ + r * cos(a), (a * 180) / PI, s]); } }; // prettier-ignore
  ring(28, 17.5, F + H1, 1.05);
  ring(28, 17.55, F + H1 + 0.5, 0.5, 0.5);
  ring(22, 12.75, F + H2, 0.8);
  ring(22, 12.8, F + H2 + 0.4, 0.4, 0.5);
  for (let i = 0; i < 32; i++) { const a = (i / 32) * 2 * PI; drops.push([11.6 * sin(a), F + H2, HZ + 11.6 * cos(a), (a * 180) / PI, i & 1 ? 0.8 : 1.12]); } // prettier-ignore
  for (const [r, y, n] of [[17.55, F + H1 + 1.25, 112], [12.8, F + H2 + 1.2, 88]]) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; if (r > 15 && cos(a) > 0.99) continue; pearls.push([r * sin(a), y + 0.09 * sin(i * 1.57), HZ + r * cos(a), 0, 1]); } // prettier-ignore
  P.copies('buds', { near: 90, close: 16, far: 1400 }, bud, buds);
  P.copies('drops of glass', { near: 90, close: 16, far: 1200 }, drop, drops);
  P.copies('pearls', { near: 30, close: 8, far: 160, solid: false }, (g) => g.ink('steel', 0xe0e4e8, { glow: 0.6 }).ball(0, 0, 0, 0.13, 0.13, 0.13, g.level ? 10 : 5), pearls); // prettier-ignore
  const c = (f) => (g) => g.at(...CH.slice(0, 3), CH[3], 1, f);
  const G = (f) => function* (g) { g.push().move(...CH.slice(0, 3)).turn(CH[3]); yield* f(g); g.pop(); }; // prettier-ignore
  // from the height of the chedi down to the road and the court
  P.part('way', { near: 160, close: 0 }, function* (g) {
    const a = (CH[3] * PI) / 180, p = (z) => [CH[0] + z * sin(a), CH[2] + z * cos(a)], [x, z] = p(33); // prettier-ignore
    P.paving(g, [[-9, 27.5], [9, 27.5], [9, 33], [-9, 33]].map(([u, v]) => [CH[0] + u * cos(a) + v * sin(a), CH[2] - u * sin(a) + v * cos(a)]), { mat: 'slabs', lift: 0.05 }); // prettier-ignore
    yield;
    P.steps(g, { x, z, turn: CH[3], w: 7, y: CH[1] + 0.03 });
    P.path(g, [p(44), p(50), [-42.6, 38]], 5, { smooth: 3, edge: 0.3 });
    // across the street (of the map) it goes on, as wide as the gap in the rail
    P.paving(g, [[-24.2, 12], [-20.4, 12], [-20.4, 22], [-24.2, 22]], { mat: 'slabs' }); // prettier-ignore
  });
  P.part('podium', { near: 240, close: 16 }, G(podium));
  P.part('podium stair', { near: 160, close: 16 }, G(broken));
  for (let i = 0; i < 3; i++)
    P.part(
      'tier ' + (i + 1),
      { near: 260, close: 20 },
      G((g) => tier(g, i)),
    );
  P.part('relic room', { near: 45, close: 10 }, c(relic));
  P.part('lotus spire', { near: 480, close: 34 }, G(spire));
  P.part('porch', { near: 240, close: 16 }, c(porch));
  const at = (x, z, t) => { const a = (CH[3] * PI) / 180; return [CH[0] + x * cos(a) + z * sin(a), CH[1] + 5.5, CH[2] - x * sin(a) + z * cos(a), CH[3] + t, 1]; }; // prettier-ignore
  P.copies('pavilions', { ground: 0, near: 130, close: 16, far: 2500, solid: true }, pavilion, [at(20.4, 0, 0), at(-20.4, 0, 0), at(13.4, -11.6, 0), at(-13.4, -11.6, 0)]); // prettier-ignore
  life(P, at);
}
// ------------------------------------------------------ the five images ----
const SIZE = [19, 14.3, 10.4, 7.3, 5], STEP = [-3.6, 0.3, 3.4, 5.7, 7.3]; // prettier-ignore
// one image, h metres high to the crown of the head: smooth and white, body, arms and robe in one piece
function sitting(g, h) {
  const ink = (g, what) =>
    what === 'pupil'
      ? g.ink('plain', 0x4a4038, { glow: 0.6 })
      : what === 'eye'
        ? g.ink('plain', 0xd8d4cc, { glow: 0.8 })
        : snow(g, { age: 0.02, glow: 1.1 });
  const mix = (L, v, k) => { for (let i = 0; i + 1 < L.length; i++) if (v <= L[i + 1][0] || i + 2 === L.length) { let t = min(1, max(0, (v - L[i][0]) / (L[i + 1][0] - L[i][0]))); t = t * t * (3 - 2 * t) * 0.5 + t * 0.5; return L[i][k] + (L[i + 1][k] - L[i][k]) * t; } }; // prettier-ignore
  g.push().grow(h);
  ink(g);
  // [height, half width, front, back]
  const B = [[0.08, 0.3, 0.16, 0.21], [0.2, 0.315, 0.165, 0.205], [0.3, 0.322, 0.17, 0.2], [0.42, 0.31, 0.175, 0.185], [0.54, 0.292, 0.165, 0.17], [0.61, 0.262, 0.135, 0.145], [0.655, 0.2, 0.1, 0.115], [0.69, 0.115, 0.075, 0.085], [0.725, 0.072, 0.066, 0.07], [0.78, 0.066, 0.064, 0.066]]; // prettier-ignore
  g.sheet((u, v) => { const a = (u - 0.5) * 2 * PI, y = 0.08 + 0.7 * v, c = cos(a), s = sin(a), w = mix(B, y, 1), d = mix(B, y, c > 0 ? 2 : 3), e = (abs(c) ** 2.5 + abs(s) ** 2.5) ** (-1 / 2.5), low = min(1, max(0, (0.62 - y) / 0.1)) * min(1, max(0, (y - 0.12) / 0.1)); // prettier-ignore
    // a furrow between arm and breast, another one behind
    const f = 1 - low * (0.13 * Math.exp(-(((abs(a) - 0.95) / 0.16) ** 2)) + 0.05 * Math.exp(-(((abs(a) - 2.2) / 0.2) ** 2))); // prettier-ignore
    return [s * e * w * f, y, c * e * d * f - 0.02];
  }, 40, 22, { wrap: true }); // prettier-ignore
  // the lap: knees far apart, the shins one on the other
  const L = [[0, 0.44, 0.3, 0.2], [0.03, 0.475, 0.335, 0.225], [0.08, 0.485, 0.335, 0.23], [0.13, 0.45, 0.3, 0.225], [0.17, 0.37, 0.24, 0.215], [0.2, 0.25, 0.17, 0.2]]; // prettier-ignore
  g.sheet((u, v) => { const a = (u - 0.5) * 2 * PI, y = 0.2 * v, c = cos(a), s = sin(a), e = (abs(c) ** 2.3 + abs(s) ** 2.3) ** (-1 / 2.3); return [s * e * mix(L, y, 1), y, c * e * mix(L, y, c > 0 ? 2 : 3)]; }, 40, 9, { wrap: true }); // prettier-ignore
  g.tube([[0.44, 0.08, 0.13, 0.08], [0.34, 0.075, 0.25, 0.078], [0.14, 0.062, 0.325, 0.062], [-0.06, 0.055, 0.345, 0.052], [-0.2, 0.052, 0.32, 0.036]], 10, { smooth: 4 }); // prettier-ignore
  g.tube([[-0.44, 0.09, 0.13, 0.08], [-0.34, 0.105, 0.235, 0.078], [-0.15, 0.13, 0.285, 0.062], [0.04, 0.145, 0.285, 0.052], [0.18, 0.15, 0.25, 0.036]], 10, { smooth: 4 }); // prettier-ignore
  // forearms and the hands, one in the other
  g.both((g) => g.tube([[0.225, 0.4, 0.0, 0.07], [0.248, 0.29, 0.045, 0.072], [0.2, 0.232, 0.15, 0.055], [0.1, 0.207, 0.212, 0.04]], 10, { smooth: 4 })); // prettier-ignore
  g.tube([[0.13, 0.2, 0.21, 0.034], [0.05, 0.19, 0.235, 0.042], [-0.05, 0.19, 0.235, 0.036], [-0.13, 0.195, 0.215, 0.02]], 9, { smooth: 3, flat: 0.55 }); // prettier-ignore
  g.tube([[-0.13, 0.215, 0.205, 0.034], [-0.05, 0.215, 0.232, 0.04], [0.04, 0.215, 0.234, 0.034], [0.11, 0.22, 0.215, 0.018]], 9, { smooth: 3, flat: 0.55 }); // prettier-ignore
  // the hem of the robe over the breast, the folded cloth on the left shoulder
  if (g.level) {
    const F = (x, y) => { const w = mix(B, y, 1), e = max(0, 1 - (abs(x) / w) ** 2.5) ** (1 / 2.5); return mix(B, y, 2) * e - 0.02; }; // prettier-ignore
    g.tube([[0.12, 0.655], [0.06, 0.6], [-0.03, 0.53], [-0.11, 0.47], [-0.19, 0.41]].map(([x, y]) => [x, y, F(x, y), 0.007]), 5, { smooth: 3 }); // prettier-ignore
    g.sheet((u, v) => { const x = 0.105 + 0.075 * u + 0.012 * v, y = 0.3 + 0.35 * v; return [x, y, F(x, y) + 0.012]; }, 3, 8, { thick: 0.006 }); // prettier-ignore
  }
  g.at(0, 0.722, 0.0, 0, 1, (g) => head(g, 0.278, { ink, manner: 'sukhothai', flame: 0.001 }));
  g.pop();
}
function* images(g, from, to) {
  const y = F + H2;
  g.push().move(0, y, HZ);
  // a round seat of white lotus
  if (!from)
    snow(g).courses(disc(10.9, g.sides(48, 16)), [[0, 0], [0, 0.35], [-0.25, 0.45], [-0.25, 0.8], [0.05, 1.0], [0.05, 1.25], [-0.2, 1.4]]); // prettier-ignore
  yield;
  for (let i = from; i < to; i++) {
    g.at(0, 1.4, STEP[i], 0, 1, (g) => sitting(g, SIZE[i]));
    yield;
  }
  if (from) return g.pop();
  // the crown of the largest: rings of gold up to a fine point
  const h = SIZE[0]; // prettier-ignore
  g.move(0, 1.4 + h * 0.915, STEP[0] - h * 0.028);
  const R = [[0.118, 0], [0.128, 0.012], [0.128, 0.03], [0.108, 0.045], [0.112, 0.06], [0.1, 0.085]]; // prettier-ignore
  let r = 0.09, u = 0.09; // prettier-ignore
  for (let k = 0; k < 11; k++) { const q = r * 0.86, d = 0.052 * 0.93 ** k; R.push([q * 0.86, u], [r, u + d * 0.35], [r, u + d * 0.55], [q * 0.8, u + d]); u += d; r = q; } // prettier-ignore
  R.push([0.012, u + 0.02], [0.016, u + 0.04], [0, u + 0.12]);
  g.ink('gold', undefined, { age: 0.12, glow: 1.1 }).round(R.map(([a, b]) => [a * h, b * h]), g.sides(28, 9)); // prettier-ignore
  if (g.fine) for (const [a, b, n] of [[0.126, 0.021, 30], [0.1, 0.073, 24]]) for (let i = 0; i < n; i++) { const [x, , z] = polar(a * h, (i / n) * 2 * PI, 0); g.ball(x, b * h, z, 0.16, 0.16, 0.16, 6); } // prettier-ignore
  g.pop();
}
// ------------------------------------------------- the hall under them ----
// a hanging bud of white tesserae, its point upwards, 3 m high: it hides the edge of the terrace
function bud(g) {
  const R = [[0.05, -1.9], [0.34, -1.75], [0.72, -1.3], [0.86, -0.8], [0.78, -0.25], [0.5, 0.3], [0.2, 0.8], [0.06, 1.15], [0, 1.3]]; // prettier-ignore
  shards(g, 0xf8f7f4, { age: 0.03 }).push().size(1, 1, 0.62).round(R, g.level ? 14 : 6); // prettier-ignore
  g.pop();
  if (!g.level) return;
  // ribs and an eye like the drawing on a lotus petal
  g.ink('steel', 0xd8dce0, { glow: 0.6 });
  for (const k of g.level > 1 ? [1, 0.7, 0.42] : [0.8]) {
    const L = []; // prettier-ignore
    for (let i = 0; i <= 14; i++) { const t = (i / 14) * 2 * PI, y = -0.75 - 0.75 * k * cos(t) + (t > PI * 0.5 && t < PI * 1.5 ? 0.55 * k * (0.5 - 0.5 * cos(2 * t - PI)) : 0), x = 0.6 * k * sin(t); L.push([x, y, 0.55 * sqrt(max(0.02, 1 - (x / 0.9) ** 2 - ((y + 0.75) / 2) ** 2)), 0.018]); } // prettier-ignore
    g.tube(L, 4);
  }
  g.ball(0, -0.75, 0.53, 0.09, 0.09, 0.05, 8);
  g.ball(0, 1.36, 0, 0.12, 0.12, 0.12, 8);
}
// a drop of cut mirror on a foot, 2.2 m high
function drop(g) {
  g.ink('steel', 0xe6eaee, { glow: 0.7 });
  const n = 8, y = 0.95; // prettier-ignore
  const E = (k, i) => { const t = (i / n) * 2 * PI, c = cos(t); return [0.52 * k * sin(t), y - 0.52 * k * c + (c < -0.3 ? 0.75 * k * ((-c - 0.3) / 0.7) ** 1.4 : 0)]; }; // prettier-ignore
  const z = [0, 0.12, 0.17], K = [1, 0.62, 0.24]; // prettier-ignore
  for (const s of [1, -1]) for (let k = 0; k < (g.level ? 2 : 1); k++) for (let i = 0; i < n; i++) { const p = (q, j) => { const [x, v] = E(K[q], j); return [x, v, s * z[q]]; }, e = g.level ? k + 1 : 2, a = p(k, i), b = p(k, i + 1), c = p(e, i + 1), d = p(e, i); s > 0 ? g.quad(a, b, c, d) : g.quad(b, a, d, c); } // prettier-ignore
  g.ink('mosaic', 0xd8e4f0, { glow: 0.8 });
  for (const s of [1, -1]) for (let i = 1; i + 1 < n; i++) { const p = (j) => { const [x, v] = E(K[2], j); return [x, v, s * z[2]]; }; s > 0 ? g.tri(p(0), p(i), p(i + 1), { E: false }) : g.tri(p(0), p(i + 1), p(i), { E: false }); } // prettier-ignore
  snow(g).round([[0.3, 0], [0.3, 0.12], [0.1, 0.2], [0.1, 0.5]], g.level ? 8 : 4); // prettier-ignore
}
function* hall(g) {
  const n = g.sides(56, 20); // prettier-ignore
  g.push().move(0, F, HZ);
  // slabs of the terraces
  for (const [y, r, t] of [
    [H1, 17.6, 0.7],
    [H2, 12.8, 0.6],
  ]) {
    // prettier-ignore
    snow(g).push().move(0, y - t, 0).courses(disc(r, n), [[-0.3, 0], [0, 0.18], [0, t]], { lid: false }).pop(); // prettier-ignore
    g.ink('marble', 0xe6e2da, { age: 0.12 }).flat(disc(r, n), y, { holes: [] });
    snow(g, { glow: 0.3 }).flat(disc(r - 0.3, n), y - t, { down: true, ao: 0.6 });
    // rail: a line of steel and glass
    g.ink('steel');
    if (g.level) for (const q of [1.02, 0.55]) { const L = []; for (let i = 0; i <= n; i++) { const a = 0.2 + (i / n) * (2 * PI - 0.4); L.push([(r - 0.12) * sin(a), y + q, (r - 0.12) * cos(a), 0.035]); } if (r > 15 || g.fine) g.tube(L, 4); } // prettier-ignore
  }
  yield;
  // drum of the second storey, lit windows
  snow(g).push().move(0, H1, 0).courses(disc(11.9, n), [[0.12, 0], [0.12, 0.4], [0, 0.5], [0, H2 - H1 - 0.5]], { lid: false }).pop(); // prettier-ignore
  const w = 22; // prettier-ignore
  for (let i = 0; i < w; i++) g.at(0, H1, 0, ((i + 0.5) / w) * 360, 1, (g) => { g.move(0, 0.7, 11.93); g.ink('glass', 0x4a5a66, { p: 0.8 }); pointed(g, 1.5, 2, 0); if (g.level) { g.ink('steel', 0xf2f4f6); rim(g, 1.5, 2, 0.1, 0.1); } }); // prettier-ignore
  yield;
  // round wall of the hall below, doors in it
  for (let i = 0; i < 16; i++)
    g.at(0, 0, 0, (i / 16) * 360, 1, (g) => {
      // prettier-ignore
      const R = 12, l = 2 * R * Math.tan(PI / 16), a = R, door = i % 4 === 0, W = door ? 2.4 : 1.9, H = door ? 4 : 3.4, y = door ? 0 : 0.7; // prettier-ignore
      g.push().move(0, 0, a);
      const O = ogive(W, H, 5).map(([x, v]) => [x, v + y]);
      for (const s of [0.12, -0.12]) {
        snow(g, s < 0 ? { glow: 0.3 } : {});
        const f = (a, b, c, d) => (s > 0 ? g.quad(a, b, c, d, { E: false }) : g.quad(b, a, d, c, { E: false })), e = H1 - 0.7, q = l / 2 + 0.02; // prettier-ignore
        f([-q, 0, s], [-W / 2, 0, s], [-W / 2, e, s], [-q, e, s]);
        f([W / 2, 0, s], [q, 0, s], [q, e, s], [W / 2, e, s]);
        if (y) f([-W / 2, 0, s], [W / 2, 0, s], [W / 2, y, s], [-W / 2, y, s]);
        for (let k = 0; k + 1 < O.length; k++) f([O[k][0], O[k][1], s], [O[k + 1][0], O[k + 1][1], s], [O[k + 1][0], e, s], [O[k][0], e, s]); // prettier-ignore
      }
      for (let k = 0; k + 1 < O.length; k++) g.quad([O[k][0], O[k][1], -0.12], [O[k + 1][0], O[k + 1][1], -0.12], [O[k + 1][0], O[k + 1][1], 0.12], [O[k][0], O[k][1], 0.12], { E: false }); // prettier-ignore
      g.move(0, y, 0.1);
      if (g.level) { g.ink('gold', undefined, { glow: 0.8 }); rim(g, W, H, 0.12, 0.12); if (!door) { g.ink('glass', 0x5a6a70, { p: 0.6 }); pointed(g, W, H, -0.1); } } // prettier-ignore
    else { g.ink('room'); pointed(g, W, H, -0.05); } // prettier-ignore
      g.pop();
    });
  yield;
  // columns under the edge, each opens into a flower at its head
  snow(g);
  const m = 28; // prettier-ignore
  for (let i = 0; i < m; i++) { const [x, , z] = polar(16.3, ((i + 0.5) / m) * 2 * PI, 0); g.push().move(x, 0, z).round([[0.42, 0], [0.42, 0.25], [0.25, 0.4], [0.22, 3.6], [0.34, 4.6], [0.8, H1 - 0.75]], g.level ? 10 : 4).pop(); } // prettier-ignore
  g.pop();
}
// a pointed arch: points from the left springing over the tip to the right one
const ogive = (w, h, n = 6, s = 0.42) => { const e = 0.3, y0 = h * (1 - s), k = sqrt(1 - (e / (1 + e)) ** 2), f = (t) => y0 + h * s * (sqrt(1 - ((abs(t) + e) / (1 + e)) ** 2) / k), L = [[-w / 2, 0]]; if (y0 > 0) L.push([-w / 2, y0]); for (let i = 1; i < 2 * n; i++) { const t = -cos((i / (2 * n)) * PI); L.push([(w / 2) * t, f(t)]); } if (y0 > 0) L.push([w / 2, y0]); L.push([w / 2, 0]); return L; }; // prettier-ignore
// the arch filled in, standing at z
function pointed(g, w, h, z, s) {
  const O = ogive(w, h, g.level ? 5 : 2, s), y = h * (1 - (s ?? 0.42)); // prettier-ignore
  if (y > 0) g.quad([-w / 2, 0, z], [w / 2, 0, z], [w / 2, y, z], [-w / 2, y, z], { E: false });
  const A = O.filter(([, v]) => v >= y - 1e-6); // prettier-ignore
  for (let i = 0; i < floor((A.length - 1) / 2); i++) { const p = A[i], q = A[i + 1], b = A[A.length - 1 - i], a = A[A.length - 2 - i]; if (abs(q[0] - a[0]) < 1e-6) g.tri([p[0], p[1], z], [b[0], b[1], z], [q[0], q[1], z], { E: false }); else g.quad([p[0], p[1], z], [b[0], b[1], z], [a[0], a[1], z], [q[0], q[1], z], { E: false }); } // prettier-ignore
}
// a band round the arch, t wide, standing out d
function rim(g, w, h, t, d, s) {
  const A = ogive(w, h, g.level ? 5 : 2, s), B = ogive(w + 2 * t, h + t * 1.5, g.level ? 5 : 2, s); // prettier-ignore
  for (let i = 0; i + 1 < A.length; i++) {
    const [a, b, c, e] = [A[i], A[i + 1], B[i + 1], B[i]];
    g.quad([a[0], a[1], d], [b[0], b[1], d], [c[0], c[1], d], [e[0], e[1], d], { E: false });
    g.quad([e[0], e[1], d], [c[0], c[1], d], [c[0], c[1], 0], [e[0], e[1], 0], { E: false });
    g.quad([b[0], b[1], d], [a[0], a[1], d], [a[0], a[1], 0], [b[0], b[1], 0], { E: false });
  }
}
// rosette of broken pottery, facing +z: rings of coloured pieces, all from the number k
function rosette(g, x, y, r, k, z = 0.02) {
  const n = g.fine ? 14 : 8, C = (j) => SHERDS[(k * 5 + j * 4 + ((k * k) % 7)) % SHERDS.length], p = (q, i) => [x + r * q * cos((i / n) * 2 * PI), y + r * q * sin((i / n) * 2 * PI), z + (1 - q) * r * 0.12]; // prettier-ignore
  const Q = g.fine ? [0, 0.26, 0.42, 0.62, 0.84, 1] : [0, 0.4, 0.75, 1]; // prettier-ignore
  for (let j = 0; j + 1 < Q.length; j++)
    for (let i = 0; i < n; i++) {
      // prettier-ignore
      const c = j && (j & 1 ? i & 1 : 0) ? C(j + 3) : C(j);
      j === 1 ? glassy(g, c) : shards(g, c);
      j
        ? g.quad(p(Q[j], i), p(Q[j + 1], i), p(Q[j + 1], i + 1), p(Q[j], i + 1), { E: false })
        : g.tri(p(0, 0), p(Q[1], i), p(Q[1], i + 1), { E: false });
    }
}
function* within(g) {
  if (!g.level) return;
  g.push().move(0, F, HZ);
  const n = 32; // prettier-ignore
  // floor: a lotus of coloured stone
  g.ink('marble', 0xe8e0d4, { age: 0.05 }).flat(disc(12.1, n), 0.02);
  for (const [a, b, m, c] of [[5.6, 8.2, 16, 0x8a3a5a], [3.2, 5.6, 12, 0xc88a3a], [1.2, 3.2, 8, 0x3a6a7a]]) { g.ink('marble', c, { age: 0.05 }); for (let i = 0; i < m; i++) { const t = ((i + 0.5) / m) * 2 * PI, h = (PI / m) * 0.92, q = (r, f) => { const [x, , z] = polar(r, t + f * h, 0); return [x, 0.035, z]; }; g.quad(q(a, -0.5), q(a, 0.5), q((a + b) / 2, 1), q((a + b) / 2, -1), { E: false }); g.tri(q((a + b) / 2, -1), q((a + b) / 2, 1), q(b, 0), { E: false }); } } // prettier-ignore
  yield;
  // columns with rings of tesserae
  for (let i = 0; i < 8; i++) { const [x, , z] = polar(8.9, ((i + 0.5) / 8) * 2 * PI, 0); g.push().move(x, 0, z); snow(g, { glow: 0.3 }).round([[0.6, 0], [0.6, 0.2], [0.42, 0.35], [0.38, 3.8], [0.7, 4.7], [1.5, H1 - 0.7]], 14); glassy(g, SHERDS[i], { glow: 0.3 }).round([[0.46, 1], [0.46, 1.5]], 14).round([[0.45, 3.1], [0.45, 3.4]], 14); g.pop(); } // prettier-ignore
  // ceiling: rings of gold
  g.ink('gold', undefined, { glow: 0.4 });
  for (const r of [3, 6, 10.4]) { const L = []; for (let i = 0; i <= n; i++) { const [x, , z] = polar(r, (i / n) * 2 * PI, 0); L.push([x, H1 - 0.74, z, 0.07]); } g.tube(L, 5); } // prettier-ignore
  yield;
  // the image of the hall before a screen of blue and gold
  g.at(0, 0, -7.6, 0, 1, (g) => {
    g.ink('enamel', 0x123a7a, { glow: 0.5 }); // prettier-ignore
    pointed(g, 6.4, 5, -1.5);
    g.ink('gold', undefined, { glow: 0.6 });
    g.push().move(0, 0, -1.5);
    rim(g, 6.4, 4.7, 0.2, 0.2);
    g.pop(); // prettier-ignore
    snow(g).push().turn(180).move(0, 0, 1.52);
    pointed(g, 6.4, 5, 0);
    g.pop(); // prettier-ignore
    altar(g, 5, 2.4, { skin: 'white', manner: 'sukhothai', pose: 'meditation', attend: false });
  });
  for (const t of [55, 125, 235, 305]) { const [x, , z] = polar(11.3, (t * PI) / 180, 0); g.at(x, 0, z, t + 180, 1, (g) => (g.ink('teak', 0x8a5a34, { q: 1 }).box(0, 0, 0, 2.2, 0.8, 0.7), shards(g).push().move(0, 0.8, 0).round([[0.14, 0], [0.3, 0.2], [0.24, 0.45], [0.1, 0.55], [0.16, 0.66]], 12).pop(), g.ink('leaf', 0xe8a0b8, { q: 0.9 }).ball(0, 1.62, 0, 0.36, 0.24, 0.36, 8))); } // prettier-ignore
  g.pop();
}
// two flights that meet in the middle, once up to each terrace, and a ring of glass petals before the lower landing
function* stairs(g) {
  for (const [y0, h, x0, x1, z, w] of [
    [F, H1, 13.2, 2.2, HZ + 17.6 + 1.35, 2.5],
    [F + H1, H2 - H1, 6.2, 1.4, HZ + 12.8 + 0.95, 1.7], // short enough to walk round its foot inside the rail
  ]) {
    // prettier-ignore
    const n = round(h / 0.17), t = (x0 - x1) / n; // prettier-ignore
    g.push().move(0, y0, z);
    for (const s of [1, -1]) {
      g.ink('marble', 0xe2ded6, { age: 0.2 });
      if (g.level) for (let k = 0; k < n; k++) { const x = s * (x0 - t * (k + 0.5)); g.box(x, (h * (k + 1)) / n - 0.17, 0, t + 0.01, 0.17, w, { under: true }); } // prettier-ignore
      else g.quad(...(s > 0 ? [[x0, 0, w / 2], [x0, 0, -w / 2], [x1, h, -w / 2], [x1, h, w / 2]] : [[-x0, 0, -w / 2], [-x0, 0, w / 2], [-x1, h, w / 2], [-x1, h, -w / 2]])); // prettier-ignore
      // cheeks set with rosettes
      for (const q of [w / 2, -w / 2 - 0.16]) {
        const A = [[x0 + 0.5, 0], [x0 + 0.5, 0.9], [x1, h + 1], [x1, h - 0.9], [x0 - 1.4, 0]].map(([x, y]) => [s * x, y]); // prettier-ignore
        shards(g, 0xf2f0ea, { age: 0.05 }).plate(s > 0 ? A : A.reverse(), q + 0.08, 0.16);
        if (g.level && q > 0) for (let k = 0; k < (h > 5 ? 7 : 4); k++) { const f = (k + 0.6) / (h > 5 ? 7 : 4), r = 0.62 - 0.14 * (k % 3); rosette(g, s * (x0 - (x0 - x1) * f + 0.35), h * f + 0.12, r, k * 3 + (h > 5 ? 1 : 2), q + 0.18); } // prettier-ignore
      }
    }
    snow(g).box(0, h - 0.4, 0, 2 * x1 + 0.1, 0.4, w + 0.3, { under: true });
    g.box(x1 - 0.2, 0, w / 2 - 0.2, 0.36, h - 0.4, 0.36).box(0.2 - x1, 0, w / 2 - 0.2, 0.36, h - 0.4, 0.36);
    g.ink('steel').beam([-x1, h + 1, w / 2 + 0.05], [x1, h + 1, w / 2 + 0.05], 0.06, 0.06).beam([-x1, h + 0.5, w / 2 + 0.05], [x1, h + 0.5, w / 2 + 0.05], 0.05, 0.05); // prettier-ignore
    // the ring: eight petals of mirror glass in a hoop of steel, a rosette in every gap
    const R = h > 5 ? 2.7 : 1.5, y = h > 5 ? h - 2.1 : h - 0.9; // prettier-ignore
    g.at(0, y, w / 2 + 0.35, 0, 1, (g) => {
      const m = 12, hoop = (r, t) => { const L = [], q = g.sides(40, 14); for (let i = 0; i <= q; i++) L.push([r * cos((i / q) * 2 * PI), r * sin((i / q) * 2 * PI), 0, t]); g.tube(L, g.level ? 6 : 3); }; // prettier-ignore
      g.ink('steel', 0xe0e4e8, { glow: 0.8 });
      hoop(R, 0.08);
      hoop(R * 0.34, 0.05);
      for (let i = 0; i < m; i++) {
        const a = (i / m) * 2 * PI, p = (r, f, z) => [r * R * cos(a + f), r * R * sin(a + f), z]; // prettier-ignore
        for (const [f, c] of [[0.17, 0xd8e4f0], [-0.17, 0xc8d8e8]]) { const A = p(0.36, 0, 0.06), B = p(0.66, f * 1.25, 0.02), C = p(0.95, 0, 0.06), D = p(0.62, 0, 0.2); glassy(g, c); f > 0 ? g.tri(A, D, B, { E: false }).tri(D, C, B, { E: false }) : g.tri(A, B, D, { E: false }).tri(D, B, C, { E: false }); } // prettier-ignore
        if (g.level) { g.ink('steel', 0xe6eaee, { glow: 0.8 }); const [x, v] = p(0.86, PI / m, 0); g.ball(x, v, 0.05, R * 0.085, R * 0.085, R * 0.085, g.fine ? 12 : 8); } // prettier-ignore
      }
      if (g.level) rosette(g, 0, 0, R * 0.3, 6, 0.05);
    });
    g.pop();
    yield;
  }
}
// -------------------------------------------------------- the court ----
function* court(P, g) {
  // the terrace juts out over the slope: a wall below it, a rail of glass on the open sides
  const Q = [[-20.5, -38], [18, -38], [20.5, -34], [20.5, 34], [16, 38.5], [-17, 38.5], [-20.5, 34]]; // prettier-ignore
  g.ink('slabs', 0xb8a898, { age: 0.3 }).flat(Q, F + 0.03);
  snow(g, { age: 0.4 }).push().move(0, F - 11, 0).courses(Q.map(([x, z]) => [x, z]).reverse(), [[-0.4, 0], [-0.4, 10.4], [0.15, 10.6], [0.15, 11.02]], { lid: false }).pop(); // prettier-ignore
  yield;
  // circles of stone and tesserae round a lotus
  g.push().move(0, F + 0.035, 20);
  const n = g.sides(56, 20), band = (a, b, m, c, d = c) => { for (let i = 0; i < n; i++) { const p = (r, k) => { const [x, , z] = polar(r, (k / n) * 2 * PI, 0); return [x, 0, z]; }; g.ink(m, i & 1 ? c : d, { age: 0.15 }); a ? g.quad(p(b, i), p(b, i + 1), p(a, i + 1), p(a, i), { E: false }) : g.tri(p(0, 0), p(b, i), p(b, i + 1), { E: false }); } }; // prettier-ignore
  for (const [a, b, m, c, d] of [[0, 1.1, 'china', 0x7a4a3a], [1.1, 2, 'china', 0xe8e0d0, 0x6a7a84], [2, 2.3, 'granite', 0x4a4a50], [2.3, 4.4, 'china', 0xd8d4cc, 0xb8b0a4], [4.4, 5.8, 'china', 0x8a98a4, 0xe0dcd4], [5.8, 6.1, 'granite', 0x4a4a50], [6.1, 8.6, 'terrazzo', 0xd0c4b4], [8.6, 9.2, 'granite', 0x5a4a48], [9.2, 11.4, 'terrazzo', 0xb09a8a], [11.4, 11.8, 'granite', 0x5a4a48]]) band(a, b, m, c, d); // prettier-ignore
  if (g.level) for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, p = (r, f) => { const [x, , z] = polar(r, a + f, 0); return [x, 0.01, z]; }; shards(g, i & 1 ? 0xb0603a : 0x3a6a8a, { age: 0.15 }).quad(p(2.4, -0.04), p(2.4, 0.04), p(3.4, 0.2), p(3.4, -0.2), { E: false }).tri(p(3.4, -0.2), p(3.4, 0.2), p(4.3, 0), { E: false }); } // prettier-ignore
  g.pop();
  yield;
  // rail
  const L = [[-20.3, 12], [-20.3, -14], [-20.3, -37.8], [18, -37.8], [20.3, -34], [20.3, 34], [16, 38.3], [5, 38.3]], M = [[-7, 38.3], [-17, 38.3], [-20.3, 34], [-20.3, 22]]; // prettier-ignore
  for (const l of [L, M])
    for (let i = 0; i + 1 < l.length; i++) {
      // prettier-ignore
      const [a, b] = [l[i], l[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = max(1, round(d / 2.2)); // prettier-ignore
      g.ink('steel', 0xc8ccd0).beam([a[0], F + 1.1, a[1]], [b[0], F + 1.1, b[1]], 0.07, 0.07);
      if (!g.level) continue;
      for (let j = 0; j < k; j++) { const x = a[0] + ((b[0] - a[0]) * j) / k, z = a[1] + ((b[1] - a[1]) * j) / k; g.box(x, F, z, 0.07, 1.12, 0.07); } // prettier-ignore
      g.beam([a[0], F + 0.6, a[1]], [b[0], F + 0.6, b[1]], 0.04, 0.04).beam(
        [a[0], F + 0.2, a[1]],
        [b[0], F + 0.2, b[1]],
        0.04,
        0.04,
      );
    }
  for (const [x, z, t] of [[18.6, 8, -90], [18.6, 16, -90], [18.6, 24, -90], [-18.6, 28, 90], [10, 36.6, 180]]) g.at(x, F + 0.03, z, t, 1, (g) => bench(g, 2.2, 'marble', 0xf0ece4)); // prettier-ignore
  yield;
  // round beds with clipped bushes
  for (const [x, z, r] of [[-17, 33, 2], [16.4, 33, 2], [-17.4, 6, 1.6], [17.6, 2.6, 1.5]]) { g.push().move(x, F, z); shards(g, 0xe8e4dc).courses(disc(r, 16), [[0, 0], [0, 0.45], [-0.2, 0.45], [-0.2, 0.38]], { lid: false }); g.ink('leaf', 0x4a6a34, { q: 0.8 }).push().size(1, 0.55, 1).ball(0, 0.75, 0, r - 0.3, r * 0.7, r - 0.3, 10).pop(); g.pop(); } // prettier-ignore
}
// ------------------------------------------- the chedi of broken pottery ----
const POD = [[-24, -8.5], [-15, -15.5], [15, -15.5], [24, -8.5], [24, 8.5], [15, 15.5], [-15, 15.5], [-24, 8.5]]; // prettier-ignore
const PH = 5.5, AP = [12.2, 9.4, 6.8, 4.9], TH = [7.5, 6, 5, 2.6], TY = [PH, PH + 7.5, PH + 13.5, PH + 18.5, PH + 21.1]; // prettier-ignore
const octagon = (a) => Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) / 8) * 2 * PI, r = a / cos(PI / 8); return [r * sin(t), r * cos(t)]; }); // prettier-ignore
/** a parapet from a to b (plan points, looking out to the right of the way), leaves of brown stone in a row */
function parapet(g, a, b, y, h = 1.05) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 1.05)); // prettier-ignore
  g.push().move((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2).turn((Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI); // prettier-ignore
  g.ink('sandstone', BROWN, { age: 0.3, glow: 0.8 });
  g.box(0, 0, 0, l, h - 0.14, 0.22).box(0, h - 0.14, 0, l + 0.1, 0.14, 0.4, { under: true });
  if (g.level) {
    g.box(0, 0, 0.04, l + 0.06, 0.12, 0.34);
    g.ink('glaze', 0xb07850, { age: 0.2, glow: 0.8 });
    for (let i = 0; i < n; i++) { const x = -l / 2 + ((i + 0.5) * l) / n, w = (l / n) * 0.42; const p = [[x - w, 0.14], [x, 0.14], [x + w, 0.14], [x + w, h * 0.42], [x, h * 0.82], [x - w, h * 0.42]].map(([a, b], k) => [a, b, k === 1 || k === 4 ? 0.2 : 0.12]); g.quad(p[0], p[1], [x, h * 0.45, 0.26], p[5], { E: false }).quad(p[1], p[2], p[3], [x, h * 0.45, 0.26], { E: false }).tri(p[5], [x, h * 0.45, 0.26], p[4], { E: false }).tri([x, h * 0.45, 0.26], p[3], p[4], { E: false }); } // prettier-ignore
  }
  g.pop();
}
// a deep hood in the shape of a pointed arch, its underside of golden glass, its face a band of tiles. Springs from y = 0 at z = 0 and juts out d
function hood(g, w, h, d, t, s = 0.62) {
  const n = g.level ? 6 : 3, A = ogive(w, h, n, s), B = ogive(w + 2 * t, h + t * 1.6, n, s), lean = (y) => d * (0.55 + 0.45 * (y / h)); // prettier-ignore
  for (let i = 0; i + 1 < A.length; i++) {
    const [a, b, c, e] = [A[i], A[i + 1], B[i + 1], B[i]], za = lean(a[1]), zb = lean(b[1]); // prettier-ignore
    glassy(g, 0xe0a428).quad([b[0], b[1], zb], [a[0], a[1], za], [a[0], a[1], 0], [b[0], b[1], 0], { E: false });
    glassy(g, 0x9a8a30).quad([a[0], a[1], za], [b[0], b[1], zb], [c[0], c[1], zb], [e[0], e[1], za], { E: false });
    tan(g).quad([e[0], e[1], za], [c[0], c[1], zb], [c[0], c[1], 0], [e[0], e[1], 0], { E: false });
  }
}
// a bay: hood, field of shards with rosettes, a window or a doorway w2 wide in it. k: number that chooses the colours
function bay(g, w, h, d, k, { door, w2 = w * 0.46, h2 = h * 0.52 } = {}) {
  hood(g, w, h, d, w * 0.045);
  shards(g, [0xf0e6da, 0xe8d8d4, 0xdfe6e4, 0xf0e4c4][k % 4]);
  if (!door) pointed(g, w, h, 0.06, 0.62);
  if (!g.level) { g.ink('glass', 0x2a3238, { p: 0.5 }); if (!door) pointed(g, w2, h2, 0.1); for (const [x, y, r] of [[0, 0.72, 0.13], [-0.27, 0.5, 0.09], [0.27, 0.5, 0.09]]) { shards(g, SHERDS[(k + floor(x * 9) + 9) % 9]); g.quad([x * w - r * w, y * h, 0.12], [x * w, y * h - r * w, 0.12], [x * w + r * w, y * h, 0.12], [x * w, y * h + r * w, 0.12], { E: false }); } return; } // prettier-ignore
  if (!door) { g.push().move(0, 0.02, 0.06); glassy(g, 0xc88a1c); rim(g, w2, h2, w * 0.03, 0.12); g.ink('glass', 0x2a3a44, { p: 0.6 }); pointed(g, w2, h2, 0.03); g.ink('metal', 0x2a2420).box(0, 0, 0.05, 0.07, h2 * 0.62, 0.05).box(0, h2 * 0.58, 0.05, w2, 0.07, 0.05, { under: true }); g.pop(); } // prettier-ignore
  const R = [[0, 0.73, 0.135], [-0.24, 0.6, 0.1], [0.24, 0.6, 0.1], [-0.375, 0.4, 0.085], [0.375, 0.4, 0.085], [-0.36, 0.2, 0.09], [0.36, 0.2, 0.09]]; // prettier-ignore
  R.forEach(([x, y, r], i) => rosette(g, x * w, y * h, r * w, k * 3 + i, 0.08));
  if (g.fine) for (let i = 0; i < 9; i++) { const s = i & 1 ? 1 : -1, x = s * (0.12 + 0.035 * ((i * 5 + k) % 7)), y = 0.32 + 0.045 * ((i * 3 + k * 2) % 9); if (abs(x) * 2 < 0.95 - (y > 0.5 ? (y - 0.5) * 1.7 : 0) && (abs(x) * w > w2 / 2 + 0.2 || y * h > h2 + 0.3)) rosette(g, x * w, y * h, 0.035 * w, k + i * 2, 0.07); } // prettier-ignore
}
function* podium(g) {
  const h = PH; // prettier-ignore
  tan(g).courses(POD, [[0.25, -1.5], [0.25, 0.5], [0, 0.65], [0, h - 0.8], [0.2, h - 0.6], [0.2, h - 0.4], [0.7, h - 0.15], [0.7, h]], { lid: false }); // prettier-ignore
  g.ink('slabs', 0xcab49c, { age: 0.25 }).flat(POD.map(([x, z]) => [x * 1.03, z * 1.045]), h - 0.01); // prettier-ignore
  yield;
  // round the foot: bays with windows between pilasters of shards
  const n = POD.length; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const [a, b] = [POD[(i + 1) % n], POD[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI, m = round(l / 6), front = i === 5; // prettier-ignore
    g.push().move((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2).turn(t); // prettier-ignore
    for (let j = 0; j < m; j++) { const x = ((j + 0.5) / m - 0.5) * l; if (front && abs(x) < 6) continue; g.at(x, 0.65, 0, 0, 1, (g) => bay(g, 3.7, 4.3, 0.55, i * 7 + j, { w2: 1.7, h2: 2.5 })); } // prettier-ignore
    for (let j = 0; j <= m; j++) { const x = (j / m - 0.5) * (l - 0.7); if (front && abs(x) < 4) continue; shards(g, [0x7a3a34, 0x3a5a74, 0x4a6a4a][(i + j) % 3]).box(x, 0.65, 0.1, 0.62, h - 1.5, 0.45); } // prettier-ignore
    g.pop();
    yield;
    const [A, B] = [a, b].map(([x, z]) => [x * 1.02, z * 1.035]);
    if (!front) parapet(g, A, B, h);
    else { parapet(g, A, [A[0] < 0 ? -4.4 : 4.4, A[1]], h); parapet(g, [B[0] < 0 ? -4.4 : 4.4, B[1]], B, h); } // prettier-ignore
    // small urns of glass on the corners
    glassy(g, 0xd89a20).push().move(B[0], h, B[1]);
    shards(g, 0xb07850).box(0, 0, 0, 0.6, 1.2, 0.6);
    glassy(g).round([[0.2, 1.2], [0.36, 1.35], [0.44, 1.6], [0.3, 1.9], [0.1, 2.15], [0.05, 2.6], [0, 2.9]], g.level ? 10 : 5).pop(); // prettier-ignore
  }
}
// the great stair: every riser another pattern of broken tiles
function* broken(g) {
  const n = 33, z0 = 16, t = 0.36, w = 7.6; // prettier-ignore
  g.push().move(0, 0, z0 + n * t);
  if (!g.level) { shards(g, 0xc89a8a).quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, PH, -n * t], [-w / 2, PH, -n * t]); } // prettier-ignore
  else for (let i = 0; i < n; i++) {
    const y = (PH * i) / n, r = PH / n, z = -i * t, m = 6; // prettier-ignore
    for (let j = 0; j < m; j++) { const a = -w / 2 + (w * j) / m, b = a + w / m; shards(g, SHERDS[(i * 2 + j * ((i % 3) + 1)) % 9]).quad([a, y, z], [b, y, z], [b, y + r, z], [a, y + r, z], { E: false }); } // prettier-ignore
    g.ink('granite', 0xc8baa8, { age: 0.2 }).quad([-w / 2, y + r, z + 0.02], [w / 2, y + r, z + 0.02], [w / 2, y + r, z - t], [-w / 2, y + r, z - t]);
    if (i % 11 === 10) yield;
  }
  // cheeks
  const l = n * t; // prettier-ignore
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.35);
    tan(g).beam([x, -0.2, 0.3], [x, PH - 0.2, -l], 0.7, 1.7);
    glassy(g, 0x9a8a30).beam([x, 0.75, 0.3], [x, PH + 0.75, -l], 0.82, 0.16);
    if (g.level) for (let k = 0; k < 6; k++) { const f = (k + 0.5) / 6; g.at(x + s * 0.36, 0, 0, s * 90, 1, (g) => rosette(g, s * l * f, PH * f - 0.05, 0.5, k * 4 + 3)); } // prettier-ignore
    shards(g, 0x7a3a34).box(x, 0, 0.6, 1, 1.7, 1);
    glassy(g).push().move(x, 1.7, 0.6).round([[0.3, 0], [0.55, 0.2], [0.66, 0.6], [0.45, 1.05], [0.14, 1.4], [0.07, 2], [0, 2.4]], g.level ? 12 : 5).pop(); // prettier-ignore
  }
  g.pop();
}
function* tier(g, i) {
  const a = AP[i], y = TY[i], h = TH[i], O = octagon(a), f = 2 * a * Math.tan(PI / 8), up = AP[i + 1]; // prettier-ignore
  g.push().move(0, y, 0);
  // walls: open in front on the first tier, a room lies behind
  for (let k = 0; k < 8; k++) {
    g.at(0, 0, 0, k * 45, 1, (g) => {
      const open = !i && !k, W = 2.4, H = 3.7; // prettier-ignore
      g.move(0, 0, a);
      tan(g);
      const e = h - 0.6; // prettier-ignore
      if (open) {
        const D = ogive(W, H, 5); // prettier-ignore
        g.quad([-f / 2, 0, 0], [-W / 2, 0, 0], [-W / 2, e, 0], [-f / 2, e, 0], { E: false }).quad([W / 2, 0, 0], [f / 2, 0, 0], [f / 2, e, 0], [W / 2, e, 0], { E: false }); // prettier-ignore
        for (let q = 0; q + 1 < D.length; q++) { const [p, r] = [D[q], D[q + 1]]; if (r[0] - p[0] > 1e-6) g.quad([p[0], p[1], 0], [r[0], r[1], 0], [r[0], e, 0], [p[0], e, 0], { E: false }); glassy(g, 0xc88a1c).quad([r[0], r[1], 0.1], [p[0], p[1], 0.1], [p[0], p[1], -0.6], [r[0], r[1], -0.6], { E: false }); tan(g); } // prettier-ignore
        glassy(g, 0xc88a1c);
        rim(g, W, H, 0.3, 0.12); // prettier-ignore
      } else {
        g.quad([-f / 2, 0, 0], [f / 2, 0, 0], [f / 2, e, 0], [-f / 2, e, 0]);
        g.at(0, 0.5, 0, 0, 1, (g) => bay(g, f * 0.62, h * 1.06, h * 0.2, i * 11 + k * 3 + 1));
      }
      if (g.level) { for (const s of [-1, 1]) rosette(g, s * f * 0.42, h * 0.5, 0.34, i * 5 + k, 0.03); } // prettier-ignore
    });
    if (k & 1) yield;
  }
  tan(g).courses(O, [[0.22, 0], [0.22, 0.4], [0, 0.55]], { lid: false }); // prettier-ignore
  g.ink('sandstone', BROWN, { age: 0.3, glow: 0.8 }).push().move(0, h - 0.6, 0).courses(O, [[0, 0], [0.2, 0.1], [0.2, 0.22], [0.75, 0.45], [0.75, 0.6]], { lid: false }).pop(); // prettier-ignore
  g.ink('slabs', 0xcab49c, { age: 0.3 }).flat(octagon(a + 0.75), h - 0.005);
  const Q = octagon(a + 0.6); // prettier-ignore
  for (let k = 0; k < 8; k++) {
    // the parapet stops where a hood stands up through it
    const p = Q[(k + 7) % 8], q = Q[k], m = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; // prettier-ignore
    if (!i && !k) parapet(g, p, q, h);
    else { parapet(g, p, m(0.22), h); parapet(g, m(0.78), q, h); } // prettier-ignore
    glassy(g).push().move(q[0], h, q[1]);
    tan(g).box(0, 0, 0, 0.5, 1.15, 0.5);
    glassy(g).round([[0.16, 1.15], [0.34, 1.35], [0.26, 1.65], [0.07, 1.9], [0, 2.4]], g.level ? 8 : 4).pop(); // prettier-ignore
  }
  void up;
  g.pop();
}
// the great porch before the door: four pillars of shards, over them the hood of golden glass
function porch(g) {
  g.push().move(0, PH, AP[0]);
  const w = 7.4, d = 3.2, h = 5; // prettier-ignore
  for (const x of [-w / 2 - 0.35, w / 2 + 0.35])
    for (const z of [0.4, d]) {
      // prettier-ignore
      shards(g, x * z > 0 ? 0x7a3a34 : 0x3a5a74).box(x, 0, z, 0.8, h, 0.8);
      glassy(g, 0xc88a1c)
        .box(x, 0, z, 1, 0.4, 1)
        .box(x, h - 0.4, z, 1.05, 0.4, 1.05, { under: true });
      if (g.level)
        for (let k = 0; k < 4; k++)
          g.at(x, 0, z + 0.41, 0, 1, (g) => rosette(g, 0, 0.95 + k * 1.02, 0.34, k * 3 + (x > 0 ? 1 : 5)));
    }
  g.push().move(0, h, 0);
  hood(g, w, 5.6, d + 1.5, 0.5, 1);
  // the field behind, over the door
  shards(g, 0xf0e6da);
  pointed(g, w, 5.6, 0.05, 1); // prettier-ignore
  if (g.level) [[0, 0.4, 1.35], [-2, 0.18, 0.8], [2, 0.18, 0.8], [-1.35, 0.55, 0.55], [1.35, 0.55, 0.55], [0, 0.78, 0.5], [-2.9, 0.13, 0.4], [2.9, 0.13, 0.4]].forEach(([x, y, r], i) => rosette(g, x, y * 5.6 + 0.1, r, 40 + i * 5, 0.08)); // prettier-ignore
  g.pop().pop();
  return g;
}
function relic(g) {
  if (!g.level) return g;
  const a = AP[0] - 0.6, O = octagon(a), h = TH[0] - 0.7; // prettier-ignore
  g.push().move(0, PH, 0);
  g.ink('marble', 0xe0d0b8, { age: 0.05 }).flat(O, 0.03);
  g.ink('stencil', 0x7a2a1c, { glow: 0.4 }).flat(O, h, { down: true, ao: 0.6 });
  for (let k = 0; k < 8; k++)
    g.at(0, 0, 0, k * 45, 1, (g) => {
      // prettier-ignore
      const f = 2 * a * Math.tan(PI / 8), W = 2.4, H = 3.7; // prettier-ignore
      g.move(0, 0, a).turn(180);
      g.ink('paint', 0xe8d4b0, { age: 0.05, glow: 0.3 });
      if (k) { g.quad([-f / 2, 0, 0], [f / 2, 0, 0], [f / 2, h, 0], [-f / 2, h, 0]); shards(g, 0xf0e6da, { glow: 0.5 }); pointed(g, f * 0.6, h * 0.8, 0.05, 0.62); [[0, 0.52, 1.3], [-1.6, 0.3, 0.8], [1.6, 0.3, 0.8]].forEach(([x, y, r], i) => rosette(g, x, y * h, r, k * 6 + i, 0.08)); } // prettier-ignore
    else { const D = ogive(W, H, 5); g.quad([-f / 2, 0, 0], [-W / 2, 0, 0], [-W / 2, h, 0], [-f / 2, h, 0]).quad([W / 2, 0, 0], [f / 2, 0, 0], [f / 2, h, 0], [W / 2, h, 0]); for (let q = 0; q + 1 < D.length; q++) if (D[q + 1][0] - D[q][0] > 1e-6) g.quad([D[q][0], D[q][1], 0], [D[q + 1][0], D[q + 1][1], 0], [D[q + 1][0], h, 0], [D[q][0], h, 0], { E: false }); } // prettier-ignore
    });
  // a small chedi of gold and glass in the middle, under a ring of lamps
  const n = g.sides(24, 12); // prettier-ignore
  shards(g, 0x3a5a74).courses(octagon(2.6), [[0, 0], [0, 0.4], [-0.4, 0.4], [-0.4, 0.8], [-0.8, 0.8], [-0.8, 1.2]]); // prettier-ignore
  g.ink('gold', undefined, { glow: 0.6 }).push().move(0, 1.2, 0).round([[1.5, 0], [1.5, 0.15], [1.1, 0.3], [1.25, 0.6], [1.2, 1.1], [0.9, 1.6], [0.4, 1.9], [0.42, 2.05], [0.3, 2.2], [0.24, 2.7], [0.05, 3.6], [0, 3.9]], n).pop(); // prettier-ignore
  glassy(g, 0x9ac0e0).round(
    [
      [1.32, 1.95],
      [1.32, 2.15],
    ],
    n,
  );
  for (let k = 0; k < 8; k++) { const [x, , z] = polar(7.6, ((k + 0.5) / 8) * 2 * PI, 0); shards(g, SHERDS[k]).push().move(x, 0, z).round([[0.5, 0], [0.5, 0.3], [0.34, 0.4], [0.34, h - 0.6], [0.6, h - 0.2], [0.6, h]], 12).pop(); } // prettier-ignore
  return g.pop();
}
// the spire: layers of golden lotus petals, each smaller than the one under it
function* spire(g) {
  const gold = (o) => g.ink('gold', 0xf4eeb0, { age: 0.12, glow: 1, ...o }); // prettier-ignore
  const O = octagon(AP[3]), y = TY[3]; // prettier-ignore
  tan(g).push().move(0, y, 0).courses(O, [[0, 0], [0, 1.7], [0.3, 1.9], [0.3, 2.2], [-0.2, 2.6]]).pop(); // prettier-ignore
  if (g.level) for (let k = 0; k < 8; k++) g.at(0, y + 0.1, 0, k * 45, 1, (g) => { g.move(0, 0, AP[3]); glassy(g, 0xc88a1c); rim(g, 2, 1.7, 0.12, 0.14); g.ink('glass', 0x2a3a44, { p: 0.8 }); pointed(g, 2, 1.7, 0.04); }); // prettier-ignore
  yield;
  let r = 5.5, Y = TY[4] - 0.3, h = 4.6; // prettier-ignore
  const nu = g.fine ? 10 : g.level ? 7 : 2, nv = g.fine ? 12 : g.level ? 8 : 3; // prettier-ignore
  for (let k = 0; k < 7; k++) {
    const m = 8, up = h * 0.78; // prettier-ignore
    gold({ age: 0.2 }).push().move(0, Y, 0).round([[r * 0.8, 0], [r * 0.97, h * 0.2], [r * 0.93, h * 0.45], [r * 0.72, h * 0.8], [r * 0.5, h]], g.sides(24, 8)).pop(); // prettier-ignore
    gold();
    for (let i = 0; i < m; i++) {
      const t = ((i + (k & 1) / 2) / m) * 2 * PI, s = (PI / m) * 1.12; // prettier-ignore
      // broad at the foot, a keel in the middle, the tip bent outwards
      const leaf = (u, v) => { const q = u * 2 - 1, w = sqrt(max(0, 1 - v ** 2.4)) * (0.92 + 0.35 * v * (1 - v)), a = t + q * s * w, R = r * (0.84 + 0.62 * v - 0.86 * v * v + 0.5 * v ** 6) * (1 + 0.09 * (1 - abs(q)) * sin(PI * min(1, v * 1.1))) + 0.05; return [R * sin(a), Y + h * 0.96 * v ** 0.92, R * cos(a)]; }; // prettier-ignore
      // its back only where it bends away from the bud: below that it lies against it, and nobody sees it
      const low = g.level ? 0.42 : 0;
      g.sheet(leaf, nu, nv).sheet((u, v) => { const p = leaf(1 - u, low + (1 - low) * v), c = 1 - 0.05 / Math.hypot(p[0], p[2]); return [p[0] * c, p[1], p[2] * c]; }, nu, Math.ceil(nv * (1 - low))); // prettier-ignore
    }
    if (g.fine) for (let i = 0; i < m; i++) { const t = ((i + (k & 1) / 2) / m) * 2 * PI; g.ball(...polar(r * 1.07, t, Y + h * 0.42), r * 0.05, r * 0.05, r * 0.05, 8); } // prettier-ignore
    yield;
    Y += up;
    r *= 0.795;
    h *= 0.86;
  }
  // rings and a leaf of silver
  const R = [[r * 0.9, 0], [r, 0.3]]; // prettier-ignore
  let q = r * 0.8, z = 0.4; // prettier-ignore
  for (let k = 0; k < 6; k++) { R.push([q * 0.6, z], [q, z + 0.14], [q, z + 0.22], [q * 0.55, z + 0.4]); q *= 0.8; z += 0.4; } // prettier-ignore
  R.push([0.07, z], [0.05, z + 1.1]);
  gold().push().move(0, Y, 0).round(R, g.sides(14, 6)); // prettier-ignore
  g.ink('steel', 0xe6eaee, { glow: 1 }).move(0, z + 0.9, 0);
  for (const t of [0, 90]) g.at(0, 0, 0, t, 1, (g) => g.plate([[-0.1, 0], [0.1, 0], [0.5, 0.7], [0.34, 1.3], [0, 2.4], [-0.34, 1.3], [-0.5, 0.7]], 0, 0.05)); // prettier-ignore
  g.pop();
}
// four legs, two pointed vaults that cross, a spire of shards on their middle
function pavilion(g) {
  const D = 2.1, H = 2.6, y0 = 2.7, n = g.level ? 6 : 3, m = g.level ? 3 : 1; // prettier-ignore
  for (const x of [-D, D]) for (const z of [-D, D]) { shards(g, x * z > 0 ? 0x8a3a30 : 0x36607a).box(x, 0, z, 0.55, y0, 0.55); glassy(g, 0xc88a1c).box(x, 0, z, 0.7, 0.3, 0.7).box(x, y0 - 0.2, z, 0.72, 0.24, 0.72, { under: true }); } // prettier-ignore
  const e = 0.3, k0 = sqrt(1 - (e / (1 + e)) ** 2), f = (t) => sqrt(max(0, 1 - ((abs(t) + e) / (1 + e)) ** 2)) / k0; // prettier-ignore
  for (let i = 0; i < 4; i++)
    g.at(0, y0, 0, i * 90, 1, (g) => {
      // prettier-ignore
      const E = D + 0.28, s = (t, o) => (u, v) => { const q = u * 2 - 1, d = v, x = q * d, y = H * f(x) * (1 + 0.32 * d * d * (1 - abs(q)) ) + o; return [x * (E + o * 0.6 * abs(q)), y, d * (E + 0.5 * (1 - abs(q)) * d)]; }; // prettier-ignore
      tan(g).sheet((u, v) => s(0, 0.2)(u, 1 - v), 2 * n, m);
      glassy(g, 0xe0a428).sheet((u, v) => s(0, 0)(u, v), 2 * n, m);
      glassy(g, 0x9a8a30);
      for (let j = 0; j < 2 * n; j++) { const a = s(0, 0)(j / (2 * n), 1), b = s(0, 0)((j + 1) / (2 * n), 1), c = s(0, 0.2)((j + 1) / (2 * n), 1), d = s(0, 0.2)(j / (2 * n), 1); g.quad(a, b, c, d, { E: false }); } // prettier-ignore
    });
  g.push().move(0, y0 + H * 1.02, 0);
  const N = g.level ? 12 : 5; // prettier-ignore
  shards(g, 0xe8dcc8).round([[0.75, 0], [0.8, 0.25], [0.55, 0.45], [0.62, 0.7]], N); // prettier-ignore
  glassy(g, 0xd89a20).round([[0.62, 0.7], [0.74, 1.0], [0.6, 1.35], [0.36, 1.6]], N); // prettier-ignore
  shards(g, 0xc05a3a).round([[0.36, 1.6], [0.42, 1.72], [0.3, 2.1], [0.24, 2.7]], N); // prettier-ignore
  glassy(g, 0x3a7a9a).round([[0.24, 2.7], [0.3, 2.8], [0.2, 3.1], [0.16, 3.5]], N); // prettier-ignore
  g.ink('gold').round([[0.16, 3.5], [0.2, 3.58], [0.1, 3.8], [0.05, 4.8], [0, 5.6]], N); // prettier-ignore
  return g.pop();
}
// -------------------------------------------------------------------------
function life(P, at) {
  const T = [[-24, -44, 9, 'angsana'], [-12, -46, 10, 'angsana'], [2, -47, 9, 'angsana'], [14, -46, 11, 'angsana'], [27, -40, 10, 'angsana'], [30, -24, 9, 'rain'], [31, -8, 8, 'rain'], [29, 10, 9, 'rain'], [31, 27, 9, 'angsana'], [26, 42, 8, 'rain'], [-24, 34, 6, 'frangipani'], [-23, 41, 6, 'frangipani'], [8, 45, 8, 'rain'], [-6, 47, 6, 'frangipani']]; // prettier-ignore
  for (const [x, z, h, k] of T) P.tree(k, x, z, h, { turn: x * 31 });
  for (const [x, z, h, k] of [[-27, 20, 9, 'angsana'], [27, 20, 9, 'angsana'], [-31, 4, 10, 'rain'], [31, 4, 10, 'rain'], [-24, -18, 9, 'angsana'], [24, -18, 9, 'angsana'], [0, -25, 11, 'angsana'], [-12, -24, 9, 'rain'], [12, -24, 9, 'rain'], [-9, 31, 5, 'frangipani'], [9, 31, 5, 'frangipani']]) { const [a, , c] = at(x, z, 0); P.tree(k, a, c, h, { turn: x * 17 }); } // prettier-ignore
  P.crowd(0, 20, 9, 5, { y: F });
  P.crowd(6, 10, 5, 3, { y: F, turn: 180 });
  P.crowd(0, HZ + 4, 4, 2.4, { y: F, turn: 180, hall: true });
  P.crowd(0, HZ + 15, 4, 1.8, { y: F + H1, turn: 0 });
  const [a, b, c] = at(0, 17.5, 0), [d, , e] = at(3, 30, 0), [i, , j] = at(0, 5, 0); // prettier-ignore
  P.crowd(a - 4, c + 2, 4, 1.5, { y: b, hall: false }); // in the porch
  P.crowd(d, e, 6, 2.5, { y: CH[1] });
  P.crowd(i, j, 3, 1.4, { y: b, turn: CH[3] + 180, hall: true });
  for (let k = 0; k < 8; k++) { const [x, , z] = polar(14.6, (k / 8) * 2 * PI, 0); P.lamp(x, F + 4.6, HZ + z, 0.6, 0xfff0d8); } // prettier-ignore
  for (const [x, z] of [[-18, 14], [18, 14], [-14, 36], [14, 36]]) P.lamp(x, F + 1.4, z, 0.7, 0xfff0d8); // prettier-ignore
  for (const [x, z] of [[-6, 29], [6, 29], [-20, 0], [20, 0], [0, 8], [0, -6]]) { const [p, q, r] = at(x, z, 0); P.lamp(p, q + (abs(z) < 9 && !x ? 3 : z > 20 ? -4 : 1.6), r, 0.8, 0xffd9a0); } // prettier-ignore
  P.sound('wind', 14, F + 3, 20, { r: 60 });
  P.sound('chant', 0, F + 2, HZ, { r: 22 });
  P.point({ id: 'five', name: 'The five Buddhas', local: 'พระพุทธเจ้า 5 พระองค์', x: 0, z: 14, r: 5, kind: 'shrine', about: 'Five images of the Buddha, one before the other. Below them is a round hall; stairs lead up to two terraces at their feet.' }); // prettier-ignore
  P.point({ id: 'view', name: 'View of Khao Kho', local: 'จุดชมวิว', x: 18.6, z: 12, y: F, r: 3, kind: 'view', about: 'The land falls away steeply here. In the cool months the valleys often fill with mist before sunrise.' }); // prettier-ignore
  P.point({ id: 'chedi', name: 'Chedi of coloured pottery', local: 'เจดีย์พระธาตุผาซ่อนแก้ว', x: a, z: c, y: b, r: 5, kind: 'shrine', about: 'Walls, pillars and steps are covered with broken pottery, tiles, beads and glass, set by hand in circles and flowers.' }); // prettier-ignore
}
