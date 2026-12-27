// What the small shops of lane() (js/th/andaman.js) sell, close enough to touch: fish on ice, a grill with its smoke, fruit and glasses on the
// bar, shirts, souvenirs, diving gear, boards with the evening's dishes. Goods come from the markets (js/th/market).
//   wares(P, shops, { y, every })   shops: what lane() gave back; some fifteen models, each drawn at once for all shops
import { inShop } from './andaman.js';
import { fish, lot } from './market/goods.js';
import { bulb, hanging, spread, table, PLASTIC } from './market/stalls.js';
import { dice } from './kit/ruins.js';
const { floor } = Math;

// crushed ice in a steel counter that leans towards the guest, red lamps over it
function ice(g) {
  g.ink('steel', 0xb8bcc0, { age: 0.25 }).box(0, 0.1, -0.1, 2.1, 0.62, 0.7);
  g.both((g) => g.box(1.03, 0, 0.15, 0.06, 0.95, 0.06));
  if (!g.fine) return g.solid(false).ink('plain', 0xc8c4c0).box(0, 0.72, 0, 2, 0.12, 0.8, {});
  g.ink('plain', 0x2f62a0, { age: 0.4 }).box(0, 0.16, 0.255, 1.9, 0.44, 0.012);
  g.solid(false);
  g.at(0, 0.8, 0.02, 0, 1, (g) => {
    g.tilt(11).ink('steel', 0xc8ccce, { age: 0.2 }).box(0, -0.07, 0, 2.1, 0.06, 0.92, { under: true });
    g.box(0, -0.02, 0.45, 2.1, 0.09, 0.02).both((g) => g.box(1.04, -0.02, 0, 0.02, 0.09, 0.92));
    if (!g.close) {
      // from some steps away: a white slab, the fish as long flat bodies, a heap for each sort in front
      g.ink('plain', 0xc4d2d8, { age: 0 }).box(0, -0.01, 0, 2.06, 0.05, 0.9, { no: 'y' });
      for (let i = 0; i < 14; i++) g.ink('plain', [0xb8604e, 0x6a8088, 0x74766a][i < 5 ? 0 : i < 11 ? 1 : 2]).ball(-0.9 + i * 0.138, 0.06, -0.12, 0.05, 0.03, 0.18, 6); // prettier-ignore
      for (let i = 0; i < 5; i++) g.ink('plain', [0xd88a6a, 0xd8c8c0, 0xb8582e, 0x2a3038, 0xd88a6a][i]).ball(-0.8 + i * 0.4, 0.05, 0.3, 0.17, 0.05, 0.11, 7); // prettier-ignore
      return;
    }
    const r = dice(12);
    // the ice: a rough white bed with lumps on it
    g.ink('plain', 0xb4c6d0, { age: 0 }).flat([[-1.03, -0.45], [1.03, -0.45], [1.03, 0.44], [-1.03, 0.44]], 0.03); // prettier-ignore
    for (let i = 0; i < 190; i++) g.ball((r() - 0.5) * 2, 0.032, (r() - 0.5) * 0.84, 0.026 + 0.022 * r(), 0.014 + 0.014 * r(), 0.028, 5); // prettier-ignore
    // whole fish side by side, each a little different
    let x = -0.94;
    for (const [n, l, back, belly, h] of [
      [5, 0.4, 0xb04a3c, 0xe0a898, 0.36],
      [6, 0.34, 0x46606a, 0xd4d8d6, 0.28],
      [3, 0.46, 0x55584e, 0xc8c4b4, 0.4],
    ])
      // prettier-ignore
      for (let i = 0; i < n; i++) {
        const s = l * (0.9 + 0.2 * r());
        x += s * h * 0.52;
        g.at(x, 0.05, -0.1 + 0.05 * r(), (r() - 0.5) * 16, 1, (g) => fish(g, s, { h, back, belly }));
        x += s * h * 0.52;
      }
    for (const [i, n] of ['prawns', 'squid', 'crabs', 'mussels', 'prawns'].entries())
      g.at(-0.8 + i * 0.4, 0.035, 0.3, 0, 1, (g) => lot(g, n, 0.17, i));
  });
}
// half a drum of charcoal: fish in salt, corn, prawns and pork on sticks; a basting pot and a rag beside it
function grill(g) {
  g.ink('metal', 0x2c2a28, { age: 0.7 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * 0.56, 0, z * 0.2, 0.035, 0.6, 0.035, { no: 'Y' }); // prettier-ignore
  g.loft([[0.72, 0.52], [0.92, 0.62], [1, 0.8]], [[0.66, 0.29], [0.66, -0.29], [-0.66, -0.29], [-0.66, 0.29]]); // prettier-ignore
  if (!g.fine) return;
  const r = dice(31);
  g.solid(false).ink('lamp', 0xe04410).box(0, 0.735, 0, 1.24, 0.008, 0.52, { no: 'y' });
  for (let i = 0; i < (g.close ? 150 : 40); i++) g.ink('plain', r() < 0.3 ? 0x8a8078 : 0x1c1816).ball((r() - 0.5) * 1.22, 0.748, (r() - 0.5) * 0.5, 0.034, 0.022, 0.03, 5); // prettier-ignore
  g.ink('steel', 0x6a6864, { age: 0.5 });
  for (let i = 0; i < (g.close ? 27 : 13); i++) g.box(-0.62 + (i * 1.24) / (g.close ? 26 : 12), 0.8, 0, 0.007, 0.007, 0.58);
  for (let i = 0; i < 3; i++) g.at(-0.5 + i * 0.155, 0.82, 0.01, 176 + 8 * r(), 1, (g) => fish(g, 0.44 - 0.05 * (i % 2), { h: 0.34, back: 0x9a8a72, belly: 0xe2dccc })); // prettier-ignore
  for (let i = 0; i < 3; i++)
    g.at(-0.03 + i * 0.075, 0.835, -0.08 + 0.05 * r(), 4 - 8 * r(), 1, (g) => {
      g.ink('glaze', 0xd8a02c).ball(0, 0, 0, 0.027, 0.026, 0.11, 10).ink('plain', 0x6a4a1c).ball(0.01, 0.02, 0.03, 0.02, 0.01, 0.05, 6); // prettier-ignore
      g.ink('bamboo').tube([[0, 0, 0.1, 0.005], [0, 0, 0.27, 0.005]], 4); // prettier-ignore
    });
  g.at(0.42, 0.79, 0.03, 0, 1, (g) => g.each([[-0.09, 0, 0], [0.11, 0, 0.02]], (g) => lot(g, 'skewers', 0.2, 1))); // prettier-ignore
  // the board beside it, with sauce, tongs and a stack of leaves
  g.ink('teak', 0x8a6a44, { age: 0.6 }).box(0.95, 0.76, 0, 0.52, 0.03, 0.56, { under: true }).box(0.95, 0, 0, 0.06, 0.76, 0.4);
  g.at(0.86, 0.79, -0.12, 0, 1, (g) => lot(g, 'redPaste', 0.1, 0)).at(1.06, 0.79, -0.13, 0, 1, (g) =>
    lot(g, 'greenPaste', 0.1, 1),
  );
  g.at(0.96, 0.79, 0.14, 8, 1, (g) => lot(g, 'fried', 0.15, 2));
}
// fruit, glasses with straws and bottles over the bar's counter, 1.36 m above the floor
export function drinks(g) {
  g.solid(false);
  if (!g.fine) return g.ink('plain', 0xd8a03a).box(-0.7, 0, 0, 1.3, 0.16, 0.36);
  for (const [i, n] of ['pineapple', 'mango', 'dragon', 'orange'].entries()) g.at(-1.35 + i * 0.36, 0, -0.02, 0, 1, (g) => lot(g, n, 0.16, i)); // prettier-ignore
  const r = dice(7);
  for (let i = 0; i < 6; i++)
    g.at(0.28 + (i % 3) * 0.13 + 0.03 * r(), 0, -0.12 + 0.17 * floor(i / 3), 0, 1, (g) => {
      const c = [0xe88a2a, 0xd8404a, 0x8ab83a, 0xf0d060, 0xf0e8d8, 0xb84a8a][i];
      g.ink('glaze', c).round([[0.028, 0], [0.042, 0.15], [0, 0.152]], 12).ink('plain', 0xf4f0e8).round([[0.043, 0.13], [0.045, 0.158], [0.036, 0.16]], 12); // prettier-ignore
      g.ink('plain', PLASTIC[i]).tube([[0.01, 0.1, 0, 0.004], [0.03, 0.25, 0.01, 0.004]], 5); // prettier-ignore
      if (i % 2) g.ink('glaze', 0xe8c030).ball(0.04, 0.16, 0, 0.028, 0.028, 0.006, 9);
    });
  g.at(0.92, 0, 0, 0, 1, (g) => lot(g, 'greenCoconut', 0.19, 1));
  g.at(1.3, 0, -0.03, 0, 1, (g) => {
    // the mixer
    g.ink('plain', 0x2a2a2c).box(0, 0, 0, 0.17, 0.14, 0.17, { top: 0.8 });
    g.ink('glass').round([[0.055, 0.14], [0.08, 0.36], [0.078, 0.36]], 14).ink('glaze', 0xe8a838).round([[0.052, 0.15], [0.066, 0.27], [0, 0.272]], 12).ink('plain', 0x2a2a2c).round([[0.08, 0.36], [0.075, 0.4], [0, 0.4]], 12); // prettier-ignore
  });
}
// a rail on two posts, full of shirts and sarongs
export const rail = (seed) => (g) => {
  g.ink('steel', 0x9a9ca0).both((g) => g.box(0.86, 0, 0, 0.03, 1.72, 0.03).box(0.86, 0, 0, 0.05, 0.04, 0.5));
  if (!g.fine)
    return g
      .solid(false)
      .ink('cloth', [0xc87a4a, 0x3a8a9a][seed % 2])
      .box(0, 1.05, 0, 1.6, 0.62, 0.3, { under: true });
  g.at(0, 1.7, 0, 0, 1, (g) => hanging(g, 1.66, 'shirts', seed));
};
// a table under a bright cloth, hats, soaps, bowls and fans on it with their prices
const gifts = (P, theme, seed) => (g) => {
  table(g, 1.9, 0.86, 0.76, { skirt: [0x3a8a8a, 0xb04a3a, 0xc8963a][seed % 3] });
  g.solid(false).at(0, 0.76, 0, 0, 1, (g) => spread(g, theme, 1.8, 0.8, seed, { R: 0.18, tags: P, step: 0.05 }));
};
// masks, fins, tubes and life jackets of a boat to the reef
function diving(g) {
  g.ink('teak', 0x7a5a3a, { age: 0.6 }).both((g) => g.box(0.88, 0, 0, 0.07, 1.95, 0.07)).box(0, 1.88, 0, 1.9, 0.06, 0.06); // prettier-ignore
  if (!g.fine) return g.solid(false).ink('plain', 0xd8641a).box(0, 1.1, 0, 1.5, 0.6, 0.12, { under: true });
  g.box(0, 0.92, 0, 1.8, 0.05, 0.05).solid(false);
  for (let i = 0; i < 4; i++)
    g.at(-0.63 + i * 0.42, 1.86, 0.02, i % 2 ? 8 : -6, 1, (g) => {
      const c = [0xe06a1c, 0xe8c028, 0xe06a1c, 0x2a74b8][i];
      for (const s of [-1, 1]) g.ink('cloth', c, { age: 0.25 }).box(s * 0.085, -0.62, 0, 0.15, 0.5, 0.09, { under: true, top: 0.85 }).ink('plain', 0x1a1c20).box(s * 0.085, -0.34, 0.048, 0.15, 0.03, 0.006, { under: true }).box(s * 0.085, -0.52, 0.048, 0.15, 0.03, 0.006, { under: true }); // prettier-ignore
      g.ink('cloth', c, { age: 0.25 }).box(0, -0.16, -0.02, 0.2, 0.13, 0.06, { under: true });
      if (g.close) g.ink('plain', 0xe8e4da).box(0.085, -0.45, 0.047, 0.09, 0.06, 0.004);
    });
  for (let i = 0; i < 5; i++)
    g.at(-0.72 + i * 0.36, 0.9, 0.04, 0, 1, (g) => {
      const c = PLASTIC[(i * 2 + 1) % 6];
      for (const s of [-1, 1]) g.ink('plain', c).quad([s * 0.08 - 0.05, -0.62, 0.03], [s * 0.08 + 0.05, -0.62, 0.03], [s * 0.08 + 0.035, -0.16, 0], [s * 0.08 - 0.035, -0.16, 0], { E: false }).ink('plain', 0x1c1e22).ball(s * 0.08, -0.1, 0, 0.042, 0.1, 0.04, 8); // prettier-ignore
      // a mask over them on the rail: two panes in a frame of rubber
      g.ink('plain', c).ball(0, 0.1, 0.02, 0.092, 0.055, 0.03, 12).ink('glass').ball(0.04, 0.1, 0.04, 0.036, 0.036, 0.016, 9).ball(-0.04, 0.1, 0.04, 0.036, 0.036, 0.016, 9); // prettier-ignore
      g.ink('plain', c).tube([[0.11, 0, 0.02, 0.01], [0.115, 0.25, 0.02, 0.01], [0.1, 0.31, 0.02, 0.01]], 6); // prettier-ignore
    });
}
// a board on two legs with the evening's dishes
const board = (P, lines, back) => (g) => {
  g.ink('teak', 0x5a3e26, { age: 0.5 });
  for (const s of [1, -1])
    g.at(0, 0, 0, s > 0 ? 0 : 180, 1, (g) => {
      g.move(0, 0, 0.2).tilt(-13);
      g.ink('teak', 0x5a3e26).both((g) => g.box(0.29, 0, 0, 0.04, 0.95, 0.03)).box(0, 0.93, 0, 0.62, 0.04, 0.03).box(0, 0.17, 0, 0.62, 0.04, 0.03); // prettier-ignore
      if (g.fine)
        g.at(0, 0.21, 0, 0, 0.32, (g) => P.sign(g, lines, 1.7, 2.25, { back, ink: 0xf2ecd8, frame: false, thick: 0.03 })); // prettier-ignore
      else g.ink('plain', back).box(0, 0.2, 0, 0.54, 0.72, 0.012);
    });
};
// a table that is eaten at: a whole fish on its dish, rice, a salad, glasses, the caddy with sauces
function dishes(g) {
  if (!g.fine) return;
  g.solid(false);
  const plate = (x, z, r, c = 0xf0ece2) => g.ink('glaze', c, { age: 0.05 }).push().move(x, 0, z).round([[r * 0.6, 0], [r, r * 0.16], [r * 0.95, r * 0.17], [r * 0.58, 0.01], [0, 0.01]], 16).pop(); // prettier-ignore
  plate(0, 0.02, 0.2, 0x7a9ab0);
  g.at(0, 0.035, 0.02, 78, 1, (g) => fish(g, 0.33, { h: 0.34, back: 0xa8622c, belly: 0xd8a468 }));
  for (const [i, [x, z]] of [
    [-0.38, 0.12],
    [0.38, -0.08],
  ].entries()) {
    plate(x, z, 0.12);
    g.ink('plain', 0xf6f2e6).ball(x - 0.02, 0.03, z, 0.065, 0.035, 0.06, 10).ink('glaze', i ? 0x5a8a3a : 0xc8602a).ball(x + 0.06, 0.025, z + 0.02, 0.04, 0.02, 0.045, 8); // prettier-ignore
    g.ink('glass').push().move(x * 0.72, 0, z + 0.2 * (i ? 1 : -1)).round([[0.03, 0], [0.036, 0.13], [0.034, 0.13]], 10).ink('glaze', i ? 0xd87a2a : 0xb84a2a).round([[0.028, 0.01], [0.032, 0.1], [0, 0.1]], 10).pop(); // prettier-ignore
  }
  g.at(0.12, 0, -0.27, 0, 1, (g) => {
    g.ink('steel').box(0, 0, 0, 0.2, 0.02, 0.1);
    for (let i = 0; i < 3; i++) g.ink('glaze', [0x8a3a1c, 0xd8c8a0, 0x3a2216][i]).push().move(-0.06 + i * 0.06, 0.02, 0).round([[0.022, 0], [0.024, 0.07], [0, 0.075]], 8).pop(); // prettier-ignore
  });
}
export function wares(P, shops, { y = P.ground, smoke = true } = {}) {
  const at = (q, a, b, h, more) => inShop(q, a, b, h, y, more),
    of = (k) => shops.filter((q) => q[3] === k),
    food = of('food'), bar = of('bar'), shop = of('shop'), trip = of('trip'), rest = of('rest'); // prettier-ignore
  const put = (name, model, rows, o = {}) => rows.length && P.copies('wares ' + name, { near: 22, close: 5, far: 90, solid: true, ...o }, model, rows); // prettier-ignore
  const grills = food.map((q) => at(q, q[4] * 0.27, 0.42, 0));
  put('ice', ice, food.map((q) => at(q, -q[4] * 0.2, 0.5, 0)), { close: 6 }); // prettier-ignore
  put('grill', grill, grills);
  if (smoke) P.smoke(grills.map(([x, h, z], i) => [x, h + 0.95, z, 0.35 + 0.2 * (i % 2), 1]));
  // on two of the three tables of shack()
  put('dishes', dishes, food.flatMap((q, i) => [[-q[4] * 0.27, -1.1], [q[4] * 0.2, -1.2], [-q[4] * 0.05, -2.8]].filter((_, k) => (i + k) % 3).map(([a, b]) => at(q, a, b, 1)))); // prettier-ignore
  put('drinks', drinks, bar.map((q) => at(q, 0, -1.8, 1.36))); // prettier-ignore
  // clothes left of the door, a table right of it
  for (const k of [0, 1]) {
    const some = shop.filter((_, i) => i % 2 === k);
    put('rail ' + k, rail(k + 3), some.map((q) => at(q, -q[4] * 0.26, -0.35, 0.25))); // prettier-ignore
    put('gifts ' + k, gifts(P, k ? 'snacks' : 'gifts', k), some.map((q) => at(q, q[4] * 0.22, -0.42, 0.25))); // prettier-ignore
  }
  put('diving', diving, trip.map((q) => at(q, -q[4] * 0.28, -0.3, 0.25))); // prettier-ignore
  put('board', board(P, ['ซีฟู้ดสด', 'SEAFOOD', 'BBQ', 'ปลาเผา 250.-'], 0x24302a), [...food, ...bar.filter((_, i) => i % 2)].map((q, i) => at(q, q[4] * 0.47, 0.72, 0, i % 2 ? 14 : -12))); // prettier-ignore
  put('prices', board(P, ['นวดไทย 300.-', 'MASSAGE', '4 ISLANDS 550.-'], 0x7a3a2a), [...rest, ...trip].map((q, i) => at(q, q[4] * 0.42, 0.62, 0, i % 2 ? 10 : -10))); // prettier-ignore
  // a red lamp over the fish, one over the grill
  put('lamps', (g) => bulb(g, 0.55, 0xc83428), food.flatMap((q) => [at(q, -q[4] * 0.3, 0.35, 2.55), at(q, -q[4] * 0.1, 0.35, 2.55)]), { far: 60, solid: false }); // prettier-ignore
}

// ---- behind the shops: whoever comes through the lanes at the back sees where the work is done. Their +z looks away from the shop ----
const door = (g, x, c) => {
  g.ink('teak', 0x4a3626, { age: 0.6 }).box(x, 0, 0, 0.98, 2.12, 0.07);
  g.ink('teak', c, { age: 0.7 }).box(x, 0.06, 0.03, 0.82, 1.98, 0.05).box(x, -0.5, 0.35, 1.1, 0.55, 0.6);
  if (g.close) g.ink('metal', 0x3a3a38).box(x + 0.32, 1, 0.07, 0.04, 0.14, 0.03);
};
const louvres = (g, x) => {
  g.ink('teak', 0x5a4632, { age: 0.6 }).box(x, 1.15, 0, 1, 0.8, 0.07).ink('plain', 0x14120f).box(x, 1.21, 0.02, 0.88, 0.68, 0.06);
  if (g.fine) for (let i = 0; i < 7; i++) g.ink('teak', 0x8a765a, { age: 0.7 }).box(x, 1.24 + i * 0.09, 0.05, 0.88, 0.02, 0.07);
};
const BACK = {
  // the kitchen in the open: a counter of concrete, a wok on its ring, pots, two bottles of gas, bowls in a rack
  kitchen(g) {
    door(g, -1.35, 0x6a7a74);
    g.ink('concrete', 0x9a968c, { age: 0.6 }).box(0.55, -0.4, 0.42, 2.1, 1.2, 0.62);
    for (const [x, c] of [[-0.75, 0x3a7a52], [-0.42, 0x3a7a52]]) g.ink('metal', c, { age: 0.5 }).push().move(x, -0.3, 0.5).round([[0.15, 0], [0.15, 0.62], [0.06, 0.72], [0.06, 0.8], [0, 0.8]], g.fine ? 12 : 6).pop(); // prettier-ignore
    if (!g.fine) return;
    g.solid(false).ink('metal', 0x24221f, { age: 0.6 }).push().move(0.2, 0.8, 0.42).round([[0.16, 0], [0.16, 0.1], [0, 0.1]], 12).round([[0.08, 0.1], [0.24, 0.17], [0.31, 0.27], [0.29, 0.27], [0.2, 0.18], [0, 0.13]], 18).pop(); // prettier-ignore
    g.box(0.62, 1, 0.42, 0.34, 0.03, 0.03);
    g.ink('steel', 0xb0b0ac, { age: 0.4 }).push().move(0.95, 0.8, 0.4).round([[0.19, 0], [0.19, 0.3], [0.2, 0.31], [0.06, 0.36], [0, 0.36]], 16).pop(); // prettier-ignore
    g.push()
      .move(1.35, 0.8, 0.44)
      .round(
        [
          [0.14, 0],
          [0.14, 0.2],
          [0.13, 0.2],
          [0.13, 0.03],
          [0, 0.03],
        ],
        14,
      )
      .pop();
    for (const [x, c] of [[1.9, 0xc23a2e], [2.25, 0x2f6ea8]]) g.ink('plain', c).push().move(x, -0.3, 0.6).round([[0.2, 0], [0.27, 0.2], [0.28, 0.21], [0.24, 0.2], [0.18, 0.03], [0, 0.03]], 16).pop(); // prettier-ignore
    g.ink('iron', 0x9aa0a0, { p: 1, age: 0.7 }).quad([-0.6, 2.05, 1.15], [1.8, 2.05, 1.15], [1.8, 2.35, 0], [-0.6, 2.35, 0]).quad([1.8, 2.05, 1.15], [-0.6, 2.05, 1.15], [-0.6, 2.35, 0], [1.8, 2.35, 0]); // prettier-ignore
    g.ink('bamboo').both((g) => g.box(1.7, -0.5, 1.1, 0.05, 2.55, 0.05)); // prettier-ignore
  },
  // the washing, and a stool to sit on when nobody comes
  washing(g) {
    door(g, 1.4, 0x7a5a42);
    louvres(g, -0.9);
    g.ink('bamboo').box(-2.05, -0.5, 0.95, 0.05, 2.45, 0.05).box(0.75, -0.5, 0.95, 0.05, 2.45, 0.05).box(-0.65, 1.86, 0.95, 2.9, 0.04, 0.04); // prettier-ignore
    const r = dice(5);
    g.solid(false);
    for (let i = 0; i < 6; i++) {
      const w = 0.3 + 0.12 * r(), h = 0.55 + 0.35 * r(), x = -1.85 + i * 0.46, z = 0.95 + 0.03 * r(); // prettier-ignore
      g.ink('cloth', [0xd8d4c8, 0x3a6a8a, 0xc87a5a, 0x4a4a52, 0xe0c070, 0x7a9a7a][i], { age: 0.3 }).box(x, 1.87 - h, z, w, h, 0.018, { under: true }); // prettier-ignore
      if (g.fine && i % 2) g.box(x, 1.68, z, w + 0.24, 0.17, 0.022, { under: true }); // sleeves
    }
    if (!g.fine) return;
    g.ink('plain', 0xc83a2c).box(0.55, 0, 0.45, 0.32, 0.04, 0.32, { under: true });
    for (const [x, z] of [
      [0.43, 0.33],
      [0.67, 0.33],
      [0.43, 0.57],
      [0.67, 0.57],
    ])
      g.box(x, -0.42, z, 0.04, 0.42, 0.04);
  },
  // the water tank on its stand, crates with empty bottles, the box that cools the shop
  tank(g) {
    door(g, 0, 0x5a6a7a);
    g.ink('concrete', 0x8e8a80, { age: 0.6 });
    for (const [x, z] of [
      [1.15, 0.3],
      [2.05, 0.3],
      [1.15, 1.1],
      [2.05, 1.1],
    ])
      g.box(x, -0.5, z, 0.14, 1.45, 0.14);
    g.box(1.6, 0.92, 0.7, 1.15, 0.1, 1.05, { under: true });
    g.ink('steel', 0xc0c6c8, { age: 0.25 }).push().move(1.6, 1.02, 0.7).round([[0.44, 0], [0.46, 0.1], [0.46, 1.1], [0.3, 1.24], [0.14, 1.27], [0.14, 1.32], [0, 1.32]], g.fine ? 20 : 8).pop(); // prettier-ignore
    for (const [x, y, c] of [
      [-1.15, -0.35, 0xc2302a],
      [-1.17, -0.05, 0xc2302a],
      [-1.7, -0.35, 0x2f8a4a],
      [-1.12, 0.25, 0xe0b030],
    ]) {
      // prettier-ignore
      g.ink('plain', c, { age: 0.4 }).box(x, y, 0.34, 0.48, 0.28, 0.36);
      if (g.close)
        g.solid(false)
          .ink('plain', 0x1e1c1a)
          .box(x, y + 0.17, 0.524, 0.2, 0.05, 0.004)
          .solid(true);
    }
    if (!g.fine) return;
    g.solid(false).ink('plain', 0x3a6ea0).tube([[1.6, 1.1, 0.24, 0.022], [1.3, 0.95, 0.12, 0.022], [1.05, 0.9, 0.06, 0.022], [1, -0.4, 0.06, 0.022]], 6); // prettier-ignore
    g.ink('plain', 0xe0ddd2, { age: 0.3 })
      .box(-1.3, 1.7, 0.22, 0.8, 0.52, 0.3)
      .ink('plain', 0x2a2c2e)
      .box(-1.42, 1.75, 0.375, 0.42, 0.42, 0.006);
  },
};
/** backs(P, shops, { y, d }): d: how deep the shops of lane() are. A bulb hangs over every other door */
export function backs(P, shops, { y = P.ground, d = 5 } = {}) {
  for (const [k, name] of Object.keys(BACK).entries())
    P.copies(
      'back ' + name,
      { near: 24, close: 5, far: 120, solid: true },
      BACK[name],
      shops.filter((_, i) => i % 3 === k).map((q) => inShop(q, 0, -d - 0.03, 0.25, y, 180)),
    );
  const lit = shops.filter((_, i) => i % 2).map((q) => inShop(q, 0.3, -d - 0.3, 2.45, y, 180));
  if (!lit.length) return;
  P.copies('back bulbs', { near: 20, far: 90, solid: false }, (g) => g.ink('metal', 0x2c2a28).box(0, 0.06, -0.12, 0.03, 0.03, 0.3).ink('lamp', 0xffd8a0, { glow: 1 }).ball(0, 0, 0, 0.05, 0.065, 0.05, g.fine ? 10 : 5), lit); // prettier-ignore
  for (const [x, h, z] of lit) P.lamp(x, h, z, 0.05, 0xffd2a0, { r: 6, spark: false });
}
