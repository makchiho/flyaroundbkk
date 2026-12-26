// Phra That Phanom. Plan: outlines of the open map (walls, cloister, halls, road to the river); height 53 m and base 12.3 m after Wikipedia.
// From general knowledge of the building, without a plan of it: heights of the storeys, the line of the body, where the ornament sits.
// Guessed: the insides of the halls, the arch on the road to the river, the shape of the brick stupa on its island.
import { hall, sala, cloister, altar, offerings, frame, vase } from '../kit/halls.js';
import { chattra, that } from '../kit/chedi.js';
import { square, lotus, indented, stack, step } from '../kit/outline.js';
import { buddha, singha } from '../kit/figures.js';
import { bells, drum, belfry, lampPost, bench } from '../kit/parts.js';
import { roof, chofa } from '../kit/roof.js';
export { place } from './place.js';
const { min, max, sin, cos, PI, floor } = Math;
const WHITE = 0xf5f0e4, CREAM = 0xeee2c6, ROSE = 0xb0603c; // prettier-ignore
const white = (g, o) => g.ink('wash', WHITE, { age: 0.14, glow: 1, ...o });
const gold = (g, o) => g.ink('gold', undefined, { age: 0.12, glow: 1, ...o });
export function build(P) {
  P.flood(0xffe6bc, 1.5, 46);
  P.part('foot', { near: 320, close: 20 }, foot);
  P.part('body', { near: 420, close: 34 }, body);
  P.part('court', { near: 160, close: 0 }, (g) => court(P, g));
  P.part('rail', { close: 14 }, rails);
  P.part('hall of the crystal image', { close: 14 }, (g) => crystal(P, g));
  P.part('ordination hall', { close: 14 }, (g) => ordination(P, g));
  P.part('halls', { close: 12 }, halls);
  P.part('offerings', { near: 90, close: 14 }, gifts);
  // ---- the cloister: its outer walls stand a little askew, as on the map ----
  const seats = [];
  const side = (x, z, t, l, n) => { const r = (t * PI) / 180, m = Math.max(1, Math.round(l / 3.9)); for (let i = 0; i < m; i++) { const s = -l / 2 + ((i + 0.5) * l) / m; seats.push([x + s * cos(r) + 0.95 * sin(r), 0.6, z - s * sin(r) + 0.95 * cos(r), t, 1]); } P.part(n, { close: 10 }, function* (g) { g.push().move(x, 0, z).turn(t); yield* gallery(g, l); g.pop(); }); }; // prettier-ignore
  side(1.6, -39.2, 0, 87.6, 'cloister west');
  side(-43.3, 14.6, 90, 104, 'cloister south');
  side(41.4, 17.4, -94.2, 109, 'cloister north');
  side(-26.2, 69.6, 180, 32, 'cloister east left');
  side(23, 73.2, 184.5, 28.5, 'cloister east right');
  P.copies('images', { near: 22, close: 7, far: 120 }, (g) => { if (!g.level) return gold(g).push().loft([[0.6, 0], [0.5, 0.55], [0.55, 0.9], [0.3, 1.2], [0.1, 1.9]], square(2, 1.4)).pop(); gold(g, { age: 0.2 }).push().courses(square(1.25, 0.95), lotus(0.55, 0.07)).pop(); g.at(0, 0.55, 0, 0, 1, (g) => buddha(g, 1.35, { skin: 'gold', manner: 'lanna', pose: 'earth', base: 0.14 })); }, seats); // prettier-ignore
  P.part('gate', { near: 300, close: 16 }, (g) => gateway(g));
  P.part('river arch', { near: 260, close: 10 }, (g) => g.at(4.9, P.ground(4.9, 319), 319, 0, 1, arch));
  P.part('brick stupa', { near: 200, close: 0 }, (g) => g.at(91.8, P.ground(91.8, 246.5), 246.5, 0, 1, brick));
  life(P);
}
// ---------------------------------------------------------------- the tower ----
// heights of its parts
const Y1 = 1.5, Y2 = 10.4, Y3 = 17.6, Y4 = 20.4, Y5 = 43.4, TOP = 53.6; // prettier-ignore
function foot(g) {
  // steps, then two storeys like boxes one on the other, blind doors on all sides
  g.ink('granite', 0xb8a89c, { age: 0.25 }).courses(square(16.4), [[0, 0], [0, 0.5], [-0.7, 0.5], [-0.7, 1.0]]); // prettier-ignore
  white(g).push().move(0, 1, 0).courses(square(14.2), [[0, 0], [0, 0.2], [-0.35, 0.3], [-0.35, 0.5]]).pop(); // prettier-ignore
  storey(g, Y1, Y2, 6.16, 5.55, 5, true);
  storey(g, Y2, Y3, 5.15, 4.7, 4.2, false);
}
function storey(g, y0, y1, a, w, crown, low) {
  const h = y1 - y0, plan = indented(2 * w, 2, 0.06); // prettier-ignore
  g.push().move(0, y0, 0);
  white(g).courses(plan, [[a - w, 0], [a - w, h * 0.04], [a - w - 0.1, h * 0.05], [(a - w) * 0.5, h * 0.09, 0.8], [0.02, h * 0.12, 0.8], [0.02, h * 0.13], [0.14, h * 0.14], [0.14, h * 0.155], [0, h * 0.165], [0, h * 0.82], [0.08, h * 0.83], [0.08, h * 0.845], [0, h * 0.85], [0.06, h * 0.87], [0.32, h * 0.91, 0.8], [0.4, h * 0.935], [0.4, h * 0.95], [0.6, h * 0.965], [0.6, h], [-0.3, h]], { lid: true }); // prettier-ignore
  if (g.level)
    g.ring(4, (g) => {
      // borders of gilded leaves under the cornice and over the foot
      g.at(0, h * 0.85, w + 0.02, 0, 1, (g) => { g.ink('petal', undefined, { age: 0.1, glow: 1 }); const n = g.sides(18, 9), u = (2 * w * 0.82) / n; for (let i = 0; i < n; i++) g.at(-w * 0.82 + (i + 0.5) * u, 0, 0, 0, 1, (g) => (g.close ? g.plate([[-u * 0.46, 0], [u * 0.46, 0], [u * 0.36, -u * 0.6], [0, -u * 1.15], [-u * 0.36, -u * 0.6]].reverse(), 0.01, 0.05) : g.quad([0, -u * 1.15, 0.03], [u * 0.46, 0, 0.05], [0, 0.01, 0.05], [-u * 0.46, 0, 0.05], { E: false }))); }); // prettier-ignore
      // corner posts and panels of carved brick washed with colour, edged with gold
      g.both((g) => {
        g.ink('carved', ROSE, { age: 0.12, glow: 1 }).box(w * 0.76, h * 0.17, w + 0.03, w * 0.2, h * 0.645, 0.16);
        g.box(w * 0.46, h * 0.17, w + 0.03, w * 0.17, h * 0.645, 0.12);
        if (g.fine) { gold(g); for (const [x, b] of [[0.76, 0.2], [0.46, 0.17]]) { for (const q of [-1, 1]) g.box(w * (x + (q * b) / 2), h * 0.17, w + 0.1, 0.07, h * 0.645, 0.09); g.box(w * x, h * 0.17, w + 0.1, w * b, 0.1, 0.1).box(w * x, h * 0.8, w + 0.1, w * b, 0.1, 0.1, { under: true }); } } // prettier-ignore
      });
      // the blind door: a red leaf with gold, an arch of flames in three steps
      const dw = w * 0.36, dh = h * (low ? 0.46 : 0.44); // prettier-ignore
      g.at(0, h * 0.14, w, 0, 1, (g) => {
        g.ink('door', 0x7a1a12, { age: 0.1, glow: 1 }).box(0, 0, 0.06, dw, dh, 0.14);
        gold(g).both((g) =>
          g.box(dw * 0.62, 0, 0.12, dw * 0.24, dh * 1.02, 0.34).box(dw * 0.62, dh * 1.02, 0.12, dw * 0.32, 0.14, 0.42),
        );
        if (g.fine) g.box(0, 0, 0.1, 0.07, dh, 0.14);
        flames(g, dw * 1.65, h * 0.31, dh * 1.02 + 0.12);
      });
    });
  else
    g.ring(4, (g) => {
      const q = (x, l, y, k) => g.quad([x - l / 2, y * h, w + 0.04], [x + l / 2, y * h, w + 0.04], [x + l / 2, (y + k) * h, w + 0.04], [x - l / 2, (y + k) * h, w + 0.04], { E: false }); // prettier-ignore
      g.ink('carved', ROSE, { glow: 1 }).both(() => (q(w * 0.76, w * 0.2, 0.17, 0.64), q(w * 0.46, w * 0.17, 0.17, 0.64)));
      g.ink('kanok', undefined, { glow: 1 });
      q(0, w * 0.5, 0.14, 0.62);
    });
  g.pop();
}
// an arch of flames w wide and h high at y: a leaf-shaped field with tongues along its edge
function flames(g, w, h, y) {
  const E = (k, t = 1) => [(w / 2) * t * (1 - k) ** 0.62 * (1 + 0.25 * sin(k * PI)), y + h * k]; // prettier-ignore
  const n = g.sides(9, 4), R = Array.from({ length: n + 1 }, (_, i) => E(i / n)); // prettier-ignore
  g.ink('kanok', undefined, { age: 0.1, glow: 1 });
  const out = [...R, ...R.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; // prettier-ignore
  g.plate(out, 0.16, 0.18);
  if (!g.fine) return;
  gold(g);
  g.both((g) =>
    g.tube(
      R.map(([x, y]) => [x, y, 0.28, 0.045 * h ** 0.5]),
      5,
    ),
  );
  for (let i = 0; i < n; i++) g.both((g) => { const [x, v] = E((i + 0.4) / n), [p, q] = E((i + 0.9) / n), s = h * 0.13, a = Math.atan2(q - v, p - x); g.tube([[x, v, 0.24, s * 0.26], [x + s * 0.5 * sin(a), v - s * 0.5 * cos(a), 0.24, s * 0.22], [x + s * 0.8 * sin(a) + s * 0.3 * cos(a), v - s * 0.8 * cos(a) + s * 0.55 * sin(a), 0.24, s * 0.1], [x + s * 0.7 * sin(a) + s * 0.8 * cos(a), v - s * 0.7 * cos(a) + s * 1.15 * sin(a), 0.24, 0]], 4, { flat: 0.7 }); }); // prettier-ignore
  g.tube(
    [
      [0, y + h * 0.95, 0.24, h * 0.05],
      [0, y + h * 1.18, 0.24, 0],
    ],
    5,
  );
}
// the line of the body: [half width, share of its height]
const LINE = [[2.9, 0], [3.4, 0.02], [3.84, 0.05], [3.95, 0.085], [3.72, 0.14], [3.3, 0.2], [2.98, 0.27], [2.66, 0.37], [2.38, 0.5], [2.12, 0.65], [1.88, 0.8], [1.66, 0.92], [1.42, 1]]; // prettier-ignore
const wide = (k) => { for (let i = 0; i + 1 < LINE.length; i++) if (k <= LINE[i + 1][1]) return LINE[i][0] + ((LINE[i + 1][0] - LINE[i][0]) * (k - LINE[i][1])) / (LINE[i + 1][1] - LINE[i][1]); return 1.42; }; // prettier-ignore
function* body(g) {
  const L = Y5 - Y4; // prettier-ignore
  // cushions of lotus between the boxes and the body
  white(g).push().move(0, Y3, 0).courses(indented(8.2, 2, 0.06), [[0.25, 0], [0.25, 0.25], [0, 0.45], [-0.3, 0.9, 0.8], [-0.3, 1.05], [-0.1, 1.2], [-0.1, 1.35], [-0.55, 1.5], [-0.7, 1.9, 0.8], [-0.7, 2.05], [-0.42, 2.3], [-0.42, 2.5], [-0.9, 2.8]]).pop(); // prettier-ignore
  if (g.level) for (const [y, w, u] of [[Y3 + 0.45, 4.08, 0.5], [Y3 + 1.5, 3.55, 0.45], [Y4 - 0.3, 3.68, 0.44]]) g.ring(4, (g) => petals(g, y, w, u)); // prettier-ignore
  yield;
  white(g, { age: 0.1 }).push().move(0, Y4, 0).loft(LINE.map(([a, k]) => [a, k * L]), indented(2, 2, 0.07)).pop(); // prettier-ignore
  if (g.level) {
    for (let r = 0; r < 4; r++) {
      g.push().move(0, Y4, 0).turn(r * 90);
      climber(g, L);
      g.pop();
      yield;
    }
  } else g.ring(4, (g) => { g.ink('kanok', undefined, { glow: 1 }); for (const [p, q] of [[0.03, 0.5], [0.5, 0.97]]) { const W = (k) => wide(k) * 0.3 * (1 - k * 0.45); g.quad([-W(p), Y4 + p * L, wide(p) + 0.05], [W(p), Y4 + p * L, wide(p) + 0.05], [W(q), Y4 + q * L, wide(q) + 0.05], [-W(q), Y4 + q * L, wide(q) + 0.05]); } }); // prettier-ignore
  // the golden head: a lotus, a small gourd of its own, the spire
  const y = Y5, s = TOP - Y5; // prettier-ignore
  gold(g).push().move(0, y, 0).courses(square(2.9), [[0.05, 0], [0.32, 0.18], [0.32, 0.4], [0.05, 0.6], [-0.2, 0.95, 0.8], [-0.2, 1.1], [0.06, 1.35], [0.06, 1.55], [-0.4, 1.75]]).pop(); // prettier-ignore
  g.push().move(0, y + 1.75, 0).loft([[0.8, 0], [1.0, 0.25], [1.03, 0.6], [0.88, 1.1], [0.72, 1.8], [0.6, 2.7], [0.46, 3.7], [0.36, 4.4], [0.44, 4.55], [0.44, 4.7], [0.28, 4.95], [0.32, 5.2], [0.24, 5.9], [0.13, 7], [0.06, 8], [0.03, s - 1.75]], indented(2, 1, 0.12)).pop(); // prettier-ignore
  if (g.fine) g.ring(4, (g) => (petals(g, y + 0.95, 1.22, 0.24), petals(g, y + 1.9, 0.95, 0.22)));
  // the parasol of seven tiers
  g.at(0, TOP - 2.6, 0, 0, 1, (g) => chattra(g, 0.86, 5.6, 7));
}
// a row of upright gilt petals along a side w from the middle, u wide each
function petals(g, y, w, u, up = 1) {
  g.ink('petal', undefined, { age: 0.1, glow: 1 });
  const n = max(3, floor((2 * w * 0.9) / u)), e = (2 * w * 0.9) / n; // prettier-ignore
  if (!g.fine) return g;
  for (let i = 0; i < n; i++) g.at(-w * 0.9 + (i + 0.5) * e, y, w, 0, 1, (g) => (g.close ? g.plate([[-e * 0.46, 0], [e * 0.46, 0], [e * 0.44, e * 0.5], [e * 0.2, e * 0.95], [0, e * 1.2], [-e * 0.2, e * 0.95], [-e * 0.44, e * 0.5]], 0.09, 0.06) : g.quad([-e * 0.46, 0, 0.05], [e * 0.46, 0, 0.05], [e * 0.08, e * 1.15, 0.1], [-e * 0.08, e * 1.15, 0.1], { E: false }))); // prettier-ignore
  return g;
}
// the plant of gold that climbs a face: a vase, leaves in pairs that grow smaller, a flower between each pair, and a line along the edges
function climber(g, L) {
  const at = (x, k, out = 0.05) => [x, k * L, wide(min(1, k)) * 1.005 + out]; // prettier-ignore
  g.ink('kanok', undefined, { age: 0.08, glow: 1 });
  const strip = (x0, x1, n, off) => { for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, a = wide(p), b = wide(q); g.quad(at(x0 * a, p, off), at(x1 * a, p, off), at(x1 * b, q, off), at(x0 * b, q, off), { E: false }); } }; // prettier-ignore
  const n = g.sides(26, 13); // prettier-ignore
  strip(0.72, 0.83, n, 0.03);
  strip(-0.83, -0.72, n, 0.03);
  if (!g.fine) return strip(-0.2, 0.2, n, 0.03);
  gold(g);
  const leaf = (x, k, s, a, w = 0.3) => {
    // a leaf that curls outwards: from x, k along the angle a (0 up, 90 right)
    const c = (a * PI) / 180, P = [], m = g.close ? 7 : 4, y = k * L; // prettier-ignore
    for (let i = 0; i <= m; i++) { const t = i / m, b = c + t * t * 1.5 * Math.sign(a || 1) * (a ? 1 : 0), X = x + s * (sin(c) * t * 0.9 + sin(b) * t * 0.25), Y = y + s * (cos(c) * t * 0.9 + cos(b) * t * 0.25), K = Y / L; P.push([X, Y, wide(max(0, min(1, K))) + 0.05, s * w * sin(PI * min(1, 0.12 + t * 0.88)) ** 0.8 * (1 - t * 0.35)]); } // prettier-ignore
    P[m][3] = 0;
    g.tube(P, g.close ? 7 : 5, { flat: 0.28, up: [0, 0, 1], caps: false });
  };
  // the vase
  const v = wide(0.06); // prettier-ignore
  leaf(0, 0.012, v * 0.5, 0, 0.5);
  for (const a of [38, 70, 100]) (leaf(0, 0.03, v * 0.62, a, 0.24), leaf(0, 0.03, v * 0.62, -a, 0.24));
  const m = 13; // prettier-ignore
  for (let i = 0; i < m; i++) {
    const k = 0.085 + 0.88 * (1 - (1 - i / m) ** 1.12), s = wide(k) * 0.46 * (1 - 0.25 * (i / m)); // prettier-ignore
    leaf(0, k, s * 1.05, 0, 0.3);
    for (const a of [46, 82]) (leaf(0, k, s, a), leaf(0, k, s, -a));
    if (g.close) (leaf(0, k + 0.012, s * 0.62, 24, 0.22), leaf(0, k + 0.012, s * 0.62, -24, 0.22));
    // buds beside it, half way to the edge
    for (const q of [-1, 1]) leaf(q * wide(k) * 0.6, k + 0.012, s * 0.42, 0, 0.42);
  }
}
// ---------------------------------------------------------------- the court ----
function court(P, g) {
  const plan = [[-39.2, -35], [42.5, -35], [35, 69.5], [-39.6, 66]]; // prettier-ignore
  P.paving(g, plan, { mat: 'granite', y: 0.04 });
  P.paving(g, [[-9, 64], [8, 64], [8, 84], [-9, 84]], { mat: 'granite', y: 0.045 }); // prettier-ignore
  // darker lines round the tower, where people walk with candles
  g.ink('granite', 0x7a4a40, { age: 0.2 });
  for (const w of [12.4, 18.9])
    g.ring(4, (g) => g.quad([-w - 0.5, 0.075, w + 0.5], [w + 0.5, 0.075, w + 0.5], [w, 0.075, w], [-w, 0.075, w]));
  // beds with clipped bushes between wall and halls
  for (const [x, z, w, l] of [
    [-27, 14, 5, 12],
    [26, 8, 5, 14],
    [24, -26, 14, 5],
    [-20, -27, 16, 4],
    [12, 29, 6, 5],
    [-24.5, 28, 4, 5],
  ]) {
    // prettier-ignore
    g.ink('granite', 0xb0a090, { age: 0.3 }).box(x, 0, z, w + 0.5, 0.3, l + 0.5);
    g.ink('leaf', 0x4a6a2c, { q: 0.5 }).box(x, 0.3, z, w, 0.45, l, { top: 0.96 });
  }
}
function rails(g) {
  // two low walls round the tower: white with gilt buds; a gate in the middle of each side of the outer one
  for (const [w, h, step, gate] of [
    [13.2, 1, 2.2, 1.6],
    [20.2, 1.25, 2.9, 2],
  ])
    // prettier-ignore
    g.ring(4, (g) => {
      g.both((g) => {
        const l = w - gate, n = max(2, Math.round(l / step)); // prettier-ignore
        white(g, { age: 0.25, glow: 0.8 }).box(gate + l / 2, 0, w, l, 0.28, 0.42).box(gate + l / 2, h - 0.16, w, l, 0.16, 0.34, { under: true }); // prettier-ignore
        for (let i = 0; i <= n; i++) {
          const x = gate + (l * i) / n;
          white(g, { age: 0.25, glow: 0.8 }).box(x, 0, w, 0.4, h + 0.12, 0.4);
          gold(g).push().move(x, h + 0.12, w).round([[0.16, 0], [0.19, 0.06], [0.2, 0.16], [0.13, 0.3], [0.05, 0.4], [0, 0.5]], 8).pop(); // prettier-ignore
          if (i < n && g.fine) for (let j = 1; j < 5; j++) g.ink('gold', undefined, { age: 0.3, glow: 0.7 }).box(x + (l / n) * (j / 5), 0.28, w, 0.05, h - 0.44, 0.05, { no: 'yY' }); // prettier-ignore
        }
      });
      if (w > 15) {
        // a small gate with a gilt gable
        white(g, { age: 0.15 }).both((g) => g.push().move(gate - 0.1, 0, w).courses(square(0.62), [[0.1, 0], [0.1, 0.25], [0, 0.35], [0, 2.7], [0.12, 2.85], [0.12, 3.05]]).pop()); // prettier-ignore
        g.box(0, 2.95, w, gate * 2 + 0.8, 0.24, 0.6, { under: true });
        for (const t of [0, 180]) g.at(0, 3.15, w, t, 1, (g) => flames(g, gate * 2.1, 1.5, 0));
      }
    });
}
// ---------------------------------------------------------------- halls ----
const TILES = { field: 0xc2541e, border: 'green' };
function* crystal(P, g) {
  // the hall before the tower; pilgrims kneel in it with the tower behind the image
  g.push().move(0.4, 0, 42.4);
  hall(g, { style: 'central', w: 10, l: 19.8, floor: 1.1, wall: 4.9, bays: 6, porch: [1, 0], aisles: 0, front: 1, back: 0, steps: 4, walls: ['wash', WHITE, { age: 0.2, glow: 0.8 }], roof: { ...TILES, front: 2, back: 1 }, altar: (g) => altar(g, 5.4, 2.1, { manner: 'lanna', pose: 'earth', robe: 0xe08a1e }) }); // prettier-ignore
  yield;
  g.pop();
}
function* ordination(P, g) {
  g.push().move(-14.4, 0, 36.4);
  hall(g, { style: 'central', w: 9.8, l: 20, floor: 1.0, wall: 4.7, bays: 7, porch: [1, 1], aisles: 0, front: 1, back: 1, steps: 3.4, walls: ['wash', CREAM, { age: 0.25, glow: 0.7 }], roof: { ...TILES }, altar: (g) => altar(g, 4.6, 2.3, { manner: 'lanna' }) }); // prettier-ignore
  yield;
  g.pop();
}
function* halls(g) {
  // open salas along the sides of the court
  const open = (x, z, t, w, l, bays, o) => g.at(x, 0, z, t, 1, (g) => sala(g, { w, l, bays, floor: 0.45, wall: 3.4, roof: { ...TILES }, columns: { mat: 'wash', kind: 'redent' }, ...o })); // prettier-ignore
  open(28.6, 37.3, -86, 8.6, 16.6, 4, { altar: (g) => altar(g, 3.4, 1.7, { manner: 'lanna' }) });
  yield;
  open(-31.7, 48.8, 90, 6.6, 13, 3);
  yield;
  open(26.9, 55.5, -86, 8, 11, 3);
  yield;
  open(32.6, -9.5, -90, 4.2, 8.2, 2);
  open(-31.8, 3.5, 90, 4.2, 8, 2);
  yield;
  g.at(-28.8, 0, -22.4, 90, 1, (g) => belfry(g, 3.4, 9.5));
  g.at(14.3, 0, 60.4, 180, 1, (g) => bells(g, 9, { gap: 0.95, h: 2 }));
}
function gifts(g) {
  // before the front gate of the inner wall: trays of candles, incense, flowers, mats to kneel on
  for (const [x, z, t] of [
    [-4.4, 23, 0],
    [4.4, 23, 0],
    [0, 15.4, 0],
  ])
    g.at(x, 0.08, z, t, 1, (g) => {
      // prettier-ignore
      g.ink('lacquer', 0x6a1a14, { age: 0.2 }).box(0, 0, 0, 4.2, 0.72, 0.9, { top: 0.98 });
      gold(g, { age: 0.3 }).box(0, 0.72, 0, 4.4, 0.06, 1.05, { under: true });
      offerings(g.push().move(0, 0.78, 0), 3.8);
      g.pop();
    });
  g.solid(false).ink('cloth', 0x8a241c, { age: 0.2 }).box(0, 0.08, 26.3, 9, 0.02, 4.2).solid(true);
  g.both((g) => g.at(3.6, 0.05, 21.6, 0, 1, (g) => singha(g, 1.9, { skin: 'stucco' })));
  for (const [x, z, t] of [[-24, 21.8, 180], [24, 21.8, 180], [-10, 29, 0], [10.5, 25, 0]]) g.at(x, 0.04, z, t, 1, (g) => bench(g, 2)); // prettier-ignore
}
function* gallery(g, l) {
  // along the wall sit the images; a roof of orange tiles hangs over them, and over a walk behind the wall
  cloister(g, l, { d: 5.2, h: 3.5, bay: 3.9, floor: 0.6, close: false, roof: { ...TILES, h: 3.1, chofa: 'naga', board: 'gold', comb: 0.7 } }); // prettier-ignore
  // the wall behind them, with a foot, piers and blind windows on the outside
  const n = Math.round(l / 3.9);
  g.ink('wash', CREAM, { age: 0.3, glow: 0.6 }).box(0, 0, -0.2, l, 4.4, 0.4);
  if (g.level) {
    white(g, { age: 0.35, glow: 0.7 })
      .box(0, 0, -0.5, l, 0.7, 0.3, { top: [1, 0.7] })
      .box(0, 4, -0.48, l, 0.3, 0.2, { under: true });
    for (let i = 0; i <= n; i++) g.box(min(l / 2 - 0.25, max(0.25 - l / 2, -l / 2 + (i * l) / n)), 0.6, -0.48, 0.5, 3.5, 0.2);
    for (let i = 0; i < n; i++) g.at(-l / 2 + ((i + 0.5) * l) / n, 1.5, -0.4, 180, 1, (g) => (g.ink('door', 0x7a1a12, { age: 0.2, glow: 0.5 }).box(0, 0, 0.03, 0.95, 1.6, 0.06), frame(g, 0.95, 1.6, { leaves: null, crown: 'flame', skin: 'gold' }))); // prettier-ignore
  }
  yield;
  if (!g.fine) return;
  // a gilt border on the wall, dark panels behind the images
  g.ink('door', 0x7a1a12, { age: 0.15, glow: 0.4 });
  for (let i = 0; i < n; i++) g.box(-l / 2 + ((i + 0.5) * l) / n, 1.25, 0.03, 1.9, 2.3, 0.06);
  g.ink('kanok', undefined, { age: 0.15, glow: 0.5 }).box(0, 3.75, 0.03, l, 0.35, 0.06);
  white(g, { age: 0.3 }).box(0, 3.7, 4.8, l - 0.5, 0.3, 0.3, { under: true });
}
function* gateway(g) {
  // the gate to the river: a white hall with three ways through and a stepped roof of orange tiles
  g.push().move(-0.4, 0, 71.4).turn(1.5);
  const x = [8.2, 2.9]; // prettier-ignore
  g.both((g) => {
    for (const a of x) for (const z of [2.6, -2.6]) white(g, { age: 0.2 }).push().move(a, 0, z).courses(indented(1.25, 1, 0.12), [[0.18, 0], [0.18, 0.4], [0.05, 0.6], [0, 0.65], [0, 5], [0.12, 5.15], [0.12, 5.4], [0.22, 5.6], [0.22, 5.9]]).pop(); // prettier-ignore
    white(g, { age: 0.2 }).box(8.2, 0, 0, 0.7, 5.9, 4.6);
    if (g.fine) for (const z of [2.6, -2.6]) g.at(5.5, 4.2, z + (z > 0 ? 0.5 : -0.5), z > 0 ? 0 : 180, 1, (g) => flames(g, 4.2, 1.5, 0)); // prettier-ignore
  });
  for (const z of [2.6, -2.6]) g.box(0, 5.5, z, 17.4, 0.6, 0.8, { under: true });
  g.ink('stencil', 0x7a1a14, {}).box(0, 5.9, 0, 16.4, 0.1, 5.4, { under: true });
  yield;
  // a long roof across, and a gable to front and back over the middle way
  g.push().turn(90);
  roof(g, { style: 'central', ...TILES, w: 7.6, l: 19, y: 5.8, h: 3.5, laps: 2, front: 2, back: 2, runs: [2, 2] });
  g.pop();
  yield;
  roof(g, { style: 'central', ...TILES, w: 7, l: 8.8, y: 6.9, h: 4.6, laps: 2, front: 1, back: 1, runs: [0.7, 0.7] });
  yield;
  gold(g).at(0, 11.3, 0, 0, 1, (g) => (g.courses(square(0.9), lotus(0.6, 0.12)), g.at(0, 0.6, 0, 0, 1, (g) => that(g, 4.6, { skin: 'gold', foot: 0.2, base: 0.2, parasol: false })))); // prettier-ignore
  g.pop();
}
// the arch over the road to the river: white, three openings, the middle one high, a small tower of the same kind as the great one on top
function arch(g) {
  const W = 11.6, c = (w, h, n = g.sides(10, 5)) => Array.from({ length: n + 1 }, (_, i) => [-(w / 2) * cos((i / n) * PI), h - w / 2 + (w / 2) * sin((i / n) * PI)]); // prettier-ignore
  white(g, { age: 0.35 });
  const mid = c(6, 6.6), out = [[-W, 0], [-W, 7.2], [-6, 7.2], [-6, 8.4], [6, 8.4], [6, 7.2], [W, 7.2], [W, 0], [3, 0], ...mid.reverse(), [-3, 0]].reverse(); // prettier-ignore
  const holes = [-1, 1].map((q) => [[q * 7.2 - 1.3, 0.02], [q * 7.2 + 1.3, 0.02], ...c(2.6, 4.4).reverse().map(([x, y]) => [q * 7.2 + x, y])]); // prettier-ignore
  g.plate(out, 1, 2, { holes });
  g.both((g) => {
    for (const x of [3.9, 5.3, 9.3, 11]) g.push().move(x, 0, 0).courses(square(0.8, 2.6), [[0.12, 0], [0.12, 0.6], [0, 0.8], [0, 6.2], [0.14, 6.5], [0.14, 6.8]]).pop(); // prettier-ignore
    g.box(8.8, 7.2, 0, 6, 0.4, 2.8, { under: true }).box(8.8, 7.6, 0, 4.4, 0.8, 1.8, { top: 0.9 });
    g.at(10.4, 7.6, 0, 0, 1, (g) => that(g, 3.6, { skin: 'wash', foot: 0.3, parasol: false }));
  });
  g.box(0, 8.4, 0, 13, 0.45, 2.9, { under: true });
  g.push().move(0, 8.85, 0).courses(square(9, 2.2), [[0, 0], [0, 0.9], [-0.8, 1.0], [-0.8, 1.7], [-1.6, 1.8]]).pop(); // prettier-ignore
  for (const t of [0, 180]) g.at(0, 8.8, 0, t, 1, (g) => (g.move(0, 0, 1.05), flames(g, 5, 2, 0)));
  g.at(0, 10.6, 0, 0, 1, (g) => that(g, 6.4, { skin: 'wash', foot: 0.3 }));
}
function brick(g) {
  // the stupa of the old bricks, gathered after the fall, on an island in the pond
  g.ink('granite', 0xb0a498, { age: 0.4 }).courses(square(14.6), [
    [0, 0],
    [0, 0.4],
    [-0.6, 0.4],
    [-0.6, 0.8],
  ]);
  g.at(0, 0.8, 0, 0, 1, (g) => that(g, 15, { skin: 'brick', foot: 0.62, base: 0.42, flowers: false, parasol: false, o: { p: 0.25, q: 0.1, age: 0.4 } })); // prettier-ignore
}
function life(P) {
  for (const [x, z, h, k] of [[-31, -14, 9, 'fig'], [33, 14, 8, 'frangipani'], [33, 22, 7, 'frangipani'], [-32, 18, 8, 'frangipani'], [-32, 28, 9, 'mast'], [18, 29, 7, 'frangipani'], [30, -26, 9, 'mango'], [-14, 82, 11, 'rain'], [13, 84, 11, 'rain'], [-26, 82, 10, 'tamarind'], [28, 84, 10, 'tamarind']]) P.tree(k, x, z, h, { turn: x * 40 }); // prettier-ignore
  for (let i = 0; i < 9; i++) for (const q of [-1, 1]) P.tree('coconut', q * 11 + 0.8 + i * 0.4, 104 + i * 25, 9 + ((i * 7 + q) % 4), { turn: i * 70 }); // prettier-ignore
  P.crowd(0, 27, 12, 4.5, { turn: 180 });
  P.crowd(-8, 58, 7, 4);
  P.crowd(8, 52, 6, 3.5);
  P.crowd(0, 82, 9, 6);
  P.walk([[-15.8, 15.8], [-15.8, -15.8], [15.8, -15.8], [15.8, 15.8], [-15.8, 15.8]], { width: 2.4, perMetre: 0.22 }); // prettier-ignore
  P.walk([[1, 88], [3, 180], [4.6, 300]], { width: 5, perMetre: 0.05 }); // prettier-ignore
  for (const [x, z] of [[-13, 13], [13, 13], [13, -13], [-13, -13], [0, 24], [0, -24], [-24, 0], [24, 0]]) P.lamp(x, 1.4, z, 0.8, 0xffdca0); // prettier-ignore
  for (const [x, z] of [[-10, 54], [10, 54], [0, 62], [-24, 40], [22, 32]]) P.lamp(x, 3.4, z, 0.6, 0xffd8a0); // prettier-ignore
  for (let i = 0; i < 10; i++) for (const q of [-1, 1]) P.lamp(q * 7 + 0.8 + i * 0.4, 4.2, 92 + i * 24, 0.6, 0xffd090); // prettier-ignore
  P.sound('bells', 0, 48, 0, { r: 60 });
  P.sound('chant', 0, 2, 42, { r: 30 });
  P.point({ id: 'tower', name: 'Phra That Phanom', local: 'พระธาตุพนม', x: 0, z: 26, r: 6, kind: 'shrine', about: 'Pilgrims from both banks of the Mekong bring flowers, incense and candles and walk round the tower three times. Those born in the year of the monkey should come once in their lives.' }); // prettier-ignore
  P.point({ id: 'round', name: 'Three times round', local: 'เวียนเทียน', x: 15.8, z: 0, r: 4, kind: 'walk', about: 'Keep the tower at your right hand. On the full moon of the third month hundreds of thousands come here for the great fair.' }); // prettier-ignore
  P.point({ id: 'cloister', name: 'The cloister', local: 'พระระเบียง', x: -36, z: 10, r: 5, kind: 'view', about: 'A covered walk runs round the whole court, and gilded images sit along its wall.' }); // prettier-ignore
  P.point({ id: 'bricks', name: 'The old bricks', local: 'สถูปอิฐพระธาตุพนมองค์เดิม', x: 91.8, z: 257, r: 5, kind: 'view', about: 'When the tower fell in 1975, its bricks were gathered with care. They rest here, on an island in the pond.' }); // prettier-ignore
}
