// Wat Ubosatharam on the bank of Ko Thepho: two painted halls side by side, three chedis of three ages in a row behind them, the eight-sided mondop of
// 1899 with its stair outside, and a hall afloat below on the river. Where each stands is after the open map; heights and ornament are my own reading of
// what is told of them. That the northern of the two halls is the ubosot is a guess, for the map does not say it.
import { altar, column, frame, hall, sala, wall } from '../kit/halls.js';
import { chedi, inkOf, bellShape, rings } from '../kit/chedi.js';
import { polygon } from '../kit/outline.js';
import { roof } from '../kit/roof.js';
import { bench, belfry, drum, sema, spiritHouse } from '../kit/parts.js';
import { DECK, float, tub } from './raft.js';
import { EAST, TEMPLE, WATER, line } from './lay.js';
const { sin, cos, PI, hypot, atan2, round } = Math;
const FRONT = 120.3, // the way both halls look: away from the river
  HALLS = [[19, -24], [26, -13]], // prettier-ignore
  STUPAS = [[6, -22], [10, -14], [14, -6]], // prettier-ignore
  MONDOP = [-9, -7];
const TILE = { field: 0xb8562c, border: 'green', board: 'wash', comb: 0.5, gable: 'gable', ground: 0x6a2418 };
export function temple(P) {
  // ---- the court ----
  P.part('court', { near: 200, close: 0 }, (g) => {
    P.paving(g, [[-22, -30], [-14, -36], [36, -38], [42, -28], [42, 6], [20, 12], [-6, 6], [-19, -6]], { mat: 'slabs', ink: { age: 0.5 }, lift: 0.06 }); // prettier-ignore
  });
  HALLS.forEach(([x, z], i) =>
    P.part(i ? 'viharn' : 'ubosot', { near: P.small ? 55 : 90, close: 9 }, (g) =>
      g.at(
        x,
        0.02,
        z,
        FRONT,
        1,
        (g) =>
        hall(g, { style: 'central', w: 9, l: 14, floor: i ? 0.7 : 0.95, wall: 3.9, bays: 5, porch: [1, 0], aisles: 0, front: i ? 1 : 2, steps: 2.2, altar: true, P, walls: ['wash', 0xf2ece0, { age: 0.45 }], inner: ['mural', 0x7a5a48, { age: 0.25 }], windows: { w: 0.95, h: 1.9, y: 0.9 }, roof: { ...TILE, laps: 2, front: 1, back: 0 } }), // prettier-ignore
      ),
    ),
  );
  // the eight stones round the ubosot, of red sandstone
  const [ux, uz] = HALLS[0], s = sin((FRONT * PI) / 180), c = cos((FRONT * PI) / 180); // prettier-ignore
  P.copies('sema', { near: 40, close: 8, solid: true }, (g) => sema(g, 1.15, { mat: 'sandstone', colour: 0xa0563e, o: { age: 0.6 } }), [[0, 9.6], [0, -9], [5.6, 0], [-5.6, 0], [5.6, 9.2], [-5.6, 9.2], [5.6, -8.6], [-5.6, -8.6]].map(([a, b]) => [ux + a * c + b * s, 0.06, uz - a * s + b * c, FRONT])); // prettier-ignore
  // ---- three chedis ----
  P.part('chedis', { near: P.small ? 55 : 90, close: 10 }, (g) => {
    const O = { skin: 'wash', o: { age: 0.6 } };
    g.at(...at(STUPAS[0]), 30, 1, (g) => six(g, 9.2));
    g.at(...at(STUPAS[1]), 30, 1, (g) => chedi(g, 9.6, { ...O, terraces: 2, base: 'indented', foot: 0.5, ringCount: 14 }));
    g.at(...at(STUPAS[2]), 30, 1, (g) =>
      chedi(g, 9, { ...O, terraces: 2, base: 'round', foot: 0.54, bell: 1.25, ringCount: 12 }),
    );
  });
  P.part('mondop', { near: P.small ? 60 : 110, close: 12 }, (g) => g.at(MONDOP[0], 0, MONDOP[1], 45, 1, (g) => mondop(g)));
  P.part('small things', { near: 70, close: 10 }, (g) => {
    g.at(33, 0, 4, -60, 1, (g) => belfry(g, 2.6, 7.4));
    g.at(-14.6, 0.05, -21.6, 100, 1, (g) => sala(g, { w: 4.4, l: 6.4, roof: { ...TILE } }));
    g.at(34, 0.05, -4, 200, 1, (g) => bench(g, 1.7)).at(-1, 0.05, 2.4, 200, 1, (g) => bench(g, 1.7)).at(-17.4, 0.05, -12, 120, 1, (g) => bench(g, 1.7)); // prettier-ignore
    g.at(-13.4, 0.55, -21.4, 100, 1, (g) => drum(g, 0.9));
    g.at(40, 0, -24, -60, 1, (g) => spiritHouse(g, 2.2));
  });
  for (const [kind, x, z, h] of [['fig', -30, -34, 14], ['frangipani', -3, -31, 5], ['frangipani', 1.5, 2.5, 4.6], ['frangipani', 36.5, -31, 5], ['mango', 40, 10, 8], ['rain', 12, -46, 13], ['tamarind', 45, -14, 10], ['coconut', -40, -24, 12], ['coconut', -34, -14, 14], ['coconut', -25, 1, 13], ['coconut', -10, 17, 12], ['coconut', 4, 25, 14], ['banana', -20.5, -38, 4], ['banana', 32, 18, 4], ['bamboo', 22, 26, 9], ['mast', 27, -38, 10], ['mast', -7, -37, 10]]) P.tree(kind, x, z, h, { turn: x * 37 }); // prettier-ignore
  const T = line(EAST, 9),
    near = T.reduce((a, b) => (hypot(b.x - TEMPLE.x, b.z - TEMPLE.z) < hypot(a.x - TEMPLE.x, a.z - TEMPLE.z) ? b : a)); // prettier-ignore
  const turn = (atan2(near.nx, near.nz) * 180) / PI, // the way out to the water
    put = (a, b) => [near.x + near.nx * b + near.nz * a, near.z + near.nz * b - near.nx * a]; // a along the bank, b out from it
  P.part('hall afloat', { near: P.small ? 60 : 110, close: 12 }, (g) => {
    const [x, z] = put(0, 9.6);
    // steps of the temple down the bank, and a gangway
    const [sx, sz] = put(0, -7.6);
    g.at(sx, 0.04, sz, turn, 1, (g) => flight(g, 4.2, 3.2, { on: 6.4 }));
    g.at(x, WATER, z, turn, 1, afloat);
  });
  return { put, turn };
}
const at = ([x, z]) => [x, 0.05, z];
/** steps down from the bank: from 0 at z = 0 to -h, w wide, then boards on to a raft; -> where it ends */
export function flight(g, h, w, { mat = 'concrete', colour = 0xb0a898, run = 1.5, on = 3.2 } = {}) {
  const n = round(h / 0.165), L = h * run; // prettier-ignore
  g.ink(mat, colour, { age: 0.7 });
  for (let i = 0; i < n; i++) g.box(0, -((i + 1) * h) / n - 0.5, ((i + 0.5) * L) / n, w, 0.5, L / n + 0.01, { under: true });
  g.box(0, -0.6, -0.6, w, 0.6, 1.22); // the sill at the top
  g.both((g) => {
    g.beam([w / 2 + 0.12, -0.3, -0.3], [w / 2 + 0.12, -h - 0.3, L], 0.24, 0.9);
    if (!g.fine) return;
    g.ink('metal', 0x3a5a54, { age: 0.5 }).beam([w / 2 + 0.12, 0.95, 0], [w / 2 + 0.12, -h + 0.95, L], 0.06, 0.06);
    for (let i = 0; i <= 5; i++) g.box(w / 2 + 0.12, (-h * i) / 5, (L * i) / 5, 0.05, 0.95, 0.05);
    g.ink(mat, colour, { age: 0.8 });
    for (const t of [0.5, 0.98]) g.box(w / 2, -h - 2.4, L * t, 0.3, 2.6 + h * (1 - t), 0.3);
  });
  if (on) g.ink('teak', 0x8a7458, { age: 0.7, q: 1 }).box(0, -h - 0.02, L + on / 2 - 0.1, w * 0.8, 0.07, on, { under: true });
  return L + on;
}
/** the chedi of six sides */
function six(g, h) {
  const ink = inkOf('wash', { age: 0.7 }), plan = polygon(2.35, 6); // prettier-ignore
  let y = 0;
  ink(g, 'base');
  for (const [out, k] of [[0.35, 0.45], [0, 0.4]]) (g.push().move(0, y, 0).courses(plan, [[out, 0], [out, k]]).pop(), (y += k)); // prettier-ignore
  g.push().move(0, y, 0).courses(plan, [[-0.2, 0], [-0.2, 0.25], [-0.5, 0.4], [-0.5, 1.15], [-0.25, 1.35], [-0.25, 1.55], [-0.6, 1.7], [-0.75, 1.75]]).pop(); // prettier-ignore
  y += 1.75;
  ink(g, 'bell').round(bellShape(1.45, 2.1, 0.5, y), 28);
  y += 2.1;
  ink(g, 'base').push().move(0, y, 0).courses(polygon(0.72, 6), [[0.06, 0], [0.06, 0.12], [-0.08, 0.16], [-0.08, 0.42], [0.06, 0.5], [0.06, 0.6]]).pop(); // prettier-ignore
  y += 0.6;
  ink(g, 'spire').round(rings(0.55, 0.16, (h - y) * 0.6, 12, y), 18);
  g.round([[0.16, y + (h - y) * 0.6], [0.2, y + (h - y) * 0.64], [0.08, y + (h - y) * 0.85], [0, h]], 10); // prettier-ignore
}
/** Eight sides, two floors, a stair in the open air that winds round to the upper one, arches with plaster in relief; Siam looking at Europe */
function mondop(g) {
  const R = 4.1, side = 2 * R * Math.tan(PI / 8), F = 0.6, U = 4.3, top = U + 3.5; // prettier-ignore
  const CREAM = 0xeadfc2, white = () => g.ink('wash', 0xf4eee0, { age: 0.4 }); // prettier-ignore
  g.ink('wash', 0xe8e0cc, { age: 0.6 }).courses(polygon(5.3, 8, 22.5), [[0.15, 0], [0.15, 0.12], [0, 0.18], [0, F]], { lid: true }); // prettier-ignore
  g.ring(8, (g, i) => {
    for (const [y, h, up] of [
      [F, U - F - 0.16, 0],
      [U, top - U, 1],
    ])
      // prettier-ignore
      g.at(0, y, R, 0, 1, (g) => {
        const door = (i === 0 && !up) || (i === 5 && up), q = { x: 0, y: door ? 0 : 0.8, w: door ? 1.25 : 1.05, h: door ? 2.3 : 1.6, arch: 1 }; // prettier-ignore
        wall(g, side, h, 0.3, [q], { mat: 'wash', colour: CREAM, o: { age: 0.45, glow: 0.8 }, inside: ['wash', 0xe9e2cc, { age: 0.35 }] });
        if (!g.fine) return;
        // the arch in relief, panes of coloured glass, a panel of plaster below
        white().tube([[-q.w / 2 - 0.09, q.y, 0.03, 0.07], [-q.w / 2 - 0.09, q.y + q.h - 0.1, 0.03, 0.07], [-q.w * 0.34, q.y + q.h + 0.32, 0.03, 0.07], [0, q.y + q.h + 0.52, 0.03, 0.08], [q.w * 0.34, q.y + q.h + 0.32, 0.03, 0.07], [q.w / 2 + 0.09, q.y + q.h - 0.1, 0.03, 0.07], [q.w / 2 + 0.09, q.y, 0.03, 0.07]], 6, { smooth: 2 }); // prettier-ignore
        if (!door) (g.at(0, q.y, 0, 0, 1, (g) => frame(g, q.w, q.h * 0.97, { crown: null, leaves: i % 3 ? 'open' : 'ajar', skin: 'wash', colour: 0xf4eee0, door: 'paint', doorColour: 0x4a7a62, t: 0.3 })), g.ink('frost', 0xf4eee0).box(0, 0.16, 0.02, q.w * 0.95, 0.44, 0.05)); // prettier-ignore
      });
    // pilasters at the corners, string course and cornice
    g.at(0, 0, 0, 22.5, 1, (g) => (white(), g.box(0, F, R / cos(PI / 8) - 0.03, 0.34, top - F, 0.3), g.ink('stucco', 0xf4eee0).box(0, U - 0.55, R / cos(PI / 8) - 0.01, 0.44, 0.3, 0.38).box(0, top - 0.45, R / cos(PI / 8) - 0.01, 0.44, 0.32, 0.38))); // prettier-ignore
  });
  white().push().move(0, U - 0.16, 0).courses(polygon(R / cos(PI / 8), 8, 22.5), [[0, 0], [0.28, 0.02], [0.28, 0.1], [0.16, 0.16], [-0.3, 0.16]], { lid: false }).pop(); // prettier-ignore
  g.ink('tiles', 0xa8583c, { age: 0.3 }).flat(polygon(4.3, 8, 22.5), U + 0.005);
  g.ink('teak', 0x8a6a4a).flat(polygon(4.3, 8, 22.5), U - 0.17, { down: true });
  g.ink('paint', 0x8a3a2c, { age: 0.3 }).flat(polygon(4.3, 8, 22.5), top - 0.05, { down: true });
  // upstairs: chests for the palm-leaf books, black and gold, and a mat
  for (const a of [70, 115, 160]) g.at(3 * sin((a * PI) / 180), U, 3 * cos((a * PI) / 180), a + 180, 1, (g) => { g.ink('stencil', undefined, { age: 0.2 }).box(0, 0.32, 0, 1.15, 1.15, 0.55, { top: 0.92, under: true }); g.ink('lacquer', 0x5a1410).box(0, 0.24, 0, 1.25, 0.09, 0.62, { under: true }).each([[-0.55, 0, -0.24], [0.55, 0, -0.24], [-0.55, 0, 0.24], [0.55, 0, 0.24]], (g) => g.box(0, 0, 0, 0.07, 0.25, 0.07)); }); // prettier-ignore
  g.ink('bamboo', 0xc8a060, { age: 0.3 }).box(0, U + 0.005, 0, 2.6, 0.012, 1.9);
  white().push().move(0, top, 0).courses(polygon(R / cos(PI / 8), 8, 22.5), [[0, 0], [0.35, 0.06], [0.35, 0.18], [0.2, 0.26], [0.2, 0.7], [0.32, 0.78], [0.32, 0.88]], { lid: true }).pop(); // prettier-ignore
  // the roof: eight slopes in two steps to a slender finial
  const Y = top + 0.8;
  g.ink('scale', 0xb8562c, { age: 0.5 }).push().move(0, Y, 0).courses(polygon(3.9, 8, 22.5), [[0, 0], [-1.1, 0.75], [-1.75, 1.5]], { lid: false }).pop(); // prettier-ignore
  white().push().move(0, Y + 1.5, 0).courses(polygon(2.15, 8, 22.5), [[0, 0], [0, 0.55], [0.12, 0.62], [0.12, 0.7]], { lid: true }).pop(); // prettier-ignore
  g.ink('scale', 0xb8562c, { age: 0.5 }).push().move(0, Y + 2.2, 0).courses(polygon(2.25, 8, 22.5), [[0, 0], [-0.85, 0.65], [-1.65, 1.7], [-2.02, 2.6]], { lid: false }).pop(); // prettier-ignore
  g.ink('gold', undefined, { glow: 1 }).push().move(0, Y + 4.75, 0).round([[0.24, 0], [0.3, 0.1], [0.14, 0.25], [0.2, 0.4], [0.07, 0.7], [0, 1.5]], 12).pop(); // prettier-ignore
  // the stair: from the ground beside the door, round three sides, up to a small balcony at the upper door
  const N = 24, a0 = 42, a1 = 212, r = R + 1.35, H = U - 0.02; // prettier-ignore
  for (let i = 0; i < N; i++) {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / N, y = (H * (i + 1)) / N, w = ((r * (a1 - a0)) / N) * (PI / 180) * 1.32; // prettier-ignore
    g.at(0, 0, 0, a, 1, (g) => {
      g.ink('wash', 0xe8e0cc, { age: 0.55 }).box(0, y - 0.34, r - 0.1, w, 0.34, 1.5, { under: true });
      if (g.fine) white(), g.box(0, y, r + 0.6, 0.07, 0.8, 0.07); // prettier-ignore
      if (i % 4 === 3) g.ink('wash', 0xe8e0cc, { age: 0.55 }).box(0, 0, r + 0.45, 0.3, y - 0.3, 0.3);
    });
  }
  g.at(0, 0, 0, 225, 1, (g) => {
    g.ink('wash', 0xe8e0cc, { age: 0.5 }).box(0, U - 0.25, r - 0.05, 3.2, 0.25, 1.7, { under: true }).both((g) => g.box(1.3, 0, r + 0.5, 0.32, U - 0.25, 0.32)); // prettier-ignore
    if (g.fine) (white(), g.box(0.1, U + 0.78, r + 0.68, 3, 0.09, 0.12), g.box(1.55, U + 0.78, r - 0.1, 0.12, 0.09, 1.5)), [-1.3, -0.9, -0.5, -0.1, 0.3, 0.7, 1.1, 1.5].forEach((x) => g.box(x, U, r + 0.68, 0.08, 0.8, 0.08)); // prettier-ignore
  });
  // the hand-rail that winds along with it
  if (g.fine) white(), g.tube(Array.from({ length: N + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / N) * PI) / 180; return [sin(a) * (r + 0.6), (H * (i + 0.5)) / N + 0.82, cos(a) * (r + 0.6), 0.05]; }), 6); // prettier-ignore
  // three steps up to the lower door, and what is kept upstairs
  g.ink('granite', undefined, { age: 0.4 });
  for (let i = 0; i < 3; i++) g.box(0, 0, 5.15 + (2 - i) * 0.3, 2, 0.2 * (i + 1), 0.34);
  g.at(0, F, -0.9, 0, 1, (g) => altar(g, 2, 1.5, { rug: false }));
}
/** the hall of the temple afloat: open to the river on all sides, hipped roof with a small gable, for those who come by boat */
function afloat(g) {
  const w = 15, d = 8.4; // prettier-ignore
  float(g, w + 1.4, d + 1, { old: 0.4 });
  g.push().move(0, DECK, 0);
  g.ink('teak', 0xa07a52, { age: 0.45, q: 1 }).box(0, 0, 0, w - 1.6, 0.16, d - 1.6);
  for (const x of [-6.2, -3.1, 0, 3.1, 6.2]) for (const z of [-2.9, 2.9]) g.at(x, 0.16, z, 0, 1, (g) => column(g, 0.13, 2.7, { kind: 'square', mat: 'paint', colour: 0xf0ead8, cap: false, foot: true })); // prettier-ignore
  g.at(0, 2.9, 0, 90, 1, (g) =>
    roof(g, { w: d - 0.4, l: w - 0.6, y: 0, h: 2.7, laps: 2, front: 0, back: 0, ...TILE, field: 0x9a4a30, comb: 0.6 }),
  );
  g.ink('paint', 0x2f6a58, { age: 0.35 });
  g.beam([-6.2, 2.75, 2.9], [6.2, 2.75, 2.9], 0.12, 0.2).beam([-6.2, 2.75, -2.9], [6.2, 2.75, -2.9], 0.12, 0.2);
  if (g.fine) {
    // carved brackets of plain boards between the posts, a low rail at the ends
    for (const x of [-4.65, -1.55, 1.55, 4.65]) for (const z of [-2.9, 2.9]) g.ink('lattice', 0xe8dcc0).quad([x - 1.4, 2.35, z], [x + 1.4, 2.35, z], [x + 1.4, 2.75, z], [x - 1.4, 2.75, z], { E: false }).quad([x + 1.4, 2.35, z], [x - 1.4, 2.35, z], [x - 1.4, 2.75, z], [x + 1.4, 2.75, z], { E: false }); // prettier-ignore
    g.both((g) => { g.ink('paint', 0xf0ead8); for (const y of [0.5, 0.85]) g.beam([6.2, y, -2.9], [6.2, y, 2.9], 0.06, 0.07); for (let i = 1; i < 9; i++) g.box(6.2, 0.16, -2.9 + i * 0.645, 0.05, 0.7, 0.05); }); // prettier-ignore
    for (const [x, z, k] of [[-7.6, 4.2, 0], [7.6, 4.2, 1], [-4, 4.3, 4], [4, 4.3, 3], [-7.6, -4, 3], [7.6, -4, 7]]) g.at(x, 0, z, 0, 1, (g) => tub(g, 1.25, k)); // prettier-ignore
  }
  g.at(-4.9, 0.16, 0, 90, 1, (g) => altar(g, 1.5, 1.05, { rug: false }));
  g.ink('bamboo', 0xc8a060, { age: 0.3 }).box(1, 0.16, 0, 7.6, 0.012, 3.6);
  g.pop();
}
