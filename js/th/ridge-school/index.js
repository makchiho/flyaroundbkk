// One classroom of planks under a roof of iron, open towards the yard; a flag, a bell made of a wheel, old tyres full of flowers, a goal of bamboo.
import { bench, flag, pot } from '../kit/parts.js';
import { roof } from '../kit/roof.js';
export { place } from './place.js';
const FLOOR = 0.55, // of the classroom above the yard
  L = 13.6, // its length, and depth
  D = 5.6,
  X = -9.4, // its middle
  WALL = 2.7;
const PLANK = ['teak', 0x8a6240, { age: 0.45 }],
  PAINT = ['teak', 0x5f8f86, { age: 0.5 }]; // what was once a fresh green
export function build(P) {
  P.part('school', { near: 220, close: 30 }, (g) => {
    // everything in here is drawn with the front towards +z, then turned to the yard
    g.push().move(X, 0, 0).turn(90);
    g.ink('concrete', 0xa8a297, { age: 0.5 }).box(0, -0.4, 0, L + 0.5, FLOOR + 0.4 - 0.06, D + 1.9);
    g.ink('teak', 0x7a5636, { age: 0.4 }).box(0, FLOOR - 0.06, 0, L + 0.3, 0.06, D + 1.7);
    for (const s of [0.36, 0.18])
      g.ink('concrete', 0xb0a99c, { age: 0.5 }).box(0, 0, D / 2 + 0.95 + (0.54 - s) * 1.6, 2.6, s, 0.32);
    // back and ends of planks, to the front half a wall and posts
    g.ink(...PAINT).box(0, FLOOR, -D / 2, L, WALL, 0.07);
    for (const s of [-1, 1]) g.ink(...PAINT).box((s * L) / 2, FLOOR, 0, 0.07, WALL, D);
    for (const s of [-1, 1]) {
      g.ink(...PAINT).box(s * (L / 4 + 0.55), FLOOR, D / 2, L / 2 - 1.1, 0.95, 0.07);
      g.ink(...PLANK).box(s * (L / 4 + 0.55), FLOOR + 0.95, D / 2, L / 2 - 1.1, 0.05, 0.16);
    }
    for (let i = 0; i <= 6; i++) {
      const x = (i / 6 - 0.5) * (L - 0.12);
      if (i !== 3) g.ink(...PLANK).box(x, FLOOR, D / 2, 0.12, WALL, 0.12);
      if (i % 2 === 0) g.ink(...PLANK).box(x, FLOOR, D / 2 + 0.78, 0.1, WALL - 0.24, 0.1);
    }
    g.ink(...PLANK).box(0, FLOOR + WALL - 0.02, D / 2, L + 0.1, 0.14, 0.14);
    // inside: the board, the teacher's table, three rows of benches
    g.ink('plain', 0x24443a).box(-L / 2 + 0.1, FLOOR + 0.95, -0.2, 0.05, 1.15, 3.2);
    g.ink(...PLANK).box(-L / 2 + 0.12, FLOOR + 0.86, -0.2, 0.12, 0.05, 3.4);
    if (g.level) {
      g.at(-L / 2 + 0.14, FLOOR + 1.1, -0.2, 90, 1, (g) => P.sign(g, ['๗ × ๘ = ๕๖', '7 × 8 = 56'], 1.7, 0.7, { back: 0x24443a, ink: 0xf2f0e4 })); // prettier-ignore
      g.ink(...PLANK).box(-L / 2 + 1.5, FLOOR + 0.7, 1.2, 0.6, 0.05, 1.3);
      for (const z of [0.64, 1.76]) g.box(-L / 2 + 1.5, FLOOR, z, 0.5, 0.7, 0.05);
      for (let r = 0; r < 4; r++)
        for (const z of [-1.4, 0.7]) {
          const x = -1.9 + r * 1.9;
          g.at(x, FLOOR, z, 90, 1, (g) => bench(g, 1.5, 'teak', 0x9a6a3c));
          g.ink('teak', 0x9a6a3c, { age: 0.3 }).box(x - 0.62, FLOOR + 0.62, z, 0.42, 0.04, 1.5);
          for (const k of [-0.66, 0.66]) g.box(x - 0.62, FLOOR, z + k, 0.36, 0.62, 0.05);
        }
    }
    g.at(0, FLOOR + WALL - 0.42, D / 2 + 0.86, 0, 1, (g) => P.sign(g, ['โรงเรียนบนสันเขา', 'RIDGE SCHOOL · 4 CLASSES · 1 TEACHER'], 4.6, 0.62, { back: 0xf4ecd4, ink: 0x2f5a48 })); // prettier-ignore
    g.push().turn(90);
    roof(g, {
      style: 'plain',
      mat: 'iron',
      field: 0x9a5a44,
      gable: null,
      w: D + 2.6,
      l: L + 1.4,
      y: FLOOR + WALL + 0.02,
      h: 1.5,
    });
    g.pop();
    g.pop();
  });
  // the flag that one looks for from the air
  P.part('flag', { near: 200, far: 1500, solid: false }, (g) => {
    g.ink('wash', 0xf0ece0, { age: 0.4 }).at(1.5, 0, -5.5, 0, 1, (g) => {
      g.box(0, 0, 0, 1.5, 0.22, 1.5).box(0, 0.22, 0, 1, 0.22, 1);
      g.at(0, 0.4, 0, -20, 1, (g) => flag(g, 6.8, 1.9, [[0xa51931, 1], [0xf4f5f8, 1], [0x2d2a4a, 2], [0xf4f5f8, 1], [0xa51931, 1]])); // prettier-ignore
    });
  });
  // the bell is the rim of a wheel, and an iron to hit it with
  P.part('bell', { near: 120 }, (g) => {
    g.at(-4.2, 0, 6.2, 60, 1, (g) => {
      g.ink(...PLANK).both((g) => g.box(0.62, 0, 0, 0.1, 2.1, 0.1));
      g.box(0, 2.06, 0, 1.6, 0.1, 0.12);
      g.ink('rope').tube([[0, 2.06, 0, 0.012], [0, 1.74, 0, 0.012]], 5); // prettier-ignore
      g.ink('metal', 0x5a4a40, { age: 0.6 });
      const ring = Array.from({ length: 17 }, (_, i) => [
        0.21 * Math.sin((i * Math.PI) / 8),
        1.53 + 0.21 * Math.cos((i * Math.PI) / 8),
        0,
        0.045,
      ]);
      g.tube(ring, 8, { caps: false });
      g.tube([[0.4, 2.02, 0.07, 0.012], [0.4, 1.55, 0.07, 0.016]], 6); // prettier-ignore
    });
  });
  P.copies(
    'tyres',
    { near: 60, far: 160 },
    (g) => {
      g.ink('plain', 0x3a3a3c, { age: 0.5 }).round([[0.2, 0], [0.33, 0.02], [0.37, 0.1], [0.33, 0.19], [0.2, 0.21]], 16); // prettier-ignore
      g.at(0, 0.04, 0, 0, 0.62, (g) => pot(g, 0.55, 0x4a7a34));
    },
    [-7.6, -5.2, -2.9, 2.9, 5.2, 7.6].map((z, i) => [-4.9, 0, z, i * 50, 0.9 + (i % 3) * 0.08]),
  );
  P.part('goal', { near: 120, solid: false }, (g) => {
    g.ink('bamboo', undefined, { age: 0.3 }).at(3, 0, 12.6, 0, 1, (g) => {
      g.both((g) => g.tube([[1.8, 0, 0, 0.045], [1.8, 1.9, 0, 0.04]], 7)); // prettier-ignore
      g.tube([[-1.95, 1.86, 0, 0.04], [1.95, 1.86, 0, 0.04]], 7); // prettier-ignore
    });
  });
  P.point({ id: 'yard', name: 'The school yard', local: 'ลานโรงเรียน', x: 3.4, z: 2.4, r: 9, kind: 'view', about: 'One room, four classes, one teacher. Lessons begin above the clouds.' }); // prettier-ignore
}
