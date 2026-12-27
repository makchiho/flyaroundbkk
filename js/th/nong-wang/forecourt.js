// The open ground before the gate, across the lane: a paved way, beds of flowers, benches, lamps, two stalls with flowers for the temple. The open map
// knows the lane and the houses round it; how the ground is laid out is guessed.
import { bench } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { hash } from '../../land/noise.js';
const Z0 = 48.5, Z1 = 75, W = 5.2; // prettier-ignore
const LAMPS = [51, 59.5, 68].flatMap((z) => [-1, 1].map((s) => [s * 3.5, z])), STALLS = [[-7.2, 50.6, 178, 'flowers'], [7.4, 57.2, 178, 'fruit']]; // prettier-ignore
export function forecourt(P) {
  const G = (x, z) => P.ground(x, z);
  P.part(
    'way to the gate',
    { near: 120, cast: false },
    (g) =>
    P.path(g, [[0, Z1], [0, 66], [0, 57], [0, Z0]], W, { mat: 'slabs', colour: 0xb09c84, ink: { age: 0.35 }, lift: 0.07, edge: 0.06 }), // prettier-ignore
  );
  // beds along both sides, in a rim of white stone
  const beds = [55.2, 63.8].flatMap((z) => [-1, 1].map((s) => [s * 3.75, z])).filter(([x, z]) => !(x > 0 && z < 60)); // prettier-ignore
  P.part('beds', { near: 90, close: 14 }, (g) => {
    for (const [x, z] of beds) {
      const y = Math.min(G(x, z - 2.6), G(x, z + 2.6));
      g.ink('concrete', 0xddd6c8, { age: 0.4 }).box(x, y - 0.3, z, 1.3, 0.62, 5.6).ink('mud', 0x5a4030).box(x, y + 0.3, z, 1.08, 0.035, 5.38); // prettier-ignore
    }
  });
  for (const [x, z] of beds)
    for (let i = 0; i < 5; i++) P.tree(i % 2 ? 'hibiscus' : 'shrub', x, z - 2.1 + i * 1.05, 0.75 + 0.3 * hash(i, z), { y: Math.min(G(x, z - 2.6), G(x, z + 2.6)) + 0.3, lamp: 0 }); // prettier-ignore
  P.copies('lamps of the way', { near: 90, close: 12, solid: true }, (g) => {
    g.ink('metal', 0x2c4a3c, { age: 0.3 }).round([[0.17, 0], [0.17, 0.1], [0.07, 0.35], [0.05, 0.5], [0.045, 2.9], [0.12, 2.98]], g.sides(10, 5)); // prettier-ignore
    g.ink('lamp', 0xffe0b0).ball(0, 3.16, 0, 0.2, 0.2, 0.2, 10);
  }, LAMPS.map(([x, z]) => [x, G(x, z), z])); // prettier-ignore
  for (const [x, z] of LAMPS) P.lamp(x, G(x, z) + 3.1, z, 0.75, 0xffdca8);
  const seats = [[-3.9, 71.6, 90], [3.9, 71.6, -90]]; // prettier-ignore
  P.part('stalls', { near: 60, close: 12 }, (g) => {
    STALLS.forEach(([x, z, t, goods], i) => g.at(x, G(x, z), z, t, 1, (g) => stall(g, 2.4, { goods, seed: i + 11, colour: i ? 0x3a7a5a : 0xd88a2a }))); // prettier-ignore
    for (const [x, z, t] of seats) g.at(x, G(x, z), z, t, 1, (g) => bench(g, 1.8));
  });
  for (const [x, z] of STALLS) P.lamp(x, G(x, z) + 1.9, z, 0.6, 0xfff0d0);
  STALLS.forEach(([x, z]) => {
    P.crowd(x, z - 1.3, 1, 0.3, { turn: 180, hours: [6, 19.5] });
    P.crowd(x * 0.86, z + 1.9, 2, 0.7, { turn: 0, hours: [7, 19] });
  });
  P.walk([[-0.9, 74], [-0.6, 57], [-0.6, 49.5]], { width: 1.8, perMetre: 0.07, hours: [6, 20] }); // prettier-ignore
}
