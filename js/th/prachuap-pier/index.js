// The Saranwithi pier: a narrow road of concrete out over the bay, a square halfway, a landing stage for the boats, rods against the rail at night.
import { hash } from '../../land/noise.js';
import { stall } from '../kit/houses.js';
import { bench } from '../kit/parts.js';
import { deck, landing, legs, ramp, WHITE } from '../kit/pier.js';
import { TOP, LOW, SEA, FLOORS, STAGE, EDGES, RAIL } from './place.js';
export { place } from './place.js';
const { PI, sin } = Math;
const BED = -5.5, FOOT = -3, HEAD = 16; // prettier-ignore
export function build(P) {
  deck(P, { floors: FLOORS, edges: EDGES, top: TOP, rail: RAIL, line: false });
  const piles = [], heads = []; // prettier-ignore
  for (let z = 20; z < 385; z += 8) (heads.push([z, 7.6]), [-3, 3].forEach((x) => piles.push([x, z])));
  for (let z = 100; z < 136; z += 8) for (const x of [-22, -15, -8, 9, 15]) piles.push([x, z]);
  for (const z of [252, 264, 276]) piles.push([-10, z]);
  for (const z of [369, 382]) for (const x of [-8, 8]) piles.push([x, z]);
  legs(P, { piles, heads, top: TOP, bed: BED, sea: SEA });
  ramp(P, { foot: FOOT, head: HEAD, wide: 4, top: TOP });
  // two posts with the name between them, where the pier begins
  P.part('gate', { near: 120, close: 26, far: 700 }, (g) => {
    g.at(0, TOP, HEAD + 1, 180, 1, (g) => {
      g.ink('concrete', WHITE, { age: 0.3 });
      for (const s of [-1, 1]) g.box(s * 3.7, 0, 0, 0.5, 3.9, 0.5).box(s * 3.7, 3.9, 0, 0.7, 0.14, 0.7);
      g.ink('plain', 0x1f5f78).box(0, 3.05, 0, 6.9, 0.8, 0.2, { under: true });
      for (const t of [0, 180]) g.at(0, 3.45, 0, t, 1, (g) => { P.sign(g.push().move(0, 0, 0.12), ['สะพานสราญวิถี', 'SARANWITHI PIER'], 5.4, 0.68, { back: 0x1f5f78, ink: 0xffffff, night: true }); g.pop(); }); // prettier-ignore
    });
  });
  landing(P, { stage: STAGE, top: TOP, low: LOW, bed: BED });
  // ---- lamps ----
  const lights = []; // prettier-ignore
  for (let i = 0; i < 15; i++) lights.push([i % 2 ? 3.6 : -3.6, 24 + i * 24.6, i % 2 ? -90 : 90]);
  lights.push([-23.4, 117, 90], [16.4, 117, -90], [-10.6, 276, 90]);
  P.copies('lamps', { near: 90, close: 25, far: 1500, solid: true }, (g) => {
    g.ink('steel', 0xdfe3e2, { age: 0.3 });
    g.round([[0.12, 0], [0.12, 0.45], [0.06, 0.55], [0.045, 4.4]], g.sides(10, 5)).tube([[0, 4.3, 0, 0.04], [0, 4.7, 0.3, 0.035], [0, 4.78, 0.9, 0.035]], g.sides(8, 4)); // prettier-ignore
    g.ink('lamp', 0xffd9a0, { glow: 1 }).ball(0, 4.62, 0.9, 0.18, 0.18, 0.18, g.sides(14, 6));
  }, lights.map(([x, z, a]) => [x, TOP, z, a])); // prettier-ignore
  lights.forEach(([x, z, a]) => P.lamp(x + 0.9 * sin((a * PI) / 180), TOP + 4.4, z, 0.6, 0xffd9a0));
  // ---- the square halfway: benches, two who fry, a tiled star of the sea in the floor ----
  const SEATS = [102, 109, 125, 132].flatMap((z) => [[-22.6, z, 90], [15.6, z, -90]]); // prettier-ignore
  P.part('benches', { near: 60, close: 14, far: 300 }, (g) =>
    SEATS.forEach(([x, z, a]) => g.at(x, TOP, z, a, 1, (g) => bench(g, 1.8, 'terrazzo'))),
  );
  P.seat(
    SEATS.filter(([x, z]) => hash(x, z) < 0.6).map(([x, z, a]) => [x, TOP + 0.46, z, a]),
    { hours: [16, 22] },
  );
  P.part('stalls', { near: 70, close: 14, far: 400 }, (g) => {
    g.at(-8, TOP, 134, 180, 1, (g) => stall(g, 2.2, { goods: 'food', cover: 'awning', colour: 0x2f7ab0 }));
    g.at(9, TOP, 100, 0, 1, (g) => stall(g, 2, { goods: 'food', cover: 'parasol', colour: 0xd84a3a }));
  });
  P.lamp(-8, TOP + 2.2, 133, 0.5, 0xfff0d0);
  P.lamp(9, TOP + 2.2, 101, 0.5, 0xfff0d0);
  // ---- those who fish for squid: a rod against the rail, a bucket, a green lamp on a line just over the water ----
  const rods = []; // prettier-ignore
  for (const [side, x, from, to] of [
    [-1, -4, 150, 248],
    [1, 4, 150, 362],
    [-1, -4, 284, 362],
    [-1, -9, 368, 384],
    [1, 9, 368, 384],
  ])
    // prettier-ignore
    for (let z = from; z < to; z += 7.4 + 9 * hash(z, x)) rods.push([x, TOP, z, side * 90, 1, [0x3a7a4a, 0xc8502e, 0x2f5f9a, 0x30302e][(hash(z, x, 3) * 4) | 0]]);
  P.copies('rods', { near: 50, close: 14, far: 420 }, (g) => {
    const tip = [0, 2.35, 1.75]; // prettier-ignore
    g.ink('plain', 0xff00ff).tube([[0, 0.06, -0.55, 0.018], [0, 1.08, 0.12, 0.013], [...tip, 0.004]], g.sides(6, 3)); // prettier-ignore
    g.ink('plain', 0xe8f4ee).tube([[...tip, 0.004], [0, SEA - TOP + 1.05, 1.78, 0.004]], 3); // prettier-ignore
    g.ink('lamp', 0x58ffa0, { glow: 1 }).ball(0, SEA - TOP + 0.95, 1.78, 0.1, 0.16, 0.1, g.sides(12, 6));
    if (!g.fine) return;
    g.ink('plain', 0xe4e2da).round([[0.1, 0], [0.14, 0.26], [0.13, 0.26], [0.1, 0.05], [0, 0.05]], 12, { at: [0.5, 0, -0.45] });
  }, rods); // prettier-ignore
  rods.forEach(([x, , z, a], i) => {
    P.lamp(x + 1.78 * sin((a * PI) / 180), 0.9, z, 0.35, 0x4cff9a, { spark: false });
    if (hash(i, 5) < 0.72) P.crowd(x - 0.9 * Math.sign(x), z - 0.6, 1, 0.3, { y: TOP, turn: a, hours: [17.5, 1.5] });
  });
  P.walk([[1.5, TOP, 20], [1.5, TOP, 376]], { width: 1.6, perMetre: 0.03, hours: [6, 22.5] }); // prettier-ignore
  P.walk([[-1.5, TOP, 376], [-1.5, TOP, 20]], { width: 1.6, perMetre: 0.02, hours: [6, 22.5] }); // prettier-ignore
  P.sound('water', 0, 1, 230, { r: 150, gain: 0.5 });
  P.point({ id: 'corner', name: 'Above the landing stage', local: 'เหนือท่าเรือเล็ก', x: -8.6, z: 268, y: TOP, r: 4, kind: 'view', about: 'After dark one counts the green lights from here. Nobody has ever come to the same number twice.' }); // prettier-ignore
  P.point({ id: 'stage', name: 'The landing stage', local: 'ท่าเรือเล็ก', x: -13.6, z: 268, y: LOW, r: 4, kind: 'boat', about: 'The boats put in here at first light and tip silver into blue crates.' }); // prettier-ignore
}
