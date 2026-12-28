// A dyer's yard. Vats, shed and shirts are those of the teak house of Phrae (js/th/phrae-teak/yard.js); here the cloth hangs in long rows by the
// fields. Guessed: the yard, the house, and everything's place in it; the pole of the school stands on its open ground, where exactly is guessed.
import { hash } from '../../land/noise.js';
import { bell, bench, flag, jar } from '../kit/parts.js';
import { stilt } from '../kit/houses.js';
import { SHED, VATS, length, racks, shirt, vat, works } from '../phrae-teak/yard.js';
import { MOVE, POLE } from './place.js';
export { place } from './place.js';
const { min, floor } = Math;
const [DX, DZ] = MOVE;
// in the open sun: quieter than those in the yard of the teak house
const SHADES = [0x74804e, 0x587a68, 0x46697a, 0x375478, 0x2c4568, 0x233653, 0x1c2a43, 0x151f33];
// ---- what hangs: [x0, x1, z, y] ----
const HIGH = [-7.5, -4.4, -1.3, 1.8].flatMap((z, r) => [[-21.5, -12.4, z, 3.35 + 0.1 * (r % 2)], [-11.6, -2.6, z, 3.35 + 0.1 * (r % 2)]]), // prettier-ignore
  LOW = [[-20.5, -13.2, 12.6, 1.9], [-12.4, -5.1, 12.6, 1.86], [-20.5, -13.2, 9.6, 1.88], [-12.4, -5.1, 9.6, 1.9], [2.2, 8.6, 13.4, 1.88]]; // prettier-ignore
export function build(P) {
  const lengths = [], shirts = []; // prettier-ignore
  // from the green of the first dip by the vats to the night blue at the far end
  for (const [x0, x1, z, y] of HIGH) {
    const n = floor((x1 - x0) / 1.08);
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.5) * (x1 - x0)) / n,
        u = (-2 - x) / 20,
        k = min(7, floor(7.6 * u + 1.7 * hash(i, x0, z)));
      if (hash(i, x1, z, 4) > 0.07) lengths.push([x, y + 0.02, z, 0, [1.02, 2.35 + 0.6 * hash(i, x0, z, 2), 1], SHADES[k]]);
    }
  }
  for (const [r, [x0, , z, y]] of LOW.entries())
    for (let i = 0; i < (r === 4 ? 5 : 6); i++) {
      const wet = r === 4 && i === 3; // the one the story hangs up, still green
      if (r === 4 && i > 3) continue;
      if (wet || hash(i, r, 5) > 0.06) shirts.push([x0 + 0.66 + i * 1.19, y + 0.012, z, (hash(i, r, 7) < 0.5 ? 0 : 180) + 2 * (hash(i, r, 8) - 0.5), 0.94 + 0.1 * hash(i, r, 9), SHADES[wet ? 1 : min(7, floor(3 + 5 * hash(i, r, 6)))]]); // prettier-ignore
    }
  P.part('racks', { near: 130, close: 18 }, (g) => racks(g, [...HIGH, ...LOW].map(([x0, x1, z, y]) => [[x0, y, z], [x1, y, z]]))); // prettier-ignore
  P.copies('lengths', { near: 40, close: 10, far: 500 }, length, lengths);
  P.copies('shirts', { near: 40, close: 10, far: 400 }, shirt, shirts);
  P.part('works', { near: 110, close: 16 }, (g) => g.at(DX, 0, DZ, 0, 1, works));
  P.copies('vats', { near: 36, close: 9, far: 160, solid: true }, vat, VATS.map(([x, z], i) => [x + DX, 0.05, z + DZ, i * 47, 0.95 + 0.1 * hash(i, 2)])); // prettier-ignore
  P.part('house', { near: 200, close: 30, far: 800 }, (g) => g.at(-7.6, 0, -13.6, 0, 1, (g) => stilt(g, { style: 'lanna', w: 6, l: 5.4, h: 1.9, seed: 5, age: 0.6 }))); // prettier-ignore
  P.part('front', { near: 80, close: 16 }, (g) => {
    g.at(13.4, 0, 14.6, -14, 1, (g) => {
      g.ink('teak', 0x5a3822, { q: 1, age: 0.5 }).both((g) => g.box(1.15, -0.4, 0, 0.12, 2.5, 0.12));
      P.sign(g.push().move(0, 1.15, 0.08), ['ป้าหม้อ หม้อห้อม', 'PA MO’S BLUE'], 2.2, 0.85, { back: 0x1e3059, ink: 0xf3ecd8 });
      g.pop();
    });
    g.at(-0.6, 0, 9.8, 90, 1, (g) => bench(g, 1.9, 'teak', 0x8a6a46));
    for (const [x, z, h, c] of [[4.9, -3.2, 0.8, 0x5c4a3c], [4.4, -4.1, 0.65, 0x6a4a30], [13.3, -2.4, 0.75, 0x5c4a3c]]) g.at(x, 0, z, 0, 1, (g) => jar(g, h, c)); // prettier-ignore
  });
  // ---- the school's ground: a pole with the flag, whitewashed stones round it, a bell on its frame, a bench ----
  const [X, Z] = POLE, Y = P.ground(X, Z); // prettier-ignore
  P.part('pole', { near: 140, close: 20, far: 600 }, (g) => {
    g.at(X, Y, Z, 0, 1, (g) => {
      g.ink('concrete', 0xc8c2b4, { age: 0.4 }).box(0, -0.3, 0, 2.6, 0.5, 2.6).box(0, 0.2, 0, 1.6, 0.22, 1.6);
      g.at(0, 0.42, 0, 60, 1, (g) => flag(g, 9.2, 2.1, [[0xa51931, 1], [0xf4f5f8, 1], [0x2d2a4a, 2], [0xf4f5f8, 1], [0xa51931, 1]])); // prettier-ignore
      if (g.fine) for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; g.ink('wash', 0xf2eee2, { age: 0.5 }).ball(2.9 * Math.cos(a), 0.04, 2.9 * Math.sin(a), 0.17, 0.13, 0.17, 7); } // prettier-ignore
    });
    g.at(X + 5.2, P.ground(X + 5.2, Z - 1), Z - 1, 90, 1, (g) => {
      g.ink('teak', 0x6a4a30, { q: 1, age: 0.5 })
        .both((g) => g.box(0.75, -0.3, 0, 0.14, 2.7, 0.14))
        .box(0, 2.3, 0, 1.9, 0.12, 0.16);
      g.at(0, 1.42, 0, 0, 1, (g) => bell(g, 0.82));
    });
    for (const z of [-4.5, 4.5]) g.at(X + 5.6, P.ground(X + 5.6, Z + z), Z + z, 90, 1, (g) => bench(g, 2.2, 'concrete', 0xb8b2a4)); // prettier-ignore
  });
  // ---- trees, light, people, sounds ----
  for (const [k, x, z, h] of [['mango', 15.4, -15, 8], ['banana', 1.4, -16.6, 3.8], ['banana', 2.6, -17.6, 3.4], ['banana', -15, -16.4, 3.6], ['shrub', -1.6, -9.8, 1.2], ['rain', X + 9.5, Z + 8, 12], ['flame', X - 8, Z - 10, 9]]) P.tree(k, x, z, h); // prettier-ignore
  P.lamp(SHED.x + DX, 2.6, SHED.z + DZ, 0.5, 0xffd8a0, { r: 7 });
  P.sound('birds', 0, 5, 10, { r: 70, gain: 0.6 });
  P.sound('water', SHED.x + DX, 0.6, SHED.z + DZ, { r: 14, gain: 0.3 });
  P.point({ id: 'vats', name: 'The vats', local: 'หม้อห้อม', x: SHED.x + DX, z: SHED.z + DZ + 3.4, r: 3.6, kind: 'craft', about: { en: 'Seven jars, let into the ground to keep them cool. A good vat smells sweet; one in a bad mood has to be left alone.', th: 'หม้อเจ็ดใบฝังดินไว้ให้เย็น หม้อดีมีกลิ่นหอม หม้ออารมณ์เสียต้องปล่อยไว้เฉย ๆ' } }); // prettier-ignore
}
