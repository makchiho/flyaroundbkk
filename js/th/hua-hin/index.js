// Hua Hin: the wooden station house and its pavilion, and the beach at the end of the street that leads down from it. Outlines and ways: the open map (OpenStreetMap, Overture).
// The years are as given in encyclopaedias; the looks of house and pavilion are drawn after their known manner, not measured. Track, trains and the platforms beside the track belong to js/th/transit.
import { groups } from '../groups.js';
import { house, pavilion, platforms } from './house.js';
import { engine } from './steam.js';
import { theBeach } from './beach.js';
import { stall } from '../kit/houses.js';
import { bench, lampPost } from '../kit/parts.js';
import { TOP } from './timber.js';
export { place } from './place.js';
export function build(P) {
  P.flood(0xffd8a4, 0.7, 11);
  platforms(P);
  house(P);
  pavilion(P);
  P.part('engine', { near: 90, close: 20 }, (g) => { g.at(-24, -0.61, -15.5, 90, 1, engine); }); // prettier-ignore
  P.part('forecourt', { near: 140, close: 0, solid: false }, (g) => {
    P.paving(g, [[-26, -4], [-26, 13.6], [10, 13.8], [34, 11.4], [54, 9], [54, -4]], { mat: 'setts', colour: 0xb0a48e, ink: { age: 0.4 }, lift: 0.04 }); // prettier-ignore
    P.paving(
      g,
      [
        [24, -3.6],
        [24, 7.6],
        [36.5, 7],
        [36.5, -3.6],
      ],
      { mat: 'lawn', lift: 0.09, kerb: 0.12 },
    );
  });
  // the green before the house: a lawn within a kerb, beds of flowers, a palm at each end
  P.part('green', { near: 140, close: 0, solid: false }, (g) => {
    P.paving(g, [[-28, 21], [50, 18], [48, 34], [-26, 37]], { mat: 'lawn', lift: 0.08, kerb: 0.14 });
    for (const [x, z] of [[-16, 29], [11, 27.5], [37, 26]]) {
      const ring = (r) => Array.from({ length: 14 }, (_, i) => [x + r * 1.6 * Math.cos((i / 14) * 6.2832), z - r * Math.sin((i / 14) * 6.2832)]);
      for (const [r, h, c] of [[2.6, 0.3, 0x3f6a30], [2.0, 0.42, 0xc8322a], [1.2, 0.55, 0xf0c040]]) g.ink('leaf', c).flat(ring(r), h).ink('leaf', c, { age: 0.3 }).courses(ring(r), [[0, 0.05], [0, h]], { lid: false }); // prettier-ignore
    }
  });
  groups(P, 'forecourt things', { near: 80, close: 14, within: 12 }, (g) => {
    g.at(-23.6, 0.05, 7, 90, 1, (g) => stall(g, 2.2, { goods: 'food', cover: 'parasol', colour: 0x9c2c1e, seed: 2 }));
    g.at(-23.6, 0.05, 3.4, 90, 1, (g) => stall(g, 2.2, { goods: 'fruit', cover: 'parasol', colour: 0xe0d2a8, seed: 7 }));
    for (const [x, z, t] of [[26.5, 9.4, 0], [33, 8.8, 0], [30, -5.6, 180]]) g.at(x, x === 30 ? TOP : 0.05, z, t, 1, (g) => bench(g, 2, 'teak', 0x8a5230)); // prettier-ignore
    for (const [x, z] of [[-10, 12.6], [12, 12.6], [36, 9.8]]) g.at(x, 0.05, z, 0, 1, (g) => lampPost(g, 3.4, { style: 'lantern', colour: 0x5a2018 })); // prettier-ignore
  });
  for (const [x, z] of [[-10, 12.6], [12, 12.6], [36, 9.8]]) P.lamp(x, 3.45, z, 0.6, 0xffe0b0); // prettier-ignore
  for (const [x, z] of [[0, -6.4], [-12, -6.4], [12, -6.4], [0, 0.5], [-12, 7], [12, 7]]) P.lamp(x, 3.6, z, 0.35, 0xffdcaa, { spark: false }); // prettier-ignore
  P.lamp(44.7, 4.4, 1.1, 0.4, 0xffdcaa, { spark: false });
  for (const [k, x, z, h] of [['frangipani', 27, 4.6, 4.5], ['frangipani', 33.6, 1, 5], ['flame', 30, 1.6, 8], ['rain', -34, 6, 13], ['coconut', 56, -1, 10], ['coconut', 58, 3, 12], ['tamarind', -46, 4, 10], ['coconut', -24, 30, 9], ['coconut', 45, 24, 10], ['frangipani', -3, 31, 4.5], ['frangipani', 25, 29, 4.5]]) P.tree(k, x, z, h, { turn: x * 9 }); // prettier-ignore
  // travellers
  P.seat([[-17.6, TOP + 0.46, -4.75, 180], [-13.2, TOP + 0.46, -4.75, 180], [11.8, TOP + 0.46, -4.75, 180], [-27, TOP + 0.46, -25.4, 180], [9.4, TOP + 0.46, -25.4, 180], [25, TOP + 0.46, -24.6, 0], [-11, TOP + 0.46, -24.6, 0]]); // prettier-ignore
  for (const [x, z, n] of [[-6, -10.6, 4], [6, -11, 4], [22, -11, 3], [-20, -28.4, 4], [14, -28, 5], [36, -28.4, 3]]) P.crowd(x, z, n, 1.8, { y: TOP }); // prettier-ignore
  P.crowd(-1.6, -1.6, 3, 1, { y: TOP });
  P.crowd(5, 12, 4, 1.8);
  P.walk([[-0.9, 0.05, 12.8], [-0.9, TOP, 8], [-0.9, TOP, -9], [4, TOP, -12], [4, TOP, -22], [30, TOP, -28]], { width: 1.2, perMetre: 0.12 }); // prettier-ignore
  P.walk(
    [
      [-54, TOP, -10],
      [-20, TOP, -11],
      [20, TOP, -11],
      [54, TOP, -10],
    ],
    { width: 2, perMetre: 0.07 },
  );
  P.sound('birds', 30, 7, 3, { r: 30 });
  P.point({ id: 'station', name: 'Hua Hin station', local: 'สถานีรถไฟหัวหิน', x: 0, y: TOP, z: -9.6, r: 6, kind: 'station', about: 'Trains from the north have stopped here since 1911. The house of cream and red wood dates from 1926.' }); // prettier-ignore
  P.point({ id: 'pavilion', name: 'The wooden pavilion', local: 'พลับพลาไม้', x: 44.7, y: 0.5, z: -6.2, r: 5, kind: 'view', about: 'It was built in Nakhon Pathom, taken apart, and put up again here beside the line.' }); // prettier-ignore
  P.point({ id: 'engine', name: 'The old engine', local: 'รถจักรไอน้ำ', x: -24, y: TOP, z: -12.6, r: 5, kind: 'view', about: 'Engines like this burned wood and ran on rails only one metre apart.' }); // prettier-ignore
  theBeach(P);
}
