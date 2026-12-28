// Chiang Khan: the street of teak houses, and the promenade behind it on the bank of the Mekong.
// From the open map: the line of the street, its lanes, the promenade. From general knowledge: what such houses look like. Guessed: which house
// stands where. The market of the evening is a place of its own (../chiang-khan-street).
import { hash } from '../../land/noise.js';
import { COPY } from '../kit/mats.js';
import { house, KINDS, sets } from './house.js';
import { PROM } from './place.js';
import { FRONT, lay, placer, ruler, STREET } from './plan.js';
export { place } from './place.js';
const { hypot, PI, abs, min, max } = Math;
export function build(P) {
  const R = ruler(STREET), here = placer(P, R), { rows, lots, spot } = lay(here); // prettier-ignore
  KINDS.forEach((o, k) => P.copies(`houses ${k + 1}`, { near: 95, close: 11, solid: true }, (g) => house(g, o), rows[k]));
  // ---- before the doors: lanterns, plants, benches, bicycles ----
  const lanterns = [], pots = [], benches = [], bikes = [], tables = []; // prettier-ignore
  for (const l of lots) {
    const f = l.side < 0 ? 0 : 180, n = l.w > 6 ? 2 : 1; // prettier-ignore
    for (let j = 0; j < n; j++)
      lanterns.push([
        ...raise(
          here(l.s + (n > 1 ? (j - 0.5) * l.w * 0.55 : 0.5), l.side * (l.off - 0.85), f),
          KINDS[l.k].above === 'gallery' ? 2.45 : 2.02,
        ),
        1,
        [0xc8402e, 0xe8c070, 0xd86a3a, 0xf0dcb0][(l.i + j) % 4],
      ]);
    for (let j = 0; j < 3; j++) if (hash(l.i, 51 + j + l.side) < 0.6) pots.push([...here(l.s + (j - 1) * l.w * 0.42, l.side * (l.off - 0.62), hash(l.i, j) * 360), 0.7 + 0.5 * hash(l.i, 61 + j)]); // prettier-ignore
    if (hash(l.i, 71 + l.side) < 0.45) benches.push([...raise(here(l.s + 0.9, l.side * (l.off - 0.42), f), 0.16), 1]);
    else if (hash(l.i, 81 + l.side) < 0.3)
      bikes.push([...raise(here(l.s - 0.8, l.side * (l.off - 0.75), f + 78), 0), 1, [0x2f5a48, 0x8a2f2a, 0x35506a][l.i % 3]]);
  }
  P.copies('lanterns', { near: 70, close: 10 }, lantern, lanterns);
  // names over open doors, all of them made up
  const open = lots.filter(({ k }) => KINDS[k].above === 'gallery' && KINDS[k].below !== 'planks');
  P.part('signs', { near: 60 }, (g) => {
    if (!g.fine) return;
    open.forEach((l, i) => {
      const [x, y, z, t] = here(l.s, l.side * (l.off - 0.16), l.side < 0 ? 0 : 180), [th, en] = NAMES[i % NAMES.length]; // prettier-ignore
      g.at(x, y + 2.64, z, t, 1, (g) => (g.ink('teak', 0x4a3020, { age: 0.3 }).box(0, -0.03, -0.03, 2.7, 0.52, 0.04), P.sign(g.push().move(0, 0.23, 0), [th, en], 2.6, 0.46, { back: 0x4a3020, ink: 0xe8d8b0 }), g.pop())); // prettier-ignore
    });
  });
  P.copies('plants', { near: 45, close: 9 }, plant, pots);
  P.copies('benches', { near: 45, close: 9, solid: true }, bench, benches);
  P.copies('bicycles', { near: 45, close: 9 }, bicycle, bikes);
  P.seat(benches.filter((_, i) => i % 3 === 0).map(([x, y, z, t]) => [x, y + 0.44, z, t]), { hours: [7, 21.5] }); // prettier-ignore
  lots.forEach((l, i) => { if (i % 3 === 0) { const [x, y, z] = here(l.s, l.side * (l.off - 1.1)); P.lamp(x, y + 2.5, z, 0.46, 0xffbe78); } }); // prettier-ignore
  street(P, R, spot);
  bank(P, lots, here, tables);
  // before the sun is up monks walk the street for alms
  const [m0, m1] = [here(268, -2.2), here(368, -2.2)]; // prettier-ignore
  P.file(m0.slice(0, 3), m1.slice(0, 3), 7, { hours: [5.8, 7.2] });
  P.crowd(42, 4, 5, 5, { hours: [7, 23] });
  P.crowd(-70, -1, 4, 5, { hours: [8, 22] });
  P.crowd(110, 13, 4, 5, { hours: [8, 22] });
  P.walk(STREET.slice(1, 11), { width: 6, perMetre: 0.04, hours: [6, 23] });
}
const NAMES = [
  ['บ้านไม้ริมโขง', 'RIVERSIDE TEAK HOUSE'], ['ร้านผ้านวมยายบุญ', 'GRANDMA BOON’S QUILTS'], ['เรือนพักสายหมอก', 'MORNING MIST GUESTHOUSE'], ['ของฝากคุ้งน้ำ', 'RIVER BEND GIFTS'],
  ['เรือนสองแผ่นดิน', 'TWO BANKS HOUSE'], ['โปสการ์ดถึงเธอ', 'A POSTCARD FOR YOU'], ['เฮือนลมเย็น', 'COOL BREEZE HOUSE'], ['ผ้าฝ้ายทอมือ', 'HANDWOVEN COTTON'],
  ['บ้านระเบียงไม้', 'WOODEN BALCONY INN'], ['มะพร้าวแก้วป้าคำ', 'AUNT KHAM’S COCONUT SWEETS'],
]; // prettier-ignore
const raise = ([x, y, z, t], h) => [x, y + h, z, t];
export function lantern(g) {
  g.ink('rope', 0x2a2420).box(0, 0.36, 0, 0.012, 0.3, 0.012);
  g.ink('lamp', COPY).round(
    [
      [0.06, 0],
      [0.15, 0.06],
      [0.185, 0.18],
      [0.15, 0.3],
      [0.06, 0.36],
    ],
    g.sides(12, 6),
    { lid: true },
  );
  if (g.fine)
    g.ink('teak', 0x3a261a)
      .round(
        [
          [0.07, -0.02],
          [0.07, 0.01],
        ],
        8,
        { lid: true },
      )
      .round(
        [
          [0.07, 0.35],
          [0.05, 0.4],
          [0, 0.4],
        ],
        8,
      );
}
export function plant(g) {
  g.ink('concrete', 0xa0664a).round(
    [
      [0.15, 0],
      [0.22, 0.3],
      [0.25, 0.34],
      [0.2, 0.34],
      [0.18, 0.28],
    ],
    g.sides(10, 5),
  );
  for (let i = 0; i < (g.fine ? 22 : 8); i++) {
    const a = i * 137.5, l = 0.45 + 0.4 * hash(i, 3), t = 12 + 50 * hash(i, 4); // prettier-ignore
    g.ink('leaf', [0x4c7a30, 0x5f8a3a, 0x3f6a30, i % 7 ? 0x4c7a30 : 0xd8608a][i % 4])
      .push()
      .move(0, 0.3, 0)
      .turn(a)
      .tilt(t);
    g.sheet((u, v) => [(u - 0.5) * 0.15 * Math.sin(PI * (0.1 + 0.85 * v)), l * v, 0.1 * v * v], 1, 3, { thick: 0.004 }).pop();
  }
}
export function bench(g) {
  g.ink('teak', 0x6a4830, { age: 0.6 })
    .box(0, 0.4, 0, 1.7, 0.05, 0.42)
    .both((g) => g.box(0.72, 0, 0, 0.06, 0.4, 0.36));
  if (g.fine) g.box(0, 0.14, 0, 1.4, 0.05, 0.05);
}
export function bicycle(g) {
  // the old black kind with a basket; it leans on its stand
  const wheel = (z) => g.push().move(0, 0.34, z).turn(90).ink('plain', 0x1c1c1c).tube(Array.from({ length: g.sides(20, 9) }, (_, i, n = g.sides(20, 9)) => [0.32 * Math.cos((i / n) * 2 * PI), 0.32 * Math.sin((i / n) * 2 * PI), 0, 0.02]), 4, { closed: true, caps: false }).pop(); // prettier-ignore
  g.push().roll(7);
  wheel(0.53);
  wheel(-0.53);
  g.ink('metal', COPY).tube([[0, 0.34, -0.53, 0.014], [0, 0.72, -0.16, 0.016], [0, 0.78, 0.34, 0.016], [0, 0.34, 0.53, 0.014]], 5).tube([[0, 0.72, -0.16, 0.016], [0, 0.3, -0.05, 0.016], [0, 0.72, 0.36, 0.016]], 5).tube([[0, 0.34, -0.53, 0.012], [0, 0.3, -0.05, 0.012]], 5).tube([[0, 0.78, 0.34, 0.014], [0, 1.0, 0.3, 0.014]], 5); // prettier-ignore
  g.tube(
    [
      [-0.27, 1.0, 0.18, 0.012],
      [-0.2, 1.03, 0.3, 0.012],
      [0.2, 1.03, 0.3, 0.012],
      [0.27, 1.0, 0.18, 0.012],
    ],
    5,
  );
  g.ink('plain', 0x3a2418).box(0, 0.84, -0.2, 0.15, 0.06, 0.24).ink('bamboo', 0xb89a62).box(0, 0.72, 0.62, 0.32, 0.24, 0.24);
  g.pop();
}
/** the paving of the street, kerbs, and the ways through to the river */
function street(P, R, spot) {
  P.part('street', { near: 260, cast: false }, (g) => {
    P.path(g, STREET, 2 * FRONT + 0.6, { mat: 'concrete', colour: 0x77736d, ink: { age: 0.12 }, lift: 0.04, step: 6 });
    // a gutter with its slabs along both sides
    for (const o of [-1, 1]) {
      const L = [];
      for (let s = 0; s <= R.long; s += 12) L.push(R.at(s, o * (FRONT - 1.3)).slice(0, 2));
      P.path(g, L, 0.5, { mat: 'slabs', colour: 0xa7a296, lift: 0.055, step: 6 });
    }
    // lanes: inland, and the one that leads down to the bank
    for (const [s, one] of spot) {
      const a = R.at(s, 3), b = R.at(s, 26); // prettier-ignore
      P.path(g, [a.slice(0, 2), b.slice(0, 2)], 3.6, { mat: 'concrete', colour: 0x96918a, lift: 0.045 });
      if (!one)
        P.path(g, [R.at(s, -3).slice(0, 2), R.at(s, -36).slice(0, 2)], 3.2, { mat: 'concrete', colour: 0x96918a, lift: 0.045 });
    }
  });
}
/** the promenade on the bank: slabs, a railing, lamps, the wall and the slope of stone under it, terraces of the guest houses */
function bank(P, lots, here, tables) {
  const Q = ruler(PROM), W = 2.3; // prettier-ignore
  // the land is cut away under its outer half, for the net of the land is wide-meshed and would rise through the slabs: so it takes its height from
  // the land a step further in, and carries itself
  const top = (s) => { const [x, z] = Q.at(s, W + 1); return P.ground(x, z) + 0.14; }, on = (s, off, h = 0) => { const [x, z, t] = Q.at(s, off); return [x, top(s) + h, z, t]; }; // prettier-ignore
  P.part('promenade', { near: 300, cast: false }, (g) => {
    const n = Math.ceil(Q.long / [16, 6, 6][g.level]), c = (i, o, h) => on((i * Q.long) / n, o, h).slice(0, 3); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = (i * Q.long) / n, b = ((i + 1) * Q.long) / n; // prettier-ignore
      g.ink('slabs', 0xb8aa94, { age: 0.5 }).quad(c(i, -W, 0.01), c(i, W, 0.01), c(i + 1, W, 0.01), c(i + 1, -W, 0.01), { U: [[-W, a], [W, a], [W, b], [-W, b]] }); // prettier-ignore
      if (!g.level) continue;
      g.ink('granite', undefined, { age: 0.4 }).quad(c(i, W, 0.05), c(i, W + 0.15, 0.05), c(i + 1, W + 0.15, 0.05), c(i + 1, W, 0.05)).quad(c(i, W + 0.15, -0.5), c(i + 1, W + 0.15, -0.5), c(i + 1, W + 0.15, 0.05), c(i, W + 0.15, 0.05)); // prettier-ignore
    }
  });
  // the wall and the slope: out from the railing down to the sand
  for (let c = 0; c < 5; c++)
    P.part(`bank ${c + 1}`, { near: 260, close: 20 }, (g) => {
      const a = (c * Q.long) / 5, l = Q.long / 5, n = g.level ? 50 : 14; // prettier-ignore
      const edge = (u) => on(a + l * (1 - u), -W + 0.1); // prettier-ignore
      const down = (u, k, h) => { const q = Q.at(a + l * (1 - u), -W - k), t = edge(u); return [q[0], t[1] - h, q[1]]; }; // prettier-ignore
      g.ink('concrete', 0x9a9488, { age: 0.8 }).sheet((u, v) => down(u, 0.05 + 0.15 * (1 - v), 1.5 * (1 - v)), n, 1);
      g.ink('concrete', 0xa09a8c, { age: 0.5 }).sheet((u, v) => (v < 0.5 ? down(u, 0.35, 0) : down(u, -0.15, 0)), n, 1);
      g.ink('concrete', 0x8d877a, { age: 0.95 }).sheet((u, v) => down(u, 0.2 + 9.8 * (1 - v), 1.45 + 6.8 * (1 - v)), n, 4);
      // ribs across the slope
      if (g.level) for (let i = 0; i <= 20; i++) { const u = i / 20, p = down(u, 0.2, 1.42), q = down(u, 9.9, 8.2); g.ink('concrete', 0xa19b8d, { age: 0.8 }).tube([[...p, 0.16], [...q, 0.16]], 4); } // prettier-ignore
    });
  const rail = [], lamps = [], seats = []; // prettier-ignore
  for (let s = 1.5; s < Q.long; s += 3) rail.push(on(s, -W + 0.12)); // prettier-ignore
  for (let s = 8; s < Q.long; s += 16) { lamps.push(on(s, -W + 0.45)); const b = on(s + 8, -W + 0.75); seats.push([...b.slice(0, 3), b[3] + 180]); } // prettier-ignore
  P.copies('railing', { near: 70, close: 10, solid: true }, (g) => {
    g.ink('wash', 0xe8e4d8, { age: 0.5 }).box(0, 0.92, 0, 3, 0.11, 0.17).box(0, 0.1, 0, 3, 0.1, 0.14).box(-1.5, 0, 0, 0.24, 1.12, 0.24);
    if (g.fine) for (let i = 0; i < 10; i++) g.push().move(-1.2 + i * 0.27, 0.2, 0).round([[0.045, 0], [0.075, 0.2], [0.035, 0.5], [0.055, 0.72]], g.close ? 8 : 5).pop(); // prettier-ignore
    else g.box(0, 0.2, 0, 2.8, 0.72, 0.05, { no: 'xXyY' }); // its edges lie in the beams and posts
  }, rail); // prettier-ignore
  P.copies('lamp posts', { near: 90, close: 10 }, (g) => {
    g.ink('metal', 0x2c3230).round([[0.14, 0], [0.12, 0.35], [0.055, 0.5], [0.045, 3.3]], g.sides(9, 5)).tube([[0, 3.25, 0, 0.03], [0, 3.55, 0.15, 0.03], [0, 3.5, 0.5, 0.025]], 5, { smooth: 3 }); // prettier-ignore
    g.ink('lamp', 0xffd9a0).push().move(0, 3.13, 0.5).round([[0.0, 0], [0.13, 0.03], [0.16, 0.2], [0.05, 0.32]], g.sides(10, 6)).pop(); // prettier-ignore
  }, lamps); // prettier-ignore
  lamps.forEach(([x, h, z], i) => { if (i % 2 === 0 && abs(x) < 330) P.lamp(x, h + 3.3, z + 0.5, 0.8, 0xffd29a); }); // prettier-ignore
  P.copies('seats', { near: 60, close: 10, solid: true }, bench, seats);
  P.seat(seats.filter(([x], i) => i % 2 === 0 && abs(x) < 320).map(([x, h, z, t]) => [x, h + 0.44, z, t]), { hours: [6, 21] }); // prettier-ignore
  P.walk(
    Array.from({ length: 24 }, (_, i) => on(200 + i * 28, 0).slice(0, 3)),
    { width: 3, perMetre: 0.035, hours: [5.8, 21.5] },
  );
  // gardens behind the houses
  for (const l of lots) {
    if (l.side > 0) continue;
    const [x, , z] = here(l.s + 1.5, -(l.off + 15 + 3 * hash(l.i, 97))), far = nearest(x, z) - W; // prettier-ignore
    if (far > 2.6 && hash(l.i, 98) < 0.55)
      P.tree(['mango', 'frangipani', 'banana', 'coconut', 'frangipani'][l.i % 5], x, z, [7, 4.5, 3.6, 11, 5][l.i % 5]);
    for (let j = 0; j < 3; j++) { const [a, , c] = here(l.s + (j - 1) * 2.2, -(l.off + 14.2 + hash(l.i, j)), 0); if (nearest(a, c) > W + 1 && hash(l.i, 99 + j) < 0.5) P.tree('shrub', a, c, 1 + 0.7 * hash(l.i, j)); } // prettier-ignore
  }
  // terraces of wood between the houses and the promenade, with tables
  const decks = [];
  for (const l of lots) {
    if (l.side > 0 || hash(l.i, 91) > 0.42) continue;
    const [x, h, z, t] = here(l.s, -(l.off + 13.4)), near = nearest(x, z) - W - 0.8; // prettier-ignore
    const deep = min(5.5, near - 1.2);
    if (deep < 2.2) continue;
    decks.push([x, h, z, t + 180, [min(6, l.w) / 6, 1, deep / 5]]);
    const p = here(l.s, -(l.off + 13.4 + deep * 0.55), 0);
    tables.push([p[0], p[1] + 0.32, p[2], p[3] + 180]);
  }
  P.copies('terraces', { near: 80, close: 10, solid: true }, (g) => {
    g.ink('teak', 0x8f7355, { age: 0.7 }).box(0, 0.2, 2.5, 6, 0.12, 5, { under: true });
    if (g.fine) for (let i = 1; i < 20; i++) g.ink('teak', 0x3a2a1e).box(-3 + i * 0.3, 0.321, 2.5, 0.015, 0.002, 5, { no: 'yxXzZ' });
    g.ink('teak', 0x6a4a34, { age: 0.6 }).each([[-2.9, 0, 0.1], [2.9, 0, 0.1], [-2.9, 0, 4.9], [2.9, 0, 4.9]], (g) => g.box(0, -0.4, 0, 0.12, 1.65, 0.12)).box(0, 1.17, 4.9, 5.9, 0.07, 0.1).both((g) => g.box(2.9, 1.17, 2.5, 0.08, 0.07, 4.8)); // prettier-ignore
    if (g.fine) for (let i = 0; i < 22; i++) g.box(-2.7 + i * 0.257, 0.32, 4.9, 0.04, 0.86, 0.04);
  }, decks); // prettier-ignore
  P.copies('tables', { near: 45, close: 9, solid: true }, (g) => {
    sets(g, -1.3, 0);
    sets(g, 1.3, 0.4);
    if (g.fine) g.ink('china', 0xeeeadc).round([[0.05, 0.72], [0.09, 0.82], [0, 0.82]], 8).ink('lamp', 0xffc070).ball(-1.3, 0.8, 0, 0.05, 0.07, 0.05, 7);
  }, tables); // prettier-ignore
  P.seat(tables.filter((_, i) => i % 2).map(([x, h, z, t]) => { const a = (t * PI) / 180; return [x + Math.cos(a) * 0.68 + Math.sin(a) * 0.4, h + 0.455, z - Math.sin(a) * 0.68 + Math.cos(a) * 0.4, t + 90]; }), { hours: [7, 21] }); // prettier-ignore
  P.chairs(tables.flatMap(([x, h, z, t]) => { const a = (t * PI) / 180; return [[-1.92, 0, 90], [-0.68, 0, -90], [0.68, 0.4, 90], [1.92, 0.4, -90]].map(([u, v, to]) => [x + Math.cos(a) * u + Math.sin(a) * v, h + 0.455, z - Math.sin(a) * u + Math.cos(a) * v, t + to]); })); // prettier-ignore
  decks.forEach(([x, h, z], i) => i % 2 || P.lamp(x, h + 2.4, z - 2, 0.6, 0xffc27a));
}
const nearest = (x, z) => { let d = 99; for (let i = 1; i < PROM.length; i++) { const [a, b] = PROM[i - 1], [c, e] = PROM[i], u = c - a, v = e - b, t = min(1, max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = min(d, hypot(x - a - u * t, z - b - v * t)); } return d; }; // prettier-ignore
