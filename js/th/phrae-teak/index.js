// A teak merchant's house in Phrae, and the yard beside it where cotton is dyed with indigo. Made up, after what is told of the old houses of the town.
// From articles: two storeys, carving on gables, eaves and over the windows, an open carved band under the ceilings, a square porch before the front,
// made by craftsmen from China; jars of fermented leaves, white cotton dipped again and again and dried in the air, shirts without a collar.
// Guessed: all measures, the plan, the stair, the colours of the house, the coloured glass, what stands in the rooms, the yard and its vats in the ground.
import { country, guests } from '../andaman-life.js';
import { hash } from '../../land/noise.js';
import { pot } from '../kit/parts.js';
import { bring } from '../folk/more.js';
import { BACK, F1, F2, FRONT, PORCH, base, eaves, flight, post, rail, roofs, storey, verandah } from './house.js';
import { baluster, corner, cream, tongue } from './lace.js';
import { HELD } from './held.js';
import { chair, furnish } from './rooms.js';
import { SHED, VATS, hung, length, racks, shirt, vat, works } from './yard.js';
export { place } from './place.js';
const OPEN = [7.5, 20.5], MID = (FRONT + BACK) / 2; // prettier-ignore
export function build(P) {
  dyers(P);
  P.flood(0xffc88a, 0.42, 9, 2.2); // the lamps of the house burn by day too: it is dark behind the shutters
  // ---- the ground: slabs up to the steps, beaten earth in the yard, grass on the right ----
  P.part('ground', { near: 140, solid: false }, (g) => {
    P.paving(g, [[-16.7, -29], [-7.4, -29], [-7.4, 3.2], [-16.7, 3.2]], { mat: 'mud', colour: 0x93765a, lift: 0.05 }); // prettier-ignore
    P.paving(g, [[-7.4, -29], [12.4, -29], [12.4, BACK - 1], [-7.4, BACK - 1]], { mat: 'mud', colour: 0x93765a, lift: 0.05 }); // prettier-ignore
    P.paving(g, [[-7.4, -5.8], [-1.6, -5.8], [-1.6, 3.2], [-7.4, 3.2]], { mat: 'lawn', lift: 0.05 }); // prettier-ignore
    P.paving(g, [[1.6, -5.8], [12.4, -5.8], [12.4, 3.2], [1.6, 3.2]], { mat: 'lawn', lift: 0.05 }); // prettier-ignore
    P.paving(g, [[7, BACK - 1], [12.4, BACK - 1], [12.4, -5.8], [7, -5.8]], { mat: 'lawn', lift: 0.05 }); // prettier-ignore
    P.paving(g, [[-1.6, -5], [1.6, -5], [1.6, 3.2], [-1.6, 3.2]], { mat: 'slabs', colour: 0xb4a894, lift: 0.07 }); // prettier-ignore
  });
  // ---- the house ----
  P.part('base', { near: 160, close: 14 }, (g) => base(P, g));
  P.part('below', { near: 160, close: 22 }, (g) => storey(g, 0));
  P.part('above', { near: 160, close: 22 }, (g) => storey(g, 1));
  P.part('stair', { near: 60, close: 12 }, flight);
  P.part('roofs', { near: 200, close: 24 }, roofs);
  P.part('rooms below', { near: 34, close: 14 }, (g) => furnish(g, 0, F1, MID));
  P.part('rooms above', { near: 34, close: 14 }, (g) => furnish(g, 1, F2, MID));
  const V = verandah();
  P.part('rails', { near: 120 }, (g) => rail(g, V.rails));
  P.copies('posts', { ground: 0, near: 70, close: 14, far: 500, solid: true }, post, V.posts);
  P.copies('balusters', { ground: 0, near: 40, close: 9, far: 160, solid: true }, baluster, V.balusters);
  P.copies('corners', { ground: 0, near: 34, close: 9, far: 260 }, (g) => corner(g), V.corners);
  P.copies('lace', { ground: 0, near: 45, close: 10, far: 320 }, (g) => tongue(g), [...V.tongues, ...eaves()]);
  P.copies('chairs', { near: 30, close: 7, far: 120, solid: true }, chair, [[-5.6, F1, -8.4, 30], [-4.1, F1, -8.4, -25], [5.6, F1, -8.4, -30], [4.1, F1, -8.4, 25], [-1.2, F2, -4.6, 160], [1.1, F2, -4.7, 200], [-5.4, F2, -8.4, 20], [5.4, F2, -8.4, -20]]); // prettier-ignore
  // ---- the yard ----
  const H = hung();
  P.part('racks', { near: 110, close: 16 }, (g) => racks(g, H.poles));
  P.part('works', { near: 110, close: 16 }, works);
  P.copies('vats', { near: 36, close: 8, far: 160, solid: true }, vat, VATS.map(([x, z], i) => [x, 0.05, z, i * 47, 0.94 + 0.12 * hash(i, 2)])); // prettier-ignore
  P.copies('shirts', { near: 40, close: 10, far: 420 }, shirt, H.shirts);
  P.copies('lengths', { near: 34, close: 9, far: 420 }, length, H.lengths);
  // ---- the fence, the gate, a board, plants ----
  P.part('gate', { near: 90, close: 12 }, (g) => {
    for (const x of [-1.75, 1.75, -9.4, -11.9]) g.ink('wash', 0xe9e2d2, { age: 0.5 }).box(x, -0.4, 2.9, 0.36, 2.1, 0.36).box(x, 1.7, 2.9, 0.48, 0.1, 0.48, { under: true }).box(x, 1.8, 2.9, 0.3, 0.16, 0.3, { top: 0.3 }); // prettier-ignore
    g.ink('teak', 0x5a3822, { q: 1, age: 0.4 }).box(-11.9, 1.9, 2.9, 0.12, 1.25, 0.12).box(-9.4, 1.9, 2.9, 0.12, 1.25, 0.12).box(-10.65, 3.02, 2.9, 3, 0.12, 0.14, { under: true }); // prettier-ignore
    P.sign(g.push().move(-10.65, 2.32, 2.94), ['หม้อห้อม ย้อมครามสด', 'INDIGO · DYED HERE'], 2.2, 0.66, { back: 0x1e3059, ink: 0xf3ecd8, night: 0.35 }); // prettier-ignore
    g.pop();
  });
  // boards along the neighbour's yard, taller than a head, silver with age
  P.part('boards', { near: 90, close: 14 }, (g) => {
    if (!g.fine) return g.ink('teak', 0x8a7660, { age: 0.7 }).box(-16.62, 0, -13, 0.06, 2.6, 32);
    for (let i = 0; i < 107; i++) g.ink('teak', [0x8a7660, 0x7c6850, 0x978468][i % 3], { age: 0.6 }).box(-16.62 + 0.025 * (i % 2), -0.2, 2.7 - i * 0.3, 0.03, 2.72 + 0.12 * hash(i, 3), 0.29); // prettier-ignore
    for (const y of [0.5, 2.1]) g.ink('teak', 0x6a5640, { q: 1, age: 0.6 }).box(-16.53, y, -13, 0.07, 0.1, 32);
  });
  const pales = [];
  for (const [a, b] of [[-16.5, -12.1], [-9.2, -1.95], [1.95, 12.3]]) for (let x = a; x <= b; x += 0.2) pales.push([x, 0.02, 2.9, 0]); // prettier-ignore
  P.copies('pales', { near: 40, close: 10, far: 200, solid: true }, (g) => baluster(g), pales.map((r) => [...r, [1.1, 1.12, 1]])); // prettier-ignore
  P.part('fence', { near: 90 }, (g) => { for (const [a, b] of [[-16.6, -12], [-9.3, -1.9], [1.9, 12.4]]) for (const y of [0.2, 0.86]) cream(g).box((a + b) / 2, y, 2.86, b - a, 0.06, 0.05, { under: true }); }); // prettier-ignore
  P.copies('pots', { near: 30, close: 8, far: 160, solid: true }, (g) => pot(g, 0.62, 0x3f6f34), [[-2.1, 0.05, -1.2], [2.1, 0.05, -1.2], [-2.6, 0.05, -5.4], [2.6, 0.05, -5.4], [-6.9, 0.05, -5.6], [6.9, 0.05, -5.6]]); // prettier-ignore
  for (const [k, x, z, h] of [['frangipani', 9.6, -2.6, 4.6], ['mango', 10.4, -13, 7.5], ['banana', 10.9, -19.4, 3.6], ['banana', -15.9, -11.6, 3.6], ['banana', -15.9, -22.4, 3.2], ['shrub', 4.6, -4.4, 1.1], ['shrub', 6.2, -4.5, 1], ['shrub', -4.4, -4.4, 1.1], ['shrub', -5.9, -4.6, 1]]) P.tree(k, x, z, h); // prettier-ignore
  // ---- lamps ----
  for (const [x, y, z, s, r] of [[0, F1 + 2.5, MID + 2.6, 0.5, 6], [-4.45, F1 + 2.5, MID + 1.2, 0.45, 6], [4.45, F1 + 2.5, MID + 1.2, 0.45, 6]]) (P.lamp(x, y, z, s, 0xffc27a, { r, spark: false }), P.lamp(x, F2 + 2.2, z, s, 0xffc27a, { r, spark: false })); // prettier-ignore
  for (const x of [-4.4, 0, 4.4]) P.lamp(x, F1 + 2.9, x ? -7.7 : -5, 0.35, 0xffc27a, { r: 5, spark: false });
  P.lamp(SHED.x, 2.6, SHED.z, 0.5, 0xffd8a0, { r: 7 });
  P.lamp(-13.4, 2.7, -4.6, 0.35, 0xffd8a0, { r: 7 });
  P.part('lamps', { near: 60, solid: false }, (g) => { for (const k of [0, 1]) for (const [x, z] of [[-4.4, -7.7], [0, -5], [4.4, -7.7]]) g.at(x, (k ? F2 : F1) + 2.62, z, 0, 1, (g) => g.ink('bronze').tube([[0, 0.7, 0, 0.012], [0, 0.12, 0, 0.012]], 4).round([[0.02, 0.18], [0.14, 0.1], [0.02, 0.08]], 10).ink('lamp', 0xffd898, { p: 0.2 }).ball(0, 0, 0, 0.12, 0.13, 0.12, 10)); }); // prettier-ignore
  // ---- people, sounds, things to find ----
  P.crowd(-8.4, -1.6, 2, 0.7, { hours: OPEN });
  P.crowd(0.4, 1.4, 2, 0.8, { hours: OPEN });
  P.sound('birds', 9, 5, -8, { r: 40, gain: 0.5 });
  P.sound('water', SHED.x, 0.6, SHED.z, { r: 16, gain: 0.35 });
  P.point({ id: 'lace', name: 'Lace of teak', local: 'ลายฉลุไม้สัก', x: 0, z: PORCH + 1.6, r: 4, kind: 'house', about: { en: 'The boards were sawn by hand, one pattern laid over the other. People call it gingerbread, khanom pang khing.', th: 'ไม้ฉลุทีละแผ่นด้วยมือ ผู้คนเรียกกันว่าเรือนขนมปังขิง' } }); // prettier-ignore
  P.point({ id: 'vats', name: 'The indigo vats', local: 'หม้อย้อมคราม', x: SHED.x, z: SHED.z, r: 4, kind: 'craft', about: { en: 'The dye in the jar is alive and has to be fed and stirred twice a day. Cotton comes out of it green; the air turns it blue.', th: 'น้ำครามในหม้อมีชีวิต ต้องเลี้ยงและโจกวันละสองครั้ง ผ้าขึ้นจากหม้อเป็นสีเขียว โดนลมแล้วจึงเป็นสีน้ำเงิน' } }); // prettier-ignore
}
/** two at the vats and one in the shop: they can be spoken to */
function dyers(P) {
  const goods = [{ th: 'เสื้อม่อฮ่อม', en: 'a mo hom shirt', baht: 290 }, { th: 'ผ้าขาวม้าย้อมคราม', en: 'an indigo sash', baht: 180 }]; // prettier-ignore
  const wear = { top: 0x263f72, low: 0x1e2c4c, patTop: 0, patLow: 0 };
  let there = false;
  P.here(() => there || bring(HELD).then(() => (there = true)).catch((e) => console.error('phrae', e.message))); // prettier-ignore
  guests(P, [SHED.x, SHED.z], [7, 19.6], (folk, say) => {
    say({
      ...country(P, -13.15, 0.05, -19.53, 180),
      id: 'phrae dyer 1',
      role: 'weaver',
      act: 'shovel',
      prop: ['wet cloth', 'L'],
      wear,
    });
    say({
      ...country(P, -14.17, 0.05, -17.75, 239),
      id: 'phrae dyer 2',
      role: 'farmer',
      act: 'shovel',
      prop: ['dye stick', 'R'],
      wear,
    });
    say({ ...country(P, -5.3, F1, MID + 1.0, 90), id: 'phrae shop', role: 'market', act: 'talk', goods, wear });
  });
}
