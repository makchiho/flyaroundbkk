// The station house: a long house of wood under one roof with three gables, a hall in its middle that is open to street and platform. Its outline is that of the open map
// (43 by 17 m); how it is divided and the woodwork are my own drawing of a house of 1926.
import { bench, bell, pot, lampPost } from '../kit/parts.js';
import { dial } from '../kit/town.js';
import { roof } from '../kit/roof.js';
import { platform } from '../kit/halls.js';
import { bays, cream, fringe, gabled, post, red, sticks, CREAM, RED, TILE, TOP } from './timber.js';
const L = 38,
  D = 8,
  Z = 0.4,
  H = 4.1; // the walls of the house: length, depth, middle, height // prettier-ignore
const { abs } = Math;
export function house(P) {
  P.part('station house', { near: 230, close: 26 }, function* (g) {
    g.push();
    g.ink('terrazzo', 0xb8a488, { age: 0.3 }).box(0, 0, 2.2, 42, TOP, 13.4);
    for (const x of [-15.2, 0, 15.2]) g.ink('stucco', 0xc8bca0).box(x, 0, 9.2, x ? 4 : 9, 0.33, 0.7).box(x, 0, 9.55, x ? 4 : 9, 0.17, 0.7); // prettier-ignore
    g.move(0, TOP, Z);
    // the walls: hall in the middle, waiting room, office of tickets, stores
    const face = (x, z, t, l, w) => g.at(x, 0, z, t, 1, (g) => bays(g, l, H, w));
    face(0, D / 2, 0, L, 'bwdwbwdwooowdwbbwdwb');
    yield;
    face(0, -D / 2, 180, L, 'bwdwbwdwwooowdwbwdwb');
    face(L / 2, 0, 90, D, 'wbbw');
    face(-L / 2, 0, -90, D, 'wbbw');
    yield;
    // the hall is as wide as its three open bays; its side walls, one with the windows where tickets are sold
    const b = L / 20, x0 = -L / 2 + 8 * b, x1 = -L / 2 + 11 * b; // prettier-ignore
    if (g.fine) {
      g.at(x1 + 0.06, 0, 0, -90, 1, (g) => bays(g, D - 0.3, H, 'bttb'));
      g.at(x0 - 0.06, 0, 0, 90, 1, (g) => bays(g, D - 0.3, H, 'boob'));
      cream(g).quad([-L / 2, H, -D / 2], [L / 2, H, -D / 2], [L / 2, H, D / 2], [-L / 2, H, D / 2], { ao: 0.7 });
      red(g);
      for (let i = 0; i <= 10; i++) g.box(-L / 2 + i * b * 2, H - 0.16, 0, 0.12, 0.16, D, { under: true });
      // rooms that are shut are dark behind their windows
      for (const x of [-13.4, 5.2, 12]) g.ink('room', 0x4a3a28).box(x, 0, 0, 0.05, H, D - 0.4);
      g.ink('teak', 0x7a4a2e, { age: 0.2 }).flat([[-L / 2, -D / 2], [L / 2, -D / 2], [L / 2, D / 2], [-L / 2, D / 2]], 0.012); // prettier-ignore
      for (const x of [-11, -8.2, -5.8]) for (const z of [-2.1, 0.3, 2.4]) g.at(x, 0, z, 90, 1, (g) => bench(g, 1.9, 'teak', 0x8a5230)); // prettier-ignore
      g.at(x1 - 0.05, 2.12, -2.9, -90, 1, (g) => P.sign(g, ['ขายตั๋ว', 'TICKETS'], 1.5, 0.42, { back: 0x7a2418, ink: 0xf4e8c4, thick: 0.04 })); // prettier-ignore
      g.at(x1 - 0.05, 1.1, 2.9, -90, 1, (g) => P.sign(g, ['กรุงเทพฯ ๐๖.๐๕  ๑๔.๑๐', 'เพชรบุรี ๐๙.๔๐', 'ชุมพร ๑๑.๒๕  ๒๑.๓๐'], 1.5, 0.9, { back: 0x20382c, ink: 0xf0ecd8, thick: 0.04 })); // prettier-ignore
    }
    yield;
    // posts of the verandas and their beams
    for (const [z, t] of [[8.1, 0], [-8.4, 180]]) for (let i = 0; i <= 10; i++) { const x = -19.6 + i * 3.92; if (z > 0 && i === 5) continue; g.at(x, 0, z, t, 1, (g) => post(g, 3.25, [90, -90, 180])); } // prettier-ignore
    if (g.fine) for (const z of [8.1, -8.4]) red(g).box(0, 3.25, z, 41, 0.16, 0.14, { under: true }); // prettier-ignore
    yield;
    // the long roof, its foot low over the verandas, and three gables across it
    g.push().turn(90);
    gabled(g, { w: 18, l: 43, y: 3.3, h: 5.4, laps: 2 });
    g.pop();
    yield;
    gabled(g, { w: 10.4, l: 19.4, y: 3.5, h: 5.0, field: 0x984830 });
    for (const x of [-15.2, 15.2]) yield void g.at(x, 0, 0, 0, 1, (g) => gabled(g, { w: 7, l: 18.8, y: 3.45, h: 3.6, field: 0x984830 })); // prettier-ignore
    // a small turret with louvres on the ridge
    g.push().move(0, 8.0, 0);
    cream(g).box(0, 0, 0, 1.5, 1.5, 1.5);
    if (g.fine) for (let i = 0; i < 4; i++) g.at(0, 0, 0, i * 90, 1, (g) => { red(g); for (let k = 0; k < 6; k++) g.box(0, 0.5 + k * 0.15, 0.76, 1.1, 0.06, 0.05, { under: true }); }); // prettier-ignore
    g.ink('tile', TILE, { age: 0.4 }).loft([[1.1, 1.5], [0.5, 2.1], [0.06, 3.1], [0, 3.2]], [[1, 1], [1, -1], [-1, -1], [-1, 1]]); // prettier-ignore
    g.pop();
    g.pop();
  });
  P.part('station house things', { near: 100, close: 16 }, (g) => {
    const y = TOP;
    // over the platform: the name, a clock with two faces, the bell
    g.at(0, y + 2.62, -9.1, 180, 1, (g) =>
      P.sign(g, ['หัวหิน', 'HUA HIN'], 3.6, 0.85, { back: 0xf6f0dc, ink: 0x7a2418, frame: RED }),
    );
    g.at(0, y + 2.55, 9.4, 0, 1, (g) => P.sign(g, ['สถานีรถไฟหัวหิน', 'HUA HIN RAILWAY STATION'], 5.4, 0.8, { back: 0xf6f0dc, ink: 0x7a2418, frame: RED })); // prettier-ignore
    g.at(9.8, y + 2.35, -6.4, 90, 1, (g) => { g.at(0, 0, 0.13, 0, 1, (g) => dial(g, 0.7)).at(0, 0, -0.13, 180, 1, (g) => dial(g, 0.7)); red(g).push().tilt(90).round([[0.4, -0.12], [0.4, 0.12]], 20).pop(); g.ink('metal', 0x2a2420).box(0, 0.38, 0, 0.05, 1.3, 0.05); }); // prettier-ignore
    g.at(-3.92, y, -8.0, 180, 1, (g) => { g.ink('metal', 0x2a2420).beam([0, 2.1, 0], [0, 2.1, 0.55], 0.04, 0.05).beam([0, 1.7, 0], [0, 2.08, 0.4], 0.03, 0.03); bell(g.move(0, 2.08, 0.45), 0.5); }); // prettier-ignore
    for (const x of [-17.6, -13.6, -9.8, 11.8, 15.7]) g.at(x, y, -4.6, 180, 1, (g) => bench(g, 2, 'teak', 0x8a5230));
    for (const x of [-17, -13, 13, 17]) g.at(x, y, 5.6, 0, 1, (g) => bench(g, 2, 'teak', 0x8a5230));
    // baskets of flowers between the posts, pots before them
    for (let i = 0; i < 10; i++)
      for (const z of [-8, 8.5]) {
        const x = -17.6 + i * 3.92;
        if (abs(x) < 3 && z > 0) continue;
        g.at(x, y + 2.3, z, 0, 1, (g) => g.solid(false).ink('leaf', 0x5a8a3a, { q: 0.8 }).ball(0, 0, 0, 0.3, 0.24, 0.3, 8).ink('metal', 0x3a3a38).box(0, 0.2, 0, 0.02, 0.75, 0.02).solid(true)); // prettier-ignore
      }
    for (const x of [-20.6, 20.6, -6, 6]) g.at(x, 0, 10.4, 0, 1, (g) => pot(g, 0.8));
    // barrows for luggage
    for (const [x, t] of [[-20.2, 80], [20.4, 100]]) g.at(x, y, -6.4, t, 1, barrow); // prettier-ignore
  });
}
function barrow(g) {
  g.ink('teak', 0x8a5a34, { age: 0.5 }).box(0, 0.42, 0, 1.9, 0.07, 0.9, { under: true }).box(-0.95, 0.42, 0, 0.06, 0.7, 0.9);
  g.ink('iron', 0x4a3a30);
  for (const x of [-0.62, 0.62]) for (const z of [-0.36, 0.36]) g.at(x, 0.2, z, 0, 1, (g) => g.push().tilt(90).round([[0, -0.03], [0.2, -0.03], [0.2, 0.03], [0, 0.03]], 12).pop()); // prettier-ignore
  g.ink('cloth', 0x5a3a28).box(0.3, 0.49, 0.1, 0.62, 0.36, 0.42).ink('cloth', 0x2a4a5a).box(-0.42, 0.49, -0.12, 0.5, 0.26, 0.4);
}

/** The small pavilion north of the house, 13 by 9 m: a raised floor, cream boards and red lattices, a steep roof crossed by another */
export function pavilion(P) {
  P.part('pavilion', { near: 200, close: 24 }, function* (g) {
    g.push().move(44.7, 0, 1.1);
    platform(g, 11.6, 7.4, 1.15, { mat: 'stucco', colour: 0xf0e8d0, floor: ['tiles', 0xb07a58] });
    // steps to the street and to the platform
    for (const t of [0, 180])
      g.at(0, 0, 0, t, 1, (g) => {
        for (let i = 0; i < 6; i++) g.ink('stucco', 0xe0d6bc).box(0, 0, 3.75 + 0.3 * (5.5 - i), 2.6, 0.19 * (i + 1), 0.3);
        g.both((g) => g.box(1.45, 0, 4.65, 0.26, 1.3, 1.9, { top: [1, 0.9] }));
      });
    g.move(0, 1.15, 0);
    const W = 10.4, D = 6.2; // prettier-ignore
    for (const [x, z, t, l, n] of [
      [0, D / 2, 0, W, 6],
      [0, -D / 2, 180, W, 6],
      [W / 2, 0, 90, D, 4],
      [-W / 2, 0, -90, D, 4],
    ])
      // prettier-ignore
      g.at(x, 0, z, t, 1, (g) => side(g, l, n, t % 180 === 0));
    yield;
    cream(g).quad([-W / 2, 3.5, -D / 2], [W / 2, 3.5, -D / 2], [W / 2, 3.5, D / 2], [-W / 2, 3.5, D / 2], { ao: 0.7 });
    const R = { style: 'central', mat: 'tile', field: 0xa8482c, border: 'none', board: 'paint', boardColour: RED, boardHeight: 0.24, comb: 0.5, chofaMat: 'paint', chofaColour: RED, chofaHeight: 1.1, gable: 'paint', ground: CREAM, frame: null, eave: 'paint', eaveColour: RED, soffitColour: 0xd8c8a0, age: 0.35 }; // prettier-ignore
    g.push().turn(90);
    roof(g, { ...R, w: 8.8, l: 11, y: 3.0, h: 4.6, laps: 2, front: 1, back: 1, run: 0.1 });
    g.pop();
    yield;
    roof(g, { ...R, w: 5.6, l: 9.4, y: 3.15, h: 3.9, laps: 2, front: 0, back: 0 });
    if (g.fine) { g.at(0, 3.15, 0, 0, 1, (g) => sticks(g, 5.4, 3.7, 9.4 / 2 - 0.25, 2, false)); g.at(0, 3.0, 0, 90, 1, (g) => sticks(g, 8.4, 4.2, 5.5 - 0.25, 2, false)); } // prettier-ignore
    // cane benches within
    if (g.fine) for (const [x, z, t] of [[-3.4, -1.4, 40], [-3.4, 1.4, 130], [3.4, 1.4, 220], [3.4, -1.4, 310]]) g.at(x, 0, z, t, 1, (g) => bench(g, 1.4, 'teak', 0x9a6a3e)); // prettier-ignore
    g.pop();
  });
}
// one side of the pavilion, l long in n bays; the two in the middle of a long side are open
function side(g, l, n, long) {
  const b = l / n;
  for (let i = 0; i <= n; i++) if (long || (i && i < n)) g.at(-l / 2 + i * b, 0, 0, 0, 1, (g) => post(g, 3.4, [], 0.2));
  for (let i = 0; i < n; i++) {
    if (long && (i === 2 || i === 3)) continue;
    const x = -l / 2 + (i + 0.5) * b, a = x - b / 2 + 0.1, c = x + b / 2 - 0.1; // prettier-ignore
    cream(g).box(x, 0, 0, b - 0.2, 0.95, 0.08);
    if (!g.fine) continue;
    red(g)
      .box(x, 0.95, 0, b - 0.1, 0.09, 0.16, { under: true })
      .box(x, 0.02, 0, b - 0.1, 0.1, 0.13);
    // laths over the boards, lattice under the beam
    for (let k = 1; k < 5; k++) g.box(a + (k * (b - 0.2)) / 5, 0.12, 0, 0.05, 0.83, 0.12);
    g.ink('lattice', RED, { age: 0.2 }).quad([a, 2.6, 0], [c, 2.6, 0], [c, 3.4, 0], [a, 3.4, 0], { E: false }).quad([c, 2.6, -0.01], [a, 2.6, -0.01], [a, 3.4, -0.01], [c, 3.4, -0.01], { E: false }); // prettier-ignore
  }
  red(g).box(0, 3.4, 0, l + 0.2, 0.22, 0.26, { under: true });
  if (g.fine) g.at(0, 3.4, 0.14, 0, 1, (g) => fringe(g, l, 0.26));
}

/** the platforms, the roof over the outer one, the siding with its buffer */
export function platforms(P) {
  const LOW = -1.25, SLAB = 0xb8ab94; // prettier-ignore
  P.part('platforms', { near: 240, close: 20 }, (g) => {
    const slab = (x0, x1, z0, z1) => g.ink('slabs', SLAB, { age: 0.4 }).box((x0 + x1) / 2, LOW, (z0 + z1) / 2, x1 - x0, TOP - LOW, z1 - z0); // prettier-ignore
    slab(-60, 60, -13.94, -4.4);
    slab(-60, 60, P.flat ? -33.4 : -24.85, -17.06); // js/th/transit lays the platform beyond
    slab(-2.4, 60, -17.06, -13.94);
    // ramps down at both ends
    for (const [z0, z1] of [
      [-13.94, -4.4],
      [-24.85, -17.06],
    ])
      // prettier-ignore
      for (const t of [0, 180])
        g.at(0, 0, (z0 + z1) / 2, t, 1, (g) => {
          const d = (z1 - z0) / 2;
          g.ink('slabs', SLAB, { age: 0.4 }).quad([60, TOP, d], [69, LOW, d], [69, LOW, -d], [60, TOP, -d], { E: false });
          g.tri([60, LOW, d], [69, LOW, d], [60, TOP, d]).tri([69, LOW, -d], [60, LOW, -d], [60, TOP, -d]);
        });
    const line = (z, d = 0.09) => g.ink('paint', 0xe0b428, { age: 0.4 }).quad([-60, TOP + 0.008, z + d], [-2.4, TOP + 0.008, z + d], [-2.4, TOP + 0.008, z - d], [-60, TOP + 0.008, z - d], { E: false }); // prettier-ignore
    (line(-13.6), line(-17.4));
    // the siding: ballast, rails, a buffer of old rails with a beam
    g.ink('gravel', 0x8a8070, { age: 0.8 }).quad([-74, LOW + 0.42, -14], [-2.4, LOW + 0.42, -14], [-2.4, LOW + 0.42, -17], [-74, LOW + 0.42, -17], { E: false }); // prettier-ignore
    for (const s of [-1, 1]) g.ink('steel', 0x7a5a48, { age: 0.8 }).box(-38.6, LOW + 0.5, -15.5 + s * 0.53, 71, 0.14, 0.07);
    g.at(-3.6, LOW + 0.5, -15.5, 90, 1, (g) => {
      g.ink('metal', 0x3a3430, { age: 0.6 }).both((g) =>
        g.box(0.53, 0, 0, 0.13, 1.1, 0.13).beam([0.53, 0, 1.0], [0.53, 1, 0], 0.1, 0.1),
      );
      for (let i = 0; i < 5; i++) g.ink('paint', i & 1 ? 0xe8e4d8 : 0xb8281c, { age: 0.4 }).box((i - 2) * 0.42, 0.8, -0.12, 0.42, 0.34, 0.16, { under: true }); // prettier-ignore
    });
  });
  P.copies('siding sleepers', { near: 50, far: 200 }, (g) => g.ink('teak', 0x57493c, { age: 0.9 }).box(0, 0, 0, 0.22, 0.12, 1.9), Array.from({ length: 107 }, (_, i) => [-73.6 + i * 0.66, LOW + 0.4, -15.5, ((i * 7.3) % 3) - 1.5, 1])); // prettier-ignore
  for (const x of [-25, 25])
    P.part('platform roof ' + (x > 0 ? 'north' : 'south'), { near: 200, close: 20 }, (g) => {
      g.push().move(x, TOP, -26);
      for (let i = 0; i < 10; i++) for (const z of [-3.4, 3.4]) g.at(-23.4 + i * 5.2, 0, z, 0, 1, (g) => post(g, 3.5, [90, -90, z > 0 ? 180 : 0])); // prettier-ignore
      red(g).each([[0, 3.5, -3.4], [0, 3.5, 3.4]], (g) => g.box(0, 0, 0, 49, 0.18, 0.15, { under: true })); // prettier-ignore
      if (g.fine) for (let i = 0; i < 10; i++) g.box(-23.4 + i * 5.2, 3.5, 0, 0.12, 0.16, 6.8, { under: true });
      g.turn(90);
      gabled(g, { w: 10.2, l: 50, y: 3.4, h: 2.7, age: 0.45 });
      g.pop();
    });
  P.part('platform things', { near: 100, close: 16 }, (g) => {
    for (const x of [-42, -27, -11, 9, 25, 41]) g.at(x, TOP, -25.4, 180, 1, (g) => bench(g, 2.2, 'teak', 0x8a5230)).at(x, TOP, -24.6, 0, 1, (g) => bench(g, 2.2, 'teak', 0x8a5230)); // prettier-ignore
    for (const x of [-54, 54])
      g.at(x, TOP, -20, 180, 1, (g) => {
        red(g).both((g) => g.box(1.6, 0, 0, 0.16, 2.2, 0.16));
        P.sign(g.move(0, 1.1, 0), ['หัวหิน', 'HUA HIN'], 3, 1, { back: 0xf6f4ec, ink: 0x14120e, frame: RED });
      });
    for (const x of [-52, -34, -16, 16, 34, 52]) g.at(x, TOP, -11.8, 0, 1, (g) => lampPost(g, 3.4, { style: 'lantern', colour: 0x5a2018 })); // prettier-ignore
    for (const [x, z] of [[-34, -7], [-41, -7], [29, -7], [55, -18], [38, -7.6], [-55, -9]]) g.at(x, TOP, z, 0, 1, (g) => pot(g, 0.9)); // prettier-ignore
  });
  for (const x of [-52, -34, -16, 16, 34, 52]) P.lamp(x, TOP + 3.4, -11.8, 0.5, 0xffe0b0);
  for (const x of [-40, -20, 20, 40]) P.lamp(x, TOP + 3.3, -26, 0.4, 0xffe2b8, { spark: false });
}
