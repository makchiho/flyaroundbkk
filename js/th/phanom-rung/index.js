// Phanom Rung. Plan: outlines of the open map (tower, naves, galleries, terraces beside the stair); height of the tower 27 m on a base of
// 8.2 m, the avenue of 160 m with 35 posts on each side, 52 steps in five flights after Thai and English Wikipedia; mouldings, roofs and
// the subjects of the carvings after free photographs (photodharma.net, CC BY-SA). Heights of walls and porches are worked out from those.
import * as K from './khmer.js';
import { way } from './way.js';
export { place } from './place.js';
const S = K.STONE.rose, L = K.STONE.laterite, W = { ...L, carve: S.low, block: S.block, top: S.top }; // prettier-ignore
const F = 1.2, AVENUE = -12.7, STAIR = { z: 87.5, y: -0.8, l: 8.2, h: 2.08, n: 5 }; // prettier-ignore
const door = { w: 1.05, h: 2.1 };
export function build(P) {
  P.flood(0xffd4a4, 0.85, 16, 0, { aloft: [8, 1.4] }); // the tower, the aim of the whole way, has lamps of its own
  // ---- the tower and its rooms ----
  P.part('cell', { near: 260, close: 8 }, cell);
  P.part('tower', { near: 320, close: 8 }, (g) => K.tiers(g, S, 5.35, F + 10.6, 15.2, { n: 5, shape: (t) => (1 - t ** 1.25) ** 0.86, bud: 0.2, ruin: 0.06 })); // prettier-ignore
  // each by itself: only the one somebody stands before is made in full
  for (const [name, turn, z1, scene, over] of PORCHES) {
    P.part(name, { close: 5 }, (g) => (g.push().turn(turn), porch(g, z1, scene)));
    P.part('door of the ' + name, { close: 7 }, (g) => (g.push().turn(turn), doorway(g, z1, scene, over)));
  }
  P.part('mandapa', { close: 7 }, mandapa);
  P.part('west end of the mandapa', { close: 8 }, anteroom);
  P.part('east porch', { close: 8 }, eastPorch);
  // ---- galleries and gates ----
  P.part('east gate', { close: 9 }, eastGate);
  P.part('front of the east gate', { close: 7 }, (g) => eastDoor(g, 1));
  P.part('back of the east gate', { close: 7 }, (g) => eastDoor(g, -1));
  P.part('east gallery', { close: 9 }, (g) => eastGallery(g, 1, 26.9));
  P.part('east gallery south', { close: 9 }, (g) => eastGallery(g, -1, 32));
  for (const [name, x, z, turn, a, b] of [['west gallery', -2.5, -24.6, 180, 27.9, 27.9], ['north gallery', 25.2, 5.7, 90, 28.6, 28.6], ['south gallery', -30.3, 5.7, -90, 28.6, 28.6]]) P.part(name, { close: 8 }, (g) => gallery(g, x, z, turn, a, b, name)); // prettier-ignore
  P.part('small sanctuary', { close: 8 }, small);
  P.part('libraries', { close: 8 }, libraries);
  // ---- bridges, terrace, stair, avenue ----
  P.part('third bridge', { close: 6 }, (g) => g.at(0, 0, 25, 0, 1, (g) => K.nagaBridge(g, S, { l: 4.4, w: 2, a: 4.6, b: 2, h: F, big: 1.1, rail: 0.45, reach: 6, steps: 'lr', hoods: 'lr' }))); // prettier-ignore
  P.part('second bridge', { close: 9 }, (g) => g.at(0, 0, 46.6, 0, 1, (g) => K.nagaBridge(g, S, { l: 7.2, w: 3.6, a: 8.6, b: 3, h: F, big: 1.5, steps: 'flr', hoods: 'flr' }))); // prettier-ignore
  P.part('terrace', { near: 160, close: 0 }, (g) => terrace(P, g));
  P.part('great stair', { near: 300, close: 0 }, stair);
  P.part('first bridge', { close: 9 }, (g) => g.at(0, AVENUE, 146, 0, 1, (g) => K.nagaBridge(g, S, { l: 11, w: 4.1, a: 12.6, b: 5, h: 1.5, big: 1.8 }))); // prettier-ignore
  P.part('avenue', { near: 200, close: 0 }, (g) => avenue(P, g));
  P.part('lower stair', { near: 160, close: 0 }, lower);
  way(P);
  P.part('hall of the white elephant', { close: 8 }, elephants);
  const posts = [];
  for (let i = 0; i < 35; i++)
    for (const q of [-1, 1]) posts.push([q * 4.55, AVENUE, 162 + i * 4.45, q * 90, 1, undefined, ((i * 7 + q) % 5) * 0.05]);
  P.copies('posts', { near: 60, close: 14, far: 700, solid: true }, post, posts);
  // the wonder of the place: on the days of these two dates the sun rises, and sets, exactly in line with all doors
  P.sundays([4, 4], [3, 5], 1500);
  P.sunway({ x: 0, w: 1.05, y: F, h: 2.1, z0: -29.3, z1: 38.9, stops: [[13, F + 1.26], [0, F + 1.53]] }); // prettier-ignore
  // the inner side of the galleries, the foot of the temple, the libraries and the front
  K.weeds(P, [[22.8, -22, 22.8, 31.5], [-27.8, 31.5, -27.8, -22], [-27, -22, -6, -22], [2, -22, 22, -22], [-9.8, 31.6, -27, 31.6], [22, 31.6, 9.8, 31.6], [4.6, 17.2, 4.6, 14], [4.6, 11, 4.6, 8.2], [-4.6, 8.2, -4.6, 11], [-4.6, 14, -4.6, 17.2], [3.6, 5.4, 5.7, 5.4], [5.7, -3.4, 5.7, -5.2], [-5.7, -5.2, -5.7, -3.4], [3.4, -7, 3.4, -10], [-3.4, -10, -3.4, -7], [-10.1, 28.9, -10.1, 21], [11.2, 21.2, 11.2, 29.2], [10, 37.2, 27, 37.2], [-32, 37.2, -10, 37.2], [-9.4, 74, -9.4, 87, -0.8], [9.4, 87, 9.4, 74, -0.8], [4.7, 312, 4.7, 160, AVENUE - 0.05], [-4.7, 160, -4.7, 312, AVENUE - 0.05]]); // prettier-ignore
  life(P);
}
// ---------------------------------------------------------------- the tower ----
function cell(g) {
  const a = 4.1, C = [[0.25, 1], [0.66, 1], [0.66, 0.89], [0.78, 0.89], [0.78, 0.78], [0.89, 0.78], [0.89, 0.66], [1, 0.66], [1, 0.25], [0.62, 0.25], [0.62, 0.62], [0.25, 0.62]].map(([x, z]) => [x * a, z * a]); // prettier-ignore
  K.plinth(g, S, -5.1, 5.1, -5.1, 5.1, F, 0.6, 0, 2);
  // four thick corners leave the ways to the porches open; above them the shaft is one
  K.skin(g, S, 'wall');
  for (let i = 0; i < 4; i++) g.at(0, F, 0, i * 90, 1, (g) => g.courses(C, [[0.3, 0], [0.3, 0.2], [0.22, 0.26], [0.26, 0.42], [0.1, 0.55], [0.14, 0.66], [0.05, 0.75], [0.12, 0.92], [0.02, 1.02], [0, 1.05], [0, 4.3]], { lid: false })); // prettier-ignore
  const T = K.shaft(g, S, a, F + 4.3, F + 10.6, { foot: 0.01, cap: 2.3, out: 0.75, hollow: 1 });
  g.courses(K.REDENT.map(([x, z]) => [x * a, z * a]), T.filter(([, y]) => y > F + 4.33).reduce((o, p) => [...o, p], [[0, F + 4.3]])); // prettier-ignore
  if (!g.fine) return;
  // niches with guardians on the free faces of the corners
  K.skin(g, S, 'wall', { glow: 0.05 }).flat(
    [
      [-2.6, -2.6],
      [2.6, -2.6],
      [2.6, 2.6],
      [-2.6, 2.6],
    ],
    F + 4.3,
    { down: true, ao: 0.2 },
  );
  g.ink('slabs', S.low[1], { age: 0.4 }).flat(
    [
      [-4.4, -4.4],
      [4.4, -4.4],
      [4.4, 4.4],
      [-4.4, 4.4],
    ],
    F + 0.002,
  );
  // each way is closed by a wall with a door in it
  for (let i = 0; i < 4; i++)
    g.at(0, F, 0, i * 90, 1, (g) => g.at(0, 0, a * 0.86, 0, 1, (g) => K.front(g, S, 2.1, 4.3, door, null, 0.5)));
  // the sign of Shiva on its square throne, with the spout for the water, and the channel that led it out to the north
  K.skin(g, S, 'block', { glow: 0.5 });
  g.push().move(0, F, 0).courses(squareOf(1.1), [[0.1, 0], [0.1, 0.1], [0, 0.16], [0, 0.26], [0.06, 0.32], [0.06, 0.4], [0, 0.46], [0, 0.56], [0.12, 0.66], [0.12, 0.78]]); // prettier-ignore
  g.box(0.75, 0.66, 0, 0.5, 0.12, 0.22).round([[0.2, 0.78], [0.2, 1.3], [0.17, 1.42], [0.1, 1.5], [0, 1.53]], 14).pop(); // prettier-ignore
}
const squareOf = (w) => [[w / 2, w / 2], [w / 2, -w / 2], [-w / 2, -w / 2], [-w / 2, w / 2]]; // prettier-ignore
// a porch in two steps towards +z: a high room against the tower, a lower one in front
function* porch(g, z1, scene) {
  K.plinth(g, S, -3.35, 3.35, 4, 7.4, F, 0.5, 0, 2);
  K.plinth(g, S, -2.6, 2.6, 7, z1 + 0.3, F, 0.45, 0, 2);
  K.nave(g, S, { w: 6, z0: 3.6, z1: 6.9, y: F, foot: 0, H: 4.6, h: 3.1, t: 0.7, right: [{ z: 5.7, w: 0.75, h: 1.3, y: 1.1, n: 4 }], left: [{ z: 5.7, w: 0.75, h: 1.3, y: 1.1, n: 4 }], caps: [0, 1], ridge: 0.45 }); // prettier-ignore
  yield;
  g.at(0, F, 6.9, 0, 1, (g) => (K.front(g, S, 5.8, 4.7, door, null, 0.5), g.at(0, 4.75, 0.2, 0, 1, (g) => K.pediment(g, S, 5.4, 3.7, { scene: scene[1], ruin: 0.15, seed: 3 })))); // prettier-ignore
  K.nave(g, S, { w: 4.3, z0: 6.9, z1, y: F, foot: 0, H: 3.3, h: 2.2, t: 0.55, right: [{ z: (6.9 + z1) / 2, w: 0.7, h: 1.25, y: 1, n: 4 }], left: [{ z: (6.9 + z1) / 2, w: 0.7, h: 1.25, y: 1, n: 0, kind: 'blind' }], caps: [0, 0], ridge: 0.4 }); // prettier-ignore
}
function doorway(g, z1, scene, over) {
  g.at(0, F, z1, 0, 1, (g) =>
    K.front(g, S, 4.3, 3.4, door, { scene: scene[0], over, crown: 3.3, lh: 0.72, pier: 0.62, seed: 2 }, 0.5),
  );
  return g.at(0, 0, z1 + 0.55, 0, 1, (g) => K.stoneSteps(g, S, 2.2, F));
}
const PORCHES = [
  ['south porch', 90, 9.05, ['battle', 'foliage'], 'deva'],
  ['north porch', -90, 9.05, ['riders', 'battle'], 'deva'],
  ['west porch', 180, 9.65, ['battle', 'riders'], 'kala'],
];
function* mandapa(g) {
  K.plinth(g, S, -3.95, 3.95, 7.8, 17.2, F, 0.6, 0, 2);
  const b = (z) => ({ z, w: 0.95, h: 1.35, y: 1.05, n: 5 });
  const side = (scene) => [b(9.7), { z: 12.6, kind: 'door', ...door, scene, over: 'deva', crown: 3, lh: 0.7 }, b(15.5)];
  K.nave(g, S, { w: 7.1, z0: 8, z1: 17, y: F, foot: 0, H: 4.7, h: 3.7, t: 0.75, right: side('riders'), left: side('foliage'), caps: [1, 1], ridge: 0.5 }); // prettier-ignore
  yield;
  g.at(0, F, 8.5, 0, 1, (g) => K.front(g, S, 6.6, 4.8, door, null, 0.5));
  g.at(0, F, 17, 0, 1, (g) => (K.front(g, S, 7.11, 4.9, door, null, 0.6), g.at(0, 4.9, 0.2, 0, 1, (g) => K.pediment(g, S, 6.2, 4.2, { scene: 'foliage', ruin: 0.2, seed: 5 })))); // prettier-ignore
  yield;
  for (const q of [1, -1]) g.at(q * 4.55, 0, 12.6, q * 90, 1, (g) => K.stoneSteps(g, S, 1.9, F));
  if (!g.fine) return;
  // the bull that waits before his master
  K.skin(g, S, 'block', { glow: 0.4 }).box(0, F, 13, 1.0, 0.22, 1.7);
  g.at(0, F + 0.2, 13, 180, 1, (g) => bull(g));
}
function anteroom(g) {
  K.plinth(g, S, -2.95, 2.95, 4, 8.4, F, 0.5, 0, 2);
  // the short room between, with doors to both sides
  K.nave(g, S, { w: 5.2, z0: 3.6, z1: 8, y: F, foot: 0, H: 4.3, h: 2.7, t: 0.65, right: [{ z: 6.4, w: 0.8, h: 1.3, y: 1.05, n: 4 }], left: [{ z: 6.4, w: 0.8, h: 1.3, y: 1.05, n: 4 }], caps: [0, 0], ridge: 0.45 }); // prettier-ignore
  return g;
}
function eastPorch(g) {
  K.plinth(g, S, -2.75, 2.75, 17, 20, F, 0.5, 0, 2);
  // the east porch: the god asleep on the serpent, and above him the dance
  K.nave(g, S, { w: 4.8, z0: 17, z1: 19.75, y: F, foot: 0, H: 3.6, h: 2.4, t: 0.6, right: [{ z: 18.4, w: 0.8, h: 1.3, y: 1.05, n: 4 }], left: [{ z: 18.4, w: 0.8, h: 1.3, y: 1.05, n: 4 }], caps: [0, 0], ridge: 0.45 }); // prettier-ignore
  g.at(0, F, 19.75, 0, 1, (g) => K.front(g, S, 4.8, 3.7, { w: 1.15, h: 2.15 }, { scene: 'dance', over: 'narai', crown: 4.1, lh: 0.86, pier: 0.66, d: 0.6 }, 0.55)); // prettier-ignore
  return g;
}
function bull(g) {
  g.ball(0, 0.33, -0.08, 0.36, 0.33, 0.62, 12).ball(0, 0.55, 0.32, 0.2, 0.2, 0.22, 9); // the hump
  g.tube([[0, 0.5, 0.42, 0.22], [0, 0.72, 0.62, 0.17], [0, 0.74, 0.8, 0.14], [0, 0.66, 0.98, 0.09]], 9); // prettier-ignore
  g.both((g) => (g.tube([[0.1, 0.84, 0.66, 0.035], [0.16, 0.96, 0.66, 0.02], [0.14, 1.04, 0.68, 0]], 5), g.tube([[0.12, 0.78, 0.64, 0.03], [0.26, 0.76, 0.6, 0.04], [0.32, 0.72, 0.58, 0]], 5), g.tube([[0.3, 0.1, 0.35, 0.09], [0.34, 0.08, 0.7, 0.07], [0.2, 0.06, 0.8, 0.05]], 6), g.ball(0.3, 0.2, -0.4, 0.16, 0.2, 0.3, 8))); // prettier-ignore
}
// ---------------------------------------------------------------- galleries ----
// a piece of the east front: rooms along x between a and b; their outer side is +z
const run = (g, z, a, b, o) => g.at((a + b) / 2, 0, z, 90, 1, (g) => K.nave(g, S, { z0: -(b - a) / 2, z1: (b - a) / 2, y: F, foot: 0, ...o, left: (o.outer || []).map((q) => ({ ...q, z: q.z - (a + b) / 2 })), right: (o.inner || []).map((q) => ({ ...q, z: q.z - (a + b) / 2 })) })); // prettier-ignore
function* eastGate(g) {
  const z = 34.5, blind = (x) => ({ z: x, kind: 'blind', w: 1.35, h: 1.45, y: 0.95, n: 0 }), win = (x) => ({ z: x, w: 0.9, h: 1.35, y: 1, n: 5 }); // prettier-ignore
  K.plinth(g, S, -10, 10, z - 2.5, z + 2.5, F, 0.6, 0, 2);
  K.plinth(g, S, -2.6, 2.6, z + 2, z + 4.7, F, 0.5, 0, 2);
  K.plinth(g, S, -2.6, 2.6, z - 4.6, z - 2, F, 0.5, 0, 2);
  run(g, z, -4.5, 4.5, { w: 4.9, H: 3.8, h: 2.7, t: 0.65, outer: [blind(-3.1), blind(3.1), { z: 0, kind: 'plain', w: 1.2, h: 2.2, y: 0 }], inner: [win(-3.1), win(3.1), { z: 0, w: 1.2, h: 2.2, y: 0, n: 0 }], caps: [1, 1], ridge: 0.5 }); // prettier-ignore
  yield;
  for (const q of [1, -1]) {
    run(g, z, q > 0 ? 4.5 : -9.7, q > 0 ? 9.7 : -4.5, { w: 4.3, H: 3.3, h: 2.35, outer: [blind(q * 6.8)], inner: [win(q * 6), win(q * 8)], caps: q > 0 ? [0, 1] : [1, 0], ridge: 0.45 }); // prettier-ignore
    g.at(q * 9.65, F, z, 90, 1, (g) => g.at(0, 0, 0.25, 0, 1, (g) => K.front(g, S, 4.2, 3.4, door, null, 0.5)));
    yield;
  }
}
// the porches before and behind; in front the teacher of the yogis, seated
function eastDoor(g, side) {
  const z = 34.5;
  if (side < 0) {
    K.nave(g, S, {
      w: 4,
      z0: z - 4.3,
      z1: z - 2.2,
      y: F,
      foot: 0,
      H: 3.2,
      h: 2.1,
      right: [],
      left: [],
      caps: [0, 0],
      ridge: 0.4,
    });
    g.at(0, F, z - 4.3, 180, 1, (g) => K.front(g, S, 4, 3.3, { w: 1.2, h: 2.2 }, { scene: 'riders', over: 'kala', crown: 3.6, lh: 0.7, pier: 0.55 }, 0.5)); // prettier-ignore
    return g;
  }
  K.nave(g, S, { w: 4.2, z0: z + 2.2, z1: z + 4.4, y: F, foot: 0, H: 3.4, h: 2.2, right: [{ z: z + 3.4, kind: 'blind', w: 0.7, h: 1.25, y: 1, n: 0 }], left: [{ z: z + 3.4, kind: 'blind', w: 0.7, h: 1.25, y: 1, n: 0 }], caps: [0, 0], ridge: 0 }); // prettier-ignore
  g.at(0, F, z + 4.4, 0, 1, (g) => K.front(g, S, 4.2, 3.5, { w: 1.2, h: 2.2 }, { scene: 'yogi', over: 'deva', crown: 4.3, lh: 0.75, pier: 0.62, d: 0.7, wide: 1.2 }, 0.55)); // prettier-ignore
  return g;
}
function* eastGallery(g, q, e) {
  const z = 34.5;
  // prettier-ignore
  K.plinth(g, S, q > 0 ? 9.6 : -e - 0.1, q > 0 ? e + 0.1 : -9.6, z - 2.1, z + 2.1, F, 0.55, 0, 2);
  const m = (a, b, o) => run(g, z, q > 0 ? a : -b, q > 0 ? b : -a, o);
  m(9.7, 13.4, { w: 4, H: 3.1, h: 2.1, outer: [{ z: q * 11.55, kind: q > 0 ? 'false' : 'door', w: 0.95, h: 1.95, crown: 2.6, lh: 0.6, pier: 0.4, scene: q > 0 ? 'battle' : 'foliage', over: 'kala' }], inner: [{ z: q * 11.55, w: 1, h: 2, y: 0, n: 0 }], caps: q > 0 ? [0, 1] : [1, 0], ridge: 0.42 }); // prettier-ignore
  yield;
  const W = [], I = []; // prettier-ignore
  for (let x = 15; x < e - 3.6; x += 2.6) (W.push({ z: q * x, kind: 'blind', w: 1, h: 1.2, y: 0.95, n: ((x * 5) | 0) % 3 ? 0 : 5 }), I.push({ z: q * x, w: 1.1, h: 1.35, y: 0.7, n: ((x * 7) | 0) % 3 ? 5 : 0 })); // prettier-ignore
  m(13.4, e - 3.4, { w: 3.4, H: 2.9, h: 1.8, outer: W, inner: I, caps: [0, 0], ridge: 0.4 });
  yield;
  m(e - 3.4, e, { w: 3.8, H: 3.1, h: 2.1, outer: [{ z: q * (e - 1.7), kind: 'blind', w: 1.2, h: 1.4, y: 0.95, n: 0 }], caps: [1, 1], ridge: 0.42 }); // prettier-ignore
  yield;
}
// the other three sides are of laterite and lost their vaults long ago; a gate stands in the middle of each. In the frame of a side x runs along it, +z looks out
function* gallery(g, x, z, turn, a, b, name) {
  // the gate is in line with the tower, not in the middle of its side
  const m = name === 'west gallery' ? -2.5 : name === 'north gallery' ? 5.7 : -5.7, n = 5.2; // prettier-ignore
  g.push().move(x, 0, z).turn(turn);
  K.plinth(g, W, -a, b, -1.9, 1.9, F, 0.5, 0, 2);
  const side = (p, q, o = {}) => g.at((p + q) / 2, 0, 0, 90, 1, (g) => {
    const l = q - p, k = Math.max(1, Math.round(l / 4.2)), at = (i) => ((i + 0.5) / k - 0.5) * l; // prettier-ignore
    const outer = [], inner = []; // prettier-ignore
    for (let i = 0; i < k; i++) (outer.push({ z: at(i), kind: 'blind', w: 1, h: 0.9, y: 1.3, n: 0 }), inner.push(i % 3 === 1 ? { z: at(i), w: 1.1, h: 2, y: 0, n: 0 } : { z: at(i), w: 1.1, h: 0.95, y: 1.2, n: 0 })); // prettier-ignore
    K.nave(g, W, { w: 3.3, z0: -l / 2, z1: l / 2, y: F, foot: 0, H: 2.9, roof: false, t: 0.6, left: outer, right: inner, corn: 0.42, out: 0.16, ...o });
  }); // prettier-ignore
  side(-a + 3.3, m - n);
  yield;
  side(m + n, b - 3.3);
  yield;
  // the gate: a cross of vaulted rooms with a door outwards and one inwards
  K.plinth(g, S, m - n, m + n, -2.3, 2.3, F, 0.55, 0, 2);
  K.plinth(g, S, m - 2.3, m + 2.3, -4, 4, F, 0.5, 0, 2);
  g.at(m, 0, 0, 90, 1, (g) => K.nave(g, S, { w: 4.2, z0: -n, z1: n, y: F, foot: 0, H: 3.1, h: 2.2, left: [{ z: -3.4, kind: 'blind', n: 0 }, { z: 0, w: 1.1, h: 2.1, y: 0, n: 0 }, { z: 3.4, kind: 'blind', n: 0 }], right: [{ z: -3.4, n: 5 }, { z: 0, w: 1.1, h: 2.1, y: 0, n: 0 }, { z: 3.4, n: 5 }], caps: [1, 1], ridge: 0.4 })); // prettier-ignore
  yield;
  for (const t of [0, 180])
    g.at(m, 0, 0, t, 1, (g) => {
      K.nave(g, S, { w: 3.7, z0: 1.9, z1: 3.7, y: F, foot: 0, H: 3, h: 2, right: [], left: [], caps: [0, 0], ridge: 0 });
      g.at(0, F, 3.7, 0, 1, (g) => K.front(g, S, 3.7, 3.1, door, { scene: t ? 'foliage' : 'blank', over: t ? 'deva' : 'foliage', crown: 3.1, lh: 0.65, pier: 0.5, ruin: 0.3, heads: !t }, 0.5)); // prettier-ignore
      g.at(0, 0, 4.4, 0, 1, (g) => K.stoneSteps(g, S, 1.9, F));
    });
  yield;
  // corners
  for (const [p, q] of name === 'west gallery' ? [[-a, -a + 3.4], [b - 3.4, b]] : []) (side(p, q, { H: 3.1 }), yield); // prettier-ignore
  g.pop();
}
// ---------------------------------------------------------------- in the court ----
function* small(g) {
  // the small sanctuary: older than the great one, its roof gone
  g.push().move(-14.2, 0, -14.1);
  K.plinth(g, S, -3.2, 3.2, -3, 3, 0.9, 0.5, 0, 1);
  const y = 0.9, H = 4.2; // prettier-ignore
  for (const [t, d] of [[0, 1], [90, 0], [180, 0], [-90, 0]]) g.at(0, y, 0, t, 1, (g) => g.at(0, 0, 2.7, 0, 1, (g) => { K.front(g, S, 5.4, H, d ? door : null, d ? { scene: 'foliage', over: 'deva', crown: 0, lh: 0.7, pier: 0.5 } : null, 0.95); if (!d) K.portal(g, S, 1, 2, { blind: true, over: 'foliage', crown: 1.6, lh: 0.6, pier: 0.45, ruin: 0.4, heads: false }); })); // prettier-ignore
  yield;
  // corners taken back, and what is left of the cornice
  K.skin(g, S, 'wall');
  g.ring(4, (g) => g.box(2.5, y, 2.5, 0.75, H, 0.75).box(2.1, y, 2.78, 0.6, H, 0.6));
  K.skin(g, S, 'low');
  g.push().move(0, y + H, 0).courses(squareOf(5.5), K.CORNICE(0.7, 0.4), { lid: false }).pop(); // prettier-ignore
  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (g.fine ? 26 : 8); i++) { const t = Math.floor(rnd() * 4) * 90, q = (rnd() - 0.5) * 5; g.at(0, y + H + 0.6, 0, t, 1, (g) => g.box(q, 0, 2.4, 0.7 + rnd() * 0.7, 0.3 + rnd() * 0.8, 0.8)); } // prettier-ignore
  if (g.fine) g.box(0, y, -0.4, 1.3, 0.6, 1.1);
  g.at(0, 0, 3.4, 0, 1, (g) => K.stoneSteps(g, S, 1.8, 0.9));
  g.pop();
}
function* libraries(g) {
  // two houses for scriptures, of laterite, with one door each to the west
  for (const [x, z] of [
    [-13.5, 24.9],
    [14.5, 25.2],
  ]) {
    // prettier-ignore
    g.push().move(x, 0, z).turn(180);
    K.plinth(g, W, -3.2, 3.2, -3.8, 3.8, 0.8, 0.4, 0, 1);
    K.nave(g, W, { w: 5.6, z0: -3.4, z1: 3.4, y: 0.8, foot: 0, H: 3, t: 0.8, roof: false, right: [{ z: -1.4, kind: 'blind', w: 1, h: 0.7, y: 1.4, n: 0 }, { z: 1.4, kind: 'blind', w: 1, h: 0.7, y: 1.4, n: 0 }], left: [], corn: 0.4, out: 0.15 }); // prettier-ignore
    g.at(0, 0.8, 3.4, 0, 1, (g) => K.front(g, W, 5.6, 3.3, door, null, 0.8));
    g.at(0, 0.8, -3.4, 180, 1, (g) => K.front(g, W, 5.6, 3.5, null, null, 0.8));
    g.at(0, 0, 4, 0, 1, (g) => K.stoneSteps(g, W, 1.8, 0.8));
    g.pop();
    yield;
  }
  // what is left of two towers of brick, the oldest of all: a base, and door posts that stand alone
  for (const [x, z, w] of [
    [14.6, 3.4, 5.4],
    [14.2, 12.4, 5],
  ])
    g.at(x, 0, z, 0, 1, (g) => {
      // prettier-ignore
      g.ink('brick', undefined, { p: 0.02, q: 0.35, age: 0.8 });
      g.courses(squareOf(w), [
        [0.3, 0],
        [0.3, 0.22],
        [0, 0.24],
        [0, 0.5],
        [-0.35, 0.52],
        [-0.35, 0.72],
        [-0.9, 0.74],
        [-0.9, 0.62],
      ]);
      K.skin(g, S, 'block', { age: 0.6 })
        .both((g) => g.box(0.7, 0.6, w / 2 - 1.1, 0.34, 1.9, 0.4))
        .box(-0.7, 0.6, -0.6, 0.34, 1.7, 0.4);
    });
}
// ---------------------------------------------------------------- the way up ----
function* terrace(P, g) {
  // the platform before the gallery, its foot that once bore a roof of wood, four ponds in the corners of the cross
  const low = STAIR.y, pave = (x0, x1, z0, z1, y, mat = 'slabs') => g.ink(mat, 0x9a7258, { age: 0.45, p: 0.2 }).flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y); // prettier-ignore
  pave(-3.4, 3.4, 53.6, 71, 0.04);
  pave(-20, 20, 60.4, 64.6, 0.035);
  pave(-9, 9, 71.4, STAIR.z, low + 0.03);
  K.skin(g, W, 'low');
  // the edge between the two levels, with steps in the middle
  g.both((g) => g.at(13.5, low, 71, 0, 1, (g) => K.band(g, 20, K.FOOT(0.85, 0.3))));
  g.at(0, low, 71, 0, 1, (g) => K.stoneSteps(g, S, 7, -low, 4, 0.4, 0));
  for (const [x, z] of [
    [11, 56.6],
    [-11, 56.6],
    [11, 68],
    [-11, 68],
  ]) {
    // prettier-ignore
    const w = 7.4, l = 4.4; // prettier-ignore
    g.push().solid(false).ink('water', 0x4a5030).flat([[x - w / 2, z - l / 2], [x + w / 2, z - l / 2], [x + w / 2, z + l / 2], [x - w / 2, z + l / 2]], 0.06).pop(); // prettier-ignore
    K.skin(g, W, 'low');
    for (const [a, b, c, d] of [[0, l / 2 + 0.4, w + 1.6, 0.8], [0, -l / 2 - 0.4, w + 1.6, 0.8], [w / 2 + 0.4, 0, 0.8, l], [-w / 2 - 0.4, 0, 0.8, l]]) g.box(x + a, 0, z + b, c, 0.16, d); // prettier-ignore
  }
  yield;
  // the raised floor of laterite of the outer gallery
  for (const [x0, x1, z0, z1] of [[9.4, 30, 41, 44], [-35, -9.4, 41, 44]]) g.push().move((x0 + x1) / 2, 0, (z0 + z1) / 2).courses([[(x1 - x0) / 2, 1.5], [(x1 - x0) / 2, -1.5], [-(x1 - x0) / 2, -1.5], [-(x1 - x0) / 2, 1.5]], [[0.25, 0], [0.25, 0.2], [0, 0.22], [0, 0.45]]).pop(); // prettier-ignore
  // two square stones at the head of the stair
  K.skin(g, S, 'low').both((g) => g.box(5.4, low, 84.4, 0.62, 1.05, 0.62, { top: 0.92 }));
}
function* stair(g) {
  const { z, y, l, h, n } = STAIR, k = 10, tread = 0.36, w = 8.4; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const Y = y - i * h, Z = z + i * l; // prettier-ignore
    // ten steps and a landing
    K.skin(g, S, 'low', { age: 0.5 });
    if (g.fine)
      for (let j = 0; j < k + (i < 2 ? 1 : 0); j++) { const r = h / (k + (i < 2 ? 1 : 0)), t = Y - r * (j + 1); g.quad([-w / 2, t, Z + j * tread], [w / 2, t, Z + j * tread], [w / 2, t + r, Z + j * tread], [-w / 2, t + r, Z + j * tread]); g.quad([-w / 2, t, Z + (j + 1) * tread], [w / 2, t, Z + (j + 1) * tread], [w / 2, t, Z + j * tread], [-w / 2, t, Z + j * tread]); } // prettier-ignore
    else g.quad([-w / 2, Y - h, Z + k * tread], [w / 2, Y - h, Z + k * tread], [w / 2, Y, Z], [-w / 2, Y, Z]);
    const e = Z + (k + (i < 2 ? 1 : 0)) * tread;
    g.ink('slabs', S.low[1], { age: 0.45 }).flat(
      [
        [-w / 2, e - 0.01],
        [w / 2, e - 0.01],
        [w / 2, Z + l],
        [-w / 2, Z + l],
      ],
      Y - h,
    );
    // the terraces beside it, two courses of mouldings each
    for (const q of [1, -1]) for (let t = 0; t < 2; t++) g.at(q * (6.6 + t * 0.0), 0, 0, 0, 1, (g) => K.plinth(g, S, -2.15, 2.15 + (t ? 0 : 0.5) * q, Z + (t ? 0.2 : 0.2), Z + l - (t ? 1.4 : 0.35), t ? 1.35 : h + 0.6, 0.35, t ? Y - 0.45 : Y - h - 0.6, 1)); // prettier-ignore
    yield;
  }
  // the pavement at its foot, on the level of the bridge
  K.skin(g, S, 'low').box(0, AVENUE - 0.2, 131.9, 12, 1.69, 6.8);
}
function* avenue(P, g) {
  const z0 = 157.4, z1 = 315, w = 7.6, n = g.fine ? 26 : 1; // prettier-ignore
  g.ink('laterite', 0x8e6a56, { age: 0.35 });
  for (let i = 0; i < n; i++) { const a = z0 + ((z1 - z0) * i) / n, b = z0 + ((z1 - z0) * (i + 1)) / n; g.flat([[-w / 2 + 0.7, a], [w / 2 - 0.7, a], [w / 2 - 0.7, b], [-w / 2 + 0.7, b]], AVENUE + 0.1); } // prettier-ignore
  yield;
  // bands of sandstone along it, and kerbs a hand higher
  g.both((g) => {
    K.skin(g, S, 'low', { age: 0.55 }).box(w / 2 - 0.35, AVENUE - 0.3, (z0 + z1) / 2, 0.72, 0.43, z1 - z0);
    g.box(w / 2 + 0.22, AVENUE - 0.3, (z0 + z1) / 2, 0.44, 0.66, z1 - z0);
  });
}
function post(g) {
  // the posts of the avenue: a square shaft with a waist, a bud of lotus on it
  K.skin(g, S, 'block', { age: 0.55, glow: 0.6 });
  if (!g.fine) return g.box(0, 0, 0, 0.36, 1.15, 0.36, { no: 'Y' }).box(0, 1.1, 0, 0.56, 0.5, 0.56, { top: 0.6 });
  g.courses(squareOf(0.36), [[0.1, 0], [0.1, 0.16], [0.04, 0.22], [0.07, 0.27], [0.07, 0.32], [0, 0.38], [0, 0.72], [0.05, 0.78], [0.05, 0.84], [0, 0.88], [0, 0.96], [0.06, 1.0], [0.06, 1.05], [0.02, 1.08]]); // prettier-ignore
  g.round(
    [
      [0.16, 1.08],
      [0.26, 1.17],
      [0.31, 1.3],
      [0.3, 1.4],
      [0.2, 1.5],
      [0.13, 1.54],
      [0.13, 1.6],
      [0.05, 1.68],
      [0, 1.72],
    ],
    14,
  );
  if (g.close) for (const [n, r, y, h, t] of [[8, 0.27, 1.1, 0.34, 9], [8, 0.255, 1.3, 0.27, -16]]) g.ring(n, (g) => K.antefix(g.push().move(0, y, r).tilt(t), S, 0.2, h, { t: 0.06 }).pop(), y * 100); // prettier-ignore
}
function lower(g) {
  // three flights down from the end of the avenue, with a small platform like a cross at their head
  K.plinth(g, W, -11, 11, 303.4, 309.4, 0.36, 0.2, AVENUE - 0.2, 1);
  for (let i = 0; i < 3; i++) {
    const Y = AVENUE + 0.1 - i * 1.64, Z = 315 + i * 9; // prettier-ignore
    g.at(0, Y - 1.64, Z, 0, 1, (g) => K.stoneSteps(g, W, 8, 1.64, 8, 0.38, 0));
    g.ink('slabs', W.low[1], { age: 0.45 }).flat(
      [
        [-4, Z + 3],
        [4, Z + 3],
        [4, Z + 9],
        [-4, Z + 9],
      ],
      Y - 1.63,
    );
    g.both((g) => K.plinth(g, W, 4, 6.6, Z, Z + 8.6, 2.3, 0.3, Y - 2.2, 1));
  }
}
function* elephants(g) {
  // the pavilion north of the avenue, known as the hall of the white elephant: walls of laterite round a court, a long hall inside
  g.push().move(0, AVENUE, 0);
  const X = 60.8, Z = 322.6; // prettier-ignore
  g.move(X, 0, Z).turn(-6);
  for (const [x, z, t, l, gap] of [
    [0, 22.6, 0, 34, 1],
    [0, -22.6, 180, 34, 0],
    [17, 0, 90, 45, 0],
    [-17, 0, -90, 45, 1],
  ])
    g.at(x, 0, z, t, 1, (g) => {
      // prettier-ignore
      K.skin(g, W, 'wall');
      for (const [a, b] of gap ? [[-l / 2, -1.6], [1.6, l / 2]] : [[-l / 2, l / 2]]) g.box((a + b) / 2, -0.4, -0.35, b - a, 1.9 + (a > 0 ? 0.3 : 0), 0.7), g.box((a + b) / 2, -0.4, -0.35, b - a, 0.8, 1); // prettier-ignore
    });
  yield;
  g.push().move(-6.2, 0, 0.6);
  K.plinth(g, W, -3.8, 3.8, -10.6, 10.6, 0.8, 0.4, 0, 1);
  const w = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].map((z) => ({ z, w: 1.1, h: 1.2, y: 0.95, n: 5 }));
  K.nave(g, W, { w: 6.2, z0: -10, z1: 10, y: 0.8, foot: 0, H: 2.9, t: 0.7, roof: false, right: w, left: w.map((q, i) => (i === 2 ? { ...q, y: 0, h: 2, n: 0 } : q)), corn: 0.4, out: 0.15 }); // prettier-ignore
  for (const t of [0, 180]) g.at(0, 0.8, 0, t, 1, (g) => (g.at(0, 0, 10, 0, 1, (g) => K.front(g, W, 6.2, 3.4, door, { over: 'foliage', crown: 0, lh: 0.6 }, 0.7)), g.at(0, -0.8, 10.5, 0, 1, (g) => K.stoneSteps(g, W, 2, 0.8)))); // prettier-ignore
  g.pop().pop();
}
// ---------------------------------------------------------------- trees and people ----
function life(P) {
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647, kinds = ['rain', 'tamarind', 'mango', 'angsana', 'fig', 'tamarind']; // prettier-ignore
  for (let z = 96; z < 345; z += 11) for (const q of [-1, 1]) for (const d of [13, 24]) { const x = q * (d + r() * 6), Z = z + r() * 8; if (x > 34 && Z > 292) continue; P.tree(kinds[(r() * 6) | 0], x, Z, 9 + r() * 8, { turn: r() * 360 }); } // prettier-ignore
  for (const [x, z, h] of [[-38, 52, 13], [33, 58, 15], [-28, 76, 14], [27, 82, 12], [-43, 20, 11], [38, -2, 10], [-46, -34, 8], [45, -44, 8]]) P.tree(kinds[(r() * 6) | 0], x, z, h, { turn: r() * 360 }); // prettier-ignore
  // they wait for the sun behind the west door
  P.crowd(-4.6, -18.6, 4, 1.5, { turn: 0 });
  P.crowd(4.9, -18.2, 5, 1.7, { turn: 0 });
  P.crowd(0, 76, 9, 6);
  P.crowd(1, 57, 6, 4, { turn: 180 });
  P.crowd(10.5, 27, 4, 2.4);
  P.crowd(-9, 14, 4, 3, { turn: 60 });
  P.walk([[0, 312], [0, 162]], { width: 5, perMetre: 0.1 }); // prettier-ignore
  P.walk([[0, 84], [0, 55]], { width: 4, perMetre: 0.15 }); // prettier-ignore
  P.walk([[-10, 12], [-12, -8], [0, -17], [12, -10], [11, 16]], { width: 2, perMetre: 0.08 }); // prettier-ignore
  for (let i = 0; i < 9; i++) for (const q of [-1, 1]) P.lamp(q * 5.6, AVENUE + 0.6, 166 + i * 18, 0.18, 0xffb060); // prettier-ignore
  for (const [x, z] of [[-12, 8], [12, 8], [-9, -12], [10, -12], [0, 58], [-9, 80], [9, 80]]) P.lamp(x, 0.8, z, 0.35, 0xffb868); // prettier-ignore
  P.sound('birds', 0, 6, 60, { r: 120 });
  P.sound('birds', 0, -8, 230, { r: 120 });
  P.point({ id: 'avenue', name: 'The avenue', local: 'ทางดำเนิน', x: 0, z: 300, r: 6, kind: 'view', about: 'A hundred and sixty metres of laterite between seventy posts that end in lotus buds. The tower stands exactly at its end.' }); // prettier-ignore
  P.point({ id: 'bridge', name: 'Bridge of the serpents', local: 'สะพานนาคราช', x: 0, z: 146, r: 6, kind: 'view', about: 'Five-headed nagas guard the step from the world of people to that of the gods. In the middle of the floor a lotus of eight petals is carved.' }); // prettier-ignore
  P.point({ id: 'doorways', name: 'Fifteen doorways', local: 'ช่องประตู 15 ช่อง', x: 0, z: 42, r: 4, kind: 'view', about: 'All doors of the temple stand in one line. In early April and early September the sun rises straight through them, in March and October it sets there.' }); // prettier-ignore
  P.point({ id: 'lintel', name: 'The sleeping god', local: 'ทับหลังนารายณ์บรรทมสินธุ์', x: 0, z: 21.5, r: 3, kind: 'view', about: 'Vishnu asleep on the serpent, a lotus growing from him. The lintel vanished in the 1960s, turned up in a museum in Chicago and came home in 1988.' }); // prettier-ignore
  P.point({ id: 'sanctum', name: 'The sanctum', local: 'ครรภคฤหะ', x: 0, z: 1.8, r: 3, kind: 'shrine', about: 'The dark room under the tower, the house of Shiva. A stone channel led the holy water out through the wall.' }); // prettier-ignore
}
