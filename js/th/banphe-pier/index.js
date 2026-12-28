// A pier of Ban Phe: ramp, floor, rail, a roof at its head where one waits, a desk for tickets, goods for the island, two boats that lie there.
import { hash } from '../../land/noise.js';
import { fleet } from '../andaman.js';
import { stall } from '../kit/houses.js';
import { bench } from '../kit/parts.js';
import { deck, landing, legs, ramp, WHITE } from '../kit/pier.js';
import { EDGES, FLOORS, FOOT, HEAD, LOW, RAIL, SEA, STAGE, TOP } from './place.js';
export { place } from './place.js';
const BED = -4.5;
export function build(P) {
  deck(P, { floors: FLOORS, edges: EDGES, top: TOP, rail: RAIL, line: false });
  const piles = [], heads = []; // prettier-ignore
  for (let z = HEAD + 4; z < 82; z += 8) (heads.push([z, 5]), piles.push([-1.9, z], [1.9, z]));
  for (const z of [84, 92]) (heads.push([z, 13.4]), piles.push([-6, z], [0, z], [6, z]));
  legs(P, { piles, heads, top: TOP, bed: BED, sea: SEA });
  ramp(P, { foot: FOOT, head: HEAD, wide: 2.6, top: TOP });
  landing(P, { stage: STAGE, top: TOP, low: LOW, bed: BED });
  P.part('gate', { near: 120, close: 26, far: 600 }, (g) => {
    g.at(0, TOP, HEAD + 1, 180, 1, (g) => {
      g.ink('concrete', WHITE, { age: 0.3 });
      for (const s of [-1, 1]) g.box(s * 2.35, 0, 0, 0.4, 3.4, 0.4);
      g.ink('plain', 0x1c6a8c).box(0, 2.65, 0, 4.4, 0.75, 0.18, { under: true });
      for (const t of [0, 180]) g.at(0, 3.02, 0, t, 1, (g) => { P.sign(g.push().move(0, 0, 0.11), ['ท่าเรือบ้านเพ', 'TO KO SAMET'], 4, 0.62, { back: 0x1c6a8c, ink: 0xffffff, night: 0.7 }); g.pop(); }); // prettier-ignore
    });
  });
  // a roof of sheets over the head, benches under it
  P.part('roof', { near: 110, close: 22, far: 900 }, (g) => {
    g.ink('steel', 0x3f6f86, { age: 0.4 });
    for (const x of [-5.2, 5.2]) for (const z of [83.6, 88, 92.4]) g.box(x, TOP, z, 0.13, 2.9, 0.13);
    for (const z of [83.6, 88, 92.4]) g.beam([-5.9, TOP + 2.85, z], [0, TOP + 3.75, z], 0.1, 0.14).beam([0, TOP + 3.75, z], [5.9, TOP + 2.85, z], 0.1, 0.14); // prettier-ignore
    g.ink('iron', 0x9db4b8, { age: 0.5 });
    for (const s of [-1, 1]) for (const [k, h] of [[1, 0.1], [-1, 0.07]]) { const Q = [[0, TOP + 3.8 + h, 82.8], [s * 6.3, TOP + 2.82 + h, 82.8], [s * 6.3, TOP + 2.82 + h, 93.2], [0, TOP + 3.8 + h, 93.2]]; s * k > 0 ? g.quad(Q[3], Q[2], Q[1], Q[0]) : g.quad(Q[0], Q[1], Q[2], Q[3]); } // prettier-ignore
    for (const [x, z, a] of [[-4.6, 85.6, 90], [-4.6, 90.4, 90], [4.6, 85.6, -90], [4.6, 90.4, -90]]) g.at(x, TOP, z, a, 1, (g) => bench(g, 2.2, 'teak', 0x9a7a52)); // prettier-ignore
  });
  P.seat([[-4.6, TOP + 0.46, 85.2, 90], [-4.6, TOP + 0.46, 90.6, 90], [4.6, TOP + 0.46, 90, -90]], { hours: [6, 18.5] }); // prettier-ignore
  P.part('desk', { near: 70, close: 14, far: 300 }, (g) => g.at(1.7, TOP, 14, -90, 1, (g) => stall(g, 1.8, { goods: 'cloth', cover: 'parasol', colour: 0x1c6a8c }))); // prettier-ignore
  // what goes over with the next boat
  P.part('goods', { near: 60, close: 12, far: 260 }, (g) => {
    for (const [x, z, y, w, h, c] of [
      [2, 44, 0, 0.8, 0.5, 0xe8ecec],
      [2, 45, 0, 0.8, 0.5, 0xe8ecec],
      [2, 44.4, 0.5, 0.8, 0.5, 0xd8642e],
      [2.05, 46.3, 0, 0.6, 0.3, 0x2f6fae],
      [2.05, 46.3, 0.3, 0.6, 0.3, 0x2f6fae],
      [2.05, 46.3, 0.6, 0.6, 0.3, 0xe0b03a],
      [1.9, 52, 0, 0.7, 0.42, 0xa8845a],
      [1.9, 52.9, 0, 0.7, 0.42, 0xa8845a],
    ])
      // prettier-ignore
      g.ink('plain', c, { age: 0.4 }).box(x, TOP + y, z, w, h, w * 0.8 + 0.08 * hash(x, z));
  });
  const lights = [18, 40, 78].map((z, i) => [i % 2 ? 2.3 : -2.3, z, i % 2 ? -90 : 90]);
  P.copies('lamps', { near: 90, close: 25, far: 1200, solid: true }, (g) => {
    g.ink('steel', 0xdfe3e2, { age: 0.3 }).round([[0.1, 0], [0.1, 0.4], [0.05, 0.5], [0.04, 3.9]], g.sides(10, 5)).tube([[0, 3.85, 0, 0.035], [0, 4.1, 0.25, 0.03], [0, 4.15, 0.8, 0.03]], g.sides(8, 4)); // prettier-ignore
    g.ink('lamp', 0xffe0b0, { glow: 1 }).ball(0, 4.02, 0.8, 0.16, 0.16, 0.16, g.sides(14, 6));
  }, lights.map(([x, z, a]) => [x, TOP, z, a])); // prettier-ignore
  lights.forEach(([x, z]) => P.lamp(x * 0.65, TOP + 3.9, z, 0.6, 0xffe0b0));
  P.lamp(0, TOP + 3.1, 88, 0.7, 0xfff0d0);
  fleet(P, 'long-tails', 'longtail', [[14, 46, 10, 0xc8402c], [19, 63, -8, 0x2a7ab0], [-19, 34, 14, 0xe0a030]]); // prettier-ignore
  P.walk([[0.9, TOP, 9], [0.9, TOP, 80]], { width: 1.2, perMetre: 0.05, hours: [6, 19] }); // prettier-ignore
  P.sound('water', 0, 1, 55, { r: 70, gain: 0.5 });
  P.point({ id: 'boats', name: 'The boats to Ko Samet', local: 'เรือไปเกาะเสม็ด', x: -5, z: 68, y: LOW, r: 4, kind: 'boat', about: 'A boat leaves when it is full. What full means is up to the skipper.' }); // prettier-ignore
}
