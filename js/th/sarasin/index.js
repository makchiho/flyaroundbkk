// Sarasin Bridge: the long low bridge of 1967, its raised and roofed middle with a pavilion at each end, anglers, boats.
// Relied on: outline and direction of the bridge in the open map (580 m between its ends, 12 m wide, about 100 m raised); published facts:
// opened 1967, for walkers since 2011, ten metres of clearance in the middle, pavilions on eight sides. Worked out or guessed: spans, storeys, arches, roofs.
import { tide, tackle, span, bent, bay, pavilion, flight, middle, highPier, rod, SPAN, BAY } from './parts.js';
import { bench, lampPost, pot } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { boat } from '../kit/town.js';
export { place } from './place.js';
const { sin, cos, atan2, round } = Math;
const DECK = 4.6, HIGH = 11.3, UP = HIGH - DECK; // prettier-ignore
const END = [306.5, -274.2],
  AT = 48.8,
  FOOT = 63; // the ends; the middle of a pavilion; where the low bridge widens before it

export function build(P) {
  const y = P.ground;
  P.flood(0xffd8a0, 0.7, 22);

  // ---- the long low bridge ----
  const spans = [], bents = [], lamps = []; // prettier-ignore
  for (const [end, s] of [
    [END[0], 1],
    [END[1], -1],
  ]) {
    const L = Math.abs(end) - FOOT, n = round(L / SPAN), l = L / n; // prettier-ignore
    for (let i = 0; i < n; i++) {
      spans.push([0, DECK, s * (FOOT + (i + (s > 0 ? 1 : 0)) * l), 0, [1, 1, l / SPAN]]);
      bents.push([0, DECK - 1.36, s * (FOOT + i * l), 0]);
      for (const x of [-1, 1]) lamps.push([x * 5.45, DECK + 0.15, s * (FOOT + (i + 0.5) * l)]);
    }
  }
  lamps.forEach(([x, h, z], i) => {
    if (i % 4 === 0 || i % 4 === 3) P.lamp(x, h + 3.6, z, 0.7, 0xffdcaa);
  }); // prettier-ignore every second span on each side
  const rods = [];
  [66, 74, 88, 97, 104, 126, 133, 158, 171, 204, 222, 246].forEach((z, i) => { for (const s of [1, -1]) if (i % 3 || s > 0) rods.push([(i + (s > 0 ? 0 : 1)) % 2 ? -5.8 : 5.8, DECK + 0.15, s * (z + (s > 0 ? 0 : 3.4)), (i + (s > 0 ? 0 : 1)) % 2 ? 180 : 0]); }); // prettier-ignore
  // the low bridge in pieces of a hundred metres, with all that stands and lies on them
  const on =
    ([x, h, z, a = 0, k = 1], f) =>
    (g) =>
      g.at(x, h, z, a, k, f);
  for (const s of [1, -1])
    for (const k of [0, 1, 2]) {
      const mine = (q) => q[2] * s >= FOOT + k * 82 - 0.01 && (k === 2 || q[2] * s < FOOT + (k + 1) * 82 - 0.01);
      P.part(`low bridge ${s > 0 ? 'south' : 'north'} ${k + 1}`, { near: 150, close: 16 }, function* (g) {
        spans.filter((q) => mine([0, 0, q[2] - (s > 0 ? q[4][2] * SPAN : 0)])).forEach((q) => on(q, span)(g));
        yield;
        for (const q of bents.filter(mine)) (on(q, bent)(g), on(q, (g) => tide(g))(g));
        for (const q of lamps.filter(mine)) on(q, (g) => lampPost(g, 3.6))(g);
        if (!g.fine) return;
        rods.filter(mine).forEach((q, i) => (on(q, rod)(g), on(q, (g) => tackle(g, i + k * 7))(g)));
        for (const z of [70, 110, 150, 190, 230])
          if (mine([0, 0, s * z])) g.both((g) => g.at(3.5, DECK, s * z, 90, 1, (g) => bench(g, 1.9)));
        if (!k) g.both((g) => g.at(3.3, DECK, s * 61.8, 0, 1, (g) => pot(g, 0.95)));
      });
    }
  P.part('ends', { near: 200 }, (g) => { for (const [z, s] of [[END[0], 1], [END[1], -1]]) { g.ink('concrete', 0xa8a294, { age: 0.6 }).box(0, -1, z + s * 0.7, 13, DECK + 0.9, 1.4).ink('wash', 0xf8f4ea, { age: 0.35 }).both((g) => g.box(6.1, 0, z + s * 1.4, 0.8, DECK + 1.7, 3).box(6.1, DECK + 1.7, z + s * 1.4, 1, 0.18, 3.2)); } }); // prettier-ignore

  // ---- the raised middle ----
  for (const s of [1, -1]) {
    const turn = s > 0 ? 0 : 180, name = s > 0 ? 'south' : 'north'; // prettier-ignore
    P.part(name + ' pavilion', { near: 230, close: 20 }, function* (g) {
      g.at(0, DECK, s * AT, turn, 1, (g) => pavilion(g, UP));
      yield;
      g.push().turn(turn);
      // the wide platform on which it stands
      const a = 8.4, z0 = AT - 5.4, z1 = FOOT; // prettier-ignore
      g.ink('concrete', 0xa8a294, { age: 0.6 }).box(0, DECK - 1.3, (z0 + z1) / 2, a * 2, 1.28, z1 - z0, { under: true });
      g.ink('slabs', 0xb08a70, { age: 0.35 }).flat([[-a, z1], [a, z1], [a, z0], [-a, z0]], DECK); // prettier-ignore
      for (const x of [-1, 1]) g.at(x * 6.9, DECK, FOOT - 2, 0, 1, (g) => flight(g, UP, 2, 4.6));
      // landings lead into the pavilion
      g.ink('granite', 0xb8a898, { age: 0.3 }).both((g) => g.box(5.52, HIGH - 0.3, AT - 0.6, 0.8, 0.3, 3, { under: true }));
      g.ink('wash', 0xf8f4ea, { age: 0.35, glow: 0.8 });
      const zl = FOOT - 2 - round(UP / 0.174) * 0.3; // where the steps end
      g.both((g) => g.box(7.95, HIGH - 0.3, zl - 2.3, 0.2, 1.3, 4.6, { under: true }).box(6.9, HIGH - 0.3, zl - 4.5, 2.2, 1.3, 0.2, { under: true }).box(6.9, DECK, zl - 4.2, 2, UP - 0.3, 0.4, { no: 'yY' })); // prettier-ignore
      // the parapet round the platform
      g.box(0, DECK, z0 + 0.1, a * 2, 0.95, 0.2).both((g) => g.box(a - 0.1, DECK, (z0 + z1) / 2, 0.2, 0.95, z1 - z0).box((a + 6) / 2, DECK, z1 - 0.1, a - 6, 0.95, 0.2)); // prettier-ignore
      g.pop();
    });
  }
  const from = 4.6, to = AT - 4.7, n = round((to - from) / BAY), bays = []; // prettier-ignore
  for (const s of [1, -1]) for (let i = 0; i < n; i++) bays.push([0, HIGH, s * (from + ((i + (s > 0 ? 1 : 0)) * (to - from)) / n), 0, [1, 1, (to - from) / n / BAY]]); // prettier-ignore
  P.part('raised middle', { near: 260, close: 26 }, function* (g) {
    for (const q of bays) on(q, bay)(g);
    yield;
    g.at(0, HIGH, 0, 0, 1, middle);
    for (const z of [-32, -11.5, 11.5, 32])
      g.at(
        0,
        HIGH - 1.26,
        z,
        0,
        1,
        (g) => (highPier(g, HIGH - 1.26 + 6), g.move(0, -(HIGH - 1.26) + DECK - 1.36, 0), tide(g, 5.2)),
      );
    for (const s of [1, -1])
      for (const z of [AT - 4, AT + 4, FOOT - 5]) g.at(0, DECK - 1.3, s * z, 0, 1, (g) => (bent(g, 15.6), tide(g, 15.6)));
  });
  for (const z of [-40, -30, -20, -10, 0, 10, 20, 30, 40])
    P.lamp(0, HIGH + 2.9, z, 0.55, 0xffd090, { spark: z % 20 === 0, r: 8 });
  for (const s of [-1, 1]) {
    P.lamp(0, HIGH + 3.2, s * AT, 1, 0xffd090, { r: 9 });
    P.lamp(0, DECK + 4.6, s * AT, 1, 0xffd090, { r: 9 });
  }

  // ---- what stands and lies on it ----
  // who holds them: one sits on a folding stool, friends stand by
  {
    const rows = [];
    rods.forEach(([x, h, z, a], i) => {
      const s = Math.sign(x);
      if (i % 4 !== 3) rows.push([x - s * 0.95, h + 0.42, z, s * 90 + 10 * ((i % 3) - 1)]);
      if (i % 3 === 0) P.crowd(x - s * 1.5, z + 1.1, 3, 0.9, { y: h, turn: s * 90 });
    });
    sit(P, rows);
  }

  // ---- the end on the island: a small place with stalls and trees; the end on the mainland ----
  P.part('name', { near: 200 }, (g) => g.at(-10.6, y(-10.6, 327), 327, 25, 1, (g) => {
    g.ink('wash', 0xf8f4ea, { age: 0.3 }).box(0, -0.4, 0, 6.4, 2.5, 0.5).ink('brick', 0x9a4a34, { p: 0.4 }).box(0, -0.4, 0, 7.2, 0.8, 0.9);
    g.push().move(0, 1.22, 0.27);
    P.sign(g, ['สะพานสารสิน', 'SARASIN BRIDGE'], 5.8, 1.45, { back: 0x274a5e, ink: 0xf8f0dc });
    g.pop();
  })); // prettier-ignore
  P.part('court', { near: 200, solid: false, cast: false }, (g) => {
    P.paving(g, [[-40, 342], [-12, 342], [-12, 318.5], [-40, 318.5]], { mat: 'slabs', colour: 0xc0b49e, ink: { age: 0.35 }, lift: 0.05 }); // prettier-ignore
    P.path(
      g,
      [
        [0, 308],
        [0, 315],
        [0, 324],
        [0.4, 331],
      ],
      7.6,
      { mat: 'slabs', colour: 0xb08a70, edge: g.fine ? 0.1 : 0, lift: 0.06, step: g.fine ? 1.2 : 4 },
    );
    P.path(
      g,
      [
        [-1.6, 332],
        [-14, 332],
      ],
      3.4,
      { mat: 'slabs', colour: 0xc0b49e, lift: 0.045 },
    );
    P.path(
      g,
      [
        [0, -276],
        [0, -286],
        [-0.6, -298],
      ],
      7.6,
      { mat: 'slabs', colour: 0xb08a70, edge: g.fine ? 0.1 : 0, lift: 0.06, step: g.fine ? 1.2 : 4 },
    );
  });
  P.part('stalls', { near: 90, close: 14 }, (g) => {
    ['food', 'fruit', 'food', 'cloth'].forEach((goods, i) => g.at(-36 + i * 5.4, y(-36 + i * 5.4, 338), 338, 180, 1, (g) => stall(g, 3, { goods, cover: i % 2 ? 'parasol' : 'awning', colour: [0xd8443a, 0x2a8a7a, 0xe8a030, 0x3a6ab0][i], seed: i + 21 }))); // prettier-ignore
    for (const x of [-36, -30, -24, -18]) g.at(x, y(x, 321), 321, 0, 1, (g) => bench(g, 2.2));
    // mats, low tables and stools for eating by the water
    for (const [x, z] of [[-34, 328], [-28, 326], [-22, 329]]) g.at(x, y(x, z) + 0.05, z, x * 9, 1, (g) => { g.ink('teak', 0x8a5a34).box(0, 0.66, 0, 1.2, 0.06, 0.8, { under: true }).both((g) => g.box(0.5, 0, 0, 0.07, 0.66, 0.6)); g.ink('paint', 0xc8402c).both((g) => g.box(0.35, 0, 0.75, 0.34, 0.42, 0.34).box(0.35, 0, -0.75, 0.34, 0.42, 0.34)); }); // prettier-ignore
  });
  const T = [['angsana', -42, 326, 10], ['coconut', -38, 316, 11], ['coconut', -31, 314.5, 9.5], ['coconut', -22, 315, 10.5], ['rain', -28, 348, 12], ['mast', 9.5, 332, 11], ['mast', 10, 341, 10], ['mast', -9.6, 344, 11], ['flame', 12, -279, 8], ['mast', -10, -281, 10], ['coconut', -13, -274, 9]]; // prettier-ignore
  T.forEach(([k, x, z, h], i) => { if (y(x, z) > 0.4) P.tree(k, x, z, h, { turn: i * 61 }); }); // prettier-ignore

  // ---- people ----
  const D = DECK + 0.03;
  P.walk([[0, y(0, 336) + 0.05, 336], [0, y(0, 312) + 0.06, 312], [0, D, 304], [1.5, D, 200], [-1.5, D, 120], [0, D, 66]], { width: 5, perMetre: 0.16 }); // prettier-ignore
  P.walk([[0, D, -66], [1.5, D, -140], [-1, D, -220], [0, D, -272], [0, y(0, -284) + 0.06, -284], [0, y(0, -298) + 0.06, -298]], { width: 5, perMetre: 0.13 }); // prettier-ignore
  P.walk(
    [
      [0, HIGH + 0.02, 40],
      [0.5, HIGH + 0.02, 0],
      [0, HIGH + 0.02, -40],
    ],
    { width: 2.6, perMetre: 0.16 },
  );
  for (const [z, c, a] of [[2.6, 3, -90], [-2.4, 3, -90], [24, 2, -90], [-20, 2, 90], [36, 2, -90]]) P.crowd(-1.4, z, c, 0.9, { y: HIGH, turn: a }); // prettier-ignore
  for (const s of [-1, 1]) (P.crowd(0, s * AT, 3, 2, { y: HIGH, turn: -90 }), P.crowd(0, s * AT, 4, 2.4, { y: DECK, turn: 30 }));
  P.crowd(-26, 334, 9, 6, { y: 2.26 });
  sit(P, [-36, -30, -24].map((x) => [x, y(x, 321) + 0.47, 321, 180])); // prettier-ignore

  // ---- boats, sounds ----
  [[-46, 250, 0.4], [-64, 262, 0.9], [-38, 232, 0.1], [-48, -118, 2.6]].forEach(([x, z, a], i) => P.moves('long-tail ' + i, { at: [x, 0, z], far: 700, cast: false }, (g) => boat(g, 10, { colour: [0xe0a030, 0x2a7ab0, 0x3a9a5a, 0xc8402c][i] }), (o, t) => { o.position.y = 0.07 * sin(t * 0.9 + i * 2); o.rotation.set(0.02 * sin(t * 0.7 + i), a + 0.2 * sin(t * 0.06 + i), 0.035 * sin(t * 1.1 + i * 2)); })); // prettier-ignore
  // two fishing boats go their rounds west of the bridge, by the clock
  [[-210, 30, 150, 60, 0.02, 0], [-260, -60, 170, 90, 0.016, 3]].forEach(([cx, cz, a, b, w, f], i) => P.moves('fishing boat ' + i, { at: [cx, 0, cz], far: 1200, cast: false }, (g) => boat(g, 11, { colour: [0x2a7ab0, 0xd87a2a][i] }), (o, t) => { const q = t * w + f; o.position.set(cx + a * cos(q), 0.06 * sin(t * 1.2 + i), cz + b * sin(q)); o.rotation.set(0, atan2(-a * sin(q), b * cos(q)), 0.03 * sin(t)); })); // prettier-ignore
  P.sound('water', 0, 1, 90, { r: 90, gain: 0.45 });
  P.sound('water', 0, 1, -90, { r: 90, gain: 0.45 });
  P.sound('market', -27, 2, 336, { r: 24, gain: 0.35 });
  P.point({ id: 'sarasin-middle', name: 'Over the passage', local: 'กลางสะพานสารสิน', x: 0, z: 0, r: 5, kind: 'view', about: 'The middle was lifted so that boats with masts can pass between the Andaman Sea and the bay of Phang Nga. Look west in the evening, east to the mangroves in the morning.' }); // prettier-ignore
  P.point({ id: 'sarasin-south', name: 'The pavilion on the island side', local: 'ศาลาฝั่งภูเก็ต', x: 0, z: 62, r: 5, kind: 'view', about: 'Stairs on both sides lead up to the roofed way. Below, under the arches, anglers sort their lines out of the sun.' }); // prettier-ignore
}
/** people on seats: rows of [x, height of the seat, z, turn]; the figures count from their feet, 47 cm below */
function sit(P, rows) {
  P.seat(rows.map(([x, y, z, t]) => [x, y - 0.47, z, t]));
}
