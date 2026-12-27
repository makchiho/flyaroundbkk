// The way in from the road at the foot of the hill: the open map has the road, the main entrance, the ticket window and the footpath between them.
// What stands there (gateposts, sign, window, two stalls) is guessed.
import { stall } from '../kit/houses.js';
import { roof } from '../kit/roof.js';
import { bench } from '../kit/parts.js';
export const WAY = [[78.4, 482.6], [66, 484], [40, 487], [16, 486], [8, 478], [5, 462], [2.6, 446], [1, 420], [0, 396], [0, 342.6]]; // prettier-ignore
const BOOTH = [-3.4, 446], STONE = 0x9c5a44, KERB = [73.5, 476.4]; // prettier-ignore
const LAMPS = [[64, 482], [38, 484.4], [13.4, 483.6], [1.4, 463], [3.6, 428], [-2.4, 405], [2.6, 382], [-2.6, 362]]; // prettier-ignore
export function way(P) {
  const G = (x, z) => P.ground(x, z);
  P.part(
    'way in',
    { near: 140, cast: false },
    (g) =>
    P.path(g, WAY, 3.4, { mat: 'bricks', colour: 0xa86a50, ink: { age: 0.45 }, lift: 0.07, edge: 0.06, smooth: 6, step: 1.6 }), // prettier-ignore
  );
  // the gate where the path leaves the lane: two posts of laterite with a lotus bud, a board in brown and white as at every park of history
  P.part('lower gate', { near: 180, close: 12 }, (g) => {
    for (const s of [-1, 1]) {
      const z = 486 + s * 3, y = G(16, z) - 0.4; // prettier-ignore
      g.ink('laterite', STONE, { age: 0.5 })
        .box(16, y, z, 0.9, 2.7, 0.9)
        .box(16, y, z, 1.15, 0.7, 1.15)
        .box(16, y + 2.6, z, 1.1, 0.2, 1.1);
      g.ink('sandstone', 0xb08a76, { age: 0.5 }).round([[0.34, y + 2.8], [0.42, y + 3.0], [0.36, y + 3.3], [0.16, y + 3.6], [0, y + 3.85]], g.sides(12, 6), { at: [16, z] }); // prettier-ignore
    }
    const y = G(...KERB);
    g.at(KERB[0], y, KERB[1], 75, 1, (g) => {
      g.ink('laterite', STONE, { age: 0.5 }).box(0, -0.4, 0, 5.4, 1.1, 0.7).box(0, 0.7, 0, 5.6, 0.14, 0.85, { under: true });
      g.ink('teak', 0x4a2c1c, { age: 0.2 }).box(0, 0.84, 0, 4.9, 1.5, 0.16);
      if (g.fine) for (const a of [0, 180]) P.sign(g.push().turn(a).move(0, 0.94, 0.09), ['ปราสาทพนมรุ้ง', 'PHANOM RUNG · ENTRANCE'], 4.6, 1.3, { back: 0x4a2c1c, ink: 0xf4ead0 }), g.pop(); // prettier-ignore
    });
  });
  P.part('ticket window', { near: 120, close: 12 }, (g) => {
    const [x, z] = BOOTH, y = G(x, z); // prettier-ignore
    g.at(x, y, z, 90, 1, (g) => {
      g.ink('laterite', STONE, { age: 0.4 }).box(0, -0.8, 0, 3.6, 0.95, 2.6).box(0, 0.15, 1.2, 3.4, 0.85, 0.16);
      g.ink('wash', 0xe8dcc4, { age: 0.4 }).box(0, 0.15, -1.15, 3.4, 2.5, 0.14).both((g) => g.box(1.65, 0.15, 0, 0.14, 2.5, 2.4)); // prettier-ignore
      g.ink('teak', 0x5a3824).box(0, 1, 1.3, 3.5, 0.06, 0.5, { under: true });
      roof(g, { style: 'plain', w: 5, l: 4.6, y: 2.6, h: 1.4, mat: 'tile', field: 0x9a4a2c, board: 'teak' });
      if (g.fine) P.sign(g.push().move(0, 2.16, 1.32), ['จำหน่ายบัตรเข้าชม', 'TICKETS'], 2.6, 0.46, { back: 0x4a2c1c, ink: 0xf4ead0 }), g.pop(); // prettier-ignore
    });
    for (const [a, b, t, goods, i] of [[52, 480.2, 0, 'food', 4], [45.6, 480.6, 0, 'fruit', 5]]) g.at(a, G(a, b), b, t, 1, (g) => stall(g, 2.4, { goods, seed: i, colour: i % 2 ? 0x2f8a5a : 0xd0402a })); // prettier-ignore
    for (const [a, b, t] of [[4.4, 412, -90], [-3.4, 376, 90]]) g.at(a, G(a, b), b, t, 1, (g) => bench(g, 1.8)); // prettier-ignore
  });
  P.copies('lamps of the way', { near: 80, close: 10, solid: true }, (g) => {
    g.ink('laterite', STONE, { age: 0.5 }).box(0, -0.3, 0, 0.3, 1.1, 0.3).box(0, 0.8, 0, 0.36, 0.06, 0.36);
    g.ink('lamp', 0xffdca8).box(0, 0.86, 0, 0.2, 0.2, 0.2);
    g.ink('laterite', STONE).box(0, 1.06, 0, 0.36, 0.08, 0.36, { under: true });
  }, LAMPS.map(([x, z]) => [x, G(x, z), z, 0])); // prettier-ignore
  for (const [x, z] of LAMPS) P.lamp(x, G(x, z) + 0.95, z, 0.4, 0xffd8a0);
  P.walk(WAY.slice(1), { width: 2, perMetre: 0.06, hours: [6, 18] });
  P.crowd(-0.6, 446.4, 4, 1, { turn: -90, hours: [6.2, 17.5] });
  P.crowd(48.6, 483, 3, 1.4, { turn: 180, hours: [7, 18] });
  P.point({ id: 'entrance', name: 'The way in', local: 'ทางเข้าหลัก', x: 1.6, z: 440, r: 4, kind: 'view', about: 'From here one walks as the pilgrims did: up to the avenue of lotus posts, over the bridge of serpents, and up the great stair to the temple on the rim of the volcano.' }); // prettier-ignore
}
