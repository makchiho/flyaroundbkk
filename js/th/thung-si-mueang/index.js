// Wat Thung Si Mueang: the library in its pond, the footbridge, and the two halls north of it.
import { hall } from '../kit/halls.js';
import { jetty } from '../kit/town.js';
import { bench, sema, pot } from '../kit/parts.js';
import { lotusPatch, lotusRows } from '../sukhothai-mahathat/forms.js';
import { shed } from '../kit/houses.js';
import { wagon } from './wagon.js';
import { country, guests } from '../andaman-life.js';
import { place, POND } from './place.js';
import { stilts, house, roofs, FLOOR } from './library.js';
export { place };
const { sin } = Math;
const WATER = -0.62; // a swimmer climbs out over 85 cm and no more
const WAY = 0.2; // z of the middle of the bridge
export function build(P) {
  P.flood(0xffc07a, 0.9, 10);
  pond(P);
  // the door of the library looks along the bridge, to the east
  P.part('stilts', { near: 120, solid: false }, (g) => g.at(0, 0, 0, 90, 1, stilts));
  P.part('library', { near: 160, close: 16 }, (g) => g.at(0, 0, 0, 90, 1, house));
  P.part('roofs', { near: 200, close: 22, solid: false }, (g) => g.at(0, 0, 0, 90, 1, roofs));
  halls(P);
  candles(P);
  garden(P);
  life(P);
  board(P);
}
function pond(P) {
  P.part('pond', { solid: false, near: 160 }, (g) => {
    P.basin(g, POND, WATER, { rim: 0, colour: 0x2a3a2a, calm: 0.92 });
    // the bank: a kerb of laterite under a coping of plaster
    const L = POND.map(([x, z]) => [x, 0, z]).reverse();
    g.ink('laterite', 0x84604c, { age: 0.75, glow: 0.7 }).sweep([[0, -2.6], [0, 0.02], [0.3, 0.02]], L, { closed: true, E: false }); // prettier-ignore
  });
  // the coping is what a swimmer climbs out on
  P.part('coping', { near: 160 }, (g) => {
    POND.forEach(([x, z], i) => {
      const [X, Z] = POND[(i + 1) % 4], l = Math.hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l, long = i % 2 ? 0 : 2.1; // prettier-ignore
      // outwards is to the left of the way round
      g.at((x + X) / 2 + v * 0.5, 0, (z + Z) / 2 - u * 0.5, (Math.atan2(u, v) * 180) / Math.PI, 1, (g) => g.ink('wash', 0xd8d0c0, { age: 0.65, glow: 0.7 }).box(0, -0.5, 0, 1.1, 0.61, l + long - 0.02).ink('laterite', 0x84604c, { age: 0.75, glow: 0.7 }).box(0.03, -2.7, 0, 1, 2.2, l + long - 0.1)); // prettier-ignore
    });
  });
  P.part('bridge', { near: 120, close: 14 }, (g) => {
    // from the kerb on the east bank to the threshold, rising a little; two treads down to the court
    const x0 = 13.9, x1 = 4.38, n = g.fine ? 14 : 4, y = (k) => 0.42 + (FLOOR - 0.42) * k + 0.16 * sin(k * Math.PI), at = (k) => x0 + (x1 - x0) * k; // prettier-ignore
    g.ink('teak', 0x86684c, { age: 0.65 });
    g.sheet((u, v) => [at(u), y(u), WAY + (0.5 - v) * 2.1], n, 1, { thick: 0.07 });
    for (const [i, h] of [0.14, 0.28, 0.42].entries()) g.box(x0 + 0.75 - i * 0.3, 0, WAY, 0.32, h, 2.1);
    g.ink('teak', 0x5e4634, { age: 0.7 });
    for (const s of [-1, 1]) {
      const z = WAY + s * 1.0, m = 6; // prettier-ignore
      for (let i = 0; i < m; i++) g.beam([at(i / m), y(i / m) - 0.18, z], [at((i + 1) / m), y((i + 1) / m) - 0.18, z], 0.12, 0.22); // prettier-ignore
      if (s > 0) for (let i = 1; i < m; i++) g.box(at(i / m), y(i / m) - 0.42, WAY, 0.12, 0.16, 2.3);
      for (let i = 0; i <= m; i++) g.box(at(i / m), -2.7, z, 0.13, 2.7 + y(i / m) + 0.95, 0.13);
      for (const h of [0.92, 0.5]) for (let i = 0; i < m; i++) g.beam([at(i / m), y(i / m) + h, z], [at((i + 1) / m), y((i + 1) / m) + h, z], 0.08, h > 0.8 ? 0.09 : 0.05); // prettier-ignore
      if (g.fine) for (let i = 0; i <= m; i++) g.at(at(i / m), y(i / m) + 0.95, z, 0, 1, (g) => g.round([[0.08, 0], [0.09, 0.04], [0.05, 0.08], [0.07, 0.14], [0, 0.24]], 8)); // prettier-ignore
      g.bar(
        [
          [x0, y(0), z],
          [x1, y(1), z],
        ],
        0.95,
      );
    }
  });
  const lily = lotusRows(P, [[-15.6, -8.2], [12, -9], [12, 11.4], [-15.8, 12]], WATER, { seed: 5, every: 1.7, keep: (x, z) => (Math.abs(z - WAY) < 2 && x > 0 ? 0 : Math.abs(x) < 5.6 && Math.abs(z) < 5 ? 0 : x < -7 ? 0.62 : z > 7 ? 0.5 : 0.1) }); // prettier-ignore
  P.copies('lotus', { near: 22, far: 120 }, (g) => lotusPatch(g, 4, undefined, true), lily.filter((_, i) => i % 3).slice(0, 128));
  P.copies(
    'white lotus',
    { near: 22, far: 120 },
    (g) => lotusPatch(g, 9, 0xf4e6ea, true),
    lily.filter((_, i) => !(i % 3)),
  );
}
function halls(P) {
  // the hall of the footprint: masonry, whitewashed, with the steep roofs of Bangkok over the broad wings of the north-east
  const H = { w: 9.4, l: 23.2, floor: 1.3, wall: 4.4, bays: 7 };
  P.part('footprint hall', { near: 220, close: 24 }, (g) =>
    g.at(
      -10.7,
      0,
      -47.5,
      90,
      1,
      (g) =>
      hall(g, { style: 'central', ...H, porch: [1, 0], aisles: 0, front: 1, steps: 2.6, windows: { w: 0.95, h: 1.9, y: 0.9 }, doors: { w: 1.5, h: 2.7 }, inner: ['mural', 0x6a5a3c, { age: 0.35 }], roof: { laps: 3, front: 1, back: 1, field: 0xa8562c, border: 'green' }, altar: true }), // prettier-ignore
    ),
  );
  // the preaching hall beside it, wide and plain, open to all sides
  P.part('preaching hall', { near: 220, close: 24 }, (g) =>
    g.at(
      -14.3,
      0,
      -33,
      90,
      1,
      (g) =>
      hall(g, { style: 'central', w: 12.6, l: 30.4, floor: 1.0, wall: 4.2, bays: 8, porch: [1, 1], aisles: 2, open: 'half', steps: 3.2, roof: { laps: 2, front: 1, back: 1, field: 0xb0502a, border: 'none', comb: 0.6 }, floorMat: ['teak', 0x7a5236, { age: 0.3 }], altar: true }), // prettier-ignore
    ),
  );
  for (const [x, z] of [[4, -42.6], [4, -52.6], [-10.7, -41], [-10.7, -54], [-25.2, -42.6], [-25.2, -52.6]]) P.part(`boundary stone ${x} ${z}`, { near: 40 }, (g) => g.at(x, P.ground(x, z), z, 90, 1, (g) => sema(g, 1.05))); // prettier-ignore
}
// the temple's own candle on its wagon, under a roof against the sun: it is kept here from one feast to the next, and somebody always finds
// a leaf to mend. x, z: the middle of the roof
const SHED = [20.5, -34];
function candles(P) {
  const [X, Z] = SHED;
  P.part('candle roof', { near: 120, close: 20 }, (g) => g.at(X, 0, Z, 0, 1, (g) => shed(g, 8.6, 17, { h: 6.4, colour: 0x5e8a72, posts: 5.6 }))); // prettier-ignore
  P.part('candle wagon', { near: 110, close: 14 }, (g) => g.at(X, 0.05, Z - 0.6, 0, 1, wagon));
  P.part('stools of the carvers', { near: 40, close: 8, solid: false }, (g) => {
    for (const [x, z, t] of [[X - 2.7, Z + 1.2, 90], [X - 2.7, Z - 2.4, 90], [X + 2.7, Z + 0.2, -90]]) g.at(x, 0.05, z, t, 1, (g) => { g.ink('plain', 0xb8342a).round([[0.17, 0], [0.13, 0.26], [0.14, 0.28], [0, 0.28]], 10); g.ink('metal', 0x9aa0a4).push().move(-0.5, 0, 0.3).round([[0.16, 0], [0.22, 0.14], [0.2, 0.14], [0.15, 0.03], [0, 0.03]], 12).pop(); g.ink('plain', 0xd98f2a).ball(-0.5, 0.08, 0.3, 0.13, 0.06, 0.13, 8); }); // prettier-ignore
  });
  guests(P, SHED, [8, 17.6], (folk, put) => {
    for (const [i, [x, z, t, who]] of [[-2.55, 1.2, 90, 'elder'], [-2.55, -2.4, 90, 'weaver'], [2.55, 0.2, -90, 'weaver']].entries())
      put({ ...country(P, X + x, 0.05, Z + z, t), id: 'thung si mueang carver ' + i, role: who === 'elder' ? 'weaver' : who, act: 'mend', dry: true, same: true, star: 8 }); // prettier-ignore
  });
  P.crowd(X - 0.4, Z + 7.2, 5, 1.6, { turn: 180, hours: [9, 18], snap: { share: 0.4, hours: [9, 18] } });
  P.lamp(X, 5.6, Z + 3, 0.9, 0xffd49a);
  P.point({ id: 'wagon', name: 'The candle wagon', local: 'รถต้นเทียน', x: X, z: Z + 6.4, r: 5, kind: 'view', about: { en: 'When the rains begin, every quarter of Ubon draws one of these through the town. This one rests here until the next July, out of the sun.', th: 'เข้าพรรษาทีไร ทุกคุ้มวัดในอุบลลากต้นเทียนออกแห่ คันนี้พักหลบแดดรอปีหน้า' } }); // prettier-ignore
}
function garden(P) {
  P.part('court', { solid: false, near: 120 }, (g) => {
    P.paving(g, [[14.2, -56], [27, -56], [27, 15], [14.2, 15]], { mat: 'slabs', colour: 0xb0a694, ink: { age: 0.55 }, lift: 0.04, step: 6 }); // prettier-ignore
    P.paving(g, [[1.5, -52], [14.2, -52], [14.2, -28], [1.5, -28]], { mat: 'slabs', colour: 0xb0a694, ink: { age: 0.55 }, lift: 0.04, step: 6 }); // prettier-ignore
  });
  for (const [k, x, z, h] of [['bodhi', 7.5, -20.5, 12], ['frangipani', 16.2, -6.5, 4.6], ['frangipani', 16.4, 7.6, 4.2], ['frangipani', -19, -12.5, 5], ['rain', -24, -4, 13], ['mango', -22.5, 9, 9], ['coconut', -19.4, 14.6, 12], ['coconut', 6, 15, 11], ['tamarind', -6, -16.5, 9], ['coconut', 14.8, 14, 10]]) P.tree(k, x, z, h); // prettier-ignore
  P.part('benches', { near: 50, close: 9 }, (g) => {
    for (const [x, z, t] of [[15.2, -3.4, -90], [15.2, 4.4, -90], [-5, 14.8, 180]]) g.at(x, 0.04, z, t, 1, (g) => bench(g, 1.7)); // prettier-ignore
    for (const z of [-1.7, 2.1]) g.at(15, 0.04, z, 0, 1, (g) => pot(g, 0.75, 0x4a7a3a));
  });
  P.seat([[15.2, 0.5, -3.4, -90], [15.2, 0.5, 4.4, -90]], { hours: [7, 19] }); // prettier-ignore
}
function life(P) {
  P.lamp(3.4, FLOOR + 2.2, 0, 0.7, 0xffc88a);
  P.lamp(-0.5, FLOOR + 2.3, 0, 0.6, 0xffc88a);
  P.lamp(14.8, 2.8, -1.9, 0.6, 0xffd8a0);
  P.lamp(0.5, 4.2, -47.5, 0.9, 0xffd8a0);
  P.lamp(1.4, 4, -33, 0.8, 0xffd8a0);
  P.crowd(-8, -33, 9, 3.2, { y: 1, turn: -90, hall: true, hours: [6, 18.5] });
  P.crowd(-9, -47.5, 5, 1.8, { y: 1.3, turn: -90, hall: true, hours: [7, 18] });
  P.crowd(17.6, 1.4, 4, 1.4, { turn: -90, hours: [8, 18.5], snap: { share: 0.6, hours: [8, 18.5] } });
  P.crowd(-1, 3, 2, 0.5, { y: FLOOR, turn: 60, hours: [8.5, 17.5], hall: false });
  P.walk([[20, 13], [19, 0], [18.6, -24], [8, -40]], { width: 2.4, perMetre: 0.06, hours: [6, 19] }); // prettier-ignore
  P.sound('old planks', 0, 0, 0, { r: 18 });
  P.sound('birds', 0, 5, 0, { r: 50 });
  P.sound('frogs', -8, 0, 4, { r: 40 });
  P.sound('chant', -14, 3, -33, { r: 30 });
  P.point({ id: 'library', name: 'The library in the pond', local: 'หอไตรกลางน้ำ', x: 3.6, z: 0, y: FLOOR, r: 5, kind: 'shrine', about: { en: 'Palm leaf is a feast for termites. So the books got a house of wood on stilts, and the house got a pond.', th: 'ปลวกชอบใบลาน หนังสือจึงได้เรือนไม้กลางน้ำ และเรือนก็ได้สระของตัวเอง' } }); // prettier-ignore
  P.point({ id: 'books', name: 'The chests of books', local: 'ตู้พระธรรม', x: 0.5, z: 0, y: FLOOR + 0.24, r: 2.4, kind: 'shrine', about: { en: 'Each bundle is one text, scratched into the leaf with a needle, rubbed with soot, wrapped in cloth by somebody who hoped for a good next life.', th: 'หนึ่งห่อคือหนึ่งผูก จารด้วยเหล็กแหลม ลูบด้วยเขม่า แล้วห่อด้วยผ้าของผู้มีศรัทธา' } }); // prettier-ignore
}
// a board where one comes in: whoever is here on another day can go to the evening of the candles (js/th/ubon-candles)
const BOARD = [18.6, -4.4, 62];
function board(P) {
  const [x, z, t] = BOARD, y = 0.04; // prettier-ignore
  P.part('board of the candles', { near: 60, solid: true }, (g) => g.at(x, y, z, t, 1, (g) => {
    for (const s of [-1, 1]) g.ink('teak', 0x6a4426, { age: 0.4 }).box(s * 0.92, -0.3, 0, 0.09, 2.3, 0.09);
    g.box(0, 0.85, 0, 1.76, 1.0, 0.05, { under: true });
    for (const s of [0, 180]) { g.push().turn(s).move(0, 0.88, 0.03); P.sign(g, ['งานแห่เทียนพรรษา เพ็ญเดือนแปด', 'THE CANDLES, AT THE FULL MOON OF JULY'], 1.7, 0.94, { back: 0x7a4a12, ink: 0xfbe6b0 }); g.pop(); } // prettier-ignore
    for (const s of [-1, 1]) g.ink('teak', 0x5a3a20, { age: 0.4 }).quad([-1.15, 2.16, 0], [-1.15, 1.94, s * 0.3], [1.15, 1.94, s * 0.3], [1.15, 2.16, 0]).quad([1.15, 2.15, 0], [1.15, 1.93, s * 0.3], [-1.15, 1.93, s * 0.3], [-1.15, 2.15, 0]); // prettier-ignore
  })); // prettier-ignore
  let asked = false;
  P.tick((dt, eye) => {
    if (asked || typeof document === 'undefined' || Math.hypot(eye.x - x, eye.z - z) > 120) return;
    asked = true;
    import('../lanna/evening.js').then((m) => m.offer(P, 'ubon', [[x + 0.9, z + 0.5, y]])).catch((e) => console.warn('evening', e)); // prettier-ignore
  });
}
