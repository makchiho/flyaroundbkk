// An arch of flowers at one end, rows of chairs with one free place, lights between the walls, a table with sweets and a big pot.
import { COPY } from '../kit/mats.js';
import { bloom } from '../kit/flowers.js';
export { place } from './place.js';
const { sin, cos, PI, floor } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
const HOURS = [5, 11];
export const FREE = [4.1, 0.95]; // the chair nobody sits on, in the front row by the aisle
export function build(P) {
  // x: from the way in (west) to the arch (east)
  P.part('arch', { near: 90, close: 14, far: 220 }, (g) =>
    g.at(8.2, 0, 0.2, -90, 1, (g) => {
      const n = g.close ? 380 : 150;
      g.ink('metal', 0xe8e4da).both((g) => g.box(1.5, 0, 0, 0.07, 1.6, 0.07));
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1),
          a = PI * t,
          low = t < 0.22 || t > 0.78,
          k = t < 0.5 ? t / 0.22 : (1 - t) / 0.22,
          x = low ? (t < 0.5 ? -1.5 : 1.5) : -1.5 * cos((PI * (t - 0.22)) / 0.56),
          y = low ? 1.6 * k : 1.6 + 0.95 * sin((PI * (t - 0.22)) / 0.56),
          [p, q] = [noise(i) - 0.5, noise(i + 300) - 0.5],
          r = (g.close ? 0.05 : 0.1) * (0.7 + 0.6 * noise(i + 70));
        const leaf = noise(i + 9) < 0.3,
          c = leaf ? 0x4f7a3a : [0xf6f1e6, 0xf0c8d0, 0xf6f1e6, 0xe89ab0, 0xf0a01c][floor(noise(i + 40) * 4.99)];
        // they look outwards, to both sides of the arch
        g.at(x + p * 0.26, y + q * 0.24, (noise(i + 600) - 0.5) * 0.26, (noise(i + 600) < 0.5 ? 180 : 0) + 70 * p, 1, (g) => bloom(g.tilt(70), 0, 0, 0, leaf ? r * 0.9 : r * 1.15, c, leaf ? 'leaf' : i % 3 ? 'rose' : 'mum')); // prettier-ignore
      }
      // cloth that hangs on both sides, gold and white
      for (const s of [-1, 1]) g.ink('cloth', 0xf4ecd6).sheet((u, v) => [s * (1.42 - 0.42 * u * (1 - v * 0.7)), 2.05 - 1.95 * v, -0.12 + 0.05 * sin(u * 16)], 14, 6, { thick: 0.006 }); // prettier-ignore
      g.ink('tiles', 0xc8b89a).box(0, 0, 0.3, 3.4, 0.1, 1.9);
    }),
  );
  // chairs in white with a bow, three to a side, four rows
  const chairs = [],
    folk = [];
  for (let r = 0; r < 4; r++)
    for (const s of [-1, 1])
      for (let c = 0; c < 3; c++) {
        const [x, z] = [4.1 - r * 1.35, 0.2 + s * (0.75 + c * 0.62)];
        chairs.push([x, 0, z, 90, 1, r + c + s ? 0xe89ab0 : 0xf0a01c]);
        if (!(r === 0 && s === 1 && c === 0) && noise(r * 7 + c * 3 + s) > 0.14) folk.push([x, 0.47, z, 90]);
      }
  P.copies('chairs', { near: 40, close: 8, far: 110, solid: true }, (g) => {
    g.ink('cloth', 0xf6f3ea, { age: 0.05 }).box(0, 0, 0, 0.46, 0.46, 0.46, { top: 0.93 }).box(0, 0.46, -0.2, 0.43, 0.5, 0.06, { top: 0.94 });
    g.ink('cloth', COPY).box(0, 0.6, -0.2, 0.445, 0.09, 0.075);
    for (const s of [-1, 1]) g.push().move(0, 0.645, -0.25).roll(s * 24).ball(s * 0.075, 0, 0, 0.075, 0.045, 0.02, 7).pop(); // prettier-ignore
  }, chairs); // prettier-ignore
  P.seat(folk, { hours: HOURS });
  // the card on the free one
  P.part('card', { near: 25, close: 8, far: 60, solid: false }, (g) => g.at(chairs[3][0] + 0.02, 0.62, chairs[3][2], 90, 1, (g) => { g.push().move(0, 0.1, -0.14).tilt(-10); P.sign(g, ['คนร้อยมาลัย', 'WHOEVER MADE THE GARLAND'], 0.36, 0.17, { back: 0xf6efd8, ink: 0x7a2f3a, frame: 0xd8a83a, thick: 0.006 }); g.pop(); })); // prettier-ignore
  // a runner down the aisle, petals on it
  P.part('aisle', { near: 40, far: 100, solid: false, cast: false }, (g) => {
    g.ink('cloth', 0xb8384a, { age: 0.2 }).flat([[-9.5, -0.32], [7.2, -0.32], [7.2, 0.72], [-9.5, 0.72]], 0.02); // prettier-ignore
    if (g.fine) for (let i = 0; i < 130; i++) g.ink('plain', [0xf6f1e6, 0xf0c8d0, 0xf0a01c][i % 3]).ball(-9 + 16 * noise(i), 0.026, 0.2 + 0.9 * (noise(i + 200) - 0.5), 0.035, 0.007, 0.025, 5); // prettier-ignore
  });
  // the table by the wall: a pot, sweets in towers, glasses
  P.part('table', { near: 45, close: 10, far: 130 }, (g) =>
    g.at(-5.4, 0, -2.6, 0, 1, (g) => {
      g.ink('cloth', 0xf6f3ea).box(0, 0, 0, 3.2, 0.76, 0.8);
      g.ink('steel').push().move(...[-1.1, 0, 0]).round([[0.24, 0.76], [0.27, 0.8], [0.27, 1.12], [0.29, 1.13], [0.2, 1.2], [0.03, 1.24], [0.03, 1.28], [0, 1.28]], 20).pop(); // prettier-ignore
      for (const [x, c] of [[-0.3, 0xf0c838], [0.3, 0xf0a01c], [0.9, 0xe89ab0]]) for (let k = 0; k < 4; k++) { g.ink('glaze', 0xf4f1e6).push().move(...[x, 0.76 + k * 0.1, 0]).round([[0.2 - k * 0.04, 0], [0.21 - k * 0.04, 0.015], [0, 0.012]], 16).pop(); for (let i = 0; i < 9 - 2 * k; i++) g.ink('plain', c).ball(x + (0.155 - k * 0.04) * sin((i * 2 * PI) / (9 - 2 * k)), 0.8 + k * 0.1, (0.155 - k * 0.04) * cos((i * 2 * PI) / (9 - 2 * k)), 0.032, 0.028, 0.032, 6); } // prettier-ignore
      if (g.fine) for (let i = 0; i < 14; i++) g.ink('glaze', 0xd8c8e0).push().move(...[1.2 + 0.09 * (i % 4), 0.76, -0.2 + 0.11 * floor(i / 4)]).round([[0.025, 0], [0.032, 0.1], [0.027, 0.1]], 8).pop(); // prettier-ignore
    }),
  );
  P.crowd(-5.4, -0.75, 3, 0.6, { turn: 180, hours: HOURS });
  // lights from wall to wall
  const wires = [[-10, -3, -1, 3.4], [-1, 3.4, 8, -3], [-10, 3.2, 0, -3.2], [0, -3.2, 9, 3.4]]; // prettier-ignore
  const bulbs = [];
  P.part('wires', { near: 60, far: 160, solid: false, cast: false }, (g) => {
    for (const [a, b, c, d] of wires) g.ink('plain', 0x22241f).tube(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [a + (c - a) * t, 3.5 - 0.9 * 4 * t * (1 - t) * 0.6, b + (d - b) * t, 0.008]; }), 4); // prettier-ignore
  });
  for (const [a, b, c, d] of wires) for (let i = 1; i < 18; i++) { const t = i / 18; bulbs.push([a + (c - a) * t, 3.42 - 0.54 * 4 * t * (1 - t), b + (d - b) * t, 0, 1, [0xffd890, 0xffb0a0, 0xfff0c8, 0xffd890][i % 4]]); } // prettier-ignore
  P.copies('bulbs', { near: 60, far: 200 }, (g) => g.ink('lamp', COPY).ball(0, 0, 0, 0.042, 0.055, 0.042, 8), bulbs);
  for (const [x, z] of [[-6, 0], [0, 0], [6.5, 0]]) P.lamp(x, 2.8, z, 0.8, 0xffd8a0, { spark: false }); // prettier-ignore
  // pots at the way in
  P.copies('stands', { near: 40, far: 110, solid: true }, (g) => {
    g.ink('gold', undefined, { age: 0.3 }).round([[0.16, 0], [0.05, 0.08], [0.04, 0.85], [0.14, 0.98], [0.12, 0.98]], 12); // prettier-ignore
    for (let i = 0; i < 34; i++) { const r = 0.27 * Math.sqrt(noise(i)), a = i * 2.4, leaf = i % 4 === 0; g.at(r * sin(a), 1.12 + 0.2 * (1 - r / 0.27) * noise(i + 5), r * cos(a), (a * 180) / PI, 1, (g) => bloom(g.tilt(160 * r), 0, 0, 0, 0.07, leaf ? 0x4f7a3a : [0xf6f1e6, 0xf0c8d0, 0xe89ab0][i % 3], leaf ? 'leaf' : 'rose')); } // prettier-ignore
  }, [[-9.6, 0, -0.9], [-9.6, 0, 1.3], [6.3, 0, -1.9], [6.3, 0, 2.3]]); // prettier-ignore
  P.point({ id: 'wedding', name: 'The wedding', local: 'งานแต่ง', x: 5.6, z: 0.2, r: 5, kind: 'view', about: 'Twenty-four chairs, twenty-three guests.' }); // prettier-ignore
}
