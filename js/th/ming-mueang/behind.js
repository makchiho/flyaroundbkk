// What closes the yard at the back: the ochre house of the monks with its wooden gallery, and a small hall of turquoise and white.
import { hall } from '../kit/halls.js';
import { pyramid } from '../kit/roof.js';
/** two floors, a gallery along the front (+z) and the side towards the chedi (-x), a low hipped roof with wide eaves */
export function kuti(g) {
  const W = 10.6, D = 17.6, H = 3.1, wall = (c = 0xd9923c) => g.ink('paint', c, { age: 0.2, glow: 0.6 }); // prettier-ignore
  g.push().move(1, 0, -1);
  wall(0xe2c08a).box(0, 0, 0, W, H, D);
  wall().box(0, H, 0, W, H, D);
  g.ink('teak', 0x7a3420, { age: 0.2 }).box(-0.8, H - 0.12, 0.8, W + 1.6, 0.16, D + 1.6, { under: true });
  const sides = [[0, W, D / 2, 4], [-90, D, W / 2, 6]]; // prettier-ignore
  for (const [a, w, z, n] of sides) {
    g.push().turn(a).move(0, 0, z);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w; // prettier-ignore
      for (const f of [0, H]) {
        const door = (i + (f ? 1 : 0)) % 3 === 1; // prettier-ignore
        g.ink('teak', 0x5a2a1a, { age: 0.2 }).box(x, f + (door ? 0.05 : 0.95), 0.03, door ? 1.1 : 1.5, door ? 2.2 : 1.3, 0.08, { no: 'Z' }); // prettier-ignore
        if (g.fine && !door) g.ink('glass', 0x2a3a40).box(x - 0.36, f + 1.05, 0.08, 0.6, 1.1, 0.02, { no: 'Z' }).box(x + 0.36, f + 1.05, 0.08, 0.6, 1.1, 0.02, { no: 'Z' }); // prettier-ignore
      }
    }
    // posts and the rail of the gallery
    const m = Math.round(w / 2.6);
    for (let i = 0; i <= m; i++) { const x = -w / 2 + (w * i) / m; g.ink('teak', 0x7a3420, { age: 0.2 }).box(x, 0, 1.45, 0.16, 2 * H + 0.1, 0.16, { no: 'yY' }); } // prettier-ignore
    g.box(0, H + 0.9, 1.45, w + 0.2, 0.09, 0.09, { under: true });
    if (g.fine) for (let i = 0, k = Math.round(w / 0.24); i < k; i++) g.box(((i + 0.5) / k - 0.5) * w, H + 0.05, 1.45, 0.05, 0.86, 0.05, { no: 'yY' }); // prettier-ignore
    g.pop();
  }
  pyramid(g.push().move(-0.6, 0, 0.6), W + 3.8, D + 3.8, 2 * H - 0.1, 2.5, 0, D - W, { mat: 'tile', field: 0x5a463a, border: 'none', bw: 0, age: 0.5, board: 'teak', comb: 0, eave: 'teak' }); // prettier-ignore
  g.pop();
  g.pop();
}
export const sala = (g) =>
  hall(g, { style: 'lanna', w: 7.4, l: 9.6, floor: 0.6, wall: 3.4, bays: 4, porch: [1, 0], aisles: 0, steps: 2, altar: false, brackets: false, walls: ['wash', 0xf4f2ea, { age: 0.15 }], base: 'wash', columns: { r: 0.17, mat: 'wash' }, windows: { w: 0.9, h: 1.4 }, frame: { skin: 'paint', colour: 0x2f9a94, leaves: 'shut' }, roof: { h: 4, front: 1, back: 0, mat: 'tile', field: 0x6a5a7a, border: 'none', bw: 0, age: 0.35, board: 'paint', boardColour: 0x2f9a94, comb: 0.5, gable: 'wash', ground: 0xf4f2ea, frame: 'paint', head: 3.4, bands: 1, chofaHeight: 1.3, chofaMat: 'gold', capColour: 0xf0ece0 } }); // prettier-ignore
