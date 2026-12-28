// Wat Rong Suea Ten, Chiang Rai. The plan comes from the open map: hall 15 x 33 m over the eaves, stair in front, the square of the chedi behind, the
// ring road and the roundabout. From Wikipedia (English and Thai): the colours, the white image 6.5 m high and 5 m wide, the standing image behind
// the hall that is about as high as the hall, the two nagas in front, the chedi of 20 m. Guessed: heights of the walls and the roof, how the chedi
// looks, the small pavilions and the fountain. Murals and sculptures are not copied: plain patterns of the kit stand in for them.
import { hall, offerings, sala } from '../kit/halls.js';
import { roof } from '../kit/roof.js';
import { lanna, niche } from '../kit/chedi.js';
import { buddha } from '../kit/figures.js';
import { bench, pot, precinct } from '../kit/parts.js';
import { shed, stall } from '../kit/houses.js';
import { indented, lotus, polygon, square, step } from '../kit/outline.js';
import { guardian } from './guardian.js';
import { serpent } from './serpent.js';
export { place } from './place.js';
const { cos, PI, round } = Math;
const F = 2; // height of the floor of the hall
const BLUE = 0x1740b8,
  DEEP = 0x0e2a86,
  SKY = 0x3f78d8;
const NEW = { age: 0.08, glow: 1 };
const blue = (g, o) => g.ink('wash', BLUE, { ...NEW, ...o }),
  enamel = (g, o) => g.ink('enamel', 0x1238a8, { ...NEW, ...o }), // deep blue with lines of gold
  calm = (g, o) => g.ink('wash', DEEP, { ...NEW, ...o }), // plain deep blue for all that carries: there the eye rests
  gilt = (g, o) => g.ink('gold', undefined, { ...NEW, ...o }),
  scroll = (g, o) => g.ink('kanok', undefined, { ...NEW, ...o }),
  white = (g, o) => g.ink('stucco', 0xf4f4f0, { ...NEW, ...o });
const violet = (g) => g.ink('glaze', 0x6a2fb0, { ...NEW, age: 0.05 });
const TILES = { style: 'central', mat: 'tile', field: 0x1c4cc0, border: 'yellow', bw: 0.42, board: 'gold', gable: 'gable', ground: 0x10309a, frame: 'gold', soffit: 'paint', soffitColour: 0x1c44a8, eave: 'gold', cap: 'gold', chofa: 'naga', chofaMat: 'gold', comb: 1.25, age: 0.08 }; // prettier-ignore

// ---- the hall ----
function* vihara(g) {
  const R = hall(g, {
    style: 'central', w: 13, l: 30.6, floor: F, wall: 6.4, bays: 8, porch: [1, 1], aisles: 2, front: 1, back: 1, steps: 0, thick: 0.45,
    walls: ['stencil', 0x15369c, { age: 0.05, glow: 0.42 }], inner: ['mural', 0x2a50b8, { age: 0.05, glow: 0.4 }], base: ['wash', DEEP], floorMat: ['marble', 0xdfe4ee, { age: 0.05 }],
    columns: { r: 0.3, mat: 'enamel', kind: 'round', colour: 0x1238a8, o: NEW }, frame: { skin: 'gold', age: 0.08, door: 'lacquer', doorColour: 0x10308c, leaves: null },
    windows: { w: 1.3, h: 3, y: 1.2 }, doors: { w: 2.8, h: 4.6 }, beam: ['lacquer', 0x12389c], ceiling: false,
    roof: { ...TILES, laps: 3, front: 3, back: 2, h: 8.4, y: 7.9, over: 1, drop: 0.07, thin: 0.06, boardHeight: 0.34, chofaHeight: 2.6 },
    altar: () => {}, // a part of its own, see below
  }); // prettier-ignore
  yield;
  // pilasters with golden capitals between the windows, a band of gold under the eaves
  const { x, z0, z1 } = R.walls, n = round((z1 - z0) / (30.6 / 8)); // prettier-ignore
  if (g.fine)
    g.both((g) => {
      for (let i = 0; i <= n; i++) {
        const z = z0 + 0.25 + ((z1 - z0 - 0.5) * i) / n;
        enamel(g).box(x + 0.1, F + 0.45, z, 0.24, 4.9, 0.62);
        gilt(g)
          .box(x + 0.13, F + 0.45, z, 0.3, 0.3, 0.8)
          .box(x + 0.13, F + 5.1, z, 0.34, 0.34, 0.84, { under: true });
      }
      gilt(g).box(x + 0.06, F + 5.45, (z0 + z1) / 2, 0.16, 0.14, z1 - z0, { under: true });
      for (const [y, h] of [[0.3, 0.07], [F - 0.42, 0.1]]) g.box(6.74, y, 0, 0.12, h, 31, { under: true }); // prettier-ignore
    });
  // the wall round the doors, front and back: golden scrolls that rise to the gable
  for (const [z, a] of [
    [z1, 0],
    [z0, 180],
  ])
    g.at(0, F, z, a, 1, (g) => {
      scroll(g);
      if (g.fine) g.both((g) => g.plate([[1.75, 0.5], [2.4, 0.5], [2.6, 2.2], [2.2, 3.6], [2.5, 4.6], [1.9, 5.5], [0.9, 6.1], [0, 7.4], [0, 6.2], [1, 5.3], [1.7, 4.7]], 0.12, 0.12)); // prettier-ignore
    });
  return R;
}
// the great image, on the floor before the back wall: a part of its own, so that it is drawn in full only for those who stand before it
const ALTAR = -30.6 / 2 + 30.6 / 8 + 0.3 + 0.45 + 13 * 0.17; // as kit/halls.js reckons it
function throne(g) {
  // the great white image on a throne of blue and gold
  g.move(0, 0, 0.6);
  calm(g).courses(square(6.4, 4.2), lotus(0.75, 0.2));
  gilt(g).push().move(0, 0.75, 0).courses(square(5.7, 3.7), lotus(0.6, 0.16)).pop();
  g.at(0, 1.35, 0, 0, 1, (g) => buddha(g, 6.1, { skin: 'white', manner: 'lanna', pose: 'earth', o: { glow: 1.1, age: 0.02 } }));
  if (!g.fine) return;
  g.both((g) => {
    calm(g).push().move(2.75, 0, 2.7).courses(square(1, 1), lotus(1.1, 0.1)).move(0, 1.1, 0);
    buddha(g, 1.5, { skin: 'gold', manner: 'lanna', pose: 'earth', base: 0.12, eyes: false });
    g.pop();
  });
  g.ink('lacquer', DEEP)
    .box(0, 0.35, 3.6, 3.4, 0.42, 0.7, { under: true })
    .both((g) => g.box(1.5, 0, 3.6, 0.14, 0.35, 0.5));
  offerings(g.push().move(0, 0.77, 3.6), 3.2);
  g.pop();
  // bowls of water on either side, a candle in a lotus floating in each: one leaves a coin and makes a wish
  g.both((g) => g.at(3, 0, 5.2, 0, 1, bowls));
  g.ink('cloth', 0x24469c, { age: 0.1 }).box(0, 0, 7.4, 4.2, 0.015, 5.6);
}
// the standing image behind the hall, its back to the gable, on its own flight of steps
function standing(g) {
  g.push().move(0, 0, -17.9).turn(180); // prettier-ignore
  calm(g).courses(square(4.6, 3), lotus(1.5, 0.22));
  gilt(g)
    .push()
    .move(0, 1.5, 0)
    .courses(polygon(1.35, 24), lotus(0.7, 0.14, { band: 0 }))
    .pop();
  // a leaf of blue and gold behind it
  const leaf = (w, h) => [[-w * 0.55, 0], [w * 0.55, 0], [w * 0.8, h * 0.2], [w, h * 0.5], [w * 0.86, h * 0.72], [w * 0.4, h * 0.88], [0, h], [-w * 0.4, h * 0.88], [-w * 0.86, h * 0.72], [-w, h * 0.5], [-w * 0.8, h * 0.2]]; // prettier-ignore
  gilt(g).at(0, 1.5, -1, 0, 1, (g) => g.plate(leaf(2.5, 12.2), 0, 0.24));
  enamel(g).at(0, 1.8, -0.86, 0, 1, (g) => g.plate(leaf(2.15, 11.3), 0, 0.16));
  g.at(0, 2.2, 0, 0, 1, (g) => buddha(g, 9.4, { skin: 'white', manner: 'lanna', pose: 'standing', o: { glow: 1.1, age: 0.04 } })); // prettier-ignore
  g.pop();
}

// ---- the chedi of five spires ----
const skin = (g, where) =>
  where === 'base' || where === 'niche' ? white(g) : where === 'body' ? enamel(g) : where === 'petal' ? g.ink('petal', undefined, NEW) : where === 'neck' ? blue(g) : gilt(g); // prettier-ignore
function* chedi(g) {
  white(g).courses(square(11.6, 9.8), lotus(1.1, 0.25));
  calm(g).push().move(0, 1.1, 0).courses(square(10.4, 8.6), step(0.8, 0.12)).pop();
  g.push().move(0, 1.9, 0);
  lanna(g, 18.1, { skin, foot: 0.44, base: 0.34, plinth: skin });
  g.ring(4, (g) => (g.move(0, 0.9, 2.5), niche(g, 2.5, 5.2, 0.9, { skin: (g) => scroll(g), back: DEEP })));
  g.pop();
}
// parts of their own, for they are small: the spires at its corners, and the white image that looks out on each side
function spires(g) {
  g.move(0.2, 1.9, -43.1);
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.at(x * 4.2, 0, z * 3.3, 0, 1, (g) => lanna(g, 6, { skin, foot: 0.3, plinth: skin })); // prettier-ignore
}
const looksOut = (i) => (g) => {
  g.move(0.2, 1.9, -43.1)
    .turn(i * 90)
    .move(0, 1.316, 2.978); // where niche() has its floor
  buddha(g, 1.9, { skin: 'white', pose: i % 2 ? 'meditation' : 'earth', base: 0.16, eyes: false });
};
// ---- small things ----
/** three gilt bowls of water in a row on a low blue table */
function bowls(g) {
  g.ink('lacquer', DEEP).box(0, 0.4, 0, 0.62, 0.08, 1.9, { under: true }).box(0, 0, -0.8, 0.5, 0.4, 0.1).box(0, 0, 0.8, 0.5, 0.4, 0.1); // prettier-ignore
  for (const z of [-0.62, 0, 0.62])
    g.at(0, 0.48, z, 0, 1, (g) => {
      gilt(g).round([[0.1, 0], [0.09, 0.03], [0.22, 0.12], [0.27, 0.2], [0.25, 0.2], [0.2, 0.14]], g.sides(16, 8)); // prettier-ignore
      g.ink('water', 0x1c4a7a).round([[0.24, 0.17], [0, 0.17]], 12); // prettier-ignore
      g.ink('petal', [0xf4b8d0, 0xf8f4f0][z ? 1 : 0], { ...NEW, p: 1 }).round([[0.03, 0.165], [0.085, 0.2], [0.1, 0.25], [0.06, 0.215], [0, 0.2]], 8); // prettier-ignore
      g.ink('lamp', 0xffc070, { p: 1 }).ball(0, 0.265, 0, 0.017, 0.035, 0.017, 6);
    });
}
/** a lamp of this temple: a blue post with rings of gold that carries a lotus bud of light */
function budLamp(g) {
  enamel(g).round([[0.2, 0], [0.2, 0.16], [0.11, 0.26], [0.07, 0.6], [0.055, 2.7]], g.sides(12, 6)); // prettier-ignore
  gilt(g).round([[0.1, 0.5], [0.13, 0.55], [0.08, 0.6]], 10).round([[0.055, 2.55], [0.12, 2.66], [0.24, 2.86], [0.17, 2.82], [0.06, 2.78]], 10); // prettier-ignore
  g.ink('lamp', 0xffe6c4).round([[0.08, 2.78], [0.17, 2.92], [0.18, 3.06], [0.1, 3.28], [0, 3.46]], g.sides(12, 6)); // prettier-ignore
}
function fountain(g) {
  g.ink('marble', 0xe8ecf2, NEW).round([[3.3, 0], [3.3, 0.55], [2.95, 0.55], [2.95, 0.2]], 32); // prettier-ignore
  g.push().solid(false).ink('water', 0x1c4a7a).round([[2.95, 0.4], [0, 0.4]], 28).pop(); // prettier-ignore
  enamel(g).round([[1.2, 0], [1.2, 0.8], [0.7, 1], [0.42, 1.3], [0.4, 2.3], [1.5, 2.9], [1.56, 3], [1.3, 2.96], [0.4, 2.7]], 24); // prettier-ignore
  g.ink('petal', 0xf4f4f8, { ...NEW, p: 1 }).round([[0.2, 2.7], [0.62, 3], [0.7, 3.4], [0.46, 3.9], [0.12, 4.3], [0, 4.5]], 18); // prettier-ignore
  gilt(g).ring(10, (g) => g.at(0, 3, 1.4, 0, 1, (g) => g.tri([-0.3, 0, 0], [0.3, 0, 0], [0, 0.62, 0.16]).tri([0.3, 0, 0], [-0.3, 0, 0], [0, 0.62, 0.16]))); // prettier-ignore
}
export function build(P) {
  P.flood(0xfff0e4, 3, 22, 3);
  P.part('hall', { near: 320, close: 8 }, vihara);
  P.part('great image', { near: 60, close: 4 }, (g) => g.at(0, F, ALTAR, 0, 1, throne));
  P.part('stairs', { near: 200, close: 9 }, (g) => {
    g.push().move(0, 0, 22.4);
    const n = 12, W = 5, rise = F / n, tread = 0.55, wall = 0.55, r = 0.42; // prettier-ignore
    g.ink('marble', 0xdfe4ee, { age: 0.2 });
    if (g.fine)
      for (let i = 0; i < n; i++) g.quad([-W / 2, i * rise, -i * tread], [W / 2, i * rise, -i * tread], [W / 2, (i + 1) * rise, -i * tread], [-W / 2, (i + 1) * rise, -i * tread]).quad([-W / 2, (i + 1) * rise, -i * tread], [W / 2, (i + 1) * rise, -i * tread], [W / 2, (i + 1) * rise, -(i + 1) * tread], [-W / 2, (i + 1) * rise, -(i + 1) * tread]); // prettier-ignore
    else g.quad([-W / 2, 0, 0], [W / 2, 0, 0], [W / 2, F, -n * tread], [-W / 2, F, -n * tread]);
    // the two nagas on their walls
    g.both((g) => {
      g.push().move(W / 2 + r, 0, 0);
      calm(g);
      for (const s of [-1, 1]) {
        const X = s * r * 0.85, L = n * tread, q = [[X, -0.5, 0.6], [X, -0.5, -L], [X, F + wall, -L], [X, wall, 0], [X, wall, 0.6]]; // prettier-ignore
        s > 0 ? g.quad(q[0], q[1], q[2], q[3]).tri(q[0], q[3], q[4]) : g.quad(q[1], q[0], q[3], q[2]).tri(q[3], q[0], q[4]);
      }
      calm(g).box(0, 0, 1.25, 1.5, 0.3, 2.5);
      gilt(g).box(0, 0.3, 1.25, 1.62, 0.07, 2.62, { under: true });
      serpent(g, { rise: F, run: n * tread, h: 5.4, r, wall, skin: (g) => g.ink('scales', 0x0f2fa8, { age: 0.05, glow: 1.1 }), gilt, horn: white, fin: violet }); // prettier-ignore
      g.pop();
    });
    g.pop();
  });
  P.part('standing image', { near: 260, close: 6 }, (g) => {
    standing(g);
    // the steps to the standing image: a shallow flight up to its feet
    g.ink('marble', 0xdfe4ee, { age: 0.15 });
    for (let i = 0; i < 5; i++) g.box(0, 0, -19.4 - (5 - i) * 0.2, 2, 0.17 * (i + 1), (5 - i) * 0.4, { no: 'Z' });
  });
  P.part('spires of the chedi', { near: 70, close: 4 }, spires);
  for (let i = 0; i < 4; i++) P.part(`image of the chedi ${i + 1}`, { near: 45, close: 4 }, looksOut(i));
  P.part('chedi', { near: 300, close: 4 }, function* (g) {
    g.push().move(0.2, 0, -43.1);
    yield* chedi(g);
    g.pop();
  });
  P.part('wall of the chedi', { near: 160 }, (g) => {
    const ring = [[8.2, -34.4], [8.2, -52], [-10.2, -52], [-10.2, -34.4]], o = { h: 1.1, t: 0.4, colour: BLUE, coping: 'flat', posts: 2.9, cap: 'bud', close: true, ink: NEW }; // prettier-ignore
    precinct(P, g, ring, { ...o, gaps: [[7.4, 10.3], [24.6, 27.4], [43.4, 46.3], [59.5, 63.4]] }); // prettier-ignore
  });
  P.part('pavilions', { near: 90, close: 2.5 }, (g) => {
    for (const [x, z] of [
      [-4.6, -23.4],
      [4.6, -23.4],
    ])
      g.at(x, 0, z, 180, 1, (g) => {
        sala(g, { w: 3.6, l: 4.2, floor: 0.5, wall: 2.7, steps: 1.4, columns: { mat: 'enamel', colour: 0x1238a8, r: 0.15, o: NEW }, base: ['wash', DEEP], beam: ['lacquer', 0x12389c], roof: { ...TILES, laps: 2, front: 0, back: 0, boardHeight: 0.18, chofaHeight: 0.9 } }); // prettier-ignore
        g.at(0, 0.5, -0.9, 0, 1, (g) => buddha(g, 1.4, { skin: 'white', pose: 'earth', base: 0.35, eyes: false }));
      });
  });
  P.part('fountain', { near: 160 }, (g) => g.at(-0.3, 0, 49.7, 0, 1, fountain));

  // ---- houses round the temple: a kitchen and hall for the monks, long sheds, rows of small shops along the car park ----
  const plain = (g, w, l, h, colour) => {
    g.ink('wash', 0xf0ede4, { age: 0.35 }).courses(square(w, l), [[0.08, 0], [0.08, 0.35], [0, 0.45], [0, h]], { lid: false }); // prettier-ignore
    for (const [turn, d, s] of [
      [0, l / 2, w],
      [90, w / 2, l],
      [180, l / 2, w],
      [270, w / 2, l],
    ]) {
      const n = Math.max(1, round(s / 3.2));
      for (let i = 0; i < n; i++)
        g.at(0, 0, 0, turn, 1, (g) => {
          const x = ((i + 0.5) / n - 0.5) * s, door = turn === 90 && i % 3 === 1, y = door ? 0.05 : 1; // prettier-ignore
          g.ink(door ? 'room' : 'glass', door ? 0x6a5a48 : 0x4a5a62, { p: 0.6 }).quad([x - 0.7, y, d + 0.02], [x + 0.7, y, d + 0.02], [x + 0.7, 2.3, d + 0.02], [x - 0.7, 2.3, d + 0.02]); // prettier-ignore
          const top = 2.3, w = 0.7; // prettier-ignore
          g.ink(door ? 'teak' : 'wash', door ? 0x6a4a34 : 0x2c4f9c, { age: 0.4 });
          for (const s of [-1, 1]) g.box(x + s * (w + 0.05), y, d + 0.05, 0.1, top - y, 0.14);
          g.box(x, top, d + 0.05, 1.6, 0.1, 0.16, { under: true });
          if (!door && g.fine) g.box(x, y, d + 0.05, 0.05, top - y, 0.08).box(x, y - 0.08, d + 0.1, 1.7, 0.08, 0.26, { under: true }).box(x, y + 0.62, d + 0.05, 1.4, 0.05, 0.07); // prettier-ignore
          if (door) g.ink('iron', 0x8a8a88, { age: 0.5 }).box(x, top + 0.18, d + 0.5, 2, 0.05, 1, { under: true });
        });
    }
    roof(g, { ...TILES, field: colour, border: 'none', bw: 0, w: w + 1.6, l: l + 1.4, y: h - 0.2, h: w * 0.4, laps: 1, front: 0, back: 0, board: 'teak', boardHeight: 0.2, comb: 0, chofa: null, gable: 'wash', ground: 0xe8e4d8, frame: null, soffit: 'teak', soffitColour: 0x7a6a50, eave: 'teak', cap: 'tile', age: 0.4 }); // prettier-ignore
  };
  P.part('houses', { near: 200 }, (g) => {
    g.at(-18.6, 0, -58.5, -13.5, 1, (g) => plain(g, 8, 30, 3.6, 0x2a4a9a));
    g.at(-25.9, 0, -26.4, -10, 1, (g) => plain(g, 11.4, 10, 4.4, 0x2a4a9a));
    g.at(-29.6, 0, -6, 9, 1, (g) => plain(g, 5.6, 16, 3.4, 0x8a4a34));
    g.at(-22.6, 0, 19.7, 9, 1, (g) => plain(g, 6, 8.6, 3.2, 0x8a4a34));
  });
  for (const q of [[30.2, -14, 15.5, 7, 34], [25.8, 17.6, 5, 6.2, 27], [21.4, 39.7, 5, 8.4, 15.4], [20.4, 59, 5, 8.4, 22]]) P.roof(...q); // prettier-ignore
  P.part('shops', { near: 180 }, (g) => {
    g.at(30.2, 0, -14, 15.5, 1, (g) => shed(g, 7, 34, { h: 3.2, colour: 0x3a62a8, posts: 9 }));
    g.at(25.8, 0, 17.6, 5, 1, (g) => shed(g, 6.2, 27, { h: 3.2, colour: 0x3a62a8, posts: 7 }));
    g.at(21.4, 0, 39.7, 5, 1, (g) => shed(g, 8.4, 15.4, { h: 3.4, colour: 0xb0b0aa, posts: 4 }));
    g.at(20.4, 0, 59, 5, 1, (g) => shed(g, 8.4, 22, { h: 3.4, colour: 0xb0b0aa, posts: 6 }));
    // closed backs, so that one does not look through to the houses behind
    g.ink('wash', 0xe4e0d4, { age: 0.4 });
    g.at(33.4, 0, -13.2, 15.5, 1, (g) => g.box(0, 0, 0, 0.2, 3, 33)).at(28.8, 0, 17.8, 5, 1, (g) => g.box(0, 0, 0, 0.2, 3, 26.6)); // prettier-ignore
  });
  const goods = ['food', 'cloth', 'fruit', 'food', 'flowers', 'cloth'],
    along = (x, z, X, Z, n) => Array.from({ length: n }, (_, i) => [x + ((X - x) * (i + 0.5)) / n, z + ((Z - z) * (i + 0.5)) / n]); // prettier-ignore
  const rows = [...along(24.6, 4, 23, 30, 8), ...along(32, -28, 26.8, -2, 7), ...along(17.8, 33, 15.6, 69, 10)];
  goods.slice(0, 5).forEach((k, j) =>
    P.copies('stall ' + j, { near: 40, close: 10, far: 260, solid: true }, (g) => stall(g, 2.2, { goods: k, cover: 'awning', colour: [0x2a5ac0, 0xf0f0ec, 0x3a78d0, 0xe8b040, 0x2a5ac0][j], seed: j }), // prettier-ignore
      rows.filter((_, i) => i % 5 === j).map(([x, z]) => [x, 0, z, x > 25.5 && z < 0 ? -75 : -86])),
  ); // prettier-ignore

  // ---- the ground ----
  P.part('ground', { solid: false, near: 240 }, (g) => {
    const slab = (plan, o) => P.paving(g, plan, { mat: 'slabs', colour: 0x9a9ea6, lift: 0.07, ...o });
    slab([[-12, 36], [-7, 38.4], [6, 38.4], [11.4, 36], [11.4, -52], [8.6, -59], [-7, -64], [-10.4, -53], [-12, -44]], { kerb: 0.1 }); // prettier-ignore
    P.path(g, [[0, 38], [0, 22.6]], 5, { mat: 'granite', colour: 0x7f8ca4, lift: 0.09 }); // prettier-ignore
    const lot = { mat: 'concrete', colour: 0xb4b0a6, lift: 0.045 };
    slab([[16, -22], [27.6, -20], [22.4, 4], [20.8, 31], [15.8, 31]], lot); // prettier-ignore
    slab([[-34, 5.6], [-22, 8], [-15.8, 40], [-15, 54], [-8.6, 54], [-7.8, 77.4], [-22.6, 77.4]], lot); // prettier-ignore
    slab([[14.6, 31], [28, 32], [23.6, 72], [12.4, 70]], lot); // prettier-ignore
    P.paving(g, [[16, -24], [29, -30], [34, -44], [16, -56]], { mat: 'lawn', lift: 0.04 }); // prettier-ignore
    P.paving(g, [[-17, -46], [-17, 2], [-33, 2], [-36, -16], [-31, -34], [-24, -34], [-20, -46]], { mat: 'lawn', lift: 0.04 }); // prettier-ignore
  });
  // ---- what stands about ----
  const posts = [36, 24, 10, -4, -18, -32].flatMap((z) => [[-11.4, 0, z], [10.8, 0, z]]); // prettier-ignore
  posts.push([-4.4, 0, 60], [5.6, 0, 60], [-4.4, 0, 72], [5.6, 0, 72], [18, 0, -10], [17.4, 0, 14], [-20, 0, 30], [-14, 0, 62]); // prettier-ignore
  P.copies('lamp posts', { near: 60, far: 420, solid: true }, (g) => budLamp(g), posts);
  P.copies('guardians', { near: 60, close: 8, far: 300, solid: true }, guardian, [[-7.6, 0, 27.5, 12], [7.6, 0, 27.5, -12]]); // prettier-ignore
  for (const [x, , z] of posts) P.lamp(x, 3.2, z, 0.2, 0xffd8a8, { r: 6 });
  P.lamp(0, 3.4, 22, 0.6, 0xffe2ba, { spark: false, r: 8 }); // the pool of light before the stairs: beyond it the court lies in the dark
  for (const z of [-3, 5, 11]) P.lamp(0, 10, z, 0.55, 0x4a70f0, { spark: false, r: 7 }); // the blue light inside, in which the image stands white
  P.lamp(0, 12, -6.5, 1.1, 0xfff4ea, { spark: false, r: 6 }); // high, so that its light reaches the face: a lamp shines no higher than four metres under it
  P.lamp(0, 6, 14, 0.2, 0x9a7a50, { spark: false });
  P.copies('pots', { near: 30, close: 8, far: 200, solid: true }, (g) => pot(g, 0.8, 0x3f7a34), [[-7.6, 0, 34], [7.6, 0, 34], [-9.6, 0, 17], [9.4, 0, 17], [-9.6, 0, 4], [9.4, 0, 4], [-9.6, 0, -9], [9.4, 0, -9]]); // prettier-ignore
  P.copies('benches', { near: 40, far: 180, solid: true }, (g) => bench(g, 1.8, 'granite', 0xc8d0e0), [[-10.6, 0, 27, 90], [-10.6, 0, 14, 90], [-10.6, 0, -13, 90], [10.2, 0, 27, -90], [10.2, 0, -26, -90]]); // prettier-ignore
  for (const [k, x, z, h] of [
    ['rain', -23.5, 50.4, 11], ['mango', -21.5, 4.2, 7], ['rain', -28.1, 8.6, 10], ['tamarind', -30.3, 15.8, 9], ['rain', -27.4, 32.7, 11], ['mango', -21.6, -13.2, 7], ['angsana', 21.2, -51.2, 10], ['rain', 33.6, -46.8, 11],
    ['mango', 27, -44.2, 8], ['tamarind', 30.5, -37.2, 9], ['frangipani', 20.7, -31.2, 5], ['frangipani', 23.3, -24.6, 5], ['coconut', -13, 70, 9], ['royal', 8, 64, 8], ['royal', -7, 64, 8], ['bamboo', -30, -44, 9],
  ]) P.tree(k, x, z, h); // prettier-ignore
  P.crowd(0, 29, 9, 3.4, { turn: 180 });
  P.crowd(6, 26, 4, 2);
  P.crowd(0, 0.5, 6, 2.2, { y: F, turn: 180, hall: true });
  P.crowd(-1.4, -31, 5, 2.2, { turn: 0 });
  P.crowd(19, 12, 6, 3);
  P.crowd(15.5, 50, 5, 2.4);
  P.walk([[0, 37], [0, 24]], { width: 4, perMetre: 0.25 }); // prettier-ignore
  P.walk([[-9.6, 30], [-9.6, -28], [-9.8, -32], [0, -32], [9.4, -32], [9.4, 30]], { width: 1.6, perMetre: 0.1 }); // prettier-ignore
  P.walk([[18.6, 28], [20, 2], [24, -16]], { width: 4, perMetre: 0.2 }); // prettier-ignore
  P.sound('bell', 0, 7, 12, { r: 50, every: 45 });
  P.sound('water', 0, 1, 49.7, { r: 18 });
  P.sound('market', 22, 1.5, 20, { r: 30 });
  P.point({ id: 'nagas', name: 'The two nagas', local: 'พญานาค', x: 0, z: 26, r: 4, kind: 'view', about: 'Two blue nagas keep the stair, a style that goes back to another artist of Chiang Rai.' }); // prettier-ignore
  P.point({ id: 'image', name: 'The white Buddha', local: 'พระพุทธรัชมงคลบดีตรีโลกนาถ', x: 0, z: -1, y: F, r: 5, kind: 'shrine', about: 'White as a pearl in a room of blue: 6.5 metres high and 5 metres from knee to knee.' }); // prettier-ignore
  P.point({ id: 'standing', name: 'The standing Buddha', local: 'พระปางห้ามญาติ', x: 0, z: -25, r: 4, kind: 'shrine', about: 'Almost as high as the hall itself. The raised hand asks two families to end their quarrel over water.' }); // prettier-ignore
  P.point({ id: 'chedi', name: 'The chedi', local: 'พระธาตุ', x: 0, z: -34, r: 4, kind: 'shrine', about: 'Twenty metres high. Relics of the Buddha are kept in it.' }); // prettier-ignore
  P.point({ id: 'ice', name: 'Blue ice cream', local: 'ไอศกรีมอัญชัน', x: 19.5, z: 14, r: 4, kind: 'food', about: 'Coconut ice cream, coloured blue with the flower of the butterfly pea.' }); // prettier-ignore
}
