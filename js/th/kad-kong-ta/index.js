// Kad Kong Ta, the old market street of Lampang by the Wang: houses of the teak merchants with their fretwork, the White Bridge at its end, horse carriages.
// From the open map: the line of the street and of those that meet it, both bridges, the way of the carriages. Published: who built here and in what manner, the
// four bows and the cockerels of the bridge. Guessed: which house stands where and what each looks like. The market of the weekend is a place of its own
// (../kad-kong-ta-street).
import { hash } from '../../land/noise.js';
import { lampPost } from '../kit/parts.js';
import { bench, bicycle, lantern, plant } from '../chiang-khan/index.js';
import { house as plain } from '../chiang-khan/house.js';
import { carriage } from '../lanna/carriage.js';
import { carriages } from '../lanna/round.js';
import { bridge, on, TURN } from './bridge.js';
import { house, KINDS } from './house.js';
import { CROSS, FRONT, lay, placer, ruler, STREET } from './plan.js';
import { way } from './ways.js';
export { place } from './place.js';
const { abs } = Math;
const raise = ([x, y, z, t], h) => [x, y + h, z, t];
const NAMES = [
  ['บ้านไม้สักหลังเก่า', 'THE OLD TEAK HOUSE'], ['ชามตราไก่ลุงหมาน', 'UNCLE MAN’S ROOSTER BOWLS'], ['ร้านผ้าฝ้ายริมวัง', 'RIVERSIDE COTTON'], ['กาแฟกาดกองต้า', 'OLD MARKET COFFEE'],
  ['ห้องภาพนครลำปาง', 'LAMPANG PORTRAITS'], ['ข้าวแต๋นแม่คำ', 'MAE KHAM RICE CRACKERS'], ['ห้างไม้เชียงแสง', 'CHIANG SAENG TIMBER'], ['ขนมจีนน้ำเงี้ยวป้านวล', 'AUNT NUAN’S NOODLES'],
  ['ร้านนาฬิกาเก่า', 'CLOCKS & REPAIRS'], ['เรือนพักบานเฟี้ยม', 'FOLDING DOOR GUESTHOUSE'], ['ร้านยาโบราณ', 'HERBAL MEDICINE'], ['ของเก่าหัวเวียง', 'HUA WIANG ANTIQUES'],
]; // prettier-ignore
const BOARDS = [[0x3a2418, 0xe8c878], [0x24483c, 0xf2e6c0], [0x7a1f18, 0xf6e2a8], [0xf0e6cc, 0x4a2418], [0x2c4a68, 0xf6f0e0]]; // prettier-ignore
export function build(P) {
  const R = ruler(STREET), here = placer(P, R), { rows, lots } = lay(here, R); // prettier-ignore
  KINDS.forEach((o, k) => P.copies(`houses ${k + 1}`, { near: 95, close: P.small ? 14 : 17, solid: true }, (g) => (o.kind === 'plain' ? plain : house)(g, o), rows[k])); // prettier-ignore
  street(P, R, here);
  before(P, lots, here);
  bridge(P);
  carriages(P, way);
  life(P, lots, here);
}
/** footways with a kerb along both sides, cut where streets come in */
function street(P, R, here) {
  P.part('footways', { near: 200, cast: false }, (g) => {
    for (const side of [-1, 1]) {
      let from = R.at(0)[0] + 34; // prettier-ignore
      const cuts = CROSS.filter(([, , s]) => !s || s === side), ends = [...cuts.map(([x, w]) => [x - w - 0.6, x + w + 0.6]), [127, 127]]; // prettier-ignore
      for (const [a, b] of ends) {
        if (a - from > 3) {
          const s = (x) => { let q = 0; while (R.at(q)[0] < x) q += 0.5; return q; }, s0 = s(from), s1 = s(a), n = Math.ceil((s1 - s0) / (g.level ? 6 : 24)); // prettier-ignore
          for (let i = 0; i < n; i++) {
            const p = s0 + ((s1 - s0) * i) / n, q = s0 + ((s1 - s0) * (i + 1)) / n, c = (s, o, h) => { const [x, y, z] = here(s, side * o); return [x, y + h, z]; }, flip = (...L) => (side > 0 ? L : L.reverse()); // prettier-ignore
            g.ink('slabs', 0xb3a894, { age: 0.5 }).quad(...flip(c(p, 5.0, 0.15), c(q, 5.0, 0.15), c(q, 3.42, 0.13), c(p, 3.42, 0.13)), { U: flip([0, p], [0, q], [1.6, q], [1.6, p]) }); // prettier-ignore
            if (!g.level) continue;
            g.ink('concrete', i % 2 ? 0xc9c2b2 : 0xc4bdad, { age: 0.6 }).quad(...flip(c(p, 3.42, 0.135), c(q, 3.42, 0.135), c(q, 3.24, 0.12), c(p, 3.24, 0.12))).quad(...flip(c(p, 3.24, 0.12), c(q, 3.24, 0.12), c(q, 3.22, -0.1), c(p, 3.22, -0.1))); // prettier-ignore
          }
        }
        from = b;
      }
    }
  });
}
/** lanterns under the galleries, pots, benches, bicycles, names over the doors, walls with gates before the villas */
function before(P, lots, here) {
  const lanterns = [], pots = [], benches = [], bikes = [], posts = [], walls = [], open = []; // prettier-ignore
  for (const l of lots) {
    const f = l.side < 0 ? 0 : 180, K = KINDS[l.k], out = -l.side; // prettier-ignore
    const at = (ds, o, turn = 0) => here(l.s + ds, l.side * (l.off - o), f + turn); // o: out from the front
    if (K.kind === 'villa') {
      walls.push(here(l.s, l.side * (FRONT + 0.2), f));
      for (let j = 0; j < 4; j++) P.tree(['frangipani', 'shrub', 'shrub', 'mango'][j], ...((q) => [q[0], q[2]])(here(l.s + [-4.2, 4.4, -2.6, 5][j], l.side * (FRONT + [2.4, 2.2, 1.6, 17][j]))), [4, 1.2, 1, 7][j], { lamp: 0 }); // prettier-ignore
      continue;
    }
    for (const e of l.w > 8 ? [-0.32, 0.32] : [0]) lanterns.push([...raise(at(e * l.w, 1.0), 2.72), 1, [0xd8482e, 0xf0d8a0, 0xe8a050, 0xf0d8a0][(l.i + (e > 0)) % 4]]); // prettier-ignore
    for (let j = 0; j < 4; j++) if (hash(l.i, 51 + j + l.side) < 0.6) pots.push([...raise(at((j - 1.5) * l.w * 0.31, 0.55, hash(l.i, j) * 360), 0.14), 0.7 + 0.5 * hash(l.i, 61 + j)]); // prettier-ignore
    if (hash(l.i, 71 + l.side) < 0.4) benches.push([...raise(at(1.6, 0.5), 0.14), 1]);
    else if (hash(l.i, 81 + l.side) < 0.4)
      bikes.push([...raise(at(-1.4, 0.75, 80), 0.14), 1, [0x2f5a48, 0x8a2f2a, 0x35506a][l.i % 3]]);
    if (K.open !== false && K.below !== 'planks') open.push([l, out]);
  }
  P.copies('lanterns', { near: 70, close: 10 }, lantern, lanterns);
  P.copies('plants', { near: 45, close: 9 }, plant, pots);
  P.copies('benches', { near: 45, close: 9, solid: true }, bench, benches);
  P.copies('bicycles', { near: 45, close: 9 }, bicycle, bikes);
  P.copies('garden walls', { near: 80, close: 12, solid: true }, (g) => {
    const W = () => g.ink('wash', 0xf0ebdc, { age: 0.7 });
    g.both((g) => { W().box(3.75, -0.2, 0, 3.6, 1.0, 0.24).box(3.75, 0.8, 0, 3.7, 0.08, 0.34); for (const x of [1.75, 5.6]) W().box(x, -0.2, 0, 0.42, 2.05, 0.42).box(x, 1.85, 0, 0.56, 0.12, 0.56); if (g.fine) for (let i = 0; i < 18; i++) g.ink('metal', 0x2c3a34, { age: 0.1 }).box(2.1 + i * 0.193, 0.88, 0, 0.022, 0.72, 0.022, { no: 'yY' }); g.ink('metal', 0x2c3a34, { age: 0.1 }).box(3.7, 1.5, 0, 3.4, 0.04, 0.04); }); // prettier-ignore
    // the gate stands open
    for (const s of [-1, 1]) g.at(s * 1.52, 0, -0.1, s * 74, 1, (g) => { g.ink('metal', 0x2c3a34, { age: 0.1 }).box(-s * 0.7, 0.1, 0, 1.4, 0.05, 0.04).box(-s * 0.7, 1.55, 0, 1.4, 0.05, 0.04); if (g.fine) for (let i = 0; i < 9; i++) g.box(-s * (0.08 + i * 0.157), 0.1, 0, 0.025, 1.5, 0.025, { no: 'yY' }); }); // prettier-ignore
    g.ink('slabs', 0xb3a894, { age: 0.6 }).box(0, -0.1, -2.2, 2.4, 0.16, 4.6);
  }, walls); // prettier-ignore
  P.part('signs', { near: 60 }, (g) => {
    if (!g.fine) return;
    open.forEach(([l], i) => {
      const deep = KINDS[l.k].kind === 'stucco' ? 0.24 : 0.2, [x, y, z, t] = here(l.s, l.side * (l.off - deep), l.side < 0 ? 0 : 180), [back, ink] = BOARDS[(l.i * 3) % 5]; // prettier-ignore
      const h = KINDS[l.k].kind === 'plain' ? 2.86 : KINDS[l.k].kind === 'long' || KINDS[l.k].kind === 'narrow' ? 3.38 : 3.42; // prettier-ignore
      g.at(x, y + h, z, t, 1, (g) => P.sign(g, NAMES[i % NAMES.length], 2.9, 0.46, { back, ink, night: 0.5, thick: 0.05 }));
    });
  });
  for (let i = 0; i < 12; i++) { const s = 44 + i * 19.5, side = i % 2 ? 1 : -1, q = here(s, side * 3.62, side < 0 ? 0 : 180); if (CROSS.every(([x, w]) => abs(q[0] - x) > w + 1)) posts.push(raise(q, 0.12)); } // prettier-ignore
  P.copies(
    'lamp posts',
    { near: 90, close: 10, solid: true },
    (g) => lampPost(g, 3.4, { style: 'globe', colour: 0x24322c }),
    posts,
  );
  posts.forEach(([x, y, z], i) => P.lamp(x, y + 3.3, z, i % 2 ? 0.75 : 0.6, 0xffd8a0));
  lots.forEach((l, i) => { if (i % 2 === 0 && KINDS[l.k].kind !== 'villa') { const [x, y, z] = here(l.s, l.side * (l.off - 1.1)); P.lamp(x, y + 2.7, z, 0.42, 0xffb870); } }); // prettier-ignore
  P.seat(benches.filter((_, i) => i % 2 === 0).map(([x, y, z, t]) => [x, y + 0.44, z, t]), { hours: [7, 21.5] }); // prettier-ignore
}
function life(P, lots, here) {
  // a carriage whose driver is having lunch waits in the side street
  P.copies('waiting carriage', { near: 60, close: 10, solid: true }, (g) => carriage(g, { body: 0x16302a, trim: 0xe0b040, seat: 0x2a4a3a, pony: { rest: true, coat: 0x8a5a34 } }), [[-27.4, P.ground(-27.4, 13) + 0.03, 13, 180]]); // prettier-ignore
  const L = STREET.slice(1);
  for (const side of [-1, 1])
    P.walk(L.map(([x, z]) => [x, z + side * 4.1]), { width: 1.1, perMetre: 0.07, hours: [6.5, 22.5] }); // prettier-ignore
  P.walk([[-46, -5], [-46, 5.6]], { width: 3, perMetre: 0.12, hours: [8, 21] }); // prettier-ignore
  for (const [z, n] of [[-22, 2], [8, 3], [30, 1]]) { const [x, Z] = on(-2.9, z); P.crowd(x, Z, n, 0.4, { y: -0.12, turn: TURN + 90, on: 'bridge', snap: { share: 0.4 }, hours: [7, 21] }); } // prettier-ignore
  lots.forEach((l, i) => { if (i % 4 === 1 && KINDS[l.k].kind !== 'villa') { const [x, y, z, t] = here(l.s + 1, l.side * (l.off - 0.9), l.side < 0 ? 0 : 180); P.crowd(x, z, 2, 0.6, { y: y + 0.14, turn: t + 180, snap: { share: 0.4 }, hours: [8, 21] }); } }); // prettier-ignore
  P.sound('birds', -30, 6, -40, { r: 45 });
  P.sound('market', -20, 1.6, 0, { r: 35, gain: 0.4 });
  P.sound('water', on(0, 0)[0], -7, on(0, 0)[1], { r: 50 });
  P.point({ id: 'kad-kong-ta', name: 'Kad Kong Ta', local: 'กาดกองต้า', x: -62, z: 4, r: 6, kind: 'view', about: 'The market behind the landing. A hundred years ago the money of the teak forests was spent here, much of it on fretwork: look up, no two balconies are alike.' }); // prettier-ignore
  const [bx, bz] = on(0, 72);
  P.point({ id: 'white-bridge', name: 'The White Bridge', local: 'ขัวสี่โก๊ง', x: bx, z: bz, r: 6, kind: 'view', about: 'Four bows of concrete, finished in 1917. The wooden bridges before it were broken by the logs that came down the river. White cockerels, the sign of Lampang, keep watch at both ends.' }); // prettier-ignore
}
