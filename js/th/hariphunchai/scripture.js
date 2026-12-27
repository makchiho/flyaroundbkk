// The scripture hall: a house of red and gold wood in two storeys on a tall base of brick and lime, so that neither water nor ants come to the books.
// The size of its foot is the open map's (15 x 8 m), its height is worked out from the three roofs.
import { hall } from '../kit/halls.js';
import { roof } from '../kit/roof.js';
import { singha } from '../kit/figures.js';
import { lotus, square } from '../kit/outline.js';
import { balustrade, stairs } from '../lanna/index.js';
const H = 3.1, RED = 0x7c1a12; // prettier-ignore
export function scripture(g) {
  g.ink('wash', 0xefe6d2, { age: 0.5, glow: 0.8 }).courses(square(7.6, 11.4), [[0.45, 0], [0.45, 0.35], [0.3, 0.45], [0.1, 0.8], [0, 0.85], [0, H - 0.8], [0.1, H - 0.7], [0.3, H - 0.4], [0.34, H - 0.2], [0.42, H - 0.18], [0.42, H]]); // prettier-ignore
  if (g.fine) {
    // blind panels in the wall of the base
    g.ink('wash', 0xcdbfa2, { age: 0.6 });
    for (const [l, d, n, a] of [[10, 3.8, 5, 90], [10, 3.8, 5, -90], [6.2, 5.7, 3, 180]]) g.at(0, 0, 0, a, 1, (g) => { for (let i = 0; i <= n; i++) g.box((i / n - 0.5) * l, 0.9, d, 0.3, H - 1.75, 0.14); }); // prettier-ignore
  }
  g.push().move(0, 0, 5.7);
  stairs(g, 2, H, 14, 0.29);
  for (const s of [-1, 1]) balustrade(g, s * 1.2, H, 14, 0.24, { skin: 'wash', head: 1.5, heads: 1 }, 0.29);
  g.both((g) => g.at(1.95, 0, 4.4, 0, 1, (g) => (g.ink('wash', undefined, { age: 0.4 }).courses(square(0.8), lotus(0.55, 0.1)), g.at(0, 0.55, 0, 0, 1, (g) => singha(g, 1.1, { o: { age: 0.3 } }))))); // prettier-ignore
  g.pop();
  g.push().move(0, H, 0);
  // below, a hall with a veranda; over its roof the upper room under two more
  hall(g, { style: 'lanna', w: 6.8, l: 10.4, floor: 0.3, wall: 2.6, bays: 5, porch: [1, 0], aisles: 0, front: 1, steps: 0, altar: false, base: 'stencil', walls: ['stencil', RED, { age: 0.3, glow: 0.9 }], inner: ['lacquer', 0x5a1410, {}], windows: { w: 0.75, h: 1.25, y: 0.75 }, doors: { w: 1.1, h: 1.95 }, columns: { r: 0.14, mat: 'stencil', colour: 0x5a120c }, frame: { crown: 'flame', skin: 'gold' }, roof: { h: 2.6, laps: 1, front: 0, back: 0, field: 0x7c4632, board: 'gold', gable: 'gable', ground: 0x5a120c, chofaHeight: 1, age: 0.45 } }); // prettier-ignore
  const y = 4.15;
  g.ink('stencil', RED, { age: 0.3, glow: 0.9 }).box(0, y - 0.7, -0.6, 4.2, 2.4, 6.6);
  if (g.fine) {
    g.ink('gold', undefined, { age: 0.3, glow: 0.8 });
    for (const s of [90, -90]) g.at(0, y, -0.6, s, 1, (g) => { g.box(0, 0.42, 2.12, 6.7, 0.09, 0.08, { under: true }).box(0, 1.5, 2.12, 6.7, 0.09, 0.08, { under: true }); for (let i = 0; i < 4; i++) g.box((i - 1.5) * 1.55, 0.5, 2.1, 0.7, 0.95, 0.08); }); // prettier-ignore
    g.ink('door', 0x3a1410, { age: 0.2 });
    for (const s of [90, -90]) g.at(0, y, -0.6, s, 1, (g) => { for (let i = 0; i < 4; i++) g.box((i - 1.5) * 1.55, 0.56, 2.12, 0.54, 0.83, 0.1); }); // prettier-ignore
  }
  g.push().move(0, 0, -0.6);
  roof(g, { style: 'lanna', w: 6, l: 8.4, y: y + 1.55, h: 3.1, laps: 2, front: 1, back: 1, field: 0x7c4632, board: 'gold', gable: 'gable', ground: 0x5a120c, chofaHeight: 1.1, comb: 0.4, age: 0.45 }); // prettier-ignore
  g.pop();
  return g.pop();
}
