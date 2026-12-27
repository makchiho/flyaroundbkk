// What stands in the yard: the Buddha under the yellow canopy, the white chedi, the gate on Trirat Road, the old well in its house.
import { buddha, elephant } from '../kit/figures.js';
import { bellShape, chattra, niche, rings } from '../kit/chedi.js';
import { indented, lotus, polygon, square, step } from '../kit/outline.js';
import { gilt, pedestal, spirelet, white } from './ornament.js';
const { sin, cos, PI, min } = Math;
/** the standing image on its table of green, blue and gold, under a cloth on four thin poles; front to +z */
export function shrine(g) {
  const W = 3.3, D = 3; // prettier-ignore
  g.ink('wash', 0xf0ece0, { age: 0.3 }).box(0, 0, 0, W + 0.5, 0.16, D + 0.5);
  g.ink('paint', 0xe0ac28, { age: 0.2 }).box(0, 0.16, 0, W + 0.24, 0.26, D + 0.24, { top: [0.96, 0.96] });
  g.ink('paint', 0x167046, { age: 0.15 }).box(0, 0.42, 0, W, 0.46, D);
  g.ink('paint', 0xf4f0e4, { age: 0.1 }).box(0, 0.88, 0, W + 0.12, 0.05, D + 0.12, { under: true });
  g.ink('paint', 0x20489a, { age: 0.12 }).box(0, 0.93, 0, W + 0.1, 0.24, D + 0.1);
  g.ink('marble', 0xe8e4da, { age: 0.1 }).box(0, 1.17, 0, W + 0.24, 0.07, D + 0.24, { under: true });
  g.push().move(0, 1.24, -0.2);
  gilt(g).courses(polygon(0.72, 12), lotus(0.5, 0.12));
  g.ink('petal')
    .push()
    .move(0, 0.42, 0)
    .courses(
      polygon(0.62, 24),
      [
        [0.02, 0],
        [0.12, 0.16],
      ],
      { lid: true },
    )
    .pop();
  g.move(0, 0.58, 0);
  buddha(g, 3.05, { pose: 'standing', hands: 'one', manner: 'lanna', skin: 'gold', o: { age: 0.12 } });
  // the crown and the jewels of a king of the faith
  gilt(g).push().move(0, 3.0, -0.005).round([[0.2, -0.07], [0.222, -0.04], [0.215, 0.02], [0.19, 0.05], [0.2, 0.12], [0.15, 0.2], [0.155, 0.25], [0.09, 0.36], [0.05, 0.52], [0, 0.72]], g.sides(18, 8)); // prettier-ignore
  if (g.fine) for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; g.at(sin(a) * 0.205, 0, cos(a) * 0.205, (a * 180) / PI, 1, (g) => g.plate([[-0.07, 0], [0.07, 0], [0.05, 0.12], [0, 0.25], [-0.05, 0.12]], 0, 0.02, { back: true })); } // prettier-ignore
  g.pop();
  jewels(g);
  g.pop();
  // poles and canopy
  const h = 6.5, a = 1.32, b = 1.2; // prettier-ignore
  g.ink('steel', 0xc8ccd0, { age: 0.2 });
  for (const x of [-a, a]) for (const z of [-b, b]) g.tube([[x, 1.2, z, 0.03], [x, h, z, 0.03]], 6); // prettier-ignore
  g.push().solid(false).move(0, h, 0);
  g.ink('cloth', 0xf4f0e6, { glow: 0.5 }).box(0, -0.02, 0, 2 * a + 0.3, 0.04, 2 * b + 0.3, { under: true });
  const Y = 0xf0d020;
  g.ink('cloth', Y, { glow: 0.6 }).loft(
    [
      [1, 0.02],
      [0.03, 0.42],
    ],
    square(2 * a + 0.36, 2 * b + 0.36),
  );
  // the valance: a yellow frill of small waves
  for (let s = 0; s < 4; s++) {
    const [w, d] = s % 2 ? [2 * b + 0.36, a + 0.18] : [2 * a + 0.36, b + 0.18]; // prettier-ignore
    g.push()
      .turn(s * 90)
      .move(0, 0, d);
    g.ink('cloth', Y, { glow: 0.6 }).sheet((u, v) => [(u - 0.5) * w, 0.04 - v * (0.55 + 0.07 * sin(u * PI * 14)), 0.03 * v * sin(u * PI * 28)], g.fine ? 42 : 4, 2, { thick: 0.01 }); // prettier-ignore
    g.pop();
  }
  g.pop();
  // the long pennants beside it
  if (g.shows(0.2)) g.push().solid(false).both((g) => { for (const [z, c] of [[b, 0xd8301c], [-b, 0xe85a8a]]) g.ink('cloth', c, { glow: 0.6 }).sheet((u, v) => [a + 0.12 + 0.02 * sin(v * 7), 5 - v * 2.7, z + (u - 0.5) * 0.36], 1, 8, { thick: 0.01 }); }).pop(); // prettier-ignore
}
// garlands of dried flowers on the breast, a belt with its long tail, sashes that fly at the hips; the image is 3.05 high
function jewels(g) {
  if (!g.shows(0.2)) return;
  const n = g.close ? 26 : 14;
  for (const [k, w, d] of [
    [0, 0.17, 0.26],
    [1, 0.22, 0.5],
    [2, 0.26, 0.76],
  ])
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 2 - 1, x = w * sin((t * PI) / 2), y = 2.46 - d * (1 - t * t) ** 0.8, z = 0.21 + 0.13 * (1 - t * t) - (y > 2.3 ? 0.05 : 0); // prettier-ignore
      g.ink('plain', [0x8a5a3a, 0xa87a4a, 0x6e4030][(i + k) % 3], { glow: 0.6 }).ball(x, y, z, 0.036, 0.036, 0.03, 5);
    }
  g.ink('kanok', undefined, { age: 0.1, glow: 1 });
  g.round(
    [
      [0.33, 1.6],
      [0.37, 1.63],
      [0.37, 1.74],
      [0.33, 1.77],
    ],
    g.sides(20, 8),
    { sz: 0.72 },
  );
  g.plate(
    [
      [-0.11, 1.72],
      [-0.08, 1.2],
      [-0.13, 0.7],
      [0, 0.42],
      [0.13, 0.7],
      [0.08, 1.2],
      [0.11, 1.72],
    ].reverse(),
    0.31,
    0.03,
  );
  g.plate(
    [
      [-0.22, 1.72],
      [-0.12, 1.5],
      [0, 1.4],
      [0.12, 1.5],
      [0.22, 1.72],
    ].reverse(),
    0.32,
    0.03,
  );
  g.both((g) => { for (const [y, r] of [[1.62, 0.2], [1.2, 0.24], [0.75, 0.26]]) g.tube([[0.3, y, 0.05, 0.05], [0.36 + r * 0.5, y - 0.24, 0.05, 0.055], [0.38 + r, y - 0.2, 0.05, 0.03], [0.4 + r * 1.15, y - 0.02, 0.05, 0]], 5, { flat: 0.4, smooth: 2 }); }); // prettier-ignore
}
/** the white chedi: square steps, a body with cut corners, five drawn-in tiers, a golden bell and a spire with its parasol */
export function chedi(g) {
  let y = 0;
  const put = (P, Q, h) => (g.push().move(0, y, 0).courses(P, Q).pop(), (y += h)); // prettier-ignore
  white(g, { age: 0.14 });
  put(square(6.8), step(0.45, 0.1), 0.45);
  put(square(6), lotus(0.75, 0.16), 0.75);
  put(square(5), step(0.35, 0.08), 0.35);
  const y1 = y;
  put(indented(3.9, 2, 0.13), [[0.22, 0], [0.22, 0.16], [0.08, 0.3], [0, 0.36], [0, 2.1], [0.08, 2.18], [0.24, 2.36], [0.24, 2.5]], 2.5); // prettier-ignore
  for (let i = 0, w = 3.9; i < 5; i++, w *= 0.86) put(indented(w, 2, 0.13), [[-0.12, 0], [-0.12, 0.2], [0.02, 0.32], [0.16, 0.42], [0.16, 0.54], [-0.02, 0.58]], 0.58 - i * 0.02); // prettier-ignore
  gilt(g).push().move(0, y, 0).round([[1.02, 0], [1.06, 0.08], [0.94, 0.14]], g.sides(28, 10)).round(bellShape(0.92, 1.45, 0.5, 0.12, 0.6), g.sides(28, 10)); // prettier-ignore
  g.move(0, 1.55, 0).round([[0.52, 0], [0.56, 0.1], [0.4, 0.2]], 18).round(rings(0.36, 0.13, 1.1, 8, 0.2, 0.6), 16).round([[0.13, 1.3], [0.18, 1.36], [0.08, 1.5], [0.05, 2.4], [0, 3.1]], 10); // prettier-ignore
  g.at(0, 1.75, 0, 0, 1, (g) => chattra(g, 0.36, 1.05, 5));
  g.pop();
  // four niches with an image, a small gilt chedi at each corner
  g.ring(4, (g) => {
    if (g.shows(0.5)) g.at(0, y1, 1.95, 0, 1, (g) => { niche(g, 1.1, 1.9, 0.55, { skin: 'wash', o: { age: 0.2 }, inside: (g) => buddha(g, 0.85, { pose: 'meditation' }) }); if (g.fine) gilt(g).tube([[-0.62, 1.2, 0.58, 0.05], [-0.5, 1.55, 0.58, 0.05], [0, 2.05, 0.58, 0.05], [0.5, 1.55, 0.58, 0.05], [0.62, 1.2, 0.58, 0.05]], 5, { smooth: 2 }); }); // prettier-ignore
    g.at(2.5, 1.2, 2.5, 0, 1, (g) => (white(g).courses(square(0.7), lotus(0.7, 0.08)), gilt(g).push().move(0, 0.7, 0), spirelet(g, 1.6, 0.24), g.pop())); // prettier-ignore
  });
}
/** the gate on the street: red plaster, a gilt arch, five tiers that grow smaller, a tall spire; one walks through along z */
export function gate(g) {
  const w = 2.1, d = 1.5, h = 2.5, H = 3.3, red = (g, o) => g.ink('paint', 0xb0482c, { age: 0.2, glow: 0.7, ...o }); // prettier-ignore
  const n = g.sides(10, 4), arch = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [(w / 2) * cos(a), h - 0.75 + 0.75 * sin(a) ** 0.85]; }), out = w / 2 + 0.85; // prettier-ignore
  g.ink('tiles', 0xa8543a, { age: 0.25 }).box(0, 0, 0, w + 0.2, 0.16, d + 1.3);
  red(g).both((g) => g.push().move(w / 2 + 0.45, 0, 0).courses(square(0.9, d), [[0.2, 0], [0.2, 0.3], [0.12, 0.45], [0.15, 0.6], [0.06, 0.8], [0, 0.9], [0, H - 0.5], [0.12, H - 0.35], [0.16, H - 0.1], [0.16, H]]).pop()); // prettier-ignore
  const face = [[w / 2, 0.8], ...arch, [-w / 2, 0.8], [-out, 0.8], [-out, H], [out, H], [out, 0.8]]; // prettier-ignore
  for (const s of [0, 180]) g.push().turn(s).move(0, 0, d / 2), red(g).plate(face, 0.02, 0, { E: false }), g.pop(); // prettier-ignore
  // the vault
  for (let i = 0; i < n; i++) { const [a, b] = [arch[i], arch[i + 1]]; red(g, { age: 0.1 }).quad([b[0], b[1], d / 2], [b[0], b[1], -d / 2], [a[0], a[1], -d / 2], [a[0], a[1], d / 2], { ao: 0.5 }); } // prettier-ignore
  red(g).box(0, H, 0, 2 * out + 0.3, 0.2, d + 0.3, { under: true });
  for (const s of [0, 180]) {
    g.push()
      .turn(s)
      .move(0, 0, d / 2 + 0.05);
    // the gilt arch with its flames, and gilt panels on the piers
    g.ink('kanok', undefined, { age: 0.1, glow: 0.9 });
    const o = arch.map(([x, y]) => [x * 1.34, h - 0.75 + (y - h + 0.75) * 1.5 + 0.02]);
    g.plate([...arch.map(([x, y]) => [x * 1.02, y]), ...[...o].reverse()], 0.04, 0.12);
    if (g.fine) {
      gilt(g);
      for (let i = 0; i <= 18; i++) { const a = (i / 18) * PI, x = cos(a) * w * 0.65, y = h - 0.75 + sin(a) ** 0.85 * 1.1, t = 90 - (i / 18) * 180, s = i === 9 ? 1.9 : i % 2 ? 0.8 : 1.1, q = t > 0 ? 1 : -1; g.push().move(x, y, 0.1).roll(-t * 0.55).size(s).plate([[-0.11, 0], [0.11, 0], [0.1, 0.12], [0.03 - q * 0.02, 0.26], [-q * 0.05, 0.36], [-0.08, 0.16]], 0, 0.05, { back: true }).pop(); } // prettier-ignore
      g.both((g) => g.ink('kanok', undefined, { age: 0.1, glow: 0.9 }).box(w / 2 + 0.48, 1, 0, 0.5, 1.5, 0.06, { no: 'Z' }));
    }
    g.pop();
  }
  let y = H + 0.2, a = 2 * out, b = d + 0.1; // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const t = 0.62 * 0.88 ** i;
    red(g).push().move(0, y, 0).courses(square(a, b), [[0.06, 0], [0.02, t * 0.5], [-0.06, t * 0.7], [-0.06, t]]).pop(); // prettier-ignore
    gilt(g).push().move(0, y + t * 0.1, 0).courses(square(a, b), [[0.07, 0], [0.13, t * 0.1], [0.05, t * 0.22]]).pop(); // prettier-ignore
    if (g.shows(0.3))
      for (const s of [0, 180]) g.push().turn(s), g.ink('kanok', undefined, { age: 0.1, glow: 0.9 }), [-1, 0, 1].map((k) => g.push().move((k * a) / 2.25, y + t * 0.2, b / 2 + 0.06).size(t * (k ? 0.9 : 1.35)).plate([[-0.45, 0], [0.45, 0], [0.42, 0.35], [0.18, 0.7], [0, 1.2], [-0.18, 0.7], [-0.42, 0.35]], 0, 0.1, { back: true }).pop()), g.pop(); // prettier-ignore
    y += t;
    a *= 0.72;
    b *= 0.8;
  }
  gilt(g).push().move(0, y - 0.05, 0).round([[0.4, 0], [0.46, 0.12], [0.28, 0.3], [0.38, 0.5], [0.3, 0.8], [0.14, 1.05], [0.2, 1.15], [0.1, 1.3], [0.14, 1.4], [0.07, 1.6], [0.1, 1.7], [0.045, 1.95], [0.03, 2.5], [0, 3]], g.sides(14, 6)).pop(); // prettier-ignore
}
/** an elephant of white plaster on a red foot, before the wall at the street */
export const guard = (g) => (g.ink('paint', 0xb0482c, { age: 0.25 }).box(0, 0, 0, 1.2, 0.45, 2.2), g.at(0, 0.45, 0, 0, 1, (g) => elephant(g, 1.2, { skin: 'wash', colour: 0xe8e4da }))); // prettier-ignore
/** a tall white pillar with a dark green vase and a tree of gilt leaves */
export function pillar(g) {
  white(g).courses(square(0.62), [[0.16, 0], [0.16, 0.5], [0.06, 0.62], [0, 0.7], [0, 1.75], [0.08, 1.85], [0.2, 2], [0.2, 2.08], [0.02, 2.2]]); // prettier-ignore
  g.ink('glaze', 0x2f5a50, { age: 0.2 }).push().move(0, 2.2, 0).round([[0.2, 0], [0.24, 0.06], [0.12, 0.14], [0.27, 0.32], [0.24, 0.5], [0.1, 0.58], [0.17, 0.72], [0.12, 0.85], [0.08, 0.95]], g.sides(14, 6)).pop(); // prettier-ignore
  leaves(g.push().move(0, 3.1, 0), 1.15);
  g.pop();
}
/** a bunch of gilt leaves that rises to a point */
export function leaves(g, h) {
  gilt(g).tube(
    [
      [0, 0, 0, 0.03],
      [0, h, 0, 0.012],
    ],
    5,
  );
  const n = g.close ? 34 : g.fine ? 16 : 5;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, a = i * 137.5, r = h * 0.34 * sin(PI * min(1, t * 0.9 + 0.12)) ** 0.8, s = h * (g.close ? 0.15 : g.fine ? 0.2 : 0.42); // prettier-ignore
    g.push().turn(a).move(0, h * (0.05 + t * 0.85), r).tilt(-20).size(s).plate([[0, -0.4], [0.35, 0.1], [0, 0.75], [-0.35, 0.1]], 0, 0, { back: true, E: false }).pop(); // prettier-ignore
  }
}
/** a white tower of tiers on a broad foot, gilt at its tip */
export function pinnacle(g) {
  white(g);
  let y = 0;
  for (const [w, h, q] of [[1.9, 0.5, 0.06], [1.5, 0.75, 0.12], [1.05, 0.5, 0.1], [0.78, 0.4, 0.1]]) (g.push().move(0, y, 0).courses(indented(w, 1, 0.16), lotus(h, q)).pop(), (y += h)); // prettier-ignore
  g.push().move(0, y, 0).round([[0.34, 0], [0.38, 0.1], [0.24, 0.24], [0.33, 0.45], [0.2, 0.62], [0.25, 0.75], [0.15, 0.95]], g.sides(16, 6)); // prettier-ignore
  leaves(g.move(0, 0.95, 0), 1);
  g.pop();
}
/** the old well: a round wall of brick in a small open house of grey stucco, on whose roof two nagas stand up entwined */
export function well(g) {
  const s = (g, o) => g.ink('stucco', 0xc8c2b4, { age: 0.45, ...o }), W = 3, D = 3.4, H = 2.5; // prettier-ignore
  g.ink('bricks', 0xa86a50, { age: 0.4 }).box(0, 0, 0, W, 0.12, D);
  g.both((g) => {
    s(g); for (const z of [-1, 1]) g.push().move(W / 2 - 0.2, 0, z * (D / 2 - 0.35)).courses(square(0.6, 0.7), [[0.14, 0], [0.14, 0.4], [0, 0.55], [0, H - 0.4], [0.12, H - 0.2], [0.12, H]]).pop(); g.ink('brick', 0xa86a50, { age: 0.4 }).box(W / 2 - 0.2, 0, 0, 0.22, 1.1, D - 1.4); }); // prettier-ignore
  let y = H;
  for (const [k, h] of [[1.06, 0.3], [0.9, 0.45], [0.7, 0.4], [0.5, 0.35]]) (s(g).push().move(0, y, 0).courses(square(W * k, D * k), [[0, 0], [0.1, h * 0.3], [0.1, h * 0.5], [-0.1, h]]).pop(), (y += h)); // prettier-ignore
  g.ink('plain', 0x4a453e).quad([-1, H, -1.2], [1, H, -1.2], [1, H, 1.2], [-1, H, 1.2], { ao: 0.5 });
  for (const t of [0, 180]) {
    g.push()
      .turn(t)
      .move(0, 0, D / 2);
    s(g).plate([[-1.35, 2], [-0.95, 2], [-0.8, 2.35], [-0.4, 2.62], [0, 2.75], [0.4, 2.62], [0.8, 2.35], [0.95, 2], [1.35, 2], [1.1, 2.8], [0.55, 3.2], [0, 4], [-0.55, 3.2], [-1.1, 2.8]], 0.05, 0.14).pop(); // prettier-ignore
  }
  for (const q of [0, PI]) s(g, { age: 0.3 }).tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = q + t * PI * 1.5; return [cos(a) * (0.28 + t * 0.12), y - 0.1 + t * 1.3, sin(a) * 0.16, 0.13 - t * 0.02]; }), 7, { smooth: 2 }); // prettier-ignore
  g.push().move(0, y + 1, 0);
  for (let i = -4; i <= 4; i++) g.push().roll(-i * 13).plate([[-0.09, 0], [0.09, 0], [0.13, 0.7], [0.02, 1.05], [-0.1, 0.72]], 0, 0.1, { back: true }).pop(); // prettier-ignore
  g.pop();
  // the well itself
  g.ink('brick', 0xb0705a, { age: 0.3 }).round([[0.68, 0.12], [0.68, 0.98], [0.72, 1], [0.72, 1.08], [0.5, 1.08], [0.48, 0.3]], g.sides(24, 10)); // prettier-ignore
  g.ink('water', 0x1c2a28)
    .push()
    .move(0, 0.42, 0)
    .round(
      [
        [0.48, 0],
        [0, 0.001],
      ],
      12,
    )
    .pop();
}
void pedestal;
