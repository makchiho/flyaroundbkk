// Wat Phra That Hariphunchai, Lamphun. The outlines of chedi, halls, tower and the lanes round the court from the open map; the chedi's 46 m, the gong of 1860 and
// that the scripture hall stands to the left of the great hall from Wikipedia and travel guides. Worked out from widths: the heights of all halls. Guessed: which
// small outline is what in the west of the court, the gate's place, the small shrines round the chedi.
import { altar, sala } from '../kit/halls.js';
import { buddha, singha } from '../kit/figures.js';
import { bench, gate, lampPost, precinct, tung } from '../kit/parts.js';
import { lotus, square } from '../kit/outline.js';
import { stall } from '../kit/houses.js';
import { COPY } from '../kit/mats.js';
import { balustrade, hedge, incense, lanternStrings, parasol, rect, relic, stairs, vihara, far } from '../lanna/index.js';
import { leaves, relaid, trodden } from '../lanna/wear.js';
import { gong, tower } from './gong.js';
import { scripture } from './scripture.js';
import { image, images, stepped } from './stepped.js';
export { place } from './place.js';
const AX = -3.2, // the axis of the great hall lies a little to the left of the chedi's
  HALL = 42.3, // the middle of the hall
  SOUTH = [-24.8, 59.2], // the scripture hall
  GONG = [23.8, 61.9],
  STEPS = [38.2, -45.9]; // the Suwanna chedi
const WHITE = ['wash', 0xf4eddd, { age: 0.3, glow: 0.7 }],
  CLAY = 0x844632;
const ROOF = { field: CLAY, board: 'gold', comb: 0.55, gable: 'gable', ground: 0x641710, bands: 3, age: 0.45 };

export function build(P) {
  P.flood(0xffbe70, 2, 46, 3);
  ground(P);
  entrance(P);
  greatHall(P);
  chedi(P);
  north(P);
  halls(P);
  lanterns(P);
  around(P);
  life(P);
}

// ---- the court: pale slabs where people walk, lawn and trees along its edges ----
function ground(P) {
  relaid(P, 'slabs laid anew', [-19, -24, 21, -15], 22, { colour: 0xc4b8a2, y: 0.072, seed: 5 });
  trodden(P, 'ways in the grass', [[[-16, 20], [-24, 10], [-33, 6]], [[20, 20], [27, 8], [40, 2], [44, -14]], [[21, -20], [29, -28], [34, -36]], [[-20, -20], [-25, -30], [-25, -42]]], { y: 0.038 }); // prettier-ignore
  P.part('court', { solid: false, near: far(P, 220) }, (g) => {
    P.paving(g, [[-37, -66], [50.5, -66], [50.5, 27], [48, 29], [48, 80], [-41.2, 80], [-41, 36]], { mat: 'lawn', ink: { p: 0.2 }, lift: 0.03 }); // prettier-ignore
    const slabs = (...q) => P.paving(g, rect(...q), { mat: 'slabs', colour: 0xc4b8a2, ink: { age: 0.35 }, lift: 0.06 });
    slabs(-41, 66, 47.8, 79.8);
    slabs(-32, 48.5, -17.6, 66);
    slabs(-17.6, 17, 12, 66);
    slabs(12, 55, 47.8, 66);
    slabs(-20.5, -20.5, 20.5, 17);
    slabs(-6, -40, 4, -20.5);
    P.path(g, [[20.5, -10], [30, -16], [38, -30], [38.2, -37]], 2.6, { mat: 'slabs', colour: 0xc4b8a2, lift: 0.055, smooth: 3 }); // prettier-ignore
    P.path(g, [[20.5, 8], [30, 20], [34, 34], [34, 55]], 2.4, { mat: 'slabs', colour: 0xc4b8a2, lift: 0.055, smooth: 3 }); // prettier-ignore
    P.path(g, [[-20.5, -12], [-33, -8], [-34, 26], [-29, 48.6]], 2.2, { mat: 'slabs', colour: 0xc4b8a2, lift: 0.055, smooth: 3 }); // prettier-ignore
    // the way in from the lane
    P.paving(g, rect(AX - 8, 80.2, AX + 10, 104), { mat: 'slabs', colour: 0xb8aa92, ink: { age: 0.5 }, lift: 0.05 });
  });
}

// ---- the gate of brick and stucco, two red lions before it ----
function entrance(P) {
  P.part('gate', { near: far(P, 200), close: 16 }, (g) => {
    g.at(AX, 0, 80, 0, 1, (g) =>
      gate(g, 3.4, 9.6, { kind: 'lanna', skin: 'wash', d: 3.6, doors: false, o: { age: 0.35, glow: 0.8 } }),
    );
    for (const s of [-1, 1]) g.at(AX + s * 1.85, 0, 78.1, -s * 100, 1, (g) => g.ink('door', 0x6a1a12, { age: 0.4 }).box(-s * 0.88, 0.05, 0, 1.75, 4, 0.12)); // prettier-ignore
  });
  // they stand taller than a house door, and people of the town know them by their colour
  P.part('lions', { near: far(P, 160), close: 14 }, (g) => {
    for (const s of [-1, 1])
      g.at(AX + s * 5.6, 0, 84.4, 0, 1, (g) => {
        g.ink('wash', 0xe6dac2, { age: 0.45, glow: 0.8 }).courses(square(2.5, 3), lotus(1.3, 0.22));
        g.at(0, 1.3, -0.1, 0, 1, (g) => singha(g, 3.6, { skin: 'stucco', colour: 0xa83c2a, o: { age: 0.3, glow: 0.8 } }));
      });
  });
  P.part('walls', { near: far(P, 200) }, (g) => {
    const o = { h: 2, t: 0.5, mat: 'wash', colour: 0xeadfc8, ink: { age: 0.45 }, coping: 'tile', posts: 6, cap: 'bud' };
    precinct(P, g, [[-7.4, 80], [-41.2, 80], [-41, 36], [-37, -66], [-19, -66]], o); // prettier-ignore
    precinct(P, g, [[-13, -66], [50.5, -66], [50.5, 27], [48, 29], [48, 80], [1, 80]], o); // prettier-ignore
  });
  P.part('name', { near: far(P, 200) }, (g) =>
    g.at(-24, 0, 80.5, 0, 1, (g) => {
      g.ink('wash', 0xf0e6d0, { age: 0.25, glow: 0.8 }).box(0, 0, -0.1, 9, 2.4, 0.4);
      P.sign(g.move(0, 0.6, 0.12), ['วัดพระธาตุหริภุญชัย', 'WAT PHRA THAT HARIPHUNCHAI'], 8, 1.4, { back: 0x6a1a14, ink: 0xf0cc70, night: 0.5 }); // prettier-ignore
    }),
  );
}

// ---- the great hall before the chedi, three roofs over each other, open doors to the river and to the chedi ----
function greatHall(P) {
  P.roof(AX, HALL, 0, 23, 45, 8.4, 'tile');
  P.part('great hall', { near: far(P, 260), close: 5 }, function* (g) {
    g.push().move(AX, 0, HALL);
    const H = vihara(g, { w: 19.4, l: 42, floor: 1.3, wall: 6.6, bays: 10, porch: [2, 1], aisles: 4, front: 3, back: 1, steps: 0, altar: false, brow: 1.3, dress: 0x6a1610, walls: WHITE, inner: ['wash', 0xf2e6cc, { age: 0.15 }], columns: { r: 0.36, mat: 'stencil', colour: 0x7a1a12 }, windows: { w: 1.4, h: 2.7, y: 1.3 }, doors: { w: 2.1, h: 3.9 }, frame: { crown: 'flame', skin: 'gold' }, floorMat: ['tiles', 0xa0604a, { age: 0.25 }], roof: { ...ROOF, h: 9.6, front: 2, back: 1, head: 5.8, comb: 0.65, chofaHeight: 2.7, capColour: 0xefe8da } }); // prettier-ignore
    yield;
    g.push().move(0, 0, 21);
    stairs(g, 6, 1.3, 8);
    for (const s of [-1, 1]) balustrade(g, s * 3.35, 1.3, 8, 0.32, { skin: 'gold', head: 2.7, heads: 5 });
    g.pop();
    g.push().move(0, 0, -21).turn(180);
    stairs(g, 3.4, 1.3, 8);
    for (const s of [-1, 1]) balustrade(g, s * 1.95, 1.3, 8, 0.28, { skin: 'gold', head: 1.7, heads: 1 });
    g.pop();
    yield;
    // red and gold behind the images, carpets for those who sit
    g.at(0, 1.3, H.walls.z0 + 0.5, 0, 1, (g) => {
      if (g.fine) g.ink('stencil', 0x7a1610, { age: 0.1, glow: 0.7 }).quad([-9, 0, 0], [9, 0, 0], [9, 6.2, 0], [-9, 6.2, 0]); // prettier-ignore
    });
    if (g.fine) for (const [i, z] of [-5, 1.5, 8].entries()) g.at(0, 1.3, z, [0.4, -0.5, 0.3][i], 1, (g) => g.ink('carpet', undefined, { age: 0.45 + 0.15 * i }).box(0, 0, 0, 5.4, 0.018, 5.4)); // prettier-ignore
    g.pop();
  });
  P.part('altar of the great hall', { near: 60, close: 4 }, (g) => g.at(AX, 1.3, HALL - 12.4, 0, 1, (g) => altar(g, 9, 4.2, { manner: 'lanna', attend: [4.4, 0.4] }))); // prettier-ignore
  P.lamp(AX, 7, HALL - 10, 1, 0xffc070, { spark: false });
  for (const z of [-3, 5, 13]) for (const x of [-4.4, 4.4]) P.lamp(AX + x, 5.6, HALL + z, 0.4, 0xffc890, { spark: false });
  P.lamp(AX, 5.4, HALL + 19.6, 0.7, 0xffc890, { spark: false });
}

// ---- the relic: gold from its foot to its nine parasols ----
function chedi(P) {
  P.part('chedi', { near: far(P, 620), close: 18 }, function* (g) {
    relic(g, { steps: [[25, 0.6], [23.2, 1.2], [21, 3.4, 0.5], [17.8, 1]], body: [15.4, 7.4], corners: 3, tiers: [3, 6.9, 5.4, 6.4], bell: [4.7, 6.2], spire: 19.8, parasol: 1.7, foot: 'gold', o: { age: 0.1, glow: 1 }, footInk: { age: 0.2, glow: 0.95 } }); // prettier-ignore
    yield;
    // a gilded parasol at each corner of its plinth
    for (let i = 0; i < 4; i++) g.at(0, 0, 0, i * 90 + 45, 1, (g) => g.at(0, 1.8, 15.2, 0, 1, (g) => parasol(g, 6.6, 1.05)));
  });
  // round it two rows of gilded lances, open at the four sides for those who bring candles
  P.part('fence of lances', { near: far(P, 90), close: 9 }, (g) => {
    for (let i = 0; i < 4; i++)
      g.at(0, 0, 0, i * 90, 1, (g) => {
        g.ink('wash', 0xf0e6d0, { age: 0.35 }).box(0, 0, 14.3, 29, 0.5, 0.42);
        g.ink('gold', undefined, { age: 0.3, glow: 0.9 });
        if (!g.fine) return g.box(0, 0.5, 14.3, 28.8, 1.3, 0.05);
        for (const y of [0.7, 1.5]) g.box(0, y, 14.3, 28.6, 0.07, 0.07, { under: true });
        for (let x = -14.1; x < 14; x += 0.42) g.box(x, 0.5, 14.3, 0.05, 1.3, 0.05).box(x, 1.8, 14.3, 0.12, 0.3, 0.03, { top: 0.08 }); // prettier-ignore
        g.ink('wash', 0xf0e6d0, { age: 0.35 });
        for (const x of [-14.3, -7.15, 0, 7.15]) g.box(x, 0.5, 14.3, 0.44, 1.5, 0.44).round([[0.18, 2], [0.27, 2.16], [0.16, 2.44], [0, 2.7]], 8); // prettier-ignore
      });
    for (const [x, z, a] of [[0, 15.8, 0], [15.8, 0, 90], [0, -15.8, 180], [-15.8, 0, -90]]) g.at(x, 0.06, z, a, 1, (g) => incense(g)); // prettier-ignore
  });
  // (the lances are too thin to hold anybody by themselves)
  P.bump({ walls: [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].map(([a, b, c, d]) => [a * 14.3, b * 14.3, c * 14.3, d * 14.3, 0, 1.9]) }); // prettier-ignore
  // small golden shrines at the corners, each with an image that looks to the chedi's side
  P.part('corner shrines', { near: 60, close: 9 }, (g) => {
    for (let i = 0; i < 4; i++)
      g.at(0, 0.06, 0, i * 90 + 45, 1, (g) =>
        g.at(0, 0, 24.4, 0, 1, (g) => {
          sala(g, { style: 'lanna', w: 2.7, l: 2.7, floor: 0.7, wall: 2.1, bays: 1, steps: 0, columns: { r: 0.12, mat: 'gold', lotus: false }, roof: { ...ROOF, h: 1.7, laps: 2, chofaHeight: 0.8 } }); // prettier-ignore
          if (g.level) g.at(0, 0.7, -0.2, 0, 1, (g) => buddha(g, 1.15, { manner: 'lanna', base: 0.25, skin: 'gold' }));
        }),
      );
  });
  for (const [x, z] of [[0, 17.4], [17.4, 0], [0, -17.4], [-17.4, 0]]) P.lamp(x, 2.6, z, 0.6, 0xffc070, { spark: false }); // prettier-ignore
}

// ---- in the north-west the stepped chedi of old Hariphunchai ----
function north(P) {
  const [X, Z] = STEPS;
  P.part('Suwanna chedi', { near: far(P, 260), close: 14 }, (g) => g.at(X, 0, Z, 0, 1, (g) => stepped(g)));
  P.copies('niches of the Suwanna chedi', { ground: 0, near: 20, close: 4 }, (g) => image(g), images(X, Z));
  P.part('candles of the Suwanna chedi', { near: 60 }, (g) => g.at(X, 0.03, Z + 9.4, 0, 1, (g) => incense(g)));
  P.lamp(X, 2.6, Z + 10.4, 0.5, 0xffb870, { spark: false });
}

// ---- scripture hall, gong tower and the lesser halls in the west of the court ----
function halls(P) {
  P.part('scripture hall', { near: far(P, 110), close: 7 }, (g) => g.at(SOUTH[0], 0.06, SOUTH[1], 0, 1, (g) => scripture(g)));
  P.lamp(SOUTH[0], 5.6, SOUTH[1] + 5, 0.4, 0xffc070, { spark: false });
  P.part('gong tower', { near: far(P, 200), close: 10 }, (g) => g.at(GONG[0], 0.06, GONG[1], 0, 1, (g) => tower(g)));
  P.lamp(GONG[0], 3.6, GONG[1] + 1.6, 0.5, 0xffc070, { spark: false });
  gong(P, ...GONG);
  const at = (name, x, z, turn, o, h, attend = true) => {
    P.part(name, { near: far(P, 90), close: 5 }, (g) => g.at(x, 0, z, turn, 1, (g) => vihara(g, { floor: 0.8, porch: [1, 0], front: 1, steps: 2.4, altar: false, dress: 0x64170f, brow: 0.7, walls: WHITE, windows: { w: 0.75, h: 1.5, y: 1 }, ...o, columns: { r: 0.22, mat: 'stencil', colour: 0x6a1610 }, roof: { ...ROOF, front: 1, back: 1, chofaHeight: 1.6, ...o.roof } }))); // prettier-ignore
    P.part('altar of the ' + name, { near: 34, close: 2.5 }, (g) => g.at(x, 0, z, turn, 1, (g) => g.at(0, 0.8, -o.l / 2 + 2.4, 0, 1, (g) => altar(g, h * 2.2, h, { manner: 'lanna', attend })))); // prettier-ignore
    const a = (turn * Math.PI) / 180;
    P.lamp(x + Math.sin(a) * (o.l / 2 - 1), 3, z + Math.cos(a) * (o.l / 2 - 1), 0.45, 0xffb860, { spark: false });
  };
  at('hall of the footprints', -16.7, -33.2, 0, { w: 6.6, l: 12.6, wall: 3.2, bays: 4, aisles: 0, roof: { h: 4.4, head: 2.9 } }, 1.7, false); // prettier-ignore
  at('hall behind the chedi', -1.1, -50.9, 0, { w: 8, l: 16.6, wall: 3.8, bays: 5, aisles: 2, roof: { h: 5.4, front: 2, head: 3.4 } }, 2.3); // prettier-ignore
  at('west hall', -22.6, -53.6, 90, { w: 11, l: 19.6, wall: 4.4, bays: 6, aisles: 2, roof: { h: 6.4, front: 2, head: 3.9 } }, 2.6, [2.9, 0.4]); // prettier-ignore
  // a long open pavilion by the north wall, where pilgrims rest, and a little one across from it
  P.part('pavilions', { near: far(P, 130), close: 6 }, (g) => {
    const plain = { style: 'lanna', floor: 0.4, wall: 2.7, steps: 0, columns: { r: 0.14, mat: 'teak', lotus: false }, floorMat: ['tiles', 0xb0a08a, { age: 0.3 }] }; // prettier-ignore
    const R = { laps: 2, front: 0, back: 0, chofaHeight: 0.9, board: 'teak', comb: 0, field: CLAY, gable: 'teak' };
    g.at(40.6, 0, 47.9, 0, 1, (g) => (sala(g, { ...plain, w: 5, l: 22, bays: 7, roof: R }), g.move(0, 0.4, 0), [-8, -4.6, -1.4, 1.8, 5, 8.2].forEach((z) => g.at(1.7, 0, z, -90, 1, (g) => bench(g, 2.2, 'teak'))))); // prettier-ignore
    g.at(41.8, 0, -22.3, 90, 1, (g) => (sala(g, { ...plain, w: 4.6, l: 5.6, bays: 2, roof: R }), g.at(0, 0.4, -1.2, 0, 1, (g) => altar(g, 2.4, 1.2, { manner: 'lanna', attend: false, rug: false })))); // prettier-ignore
  });
}

// ---- Lamphun hangs its lanterns here: rows over rows before the great hall, all colours by day, all light by night ----
function lanterns(P) {
  const HI = 4.3, lines = [], posts = []; // prettier-ignore
  for (const s of [-1, 1]) {
    const x0 = AX + s * 5, x1 = AX + s * 21; // prettier-ignore
    for (let k = 0; k < 9; k++)
      lines.push([
        [x0, HI, 67.8 + k * 1.15],
        [x1, HI, 67.8 + k * 1.15],
      ]);
    for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [67.4, 72.4, 77.4]) posts.push([x, z]);
  }
  const strings = lanternStrings(P, 'lanterns', lines, { every: 0.92, sag: 0.16, d: 0.46, far: 200, near: 15 });
  P.part('lantern frames', { near: far(P, 80), solid: false }, (g) => {
    strings(g);
    g.ink('bamboo', undefined, { age: 0.4 });
    for (const [x, z] of posts) g.tube([[x, 0, z, 0.055], [x, HI + 0.1, z, 0.045]], 6); // prettier-ignore
    for (const s of [-1, 1]) for (const x of [5, 13, 21]) g.tube([[AX + s * x, HI + 0.05, 67.2, 0.04], [AX + s * x, HI + 0.05, 77.6, 0.04]], 6); // prettier-ignore
  });
  for (const s of [-1, 1]) for (const [x, z] of [[8.6, 69.5], [17, 69.5], [8.6, 75.4], [17, 75.4]]) P.lamp(AX + s * x, 3.8, z, 0.55, 0xffc080, { spark: false }); // prettier-ignore
  P.copies('banners', { near: 70, far: 400 }, (g) => tung(g, 7.4, 0.5, COPY), [[-9.4, 65.4, 0xe8b84a], [3, 65.4, 0xf0ece0], [-15.4, 62, 0xd85a3a], [9, 62, 0xe8b84a], [-22, 14, 0xf0ece0], [22, 14, 0xe8b84a], [22, -14, 0xf0ece0], [-22, -14, 0xd85a3a], [-12, 82, 0xe8b84a], [5.6, 82, 0xe8b84a]].map(([x, z, c]) => [x, 0, z, 0, 1, c])); // prettier-ignore
}

// ---- trees, lamps, what stands about ----
function around(P) {
  const TREES = [[-34, 14, 'fig', 14], [-35, -20, 'rain', 13], [-31, 38, 'frangipani', 5.4], [-23, 26, 'frangipani', 5], [24, 34, 'frangipani', 5.4], [26, 45, 'mast', 11], [44, 14, 'angsana', 13], [31, -4, 'frangipani', 5.2], [46, -30, 'mango', 9], [17, -34, 'frangipani', 5], [20, -56, 'rain', 14], [10, -61, 'mango', 8], [-34, -42, 'mango', 8], [28, -62, 'mast', 12], [-38, 70, 'trumpet', 8], [44, 70, 'trumpet', 8], [-36, 54, 'mast', 11]]; // prettier-ignore
  for (const [x, z, k, h] of TREES) P.tree(k, x, z, h, { wide: 4 });
  leaves(P, TREES.map(([x, z, k, h]) => [k, x, z, h]), 0.05); // prettier-ignore
  P.part('beds', { near: far(P, 80) }, (g) => {
    for (const s of [-1, 1]) hedge(g, [[AX + s * 12.4, 24, 0.3], [AX + s * 12.4, 60, 0.3]], 0.6, 0.55, 0x4a6a2c, 0.4); // prettier-ignore
    for (const [x, z, a] of [[-27.6, 12, 90], [24, 6, -90], [24, -8, -90], [-23, -10, 90], [20, 74, 180], [-34, 74, 90], [30, 58, 180]]) g.at(x, 0.05, z, a, 1, (g) => bench(g, 1.9, 'granite', 0xb0a698)); // prettier-ignore
  });
  P.part('stalls', { near: far(P, 90) }, (g) => {
    for (const [x, z, a, k] of [[-14.6, 87.6, 0, 'flowers'], [8.6, 87.6, 0, 'food'], [11.8, 87.6, 0, 'fruit']]) g.at(x, P.ground(x, z), z, a, 1, (g) => stall(g, 2.3, { goods: k, seed: x | 0 })); // prettier-ignore
  });
  const posts = [[-10, 78], [3.6, 78], [-16.4, 48], [10.4, 48], [-16.4, 28], [10.4, 28], [-21.5, 0], [21.5, 0], [-21.5, -21], [21.5, -21], [34, -34], [32, 24], [-30, 46], [36, 62], [-5.6, -38], [-36, 4]]; // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, 3.2, z, 0.55, 0xffcc90);
  P.copies('lamp posts', { near: 60, far: 400 }, (g) => lampPost(g, 3.3, { style: 'lantern', colour: 0x2e2a26 }), posts.map(([x, z]) => [x, 0.03, z])); // prettier-ignore
}

function life(P) {
  // round the relic people go with candles, always with it on their right
  P.walk([[-16.6, 16.6], [-16.6, -16.6], [16.6, -16.6], [16.6, 16.6], [-16.6, 16.6]], { width: 1.1, perMetre: 0.16 }); // prettier-ignore
  P.walk(
    [
      [AX, 86],
      [AX, 66.4],
    ],
    { width: 2.4, perMetre: 0.12 },
  );
  P.crowd(1.6, 17.4, 4, 1.6, { turn: 180 });
  P.crowd(17.6, 2, 3, 1.4, { turn: -90 });
  P.crowd(AX, HALL - 4, 7, 3, { y: 1.3, turn: 180, hall: true });
  P.crowd(GONG[0] - 1.6, GONG[1] + 5, 3, 1.4, { turn: 180 });
  P.crowd(-14, 72, 5, 3.2);
  P.crowd(9, 72, 5, 3.2);
  P.crowd(36, -34, 3, 1.8, { turn: 0 });
  P.sound('birds', -34, 9, 14, { r: 50 });
  P.sound('birds', 44, 9, 14, { r: 50 });
  P.sound('bell', 17, 2, 17, { r: 30, every: 19 });
  P.point({ id: 'relic', name: 'Phra That Hariphunchai', local: 'พระธาตุหริภุญชัย', x: 2.6, z: 17.8, r: 4, kind: 'shrine', about: { en: 'Begun in the eleventh century as a square tower and rebuilt round in the manner of the north, it stands 46 metres high under sheets of gilded copper. People walk round it three times with candles and flowers.', th: 'เริ่มสร้างในพุทธศตวรรษที่ 16 เป็นทรงปราสาท ต่อมาสร้างครอบเป็นทรงระฆังแบบล้านนา สูง 46 เมตร หุ้มแผ่นทองจังโก ผู้คนเดินเวียนเทียนรอบองค์พระธาตุสามรอบ' } }); // prettier-ignore
  P.point({ id: 'suwanna', name: 'Suwanna chedi', local: 'สุวรรณเจดีย์', x: 38.2, z: -34.6, r: 5, kind: 'shrine', about: { en: 'A stepped tower of brick with a row of standing images on each storey, the way chedis were built here before the north was one kingdom.', th: 'เจดีย์อิฐซ้อนชั้น มีซุ้มพระยืนทุกชั้น แบบที่สร้างกันในหริภุญไชยก่อนสมัยล้านนา' } }); // prettier-ignore
  P.point({ id: 'gong', name: 'The great gong', local: 'หอกังสดาล', x: GONG[0], z: GONG[1] + 4.6, r: 4, kind: 'view', about: { en: 'Cast in bronze in 1860, and said to be one of the largest anywhere. Strike it once, softly, and wait.', th: 'ฆ้องสัมฤทธิ์หล่อเมื่อ พ.ศ. 2403 เชื่อกันว่าใหญ่ที่สุดใบหนึ่ง ตีเบา ๆ ครั้งเดียวแล้วฟังเสียงจนจาง' } }); // prettier-ignore
  P.point({ id: 'scriptures', name: 'The scripture hall', local: 'หอไตร', x: SOUTH[0], z: 71, r: 4.5, kind: 'view', about: { en: 'The books of palm leaf lie in the upper room, high above floods and ants, behind walls of red lacquer and gold.', th: 'คัมภีร์ใบลานเก็บไว้ชั้นบน พ้นจากน้ำและมดปลวก หลังผนังลงรักปิดทอง' } }); // prettier-ignore
  P.point({ id: 'lanterns', name: 'Field of lanterns', local: 'โคมล้านนา', x: AX, z: 74, r: 4, kind: 'view', about: { en: 'Lamphun is known for its paper lanterns. People write their names on them and hang them before the relic, and in the evening the whole court glows.', th: 'ลำพูนขึ้นชื่อเรื่องโคมล้านนา ผู้คนเขียนชื่อแล้วแขวนถวายพระธาตุ พอค่ำทั้งลานก็สว่างไสว' } }); // prettier-ignore
}
