// Small things of the beach town: signs of glass tubes, tuk-tuks, umbrellas, a life guard's tower.
import { COPY } from '../kit/mats.js';
const { sin, cos, PI } = Math;
const ring = (x, y, r, a = 0, b = 360, n = 14, k = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * PI) / 180; return [x + r * cos(t), y + r * k * sin(t)]; }); // prettier-ignore
// drawn as lines in a square of 2 by 2 about its middle: [colour, line, line ...]
const PINK = 0xff3f8f, BLUE = 0x35c8ff, GREEN = 0x4dff8a, GOLD = 0xffb52e, RED = 0xff4030, WHITE = 0xfff2d8, VIOLET = 0xb060ff; // prettier-ignore
export const NEON = {
  palm: [[GOLD, [[-0.1, -1], [0.02, -0.4], [0.05, 0.25]], [[0.1, -1], [0.16, -0.4], [0.12, 0.25]]], [GREEN, ...[-150, -200, -245, 20, -25, 65].map((a) => { const c = cos((a * PI) / 180), s = sin((a * PI) / 180); return [[0.08, 0.28], [0.08 + c * 0.5, 0.42 + s * 0.45], [0.08 + c * 0.9, 0.2 + s * 0.55]]; })]],
  glass: [[BLUE, [[-0.7, 0.7], [0, -0.1], [0.7, 0.7], [-0.7, 0.7]], [[0, -0.1], [0, -0.85]], [[-0.4, -0.9], [0.4, -0.9]]], [PINK, [[-0.45, 0.45], [0.45, 0.45]], [[0.1, 0.3], [0.65, 1.1]]], [RED, ring(-0.1, 0.55, 0.14)]],
  guitar: [[GOLD, ring(-0.35, -0.5, 0.42, 60, 330), ring(-0.02, -0.12, 0.27, -70, 170)], [WHITE, [[0.12, 0.05], [0.75, 0.8]], [[0.65, 0.92], [0.9, 0.66]]], [PINK, ring(-0.25, -0.38, 0.14)]],
  note: [[VIOLET, ring(-0.5, -0.6, 0.25, 0, 360, 14, 0.75), ring(0.4, -0.45, 0.25, 0, 360, 14, 0.75), [[-0.26, -0.6], [-0.26, 0.6], [0.64, 0.8], [0.64, -0.45]], [[-0.26, 0.38], [0.64, 0.58]]]],
  fish: [[BLUE, ring(-0.1, 0, 0.62, 25, 335, 18, 0.62)], [GOLD, [[0.46, 0.17], [0.95, 0.5], [0.8, 0], [0.95, -0.5], [0.46, -0.17]], [[-0.25, 0.36], [0.05, 0.7], [0.25, 0.32]]], [WHITE, ring(-0.45, 0.12, 0.07, 0, 360, 8)]],
  crab: [[RED, ring(0, -0.1, 0.5, 0, 360, 18, 0.62), ring(-0.75, 0.55, 0.24, 20, 320), ring(0.75, 0.55, 0.24, -140, 160), [[-0.45, 0.05], [-0.7, 0.32]], [[0.45, 0.05], [0.7, 0.32]], [[-0.45, -0.25], [-0.85, -0.45]], [[0.45, -0.25], [0.85, -0.45]], [[-0.35, -0.36], [-0.65, -0.75]], [[0.35, -0.36], [0.65, -0.75]]], [WHITE, ring(-0.16, 0.3, 0.07, 0, 360, 8), ring(0.16, 0.3, 0.07, 0, 360, 8)]],
  star: [[GOLD, Array.from({ length: 11 }, (_, i) => { const r = i % 2 ? 0.4 : 0.95, a = (i * 36 + 90) * (PI / 180); return [r * cos(a), r * sin(a)]; })]],
  sun: [[GOLD, ring(0, 0, 0.42, 0, 180), ...[20, 55, 90, 125, 160].map((a) => [[0.56, a], [0.88, a]].map(([r, t]) => [r * cos((t * PI) / 180), r * sin((t * PI) / 180)]))], [BLUE, Array.from({ length: 13 }, (_, i) => [-0.9 + i * 0.15, -0.15 + 0.1 * sin(i * 1.4)]), Array.from({ length: 13 }, (_, i) => [-0.9 + i * 0.15, -0.45 + 0.1 * sin(i * 1.4 + 1)])]],
  bolt: [[GOLD, [[0.2, 1], [-0.45, -0.05], [0.05, -0.05], [-0.2, -1], [0.5, 0.2], [0, 0.2], [0.2, 1]]]],
  lotus: [[PINK, [[0, -0.6], [-0.28, 0], [0, 0.8], [0.28, 0], [0, -0.6]], [[0, -0.6], [-0.75, -0.1], [-0.6, 0.55], [-0.2, 0.15]], [[0, -0.6], [0.75, -0.1], [0.6, 0.55], [0.2, 0.15]]], [GREEN, [[-0.9, -0.55], [0, -0.72], [0.9, -0.55]]]],
  gecko: [[GREEN, [[-0.2, 0.95], [0.12, 0.8], [0.16, 0.5], [0.3, 0.1], [0.12, -0.35], [0.3, -0.7], [0.75, -0.75], [0.7, -0.45]], [[-0.2, 0.95], [-0.24, 0.6], [-0.05, 0.35], [-0.08, -0.05], [-0.08, -0.45], [0.1, -0.9], [0.75, -0.95]], [[0.2, 0.42], [0.65, 0.55], [0.75, 0.8]], [[-0.1, 0.35], [-0.55, 0.25], [-0.65, 0]], [[0.22, -0.1], [0.65, -0.2]], [[-0.08, -0.3], [-0.55, -0.4], [-0.6, -0.65]]]],
  cone: [[GOLD, [[-0.42, 0.1], [0, -1], [0.42, 0.1], [-0.42, 0.1]], [[-0.2, -0.45], [0.3, -0.2]], [[0.2, -0.45], [-0.3, -0.2]]], [PINK, ring(0, 0.2, 0.42, 0, 180)], [WHITE, ring(0, 0.6, 0.28, -20, 200)]],
}; // prettier-ignore
/** a sign of bent glass, d wide, its middle at 0, 0, 0 on a wall at z = 0; q: how it blinks */
export function neon(g, name, d, q = 0) {
  g.solid(false);
  for (const [c, ...lines] of NEON[name]) {
    g.ink('neon', c, { q });
    for (const L of lines) {
      if (g.fine) g.tube(L.map(([x, y]) => [(x * d) / 2, (y * d) / 2, 0.07, 0.022 + d * 0.006]), 5, { caps: false });
      else for (let i = 1; i < L.length; i += 2) { const a = L[i - 1], b = L[Math.min(L.length - 1, i + 1)], w = d * 0.02; g.quad([(a[0] * d) / 2 - w, (a[1] * d) / 2 - w, 0.07], [(b[0] * d) / 2 + w, (b[1] * d) / 2 - w, 0.07], [(b[0] * d) / 2 + w, (b[1] * d) / 2 + w, 0.07], [(a[0] * d) / 2 - w, (a[1] * d) / 2 + w, 0.07], { E: false }); } // prettier-ignore
    }
  }
  return g.solid(true);
}
/** the tuk-tuk of Phuket: a small van with an open cabin behind, lit inside; 3.2 m long, its nose to +z */
export function tuktuk(g, colour) {
  const wheel = (x, z) => g.at(x, 0.27, z, 0, 1, (g) => g.push().roll(90).ink('plain', 0x1c1c1c).round([[0, -0.08], [0.27, -0.08], [0.27, 0.08], [0, 0.08]], g.sides(16, 7)).ink('steel').round([[0.15, 0.085], [0, 0.1]], g.sides(10, 5)).round([[0, -0.1], [0.15, -0.085]], g.sides(10, 5)).pop()); // prettier-ignore
  for (const x of [-0.62, 0.62]) for (const z of [1.0, -0.95]) wheel(x, z); // prettier-ignore
  const body = () => g.ink('glaze', colour, { age: 0.15, glow: 0.3 });
  // nose and cab
  body().push().roll(0);
  const side = [
    [0.28, 1.5],
    [0.28, 0.35],
    [1.02, 0.35],
    [1.02, 1.36],
    [0.86, 1.5],
  ]; // y, z
  g.both((g) => {
    for (let i = 2; i < side.length; i++)
      g.tri([0.68, side[0][0], side[0][1]], [0.68, side[i - 1][0], side[i - 1][1]], [0.68, side[i][0], side[i][1]]);
  });
  g.quad([-0.68, 0.28, 1.5], [0.68, 0.28, 1.5], [0.68, 0.86, 1.5], [-0.68, 0.86, 1.5]).quad([-0.68, 0.86, 1.5], [0.68, 0.86, 1.5], [0.68, 1.02, 1.36], [-0.68, 1.02, 1.36]); // prettier-ignore
  g.ink('glass', 0x33454c, { p: 0.2 }).quad([-0.64, 1.02, 1.36], [0.64, 1.02, 1.36], [0.6, 1.62, 1.08], [-0.6, 1.62, 1.08]);
  g.both((g) => g.quad([0.68, 1.02, 1.3], [0.68, 1.02, 0.4], [0.62, 1.6, 0.4], [0.62, 1.6, 1.05]));
  body().box(0, 0.28, -0.62, 1.36, 0.34, 1.95).box(0, 1.62, -0.25, 1.38, 0.07, 2.75, { under: true }).box(0, 0.6, -1.56, 1.36, 0.42, 0.06).pop(); // prettier-ignore
  if (!g.fine) return g.both((g) => g.quad([0.66, 0.6, 0.35], [0.66, 0.6, -1.5], [0.66, 1.0, -1.5], [0.66, 1.0, 0.35]));
  g.both((g) => {
    for (const z of [0.36, -0.5, -1.5]) g.box(0.64, 0.6, z, 0.06, 1.03, 0.06);
    g.box(0.66, 0.6, -1.05, 0.05, 0.42, 0.95)
      .ink('cloth', 0x2a2a34)
      .box(0.44, 0.62, -0.6, 0.38, 0.12, 1.75)
      .box(0.6, 0.74, -0.6, 0.07, 0.36, 1.75);
    g.ink('lamp', 0xfff4dc, { p: 0.2 }).box(0.48, 0.62, 1.5, 0.2, 0.16, 0.05).ink('lamp', 0xff3020).box(0.58, 0.72, -1.6, 0.12, 0.16, 0.03); // prettier-ignore
    g.ink('neon', [0xff40b0, 0x40d0ff][colour & 1]).box(0.5, 1.58, -0.6, 0.03, 0.03, 1.8, { under: true });
    body();
  });
  g.ink('steel').box(0, 0.3, 1.55, 1.3, 0.1, 0.08, { under: true });
  g.ink('plain', 0xf4c430).box(0, 1.7, 0.75, 0.8, 0.2, 0.1).ink('plain', 0xf4f0e4).box(0, 0.44, 1.52, 0.42, 0.13, 0.02);
}
/** a beach umbrella w wide with a low table under it */
export function umbrella(g, w, colours) {
  const n = 8, r = w / 2; // prettier-ignore
  g.solid(false)
    .ink('teak', 0xc8a878)
    .tube(
      [
        [0, 0, 0, 0.022],
        [0.08, 2.15, 0, 0.02],
      ],
      5,
    );
  if (!colours) g.ink('cloth', COPY, { p: 0.05 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, p = [0.08 + r * cos(a), 1.75, r * sin(a)], q = [0.08 + r * cos(b), 1.75, r * sin(b)], m = [0.08 + r * 0.55 * cos(a), 2.06, r * 0.55 * sin(a)], k = [0.08 + r * 0.55 * cos(b), 2.06, r * 0.55 * sin(b)]; // prettier-ignore
    if (colours) g.ink('cloth', colours[i % colours.length], { p: 0.05 });
    g.quad(q, p, m, k).tri(k, m, [0.08, 2.2, 0]);
    if (g.fine) g.quad([p[0], 1.62, p[2]], p, q, [q[0], 1.62, q[2]]).quad(p, q, k, m, { ao: 0.7 }).tri(m, k, [0.08, 2.19, 0], { ao: 0.7 }); // prettier-ignore
  }
}
/** a mat with a leaning back, for two */
export function mat(g, colour) {
  g.solid(false).ink('cloth', colour).box(0, 0.05, 0.2, 0.62, 0.09, 1.3);
  g.quad([-0.31, 0.12, -0.45], [0.31, 0.12, -0.45], [0.31, 0.55, -0.95], [-0.31, 0.55, -0.95]);
  if (g.fine) g.quad([0.31, 0.1, -0.5], [-0.31, 0.1, -0.5], [-0.31, 0.53, -1.0], [0.31, 0.53, -1.0]).ink('bamboo', undefined).both((g) => g.beam([0.28, 0, -1.05], [0.28, 0.5, -0.92], 0.04)); // prettier-ignore
}
/** the seat of the life guards, looking to +z */
export function guard(g) {
  g.ink('paint', 0xf2f0e6, { age: 0.3 }).both((g) => g.beam([0.9, 0, 1], [0.7, 2.3, 0.7], 0.12).beam([0.9, 0, -1], [0.7, 2.3, -0.7], 0.12).beam([0.85, 0.7, 0.95], [0.85, 0.7, -0.95], 0.08)); // prettier-ignore
  g.box(0, 2.3, 0, 1.9, 0.1, 1.9, { under: true });
  g.ink('paint', 0xd8342a, { age: 0.25 }).both((g) => g.box(0.92, 2.4, 0, 0.06, 0.75, 1.9)).box(0, 2.4, -0.92, 1.9, 0.75, 0.06).box(0, 2.9, 0.92, 1.9, 0.08, 0.06, { under: true }); // prettier-ignore
  g.ink('steel', 0xe8e8e4).both((g) => { for (const z of [-0.85, 0.85]) g.box(0.85, 2.4, z, 0.06, 2, 0.06); }); // prettier-ignore
  g.ink('iron', 0xf0b428, { p: 1 }).quad([-1.3, 4.3, 1.3], [1.3, 4.3, 1.3], [1.3, 4.6, -1.3], [-1.3, 4.6, -1.3]).quad([-1.3, 4.58, -1.3], [1.3, 4.58, -1.3], [1.3, 4.28, 1.3], [-1.3, 4.28, 1.3]); // prettier-ignore
  g.ink('paint', 0xf2f0e6);
  for (let i = 0; i < 7; i++) g.beam([-0.4, 0.3 + i * 0.3, -1.5 + i * 0.09], [0.4, 0.3 + i * 0.3, -1.5 + i * 0.09], 0.05);
  g.both((g) => g.beam([0.4, 0, -1.6], [0.4, 2.4, -0.95], 0.06));
}
/** letters of a hand's height and more, set up on a kerb: strokes in a box 0..1 by 0..1.4 */
const STROKES = { P: [[0, 0, 0, 1.4], [0, 1.4, 0.7, 1.4], [0.75, 1.35, 0.75, 0.75], [0, 0.7, 0.7, 0.7]], A: [[0, 0, 0.42, 1.4], [0.84, 0, 0.42, 1.4], [0.2, 0.48, 0.64, 0.48]], T: [[0.42, 0, 0.42, 1.4], [0, 1.4, 0.84, 1.4]], O: [[0, 0, 0, 1.4], [0.8, 0, 0.8, 1.4], [0, 0, 0.8, 0], [0, 1.4, 0.8, 1.4]], N: [[0, 0, 0, 1.4], [0.8, 0, 0.8, 1.4], [0, 1.4, 0.8, 0]], G: [[0, 0, 0, 1.4], [0, 1.4, 0.8, 1.4], [0, 0, 0.8, 0], [0.8, 0, 0.8, 0.65], [0.4, 0.65, 0.8, 0.65]], B: [[0, 0, 0, 1.4], [0, 1.4, 0.65, 1.4], [0, 0.72, 0.72, 0.72], [0, 0, 0.72, 0], [0.7, 0.75, 0.7, 1.35], [0.78, 0.05, 0.78, 0.68]], E: [[0, 0, 0, 1.4], [0, 1.4, 0.75, 1.4], [0, 0.72, 0.6, 0.72], [0, 0, 0.75, 0]], C: [[0, 0, 0, 1.4], [0, 1.4, 0.78, 1.4], [0, 0, 0.78, 0]], H: [[0, 0, 0, 1.4], [0.8, 0, 0.8, 1.4], [0, 0.7, 0.8, 0.7]] }; // prettier-ignore
export function letters(g, text, h, ink) {
  const k = h / 1.4, step = 1.25 * k; // prettier-ignore
  let x = (-text.length * step) / 2;
  for (const c of text) {
    ink(g);
    for (const [a, b, d, e] of STROKES[c] || [])
      g.beam([x + a * k, b * k + 0.14 * k, 0], [x + d * k, e * k + 0.14 * k, 0], 0.26 * k, 0.34 * k, { up: [0, 0, 1] });
    x += step * (c === ' ' ? 0.6 : 1);
  }
}
