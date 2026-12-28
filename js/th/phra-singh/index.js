// Wat Phra Singh, Chiang Mai. Plan, widths and lengths from the open map; height of the great chedi (23 wa, 46 m) from the Thai Wikipedia; doors of the
// great hall, elephants, library, the tower behind the Lai Kham hall from Wikipedia and photodharma.net; other heights worked out from the plan.
import { altar, hall, offerings, sala } from '../kit/halls.js';
import { inkOf, niche } from '../kit/chedi.js';
import { buddha, elephant, naga, singha } from '../kit/figures.js';
import { bench, lampPost, pot, precinct, sema, tung } from '../kit/parts.js';
import { indented, lotus, square } from '../kit/outline.js';
import { roof } from '../kit/roof.js';
import { stall } from '../kit/houses.js';
import { COPY } from '../kit/mats.js';
import { balustrade, circle, deva, eyebrow, fence, hedge, incense, lanternStrings, monk, parasol, rect, relic, stairs, vihara, waist, far } from '../lanna/index.js'; // prettier-ignore
import { leaves, relaid, trodden } from '../lanna/wear.js';
export { place } from './place.js';
const WHITE = ['wash', 0xf6f2e8, { age: 0.22, glow: 0.7 }],
  CLAY = 0x8f4b34; // the roofs: small flat tiles of fired clay, gone brown

export function build(P) {
  P.flood(0xffc078, 2.1, 44, 3); // the lamps of the halls burn by day too
  ground(P);

  // ---- the great hall of 1925, the first thing one sees from the street ----
  P.roof(0, 0, 0, 16.5, 46, 7.9, 'tile');
  P.part('great hall', { near: far(P, 240), close: 5 }, function* (g) {
    const o = { w: 14.7, l: 44, floor: 1.5, wall: 6.4, bays: 11, porch: [2, 1], front: 3, back: 1, steps: 0, altar: false, walls: WHITE, inner: ['wash', 0xf2ead8, { age: 0.15 }], columns: { r: 0.36, mat: 'stencil', colour: 0x7a1a12 }, windows: { w: 1.5, h: 2.7, y: 1.3 }, doors: { w: 2.1, h: 3.9 }, brow: 1.25, frame: { crown: 'flame', skin: 'gold' }, floorMat: ['tiles', 0xb9a58c, { age: 0.2 }] }; // prettier-ignore
    const H = vihara(g, { ...o, roof: { h: 8.9, front: 2, back: 1, field: CLAY, board: 'gold', comb: 0.6, gable: 'gable', ground: 0x6e1712, head: 5.6, bands: 3, age: 0.4, chofaHeight: 2.6, capColour: 0xefe8da } }); // prettier-ignore
    yield;
    // the stair to the middle door between two nagas that come out of makaras' mouths, plain steps to either side
    g.push().move(0, 0, 22);
    stairs(g, 5.6, 1.5, 9);
    for (const s of [-1, 1]) balustrade(g, s * 3.15, 1.5, 9, 0.3, { skin: 'gold', head: 2.5, heads: 5 });
    g.pop();
    g.push().move(0, 0, -22).turn(180);
    stairs(g, 3, 1.5, 9);
    for (const s of [-1, 1]) balustrade(g, s * 1.75, 1.5, 9, 0.26, null);
    g.pop();
    yield;
    // inside: the image at the end of the red columns, two smaller ones before it
    g.at(0, 1.5, H.walls.z0 + 3.2, 0, 1, (g) => {
      if (g.fine) g.ink('stencil', 0x7a1610, { age: 0.1, glow: 0.7 }).quad([-7, 0, -2.75], [7, 0, -2.75], [7, 6.2, -2.75], [-7, 6.2, -2.75]); // prettier-ignore
    });
    if (g.fine) for (const [i, z] of [-4, 1.5, 7].entries()) g.at(0, 1.5, z, [0.4, -0.5, 0.3][i], 1, (g) => g.ink('carpet', undefined, { age: 0.45 + 0.2 * i }).box([0, 0.04, -0.03][i], 0, 0, 5.2, 0.018, 5)); // prettier-ignore
  });
  P.part('altar of the great hall', { near: 60, close: 4 }, (g) =>
    g.at(0, 1.5, -14.5, 0, 1, (g) => altar(g, 8.4, 4.3, { manner: 'lanna', attend: [4.65, 0.4] })),
  );
  P.lamp(0, 7.2, -13, 1, 0xffc070, { spark: false }); // so high that the face of the image has its light
  for (const z of [-6, 2, 10]) for (const x of [-3.6, 3.6]) P.lamp(x, 5.4, z, 0.4, 0xffc890, { spark: false });
  P.lamp(0, 5, 20, 0.6, 0xffc890, { spark: false });

  // ---- the ubosot stands across the axis, a door to the south and one to the north, a gilded shrine in its middle ----
  P.roof(0.2, -39.6, 90, 12, 31, 5.4, 'tile');
  P.part('ubosot', { near: far(P, 160), close: 8 }, function* (g) {
    g.push().move(0.2, 0, -39.6).turn(90);
    const o = { w: 10.2, l: 29.6, floor: 1.1, wall: 4.3, bays: 9, porch: [1, 1], aisles: 2, front: 1, back: 1, steps: 2.6, altar: false, walls: ['wash', 0xf4eee0, { age: 0.35, glow: 0.7 }], columns: { r: 0.27, mat: 'stucco', colour: 0xd8b060 }, windows: { w: 1.1, h: 1.9, y: 1.0 }, brow: 1 }; // prettier-ignore
    vihara(g, { ...o, roof: { h: 6.6, front: 2, back: 2, field: 0x7c4a38, board: 'gold', ground: 0x5a2014, gable: 'gable', head: 3.9, age: 0.5, chofaHeight: 1.9 } }); // prettier-ignore
    yield;
    g.pop();
  });
  P.part('shrine in the ubosot', { near: 45, close: 3 }, (g) => g.at(0.2, 1.1, -39.6, 90, 1, (g) => shrine(g, 7.2)));
  P.lamp(0.2, 3.4, -39.6, 0.7, 0xffb860, { spark: false });
  P.part('boundary stones', { near: far(P, 90) }, (g) => g.each([[18.6, -39.6], [18.6, -46.6], [0, -46.9], [-18.2, -46.4], [-18.2, -39.6], [-18.2, -32.6], [0, -32], [18.6, -32.4]].map(([x, z]) => [x, 0, z, 0, 1]), (g) => sema(g, 1.0, { mat: 'wash', o: { age: 0.45 } }))); // prettier-ignore

  // ---- the great relic chedi, elephants walking out of its four sides ----
  P.part('great chedi', { near: far(P, 520), close: 20 }, function* (g) {
    g.push().move(0, 0, -58.5);
    relic(g, { steps: [[22.4, 0.55], [21.2, 5, 0.55], [17.6, 1.1], [16.2, 0.9]], body: [14.4, 7.6], tiers: [3, 6.2, 4.75, 6.3], bell: [3.95, 5.0], spire: 19.2, parasol: 1.5, foot: 'gold', o: { age: 0.12, glow: 1 }, footInk: { age: 0.2, glow: 0.9 } }); // prettier-ignore
    yield;
    for (let i = 0; i < 4; i++)
      g.at(0, 0, 0, i * 90, 1, (g) => {
        g.ink('gold', undefined, { age: 0.2, glow: 1 }).box(0, 0.55, 10.4, 3.9, 0.9, 1.9);
        if (g.fine) niche(g.push().move(0, 0.9, 9.75), 5, 5, 0.6, { skin: 'gold', o: { age: 0.2 }, back: 0x6a4a18 }), g.pop(); // prettier-ignore
        g.at(0, 1.45, 10.0, 0, 1, (g) => elephant(g, 2.85, { half: true, skin: 'gold', o: { age: 0.05, glow: 1 } }));
        // four gilded parasols at the corners of the plinth
        g.at(9.3, 5.55, 9.3, 0, 1, (g) => parasol(g, 4.6, 0.85));
      });
    g.pop();
  });
  P.part('chedi fence', { near: far(P, 90), close: 8 }, (g) => {
    fence(P, g, rect(-13.2, -71.7, 13.2, -45.9).map(([x, z]) => [x, z === -45.9 ? -46.2 : z]), { h: 0.95, mat: 'wash', top: 'gold', gaps: [[13.2, -58.5, 1.6], [-13.2, -58.5, 1.6]] }); // prettier-ignore
    for (const [x, z, a] of [[12.2, -58.5, 90], [-12.2, -58.5, -90]]) g.at(x, 0, z, a, 1, (g) => incense(g)); // prettier-ignore
  });
  P.part('small chedi', { near: far(P, 200), close: 20 }, (g) => {
    g.at(-1.2, 0, -75.4, 0, 1, (g) => relic(g, { steps: [[6.2, 0.4], [5.4, 1.1, 0.16]], body: [4, 2.6], corners: 2, tiers: [3, 1.75, 1.35, 1.9], bell: [1.12, 1.45], spire: 5.6, parasol: 0.5, foot: 'gold', o: { age: 0.2 } })); // prettier-ignore
  });

  // ---- the painted hall, Viharn Lai Kham, low and wide under three roofs, with a brick tower behind it ----
  P.part('Lai Kham', { near: far(P, 200), close: 10 }, function* (g) {
    g.push().move(-24.7, 0, -65);
    const o = { w: 10.2, l: 18.6, floor: 1.05, wall: 3.1, bays: 6, porch: [1, 0], aisles: 2, front: 1, steps: 0, altar: false, walls: ['wash', 0xf4efe2, { age: 0.3, glow: 0.7 }], inner: ['mural', 0x8a7650, { age: 0.25 }], columns: { r: 0.24, mat: 'stencil', colour: 0x5e140e }, windows: { w: 0.95, h: 1.15, y: 1.05 }, doors: { w: 1.7, h: 2.3 }, brow: 0.85, frame: { crown: 'plain', skin: 'gold' } }; // prettier-ignore
    const H = vihara(g, { ...o, roof: { h: 6.3, front: 2, back: 1, field: 0x7e4a36, board: 'gold', comb: 0.6, gable: 'gable', ground: 0x64170f, head: 3.55, bands: 3, age: 0.5, chofaHeight: 1.75, drop: 0.075 } }); // prettier-ignore
    if (g.fine) for (const s of [90, -90]) for (let i = 0; i < 5; i++) g.at(0, 0, (H.walls.z0 + H.walls.z1) / 2, s, 1, (g) => { const x = ((i + 0.5) / 5 - 0.5) * (H.walls.z1 - H.walls.z0); g.ink('teak', 0x5a2a18, { age: 0.3 }); for (let k = -3; k <= 3; k++) g.at(x + k * 0.13, 2.1, H.walls.x - 0.12, 0, 1, (g) => g.round([[0.03, 0], [0.045, 0.2], [0.025, 0.4], [0.045, 0.75], [0.03, 1.15]], 6)); }); // prettier-ignore
    yield;
    // the stair with its two white makaras, a pair of lions on their posts before it
    g.push().move(0, 0, 9.3);
    stairs(g, 3.1, 1.05, 6);
    for (const s of [-1, 1]) balustrade(g, s * 1.8, 1.05, 6, 0.22, { skin: 'wash', head: 1.7, heads: 1 });
    g.both((g) => g.at(3.2, 0, 1.3, 0, 1, (g) => (g.ink('wash', undefined, { age: 0.4 }).courses(square(0.95), lotus(0.7, 0.12)), g.at(0, 0.7, 0, 0, 1, (g) => singha(g, 1.35, { o: { age: 0.3 } }))))); // prettier-ignore
    g.pop();
    yield;
    // the red wall with golden towers, and before it the lion image between its companions
    g.at(0, 1.05, H.walls.z0 + 0.45, 0, 1, (g) => {
      if (g.fine) {
        g.ink('stencil', 0x861a10, { age: 0.08, glow: 0.8 }).quad([-4.6, 0, 0], [4.6, 0, 0], [4.6, 3, 0], [-4.6, 3, 0]);
        g.ink('kanok', undefined, { age: 0.1, glow: 0.8 });
        for (const [x, h] of [[-3.1, 2.7], [3.1, 2.7], [0, 5]]) g.plate([[-0.75, 0], [0.75, 0], [0.62, h * 0.42], [0.72, h * 0.45], [0.42, h * 0.6], [0.48, h * 0.63], [0.2, h * 0.8], [0, h], [-0.2, h * 0.8], [-0.48, h * 0.63], [-0.42, h * 0.6], [-0.72, h * 0.45], [-0.62, h * 0.42]].map(([a, b]) => [x + a, b]), 0.03, 0.03); // prettier-ignore
      }
      g.move(0, 0, 1.75);
      g.ink('gold', undefined, { age: 0.25, glow: 0.7 }).courses(square(6.4, 2.6), lotus(0.75, 0.16));
      g.at(0, 0.75, 0, 0, 1, (g) => buddha(g, 1.75, { manner: 'lanna', base: 0.24, skin: 'gold', o: { glow: 0.8 } }));
      if (g.fine) g.both((g) => g.at(2.1, 0.75, 0.1, 0, 1, (g) => buddha(g, 1.05, { manner: 'lanna', base: 0.2, skin: 'bronze' }))); // prettier-ignore
      g.at(0, 0.7, 2.1, 0, 1, (g) => (g.ink('door', 0x5a1410, { age: 0.2 }).box(0, -0.35, 0, 2.6, 0.35, 0.5, { under: true }), offerings(g, 2.3))); // prettier-ignore
    });
    g.pop();
  });
  P.lamp(-24.7, 3.2, -70, 0.7, 0xffb458, { spark: false });
  P.lamp(-24.7, 3, -62, 0.35, 0xffb870, { spark: false });
  P.lamp(-24.7, 3.2, -56, 0.45, 0xffc890, { spark: false });
  P.part('Kulai tower', { near: far(P, 150), close: 18 }, (g) => g.at(-24.7, 0, -79.4, 0, 1, (g) => kulai(g)));

  // ---- the library of scriptures: a jewel box of wood on a tall white base with devas all round ----
  P.part('library', { near: far(P, 180), close: 20 }, (g) => g.at(27.4, 0, 32.4, 0, 1, (g) => books(g)));
  P.lamp(27.4, 6.6, 36, 0.4, 0xffc070, { spark: false });

  // ---- before the great hall: the monk who had it built, in the round garden where the street ends ----
  P.part('monument', { near: far(P, 200), close: 22 }, (g) => {
    g.push().move(0.4, 0, 38.6);
    g.ink('granite', 0x6e6660, { age: 0.2 }).courses(square(6), [[0, 0], [0, 0.3], [-0.35, 0.3], [-0.35, 0.6], [-0.7, 0.6], [-0.7, 0.85]]); // prettier-ignore
    g.push().move(0, 0.85, 0).ink('marble', 0xd8d2c4, { glow: 0.9 }).courses(square(1.9), lotus(1.75, 0.24)).pop();
    g.at(0, 2.6, 0, 0, 1, (g) => monk(g, 2.7));
    g.both((g) => g.at(2.2, 0.85, 0.5, 0, 1, (g) => parasol(g, 4.4, 0.55)));
    if (g.fine) g.at(0, 0.85, 1.75, 0, 1, (g) => (g.ink('granite', 0x4a4440).box(0, 0, 0, 1.8, 0.7, 0.5), g.at(0, 0.7, 0, 0, 1, (g) => offerings(g, 1.7)))); // prettier-ignore
    g.pop();
    hedge(g, [...circle(6.6, 28, 0.4, 38.6), circle(6.6, 28, 0.4, 38.6)[0]], 0.55, 0.5, 0x4a6a2c, 0.4);
  });

  // ---- by the street: wall, gate posts, a pavilion for the flower sellers, a long one for resting ----
  // in pieces: together they are as wide as the whole court, and all of it was fine for who stood near one of them
  const wall = (g, line) =>
    precinct(P, g, line, { h: 1.35, t: 0.4, posts: 4.6, coping: 'round', cap: 'bud', ink: { age: 0.25 } });
  P.part('street wall, north', { near: far(P, 150), close: 14 }, (g) => {
    wall(g, [[8.6, 60.6], [38.2, 60.2]]); // prettier-ignore
    wall(g, [[38.2, 60.2], [38.2, 50.5]]); // prettier-ignore
  });
  P.part('street wall, south', { near: far(P, 150), close: 14 }, (g) => wall(g, [[-40, 60.4], [-5.2, 60.6]])); // prettier-ignore
  for (const [side, posts] of [
    [
      'south',
      [
        [-5.2, 1],
        [-8.6, 0.8],
      ],
    ],
    [
      'north',
      [
        [8.6, 1],
        [12, 0.8],
      ],
    ],
  ])
    // prettier-ignore
    P.part('gate posts, ' + side, { near: far(P, 150), close: 14 }, (g) => {
      for (const [x, k] of posts)
        g.at(x, 0, 60.6, 0, k, (g) => {
          g.ink('wash', undefined, { age: 0.2, glow: 0.9 }).courses(indented(1.5, 2, 0.14), waist(4.2, 0.2, { bands: [0.75] }));
          g.at(0, 4.2, 0, 0, 1, (g) => relic(g, { steps: [[1.5, 0.25]], body: [1.2, 0.7], corners: 1, tiers: [2, 0.55, 0.42, 0.45], bell: [0.36, 0.45], spire: 1.9, parasol: 0.2, o: { age: 0.15 } })); // prettier-ignore
        });
      g.at(1.7 + (side === 'south' ? -5.4 : 5.4), 0, 57.6, 0, 1, (g) => (g.ink('wash', undefined, { age: 0.3 }).courses(square(1.6, 2.2), lotus(1, 0.16)), g.at(0, 1, -0.1, 0, 1, (g) => singha(g, 2.4, { o: { age: 0.25, glow: 0.8 } })))); // prettier-ignore
    });
  P.part('name', { near: far(P, 200) }, (g) =>
    g.at(-14, 0, 60.9, 0, 1, (g) => {
      g.ink('wash', 0xf4ecdc, { age: 0.2, glow: 0.8 }).box(0, 0, -0.2, 8.6, 2.3, 0.4);
      P.sign(g.move(0, 0.55, 0.03), ['วัดพระสิงห์วรมหาวิหาร', 'WAT PHRA SINGH'], 7.6, 1.35, { back: 0x6a1a14, ink: 0xf0cc70, night: 0.5 }); // prettier-ignore
    }),
  );
  {
    const plain = { style: 'lanna', floor: 0.35, wall: 2.7, steps: 0, columns: { r: 0.13, mat: 'teak', lotus: false }, floorMat: ['tiles', 0xb0a08a, { age: 0.3 }] }; // prettier-ignore
    const R = { laps: 1, front: 0, back: 0, chofa: null, board: 'teak', comb: 0, field: CLAY, gable: 'teak' };
    P.part('pavilion for resting', { near: far(P, 120), close: 5 }, (g) => g.at(18.3, 0, 33.7, 0, 1, (g) => (sala(g, { ...plain, w: 3.6, l: 13.2, bays: 5, roof: R }), g.move(0, 0.35, 0), [-4.6, -1.6, 1.6, 4.6].forEach((z) => g.at(1.1, 0, z, -90, 1, (g) => bench(g, 2, 'teak')))))); // prettier-ignore
    P.part('pavilion of the flowers', { near: far(P, 120), close: 5 }, (g) => g.at(9.9, 0, 54.6, 0, 1, (g) => (sala(g, { ...plain, w: 5, l: 8, bays: 3, roof: R }), g.move(0, 0.35, 0), [-2.4, 0.6].forEach((z, i) => g.at(-0.9, 0, z, -90, 1, (g) => stall(g, 1.9, { goods: 'flowers', cover: null, seed: i })))))); // prettier-ignore
    P.part('pavilion behind', { near: far(P, 120), close: 5 }, (g) => g.at(-32.9, 0, -59.4, 0, 1, (g) => sala(g, { ...plain, w: 3.4, l: 6.4, bays: 2, roof: R }))); // prettier-ignore
  }
  P.part('hall of the reclining image', { near: far(P, 120), close: 8 }, (g) => {
    // the little hall of the reclining image, behind the chedi
    g.at(-1.7, 0, -99.6, 0, 1, (g) => {
      hall(g, { style: 'lanna', w: 7, l: 5.6, floor: 0.5, wall: 2.6, bays: 2, porch: [0, 0], aisles: 0, front: 0, open: 'half', steps: 2.4, altar: false, walls: WHITE, roof: { laps: 2, front: 0, back: 0, field: CLAY, board: 'gold', chofaHeight: 1.1 } }); // prettier-ignore
      g.at(0, 0.5, -1.2, 0, 1, (g) => (g.ink('gold', undefined, { age: 0.25 }).box(0, 0, 0, 5.6, 0.6, 1.5), g.at(0, 0.6, 0, 0, 1, (g) => buddha(g, 5, { pose: 'reclining', skin: 'gold' })))); // prettier-ignore
    });
  });
  P.lamp(-1.7, 2.6, -98, 0.35, 0xffc070, { spark: false });

  // ---- colour in the air: rows of paper lanterns beside the hall, tall banners along its front ----
  const strings = lanternStrings(P, 'lanterns', [0, 1, 2, 3, 4, 5].map((i) => [[-12, 4.6, 12 - i * 2.2], [-24, 4.6, 12 - i * 2.2]]).concat([0, 1, 2, 3, 4, 5].map((i) => [[12, 4.6, 12 - i * 2.2], [19.5, 4.6, 12 - i * 2.2]]))); // prettier-ignore
  P.part('lantern frames', { near: far(P, 90), solid: false }, (g) => {
    strings(g);
    g.ink('bamboo', undefined, { age: 0.4 });
    for (const x of [-12, -24, 12, 19.5]) {
      for (const z of [12.6, 6.5, 0.4])
        g.tube(
          [
            [x, 0, z, 0.05],
            [x, 4.75, z, 0.04],
          ],
          6,
        );
      g.tube(
        [
          [x, 4.68, 12.8, 0.04],
          [x, 4.68, 0.2, 0.04],
        ],
        6,
      );
    }
  });
  P.copies('banners', { near: 80, far: 500 }, (g) => tung(g, 7.2, 0.46, COPY), [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => [s * (4.9 + i * 2.2), 0, 27.4, s * 14, 1 - 0.05 * i, [0xe8b84a, 0xf0ece0, 0xd8543a, 0xe8b84a][i]]))); // prettier-ignore

  trees(P);
  life(P);
}

// ---- the ground: light slabs before and round the halls, lawns under the trees, brick round the chedi ----
function ground(P) {
  relaid(P, 'slabs laid anew', [-14, 15, 21, 60], 40, {
    colour: 0xc2b8a6,
    y: 0.072,
    keep: (x, z) => Math.hypot(x - 0.4, z - 38.6) > 8,
  });
  relaid(P, 'slabs laid anew behind', [-33, -55, 24, -32], 34, { colour: 0xb9ab98, y: 0.072, seed: 5 });
  trodden(P, 'ways in the forecourt', [[[-34.2, 40], [-25, 44], [-14.9, 50.5]], [[21.8, 45], [27, 50], [33, 57]]], { y: 0.128 }); // prettier-ignore
  trodden(P, 'ways in the grass', [[[31, 13.4], [31.6, 1.7]], [[31.4, -1.7], [32, -10], [30, -34], [31.6, -60]]], { y: 0.038 }); // prettier-ignore
  P.part('court', { solid: false, near: far(P, 200) }, (g) => {
    P.paving(g, rect(-37, -106, 38.5, 61), { mat: 'lawn', ink: { p: 0.2 }, lift: 0.03 });
    P.paving(g, rect(-37, 14, 38.5, 60.2), { mat: 'slabs', colour: 0xc2b8a6, ink: { age: 0.35 }, lift: 0.06 });
    P.paving(g, rect(-26.5, -31, 20.4, 14), { mat: 'slabs', colour: 0xc2b8a6, ink: { age: 0.35 }, lift: 0.06 });
    P.paving(g, rect(-37, -96, -34, 14), { mat: 'concrete', colour: 0xa8a294, ink: { age: 0.3 }, lift: 0.06 });
    P.paving(g, rect(-34, -56, 24.5, -31), { mat: 'slabs', colour: 0xb9ab98, ink: { age: 0.4 }, lift: 0.06 });
    P.paving(g, rect(-19, -86, 16, -56), { mat: 'tiles', colour: 0xb8674a, ink: { age: 0.35 }, lift: 0.06 });
    // the way round behind, the garden circle with its kerb, the lawn in the forecourt
    P.path(g, [[23, -49], [23, -92], [-5, -94], [-34, -94]], 2.2, { mat: 'bricks', lift: 0.08, edge: 0.1 }); // prettier-ignore
    P.path(g, [[-19, -86], [-9, -93], [-1.7, -95]], 2.2, { mat: 'bricks', lift: 0.085, smooth: 3 }); // prettier-ignore
    P.path(g, [[20.4, 0], [38, 0]], 2, { mat: 'bricks', lift: 0.075, edge: 0.1 }); // prettier-ignore
    P.paving(g, circle(7.2, 32, 0.4, 38.6), { mat: 'lawn', ink: { p: 0.1 }, lift: 0.14, kerb: 0.12 });
    P.paving(g, rect(21.4, 44, 33.4, 57.5), { mat: 'lawn', ink: { p: 0.1 }, lift: 0.12, kerb: 0.12 });
    P.paving(g, rect(-34.6, 32, -14.5, 57.5), { mat: 'lawn', ink: { p: 0.1 }, lift: 0.12, kerb: 0.12 });
    P.paving(g, rect(-36.4, -27, -27.6, 14), { mat: 'gravel', colour: 0xb0a48e, lift: 0.07 });
  });
}

// ---- pieces ----
// the gilded shrine in the ubosot: niches to north and south under a spire of roofs
function shrine(g, h) {
  const gilt = (m = 'kanok') => g.ink(m, undefined, { age: 0.2, glow: 0.7 });
  gilt('gold').courses(square(3.6), lotus(h * 0.13, 0.26));
  g.push().move(0, h * 0.13, 0);
  gilt('gold')
    .courses(indented(2.7, 2, 0.14), waist(h * 0.16, 0.16, { bands: [] }))
    .move(0, h * 0.16, 0);
  gilt();
  for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) g.box(x * 0.95, 0, z * 0.95, 0.36, h * 0.3, 0.36); // prettier-ignore
  if (g.fine) for (const a of [0, 180]) g.at(0, 0, 0, a, 1, (g) => (g.at(0, 0, 0.35, 0, 1, (g) => buddha(g, 1.5, { manner: 'lanna', base: 0.16, skin: 'gold' })), g.at(0, h * 0.3, 1.05, 0, 1, (g) => eyebrow(g, 1.55, 0.6, { mat: 'kanok', colour: 0xffffff })))); // prettier-ignore
  g.move(0, h * 0.3, 0);
  let w = 2.6,
    y = 0;
  for (let i = 0; i < 4; i++) {
    const t = h * (0.075 - i * 0.012);
    gilt('gold').push().move(0, y, 0).courses(indented(w, 2, 0.12), [[0, 0], [0.12, t * 0.2], [0.12, t * 0.35], [0, t * 0.45], [-0.1, t]]).pop(); // prettier-ignore
    y += t;
    w *= 0.74;
  }
  gilt('gold').round(
    [
      [0.42, y],
      [0.5, y + 0.12],
      [0.3, y + 0.4],
      [0.12, y + 0.7],
      [0, h * 0.41],
    ],
    12,
  );
  return g.pop();
}
// Kulai: the relic tower behind the painted hall, joined to it by a short dark passage; five roofs one above another
function kulai(g) {
  const ink = inkOf('wash', { age: 0.55, glow: 0.8 }), lime = (o) => g.ink('wash', 0xe9dfcb, { age: 0.6, glow: 0.8, ...o }); // prettier-ignore
  lime().box(0, 0, 3.9, 2.2, 2.6, 3.4, { top: [0.8, 1] });
  lime();
  g.courses(square(5.2), [[0, 0], [0, 0.4], [-0.15, 0.45]]).push().move(0, 0.45, 0).courses(indented(4, 2, 0.13), waist(1.2, 0.24, { bands: [0.5] })).pop(); // prettier-ignore
  g.push().move(0, 1.65, 0).courses(indented(3.7, 2, 0.13), [[0.1, 0], [0.1, 0.15], [0, 0.25], [0, 2.2], [0.1, 2.3], [0.1, 2.4], [0.28, 2.6], [0.28, 2.75]]).pop(); // prettier-ignore
  if (g.fine) for (const a of [90, 180, 270]) g.at(0, 1.75, 0, a, 1, (g) => g.at(0, 0, 1.85, 0, 1, (g) => niche(g, 1.5, 2.3, 0.22, { skin: ink, inside: (g) => deva(g, 1.25) }))); // prettier-ignore
  let y = 4.4, w = 3.3; // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const t = 1.02 - i * 0.12;
    lime().push().move(0, y, 0).courses(indented(w, 2, 0.13), [[0.02, 0], [0, 0.05], [0, t * 0.5], [0.1, t * 0.6], [0.1, t * 0.7], [0.2, t * 0.78], [0.2, t * 0.88], [-w * 0.09, t]]).pop(); // prettier-ignore
    if (g.shows(0.25))
      for (let k = 0; k < 4; k++)
        g.at(0, y, 0, k * 90, 1, (g) => {
          // prettier-ignore
          lime().at(0, 0, w / 2 + 0.02, 0, 1, (g) => g.plate([[-w * 0.17, 0], [w * 0.17, 0], [w * 0.15, t * 0.4], [0, t * 0.78], [-w * 0.15, t * 0.4]], 0, 0.1)); // prettier-ignore
          lime().at(w * 0.44, t * 0.9, w * 0.44, 0, 1, (g) => g.round([[0.13, 0], [0.16, 0.08], [0.1, 0.2], [0.03, 0.42], [0, 0.6]], 6)); // prettier-ignore
        });
    y += t;
    w *= 0.79;
  }
  g.at(0, y, 0, 0, 1, (g) => relic(g, { steps: [], body: [1.05, 0.55], corners: 1, tiers: [2, 0.46, 0.36, 0.42], bell: [0.32, 0.42], spire: 1.9, parasol: 0.22, skin: 'wash', o: { age: 0.55 } })); // prettier-ignore
  return g;
}
// The library: 9 by 12.6 m at its foot, a white base 4.4 m high with devas between pilasters, a hall of gilded wood on it
function books(g) {
  const W = 8.8, L = 12.6, H = 4.4, white = (o, to = g) => to.ink('wash', 0xf1ebdd, { age: 0.45, glow: 0.9, ...o }), lime = (o) => white(o), hw = W / 2 - 0.55, hl = L / 2 - 0.55; // prettier-ignore
  lime().courses(square(W - 1.1, L - 1.1), [[0.55, 0], [0.55, 0.32], [0.42, 0.36], [0.4, 0.5], [0.22, 0.72], [0.08, 0.84], [0.08, 0.92], [0, 0.94], [0, H - 0.85], [0.08, H - 0.84], [0.08, H - 0.74], [0.24, H - 0.6], [0.42, H - 0.38], [0.44, H - 0.24], [0.5, H - 0.22], [0.5, H]]); // prettier-ignore
  const face = (g, l, d, n, a, skip) => g.at(0, 0, 0, a, 1, (g) => {
    const lime = (o) => white(o, g);
    for (let i = 0; i <= n; i++) if (g.fine) lime().box((i / n - 0.5) * (l - 0.5), 0.94, d + 0.02, 0.36, H - 1.8, 0.16); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * (l - 0.5);
      if (skip?.(i)) continue;
      if (i % 2 === (n % 2 ? 1 : 0) && n > 2) {
        // a small window with a gilded frame between two devas
        if (g.fine) (g.ink('room').box(x, 1.55, d, 0.62, 1.0, 0.03), lime().both(() => 0), g.at(x, 1.55, d, 0, 1, (g) => (lime().both((g) => g.box(0.38, -0.1, 0.05, 0.14, 1.2, 0.12)), g.box(0, 1.0, 0.05, 0.95, 0.12, 0.14, { under: true }).box(0, -0.16, 0.06, 0.95, 0.12, 0.16, { under: true }), g.plate([[-0.45, 1.12], [0.45, 1.12], [0.24, 1.32], [0, 1.66], [-0.24, 1.32]], 0.04, 0.08)))); // prettier-ignore
      } else if (g.fine) for (const s of n > 2 ? [0] : [-0.42, 0.42]) g.at(x + s, 1.02, d + 0.03, 0, 1, (g) => deva(g, 1.95)); // prettier-ignore
    }
  }); // prettier-ignore
  // each side fine for itself: only one or two are ever before the eye
  for (const a of [[L, hw, 7, 90], [L, hw, 7, -90], [W, hl, 3, 180], [W, hl, 3, 0, (i) => i === 1]]) g.nook((g) => face(g, ...a), 20); // prettier-ignore
  // the stair, very steep, its walls the mouths of makaras with a lion coming out of each
  const n = 18, t = 0.22; // prettier-ignore
  g.push().move(0, 0, hl);
  g.ink('granite', 0xa09484, { age: 0.4 });
  for (let i = 0; i < n; i++) g.box(0, 0, ((n - i) * t) / 2, 1.7, (H * (i + 1)) / n, (n - i) * t, { no: 'z' });
  g.both((g) => {
    lime().push().move(1.08, 0, 0).turn(-90).plate([[-0.1, 0], [n * t + 0.5, 0], [n * t + 0.5, 0.5], [n * t + 0.05, 0.62], [0.2, H + 0.42], [-0.1, H + 0.42]], 0, 0.42).pop(); // prettier-ignore
    if (g.fine) lime().at(1.08, 0, 0, 0, 1, (g) => (g.tube([[0, H + 0.55, 0.1, 0.13], [0, H * 0.55 + 0.6, n * t * 0.5, 0.17], [0, 0.9, n * t * 0.98, 0.24], [0, 1.0, n * t + 0.35, 0.28], [0, 1.45, n * t + 0.5, 0.16], [0, 1.7, n * t + 0.8, 0]], 8, { smooth: 2 }), g.at(0, 0.3, n * t + 0.35, 0, 1, (g) => singha(g, 1.15, { trim: 'wash', o: { age: 0.4 } })))); // prettier-ignore
  });
  g.pop();
  // above: gilded wood, a veranda with a turned rail, two roofs over each other
  g.push().move(0, H, 0);
  hall(g, { style: 'lanna', w: 6.7, l: 10.4, floor: 0.35, wall: 2.55, bays: 5, porch: [1, 0], aisles: 0, front: 1, steps: 0, altar: false, base: 'stencil', walls: ['stencil', 0x64150e, { age: 0.2, glow: 0.95 }], inner: ['lacquer', 0x5a1410, {}], windows: { w: 0.7, h: 1.2, y: 0.75 }, doors: { w: 1, h: 1.85 }, columns: { r: 0.14, mat: 'stencil', colour: 0x5a120c }, frame: { crown: 'flame', skin: 'gold' }, floorMat: ['teak', 0x6a3a20, {}], roof: { h: 3.9, laps: 2, front: 1, back: 1, field: 0x7a4634, board: 'mosaic', boardColour: 0x2a6a4a, gable: 'gable', ground: 0x5a1812, head: 2.45, age: 0.5, chofaHeight: 1.35, bands: 2, runs: [1.7, 1.1] } }); // prettier-ignore
  if (g.fine) {
    // a band of blue and green mirror under the windows, gilded panels between them
    for (const s of [90, -90]) g.at(0, 0.35, 0, s, 1, (g) => { g.ink('mosaic', 0x1c5a7a, { glow: 0.9 }).quad([-3.1, 0.1, 3.08], [5.1, 0.1, 3.08], [5.1, 0.6, 3.08], [-3.1, 0.6, 3.08]); }); // prettier-ignore
    g.at(0, 0.35, 0, 180, 1, (g) => (g.ink('mosaic', 0x1c5a7a, { glow: 0.9 }).quad([-3, 0.1, 5.0], [3, 0.1, 5.0], [3, 0.6, 5.0], [-3, 0.6, 5.0]), g.ink('kanok', undefined, { glow: 0.9 }).quad([-2.4, 0.75, 5.0], [2.4, 0.75, 5.0], [2.4, 2.2, 5.0], [-2.4, 2.2, 5.0]))); // prettier-ignore
  }
  g.pop();
  return g;
}

// ---- trees with their proverbs, the shade of the forecourt ----
const SAY = [['สติมา ปัญญาเกิด', 'WITH MINDFULNESS COMES WISDOM'], ['ไม่มีสุขใดเสมอด้วยความสงบ', 'NO HAPPINESS IS HIGHER THAN PEACE'], ['ชนะตนนั่นแลดี', 'BEST IS TO WIN OVER ONESELF'], ['สิ่งทั้งหลายไม่เที่ยง', 'NOTHING LASTS'], ['พูดน้อย ฟังมาก', 'SPEAK LITTLE, LISTEN MUCH'], ['ความพอดี คือความสุข', 'ENOUGH IS A FEAST']]; // prettier-ignore
const GROVE = [['tamarind', 29, -54, 13], ['mango', 33, -63, 11], ['angsana', 28.5, -72, 15], ['tamarind', 34, -81, 13], ['mango', 28, -88, 10], ['rain', 18, -90, 15]]; // prettier-ignore
function trees(P) {
  for (const [k, x, z, h] of GROVE) P.tree(k, x, z, h, { wide: 5 });
  const TREES = [['rain', 30, 6, 16, 6], ['angsana', 29, -9, 14, 5], ['angsana', 30, -24, 13], ['mango', 32, -38, 10], ['frangipani', 24, 47, 5], ['frangipani', 31, 55, 5.4], ['shower', 28, 51, 7.5], ['angsana', -30, 52, 12, 5], ['mango', -20, 53, 9], ['shower', -31, 37, 9], ['frangipani', -18, 36, 5], ['tamarind', -32, 8, 12], ['tamarind', -32, -4, 13], ['mango', -32, -17, 11], ['frangipani', -15, -52, 5], ['frangipani', -14.6, -66, 5], ['frangipani', -14.8, -80, 4.8], ['mango', -29, -92, 10], ['tamarind', -12, -103, 12], ['bamboo', 10, -103, 9], ['angsana', 30, -100, 14]]; // prettier-ignore
  for (const [k, x, z, h, wide = 4] of TREES) P.tree(k, x, z, h, { wide });
  leaves(P, [...GROVE, ...TREES], (x, z) => (z > 32 && z < 57.5 && ((x > 21.4 && x < 33.4 && z > 44) || (x > -34.6 && x < -14.5)) ? 0.125 : z > 14 || Math.abs(x) < 20 ? 0.065 : 0.035)); // prettier-ignore
  P.part('proverbs', { near: far(P, 70), solid: false }, (g) =>
    GROVE.forEach(([, x, z, h], i) =>
      g.at(x, 1.55, z, [-100, -80, -95, -110, -60, 20][i], 1, (g) =>
        P.sign(g.move(0, 0, h * 0.034 + 0.06), SAY[i], 0.95, 0.52, { back: 0xf2ead2, ink: 0x4a2a18 }),
      ),
    ),
  );
}

// ---- lamps, people, sounds, what there is to know ----
function life(P) {
  const posts = [[-12, 30], [12.4, 30], [-12, 50], [23, 24], [-28, 26], [20, -16], [-25.5, -16], [24.5, -34], [24.5, -58], [24.5, -78], [-16.5, -58], [15, -88], [-33.4, -44]]; // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, 3.4, z, 0.55, 0xffcf96);
  P.copies('lamp posts', { near: 60, far: 500 }, (g) => lampPost(g, 3.4, { style: 'lantern', colour: 0x3a2a18 }), posts.map(([x, z]) => [x, 0, z])); // prettier-ignore
  P.part('small things', { near: far(P, 80) }, (g) => {
    for (const [x, z, a] of [[25, 3, -90], [25.4, -6, -90], [27, -60, -60], [30, -76, -80], [-29, 4, 90], [-29.4, -11, 90], [22, 50, -90]]) g.at(x, 0.05, z, a, 1, (g) => bench(g, 1.7)); // prettier-ignore
    for (const s of [-1, 1]) for (const [x, z] of [[4.6, 25.4], [7.2, 24.8]]) g.at(s * x, 0, z, 0, 1, (g) => pot(g, 0.8, 0x4c7a36)); // prettier-ignore
    for (const s of [-1, 1]) g.at(-24.7 + s * 4.6, 0, -54.2, 0, 1, (g) => pot(g, 0.7, 0x4c7a36));
  });
  P.crowd(3, 29, 7, 4);
  P.crowd(0.5, 47.5, 4, 2.4, { turn: 180 });
  P.crowd(-24.5, -51.6, 5, 2.6);
  P.crowd(14.6, -58, 3, 1.6, { turn: -90 });
  P.crowd(24, 40.6, 3, 1.8, { turn: 90 });
  P.crowd(3.4, 54, 3, 2);
  P.crowd(0, -7.6, 11, 2.6, { y: 1.5, turn: 180, hall: true });
  P.walk([[1.7, 60], [1.7, 48], [-9.5, 42], [-9.8, 30], [-11.5, 16], [-12.5, -27], [-21, -31], [-21, -50], [-15, -56], [-16, -83], [14.6, -84], [15, -48], [19.5, -30], [12.5, -26], [11.5, 16], [9.8, 30], [9.6, 42], [1.7, 48]], { width: 2.6, perMetre: 0.05 }); // prettier-ignore
  P.seat([[25.25, 0.51, 3, -90], [27.1, 0.51, -60, -60], [-29.2, 0.51, 4.3, 90], [17.3, 0.86, 29.1, -90], [17.3, 0.86, 32.1, -90]]); // prettier-ignore
  P.sound('chant', 0, 3, -10, { r: 38 });
  P.sound('birds', 30, 10, -70, { r: 60 });
  P.sound('birds', 30, 10, 6, { r: 50 });
  P.point({ id: 'great-hall', name: 'The great hall', local: 'วิหารหลวง', x: 0, z: 20, r: 6, kind: 'shrine', about: { en: 'Built anew in 1925 on the ground of an older hall. The large image of gilded bronze inside was cast in 1477.', th: 'สร้างใหม่เมื่อ พ.ศ. 2468 บนที่ตั้งของวิหารหลังเก่า พระประธานสำริดปิดทององค์ใหญ่หล่อขึ้นใน พ.ศ. 2020' } }); // prettier-ignore
  P.point({ id: 'lai-kham', name: 'Viharn Lai Kham', local: 'วิหารลายคำ', x: -24.7, z: -57, r: 5, kind: 'shrine', about: { en: 'The hall of golden patterns. The Phra Singh sits before a wall of gold on red; the paintings on the side walls tell two old northern tales and show how people dressed and lived in the nineteenth century.', th: 'วิหารลายทองที่ประดิษฐานพระสิงห์ ด้านหลังเป็นผนังลายทองบนพื้นแดง จิตรกรรมบนผนังข้างเล่านิทานล้านนาสองเรื่อง และแสดงการแต่งกายกับชีวิตผู้คนในคริสต์ศตวรรษที่ 19' } }); // prettier-ignore
  P.point({ id: 'chedi', name: 'The great chedi', local: 'พระธาตุหลวง', x: 13.6, z: -58.5, r: 4, kind: 'shrine', about: { en: 'Begun in 1345 and made larger more than once since. An elephant walks out of each of its four sides.', th: 'เริ่มสร้างใน พ.ศ. 1888 และขยายให้ใหญ่ขึ้นอีกหลายครั้ง มีช้างโผล่ออกมาจากฐานทั้งสี่ด้าน' } }); // prettier-ignore
  P.point({ id: 'library', name: 'The library', local: 'หอไตร', x: 27.4, z: 43, r: 4, kind: 'view', about: { en: 'Palm leaf scriptures were kept up here, out of reach of floods and ants. Devas of stucco stand all round the base.', th: 'คัมภีร์ใบลานเก็บไว้ชั้นบนให้พ้นน้ำและปลวก รอบฐานมีเทวดาปูนปั้นยืนเรียงราย' } }); // prettier-ignore
  P.point({ id: 'proverbs', name: 'The talking trees', local: 'ต้นไม้พูดได้', x: 26.5, z: -66, r: 6, kind: 'view', about: { en: 'Boards on the trunks give a line of advice each, in Thai and English.', th: 'ป้ายบนลำต้นมีคำสอนต้นละข้อ ทั้งภาษาไทยและภาษาอังกฤษ' } }); // prettier-ignore
  P.point({ id: 'monk', name: 'Khruba Siwichai', local: 'ครูบาเจ้าศรีวิชัย', x: 0.4, z: 44, r: 4, kind: 'shrine', about: { en: 'The monk who rebuilt this and many other temples of the north in the 1920s and led the building of the road up Doi Suthep.', th: 'พระผู้บูรณะวัดนี้และวัดอื่นอีกมากในภาคเหนือช่วงทศวรรษ 2460 และเป็นผู้นำสร้างถนนขึ้นดอยสุเทพ' } }); // prettier-ignore
}
