// Phimai. Plan: outlines of the open map (tower and hall, inner gallery, raised way with its four basins, outer wall, ponds, bridge); tower
// 28 m high after Wikipedia; the two smaller towers, profile of the great one, state of the walls and what is roofed after free photographs
// (photodharma.net, CC BY-SA). Which of the small towers stands left and right follows the photographs, not the labels of the map.
// Guessed: the house beside the red tower, heights of the outer wall and its gates, single trees.
import * as K from '../phanom-rung/khmer.js';
import { buddha } from '../kit/figures.js';
export { place } from './place.js';
const S = K.STONE.white, R = K.STONE.red, L = K.STONE.laterite, F = 1.7, G = 1.15; // prettier-ignore
const door = { w: 1.2, h: 2.45 }, small = { w: 1.05, h: 2.1 }; // prettier-ignore
const sq = (w, l = w) => [[w / 2, l / 2], [w / 2, -l / 2], [-w / 2, -l / 2], [-w / 2, l / 2]]; // prettier-ignore
// f in a frame of its own: at x, z, turned, moved m along itself
const at = (x, z, t, m, f) => function* (g) { g.push().move(x, 0, z).turn(t).move(m, 0, 0); yield* f(g); g.pop(); }; // prettier-ignore
export function build(P) {
  P.flood(0xffe4c8, 0.8, 18);
  P.part('cell', { near: 260, close: 8 }, cell);
  P.part('tower', { near: 320, close: 8 }, (g) => K.tiers(g, S, 6, F + 13.2, 13.1, { n: 5, shape: (t) => 1 - 0.8 * t ** 1.95, bud: 0.2, ratio: 0.87, bulbs: 2, leafy: 1.05 })); // prettier-ignore
  for (const [name, t, z1, scene, over] of [['east porch', 90, 10.4, ['riders', 'yogi'], 'narai'], ['west porch', -90, 10.4, ['battle', 'riders'], 'buddha'], ['north porch', 180, 9.6, ['dance', 'battle'], 'deva']]) (P.part(name, { close: 5 }, at(0, 0, t, 0, (g) => porch(g, z1, scene))), P.part('door of the ' + name, { close: 7 }, at(0, 0, t, 0, (g) => doorway(g, z1, scene, over)))); // prettier-ignore
  P.part('hall', { close: 7 }, hall);
  P.part('south porch', { close: 7 }, southPorch);
  P.part('red tower', { close: 8 }, redTower);
  P.part('laterite tower', { close: 8 }, dark);
  for (const [name, x, z, t, a, b, m] of [
    ['south gallery', -1, 46.4, 0, 33.6, 33.6, 1],
    ['north gallery', -1, -29, 180, 33.6, 33.6, -1],
    ['west gallery', -34.6, 8.7, -90, 37.7, 37.7, -8.3],
    ['east gallery', 32.6, 8.7, 90, 37.7, 37.7, 8.3],
  ]) {
    // prettier-ignore
    P.part(name + ' left', { close: 8 }, at(x, z, t, 0, (g) => side(g, -a, m - 6.4, name)));
    P.part(
      name + ' right',
      { close: 8 },
      at(x, z, t, 0, (g) => side(g, m + 6.4, b, name)),
    );
    P.part(
      name + ' gate',
      { close: 8 },
      at(x, z, t, m, (g) => gate(g, name)),
    );
  }
  P.part('platforms', { close: 0 }, platforms);
  P.part('raised way', { near: 200, close: 0 }, way);
  for (const [i, x, z, t, l, m] of [
    [0, 0, 143.5, 0, 217, 1.4],
    [1, 0, -126.5, 180, 217, 0.4],
    [2, -109, 8.5, -90, 270, -8.2],
    [3, 108.6, 8.5, 90, 270, 8],
  ]) {
    // prettier-ignore
    P.part('outer wall ' + i, { near: 200, close: 0 }, at(x, z, t, 0, (g) => outer(g, l, m, i)));
    P.part(
      'outer gate ' + i,
      { near: 200, close: 8 },
      at(x, z, t, m, (g) => outerGate(g, i)),
    );
  }
  P.part('bridge', { close: 9 }, bridge);
  P.part('treasury', { near: 160, close: 0 }, treasury);
  P.part('ground', { near: 260, close: 0 }, (g) => ground(P, g));
  life(P);
}
// ---------------------------------------------------------------- the great tower ----
function cell(g) {
  const a = 5, C = [[0.25, 1], [0.66, 1], [0.66, 0.89], [0.78, 0.89], [0.78, 0.78], [0.89, 0.78], [0.89, 0.66], [1, 0.66], [1, 0.25], [0.6, 0.25], [0.6, 0.6], [0.25, 0.6]].map(([x, z]) => [x * a, z * a]); // prettier-ignore
  K.plinth(g, S, -5.9, 5.9, -5.9, 5.9, F, 0.7, 0, 2);
  K.skin(g, S, 'wall');
  for (let i = 0; i < 4; i++) g.at(0, F, 0, i * 90, 1, (g) => g.courses(C, [[0.4, 0], [0.4, 0.24], [0.3, 0.32], [0.34, 0.52], [0.14, 0.7], [0.2, 0.84], [0.08, 0.96], [0.16, 1.2], [0.03, 1.32], [0, 1.36], [0, 5]], { lid: false })); // prettier-ignore
  // a tall plain shaft, then the cornice that leans far out
  g.courses(K.REDENT.map(([x, z]) => [x * a, z * a]), [[0, F + 5], [0, F + 9.6], [0.1, F + 9.7], [0.1, F + 9.95], [0.02, F + 10.05], [0.05, F + 10.5], [0.2, F + 10.62], [0.2, F + 10.8], [0.12, F + 10.9], [0.3, F + 11.5], [0.5, F + 11.75], [0.5, F + 11.95], [0.62, F + 12.05], [0.88, F + 12.6], [1.0, F + 12.8], [1.0, F + 13.05], [0.92, F + 13.2]]); // prettier-ignore
  if (!g.fine) return;
  K.skin(g, S, 'wall', { glow: 0.05 }).flat(sq(6), F + 5, { down: true, ao: 0.2 });
  g.ink('slabs', S.low[1], { age: 0.4 }).flat(sq(10.4), F + 0.002);
  for (let i = 0; i < 4; i++)
    g.at(0, F, 0, i * 90, 1, (g) => g.at(0, 0, a * 0.86, 0, 1, (g) => K.front(g, S, 2.5, 5, door, null, 0.5)));
  // the image that shelters under the hood of the serpent
  K.skin(g, S, 'block', { glow: 0.5 }).push().move(0, F, -0.5).courses(sq(1.5), [[0.1, 0], [0.1, 0.12], [0, 0.18], [0, 0.4], [0.1, 0.5], [0.1, 0.62]]); // prettier-ignore
  g.at(0, 0.62, 0, 0, 1, (g) => (buddha(g, 1.15, { pose: 'meditation', skin: 'stone' }), g.at(0, 0, -0.42, 0, 1, (g) => K.nagaHood(g, S, 1.75, { heads: 7 })))); // prettier-ignore
  g.pop();
}
function* porch(g, z1, scene) {
  K.plinth(g, S, -3.5, 3.5, 5, 8.2, F, 0.55, 0, 2);
  K.plinth(g, S, -2.7, 2.7, 7.8, z1 + 0.35, F, 0.5, 0, 2);
  K.nave(g, S, { w: 6.2, z0: 4.6, z1: 7.7, y: F, foot: 0, H: 6, h: 3.2, t: 0.7, right: [{ z: 6.6, kind: 'blind', w: 0.8, h: 1.6, y: 1.5, n: 0 }], left: [{ z: 6.6, kind: 'blind', w: 0.8, h: 1.6, y: 1.5, n: 0 }], caps: [0, 1], ridge: 0 }); // prettier-ignore
  yield;
  g.at(0, F, 7.7, 0, 1, (g) => (K.front(g, S, 6, 6.1, door, null, 0.5), g.at(0, 5.4, 0.2, 0, 1, (g) => K.pediment(g, S, 5.6, 4.3, { scene: scene[1], ruin: 0.12, seed: 3 })))); // prettier-ignore
  K.nave(g, S, { w: 4.6, z0: 7.7, z1, y: F, foot: 0, H: 3.7, h: 2.3, t: 0.55, right: [{ z: (7.7 + z1) / 2, kind: 'blind', w: 0.75, h: 1.4, y: 1.15, n: 0 }], left: [{ z: (7.7 + z1) / 2, kind: 'blind', w: 0.75, h: 1.4, y: 1.15, n: 0 }], caps: [0, 0], ridge: 0 }); // prettier-ignore
}
function* doorway(g, z1, scene, over) {
  g.at(0, F, z1, 0, 1, (g) =>
    K.front(g, S, 4.6, 3.8, door, { scene: scene[0], over, crown: 3.7, lh: 0.8, pier: 0.66, seed: 2 }, 0.5),
  );
  yield;
  g.at(0, 0, z1 + 0.75, 0, 1, (g) => K.stoneSteps(g, S, 2.1, F, 6, 0.3));
}
const win = (z, n = 5) => ({ z, w: 1, h: 1.55, y: 1.25, n });
function* hall(g) {
  K.plinth(g, S, -3.5, 3.5, 5, 11, F, 0.55, 0, 2);
  K.plinth(g, S, -4.35, 4.35, 10.2, 21.6, F, 0.65, 0, 2);
  K.plinth(g, S, -3.1, 3.1, 21, 25, F, 0.55, 0, 2);
  K.plinth(g, S, -5, 5, 14.3, 18, F, 0.6, 0, 2);
  K.nave(g, S, {
    w: 6,
    z0: 4.6,
    z1: 10.6,
    y: F,
    foot: 0,
    H: 4.2,
    h: 2.6,
    t: 0.65,
    right: [win(8.6)],
    left: [win(8.6)],
    caps: [0, 0],
  });
  yield;
  const flank = (scene, over) => [win(12.4), win(14.2, 0), { z: 16.1, kind: 'door', ...door, scene, over, crown: 3.9, lh: 0.8, pier: 0.6, d: 0.7 }, win(18), win(19.8)].map((q) => (q.n === 0 ? { ...q, kind: 'blind', w: 0.5 } : q)); // prettier-ignore
  K.nave(g, S, { w: 8, z0: 10.6, z1: 21.3, y: F, foot: 0, H: 5, h: 3.7, t: 0.8, right: flank('battle', 'kala'), left: flank('riders', 'deva'), caps: [1, 1], ridge: 0.55 }); // prettier-ignore
  yield;
  g.at(0, F, 11, 0, 1, (g) => K.front(g, S, 6.6, 5, door, null, 0.5));
  g.at(0, F, 21.3, 0, 1, (g) => K.front(g, S, 7.7, 5.1, door, null, 0.6));
  for (const q of [1, -1]) g.at(q * 5.65, 0, 16.1, q * 90, 1, (g) => K.stoneSteps(g, S, 2.2, F, 6, 0.32));
}
function southPorch(g) {
  K.nave(g, S, {
    w: 5.4,
    z0: 21.3,
    z1: 24.6,
    y: F,
    foot: 0,
    H: 4.1,
    h: 2.5,
    t: 0.6,
    right: [win(23.1)],
    left: [win(23.1)],
    caps: [0, 1],
  });
  // over the south door dances Shiva
  g.at(0, F, 24.6, 0, 1, (g) => K.front(g, S, 5.4, 4.2, { w: 1.25, h: 2.5 }, { scene: 'dance', over: 'deva', crown: 4.3, lh: 0.9, pier: 0.66, d: 0.6, wide: 1.1 }, 0.55)); // prettier-ignore
  g.at(0, 0, 25.6, 0, 1, (g) => K.stoneSteps(g, S, 2.4, F, 6, 0.32));
}
// ---------------------------------------------------------------- the two small towers ----
function* redTower(g) {
  g.push().move(-13, 0, 29.8);
  // one floor carries the tower and the house beside it
  K.plinth(g, R, -5.4, 5.2, -5.4, 5.4, 1.5, 0.5, 0, 2);
  const y = 1.5; // prettier-ignore
  K.skin(g, R, 'wall');
  const a = 2.75; // prettier-ignore
  g.push().move(0, y, 0).courses(K.REDENT.map(([x, z]) => [x * a, z * a]), [[0.3, 0], [0.3, 0.3], [0.1, 0.55], [0, 0.7], [0, 5.4], [0.2, 5.7], [0.2, 6], [0, 6.2]]).pop(); // prettier-ignore
  for (let i = 0; i < 4; i++)
    g.at(0, y, 0, i * 90, 1, (g) => {
      // prettier-ignore
      // porches fallen in: side walls that step down, a white door frame, a lintel over it
      g.both((g) => { K.skin(g, R, 'wall').box(1.35, 0, 3.4, 0.9, 3.6, 1.7).box(1.4, 3.6, 3.1, 0.8, 0.9, 1.1).box(2.3, 0, 3, 0.9, 2.2, 1.3); K.skin(g, R, 'low').box(2.35, 2.2, 2.8, 0.7, 0.7, 0.8); }); // prettier-ignore
      g.at(0, 0, 4.2, 0, 1, (g) => (K.front(g, R, 2.6, 3, small, null, 0.5), K.skin(g, { ...R, wall: ['wash', 0x1c1410, { glow: 0 }] }, 'wall').quad([-0.6, 0, -1.5], [0.6, 0, -1.5], [0.6, 2.3, -1.5], [-0.6, 2.3, -1.5]), g.at(0, 2.3, 0.02, 0, 1, (g) => K.lintel(g, S, 2.1, 0.7, { scene: i & 1 ? 'kala' : 'deva', d: 0.2 })), K.broken(g.push().move(0, 0, -0.2), R, 2.6, 0.5, 3, 0.9, i + 3), g.pop())); // prettier-ignore
      g.at(0, -y, 5.9, 0, 1, (g) => K.stoneSteps(g, R, 1.8, y, 5, 0.3));
    });
  yield;
  yield* K.tiers(g, R, 2.7, y + 6.1, 8.4, { n: 6, shape: (t) => 0.98 - 0.5 * t ** 1.1, bud: 0.05, ratio: 0.93, ruin: 0.75, figures: false, bulbs: 1, leafy: 0.55 }); // prettier-ignore
  g.pop();
  // the house beside it, its vault gone
  g.push().move(-6.6, 0, 33.4);
  K.plinth(g, R, -2.9, 2.9, -4.6, 4.6, 1.5, 0.4, 0, 2);
  K.nave(g, R, { w: 5, z0: -4, z1: 4, y: 1.5, foot: 0, H: 4.4, t: 0.8, roof: false, right: [-2.2, 0, 2.2].map((z) => ({ z, kind: 'blind', w: 1.1, h: 1.3, y: 1.4, n: z ? 0 : 5 })), left: [-2.2, 0, 2.2].map((z) => ({ z, kind: 'blind', w: 1.1, h: 1.3, y: 1.4, n: 0 })) }); // prettier-ignore
  for (const t of [0, 180]) g.at(0, 1.5, 0, t, 1, (g) => g.at(0, 0, 4, 0, 1, (g) => K.front(g, R, 5, 4.6, t ? small : null, t ? { over: 'kala', crown: 0, lh: 0.7, pier: 0.5 } : null, 0.8))); // prettier-ignore
  if (g.fine) for (let i = 0; i < 4; i++) for (const q of [1, -1]) { K.skin(g, R, i & 1 ? 'low' : 'wall').box(q * (2.05 - i * 0.22), 5.9 + i * 0.5, (i - 1.5) * 0.25, 1, 0.5, 6.6 - i * 1.1); } // prettier-ignore
  g.push().move(0, 5.9, 0).turn(90);
  for (const q of [1, -1]) g.at(0, 0, q * 2.1, 0, 1, (g) => K.broken(g, R, 8, 0.8, 0, 1.4, 11 + q));
  g.pop().pop();
}
function* dark(g) {
  // the tower of laterite: heavy, a cross with four doors, its crown worn round
  g.push().move(13.2, 0, 30.3);
  const plan = K.REDENT.map(([x, z]) => [x * 4.7, z * 4.7]), y = 1.3, a = 3.7; // prettier-ignore
  K.skin(g, L, 'low').courses(plan, [
    [0.95, 0],
    [0.95, 0.4],
    [0.7, 0.42],
    [0.7, 0.82],
    [0.4, 0.84],
    [0.4, 1.28],
    [0, 1.3],
  ]);
  K.skin(g, L, 'wall');
  g.push().move(0, y, 0).courses(K.REDENT.map(([x, z]) => [x * a, z * a]), [[0.3, 0], [0.3, 0.3], [0.1, 0.5], [0, 0.6], [0, 6.6], [0.16, 6.8], [0.16, 7.1], [0, 7.3]]).pop(); // prettier-ignore
  for (let i = 0; i < 4; i++)
    g.at(0, y, 0, i * 90, 1, (g) => {
      // prettier-ignore
      g.both((g) => { K.skin(g, L, 'wall').box(1.35, 0, 4.1, 1, 5.6, 1.3).box(2.3, 0, 3.75, 0.9, 5, 0.9).box(1.35, 5.6, 4, 0.8, 0.5, 1); }); // prettier-ignore
      K.skin(g, L, 'wall').box(0, 3.1, 4.05, 1.8, 2.6, 1.1).box(0, 5.7, 4, 1.4, 0.7, 0.9);
      g.at(0, 0, 4.45, 0, 1, (g) => (K.jambs(g, R, 1, 2.2, 0.24, false), K.lintel(g.push().move(0, 2.44, -0.05), R, 1.75, 0.66, { scene: i ? 'deva' : 'kala', d: 0.24 }), g.pop())); // prettier-ignore
      K.skin(g, { ...L, wall: ['wash', 0x1c1410, { glow: 0 }] }, 'wall').quad(
        [-0.85, 0, 3.72],
        [0.85, 0, 3.72],
        [0.85, 3.1, 3.72],
        [-0.85, 3.1, 3.72],
      );
      g.at(0, -y, 5.5, 0, 1, (g) => K.stoneSteps(g, L, 1.8, y, 5, 0.3));
    });
  yield;
  yield* K.tiers(g, L, 3.65, y + 7.1, 7.9, { n: 5, shape: (t) => 1 - 0.68 * t ** 1.6, bud: 0.13, ratio: 0.9, ruin: 0.55, figures: false, bulbs: 1, leafy: 0.8 }); // prettier-ignore
  g.pop();
}
// ---------------------------------------------------------------- the inner gallery ----
// In the frame of a side x runs along it and +z looks out: two walls 2.7 m apart on a high worn base, posts of white stone between red blocks
function* side(g, a, b, name) {
  const l = b - a, m = (a + b) / 2, s = name.length + (a > 0 ? 7 : 0), vaulted = name === 'south gallery' && a < 0 ? [a + 3, a + 14] : name === 'east gallery' && a < 0 ? [b - 13, b - 2] : null; // prettier-ignore
  K.plinth(g, R, a, b, -2.6, 2.6, G, 0.75, 0, 3);
  const n = Math.round(l / 2.35), out = [], inn = []; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const z = ((i + 0.5) / n - 0.5) * l, k = (i * 7 + s) % 5; // prettier-ignore
    out.push({ z, kind: 'blind', w: 1.15, h: 1.35, y: 0.75, n: k === 1 || k === 2 ? 5 : 0 });
    inn.push({ z: -z, w: 1.15, h: 1.35, y: 0.75, n: k === 3 ? 5 : 0 });
  }
  const walls = (p, q, roof) => g.at((p + q) / 2, 0, 0, 90, 1, (g) => {
    const c = (p + q) / 2 - m, h = (q - p) / 2, cut = (L, d) => L.filter((o) => Math.abs(o.z * d - c * d * 1) < h - 0.7).map((o) => ({ ...o, z: o.z - c })); // prettier-ignore
    K.nave(g, R, { w: 4.1, z0: -h, z1: h, y: G, foot: 0, H: 2.6, h: 1.9, t: 0.7, roof, caps: [1, 1], ridge: 0, left: cut(out, 1), right: cut(inn, 1), corn: 0.4, out: 0.14 }); // prettier-ignore
  }); // prettier-ignore
  if (vaulted) {
    const [p, q] = vaulted;
    if (p - a > 1) walls(a, p, false);
    yield;
    walls(p, q, true);
    yield;
    if (b - q > 1) walls(q, b, false);
  } else walls(a, b, false);
  yield;
  for (const z of [1.7, -1.7]) for (const [p, q] of vaulted ? [[a, vaulted[0]], [vaulted[1], b]] : [[a, b]]) if (q - p > 1) g.at((p + q) / 2, G, z, 0, 1, (g) => K.broken(g, R, q - p, 0.68, 2.72, z > 0 ? 0.75 : 1.1, s + z * 3)); // prettier-ignore
}
function* gate(g, name) {
  const south = name[0] === 's', o = south ? 11.8 : name[0] === 'n' ? 10.2 : 10.4, n = 6.4, y = G; // prettier-ignore
  K.plinth(g, R, -n, n, -3, 3, G, 0.75, 0, 3);
  K.plinth(g, R, -3, 3, -6.6, o - 1.3, G, 0.6, 0, 3);
  // the cross: a room along the gallery, a way through it
  const blind = (z) => ({ z, kind: 'blind', w: 1.2, h: 1.45, y: 0.9, n: z > 0 ? 5 : 0 });
  g.at(0, 0, 0, 90, 1, (g) => K.nave(g, R, { w: 5, z0: -n, z1: n, y, foot: 0, H: 3.3, t: 0.75, roof: false, left: [blind(-3.9), { z: 0, w: 3.2, h: 3.299, y: 0, n: 0 }, blind(3.9)], right: [blind(-3.9), { z: 0, w: 3.2, h: 3.299, y: 0, n: 0 }, blind(3.9)], corn: 0.45, out: 0.16 })); // prettier-ignore
  yield;
  for (const [t, e] of [
    [0, o - 2],
    [180, 6],
  ])
    // prettier-ignore
    g.at(0, 0, 0, t, 1, (g) => {
      K.nave(g, R, { w: 4.6, z0: 2.5, z1: e, y, foot: 0, H: 3.3, t: 0.7, roof: false, right: [blind((2.5 + e) / 2)], left: [blind((2.5 + e) / 2)], corn: 0.45, out: 0.16 }); // prettier-ignore
      // the doors stand in frames of white stone, between tall square piers
      for (const z of [2.4, e]) g.at(0, y, z, 0, 1, (g) => (K.front(g, R, 4.6, z === e ? 3.4 : 3.9, { w: 1.35, h: 2.6 }, null, 0.6), K.skin(g, R, 'block'), g.both((g) => g.box(1.05, 0, 0.12, 0.42, 3.25, 0.24)), g.box(0, 3.25, 0.1, 2.7, 0.42, 0.34))); // prettier-ignore
      g.at(0, y, e, 0, 1, (g) => { K.broken(g.push().move(0, 0, -0.3), R, 4.6, 0.55, 3.66, 0.9, e * 3); g.pop(); g.both((g) => (K.skin(g, R, 'wall').box(1.98, 0, 0.1, 0.55, 3.8, 0.5), K.skin(g, R, 'low').box(1.98, 3.8, 0.1, 0.7, 0.25, 0.62))); }); // prettier-ignore
      g.at(0, 0, e + 0.95, 0, 1, (g) => K.stoneSteps(g, R, 2.4, G, 5, 0.32));
    });
  yield;
  for (const z of [2.1, -2.1]) for (const q of [1, -1]) g.at(q * 4.1, y, z, 0, 1, (g) => K.broken(g, R, 4.5, 0.72, 3.42, 1.5, z * 5 + q + n)); // prettier-ignore
}
// ---------------------------------------------------------------- what lies around ----
const rim = (g, s, x, z, w, l, y0, y1, t = 0.7) => { for (const [a, b, c, d] of [[0, l / 2 + t / 2, w + 2 * t, t], [0, -l / 2 - t / 2, w + 2 * t, t], [w / 2 + t / 2, 0, t, l], [-w / 2 - t / 2, 0, t, l]]) K.skin(g, s, 'low').box(x + a, y0, z + b, c, y1 - y0, d); }; // prettier-ignore
function* platforms(g) {
  // two halls of which only the floors and the feet of the walls are left
  for (const [x, z, e] of [
    [-65.4, -19.5, 1],
    [-65.5, 19.6, 2],
  ]) {
    // prettier-ignore
    g.push().move(x, 0, z).turn(90);
    K.plinth(g, L, -13.4, 13.4, -11.8, 11.8, 1.1, 0.7, 0, 2);
    g.ink('lawn', undefined, {}).flat(sq(25, 22), 1.13);
    for (const [a, b, t, l] of [
      [0, 9.6, 0, 22],
      [0, -9.6, 180, 22],
      [11, 0, 90, 19],
      [-11, 0, -90, 19],
    ])
      g.at(a, 1.1, b, t, 1, (g) => {
        // prettier-ignore
        K.skin(g, L, 'wall').both((g) => g.box(l / 4 + 0.7, 0, 0, l / 2 - 1.4, 0.7, 0.8));
        g.both((g) => K.broken(g.push().move(l / 4 + 0.7, 0, 0), L, l / 2 - 1.4, 0.75, 0.7, 1.3, e * 7 + t) && g.pop());
        K.skin(g, R, 'block')
          .both((g) => g.box(0.75, 0, 0, 0.36, 2.3, 0.42))
          .box(0, 2.3, 0, 2.1, 0.34, 0.46);
      });
    K.skin(g, R, 'wall');
    for (let i = -2; i <= 2; i++) g.both((g) => g.box(4.6, 1.1, i * 3.2, 0.5, 0.9 + ((i * i * 3 + e) % 4) * 0.35, 0.5));
    g.pop();
    yield;
  }
}
function* way(g) {
  // the raised way in three lanes between four sunk basins, dry most of the year
  const y = 0.7, B = [[-11, 76.7, 10.2, 12.4], [-11, 96.4, 10.2, 12]]; // prettier-ignore
  const outline = [[-22, 62.4], [22, 62.4], [22, 83], [24.5, 83], [24.5, 88.6], [22, 88.6], [22, 108], [-22, 108], [-22, 88.6], [-24.5, 88.6], [-24.5, 83], [-22, 83]].reverse(); // prettier-ignore
  K.skin(g, R, 'low').push().courses(outline, [[0.3, 0], [0.3, 0.2], [0.1, 0.24], [0.1, 0.5], [0.2, 0.52], [0.2, y]], { lid: false }).pop(); // prettier-ignore
  // its top: grass, open over the basins
  g.ink('lawn', undefined, {});
  const X = [-22.2, -16.1, -5.9, 5.9, 16.1, 22.2], Z = [62.2, 70.5, 82.9, 90.4, 102.4, 108.2]; // prettier-ignore
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (!((i === 1 || i === 3) && (j === 1 || j === 3))) g.flat([[X[i], Z[j]], [X[i + 1], Z[j]], [X[i + 1], Z[j + 1]], [X[i], Z[j + 1]]], y); // prettier-ignore
  for (const [x, z, w, l] of B)
    g.both((g) => {
      // prettier-ignore
      rim(g, R, x, z, w - 1.4, l - 1.4, 0.03, y + 0.06);
      g.ink('sand', 0x9a8a62, {}).flat(
        [
          [x - w / 2, z - l / 2],
          [x + w / 2, z - l / 2],
          [x + w / 2, z + l / 2],
          [x - w / 2, z + l / 2],
        ],
        0.04,
      );
    });
  yield;
  // the middle lane is paved
  g.ink('slabs', 0x9a7a66, { age: 0.5, p: 0.3 }).flat(
    [
      [-1.9, 62.4],
      [1.9, 62.4],
      [1.9, 108],
      [-1.9, 108],
    ],
    y + 0.02,
  );
  g.at(0, 0, 108.18, 0, 1, (g) => K.stoneSteps(g, R, 4, y, 3, 0.35));
  g.at(0, 0, 62.22, 180, 1, (g) => K.stoneSteps(g, R, 4, y, 3, 0.35));
  // stumps of the pillars that bore a roof of wood over the lanes
  K.skin(g, R, 'low');
  if (g.fine)
    for (let i = 0; i < 9; i++)
      for (const x of [-3.6, 3.6, -20, 20]) g.box(x, y, 64 + i * 5.2, 0.42, 0.2 + ((i * 5 + x * x) % 4) * 0.12, 0.42);
}
function* outer(g, l, m, i) {
  // the outer wall: red stone, once with a coping, now of uneven height
  const n = i < 2 ? 25 : 14; // prettier-ignore
  for (const [a, b, e] of [
    [-l / 2, m - n, 1],
    [m + n, l / 2, 2],
  ]) {
    // prettier-ignore
    const k = Math.round((b - a) / 14);
    for (let j = 0; j < k; j++) {
      const p = a + ((b - a) * j) / k, q = a + ((b - a) * (j + 1)) / k, h = 2.6 + (((j * 7 + i * 3 + e) % 5) - 2) * 0.17; // prettier-ignore
      K.skin(g, R, 'wall').box((p + q) / 2, 0, 0, q - p, h, 0.9);
      K.skin(g, R, 'low').box((p + q) / 2, 0, 0, q - p, 0.45, 1.3);
      g.at((p + q) / 2, 0, 0, 0, 1, (g) => K.broken(g, R, q - p, 0.86, h, 0.9, j * 3 + i * 11 + e));
    }
    yield;
  }
}
function* outerGate(g, i) {
  // the gates of the outer wall: a cross of roofless rooms, tall pillars at the way through
  const w = i < 2 ? 25 : 14, e = w - 5.5; // prettier-ignore
  K.plinth(g, R, -w, w, -2.9, 2.9, 0.9, 0.5, 0, 2);
  K.plinth(g, R, -3.1, 3.1, -6.4, 6.4, 0.9, 0.5, 0, 2);
  const blind = (z, k) => ({ z, kind: 'blind', w: 1.2, h: 1.4, y: 0.8, n: k ? 5 : 0 }); // prettier-ignore
  for (const q of [1, -1]) {
    const Z = []; // prettier-ignore
    for (let z = -e / 2 + 1.6; z < e / 2 - 1; z += 2.7) Z.push(z);
    g.at(q * (w - e / 2), 0, 0, 90, 1, (g) => K.nave(g, R, { w: 4.6, z0: -e / 2, z1: e / 2, y: 0.9, foot: 0, H: 2.8, t: 0.7, roof: false, left: Z.map((z, j) => blind(z, (j + i) % 3 === 0)), right: Z.map((z, j) => (j % 3 === 1 ? { z, w: 1.1, h: 2, y: 0, n: 0 } : blind(z))), corn: 0.4, out: 0.14 })); // prettier-ignore
    for (const z of [1.95, -1.95])
      g.at(q * (w - e / 2), 0.9, z, 0, 1, (g) => K.broken(g, R, e, 0.66, 2.92, 1.2, i * 5 + q + z * 2));
    yield;
  }
  for (const t of [0, 180])
    g.at(0, 0.9, 0, t, 1, (g) => {
      for (const z of [2.3, 5.8]) {
        g.at(0, 0, z, 0, 1, (g) => (K.front(g, R, 5, z > 3 ? 3 : 3.5, { w: 1.5, h: 2.6 }, null, 0.6), K.skin(g, R, 'block').both((g) => g.box(1.02, 0, 0.12, 0.4, z > 3 ? 3.3 : 4, 0.3)), g.box(0, 2.62, 0.08, 1.8, 0.4, 0.36), K.broken(g.push().move(0, 0, -0.3), R, 5, 0.55, z > 3 ? 3 : 3.5, 1, z * 3 + t), g.pop())); // prettier-ignore
      }
      K.skin(g, R, 'wall').both(
        (g) => (g.box(2.2, 0, 4, 0.7, 2.7, 3), g.box(5, 0, 2, 5, 2.9, 0.7), g.box(2.05, 0, 6.1, 0.6, 4.2, 0.6)),
      );
      K.skin(g, R, 'low').both((g) => g.box(2.05, 4.2, 6.1, 0.8, 0.3, 0.8));
      if (t || i) g.at(0, -0.9, 7, 0, 1, (g) => K.stoneSteps(g, R, 2.6, 0.9, 4, 0.34));
    });
  // in the south a paved floor leads on to the bridge
  if (!i) (K.plinth(g, R, -2.9, 2.9, 6, 22.6, 0.9, 0.4, 0, 1), g.ink('slabs', 0x94705e, { age: 0.5 }).flat([[-2.9, 6], [2.9, 6], [2.9, 22.6], [-2.9, 22.6]], 0.92)); // prettier-ignore
}
function bridge(g) {
  g.push().move(1.4, 0, 178.4);
  K.nagaBridge(g, R, { l: 12.6, w: 2.5, a: 7.6, b: 3, h: 1.9, big: 1.75, steps: 'flr', flower: false });
  // lions beside the steps
  for (const q of [1, -1]) g.at(q * 2.9, 0, 14.6, 0, 1, (g) => (K.plinth(g, R, -0.75, 0.75, -1.6, 1, 1.15, 0.15, 0, 1), g.at(0, 1.15, 0.1, 0, 1, (g) => K.lion(g, S, 1.75)))); // prettier-ignore
  g.pop();
}
function* treasury(g) {
  // rooms round a court in front of the temple, of which knee-high walls are left
  g.push().move(-38, 0, 216);
  K.plinth(g, L, -17.4, 17.4, -13.2, 13.2, 0.9, 0.5, 0, 2);
  g.ink('lawn', undefined, {}).flat(sq(33.6, 25.2), 0.93);
  for (const [x, z, t, l] of [[0, 12, 0, 32], [0, -12, 180, 32], [16.2, 0, 90, 23], [-16.2, 0, -90, 23], [0, 5, 0, 20], [0, -5, 180, 20], [10, 0, 90, 10], [-10, 0, -90, 10]]) g.at(x, 0.9, z, t, 1, (g) => { // prettier-ignore
    K.skin(g, L, 'wall').both((g) => g.box(l / 4 + 0.6, 0, 0, l / 2 - 1.2, 0.8, 0.8));
    g.both((g) => (K.broken(g.push().move(l / 4 + 0.6, 0, 0), L, l / 2 - 1.2, 0.75, 0.8, 1.1, l + t), g.pop()));
    if (l > 21) K.skin(g, R, 'block').both((g) => g.box(0.72, 0, 0, 0.36, 2.1, 0.42)).box(0, 2.1, 0, 2, 0.32, 0.46);
  }); // prettier-ignore
  g.at(0, 0, 13.7, 0, 1, (g) => K.stoneSteps(g, L, 2.4, 0.9, 4, 0.34));
  g.at(17.9, 0, 0, 90, 1, (g) => K.stoneSteps(g, L, 2.4, 0.9, 4, 0.34));
  g.pop();
}
function* ground(P, g) {
  // lawns as wide as the walls, the paved line that runs through all gates, four ponds with stone rims
  const lane = (z0, z1, w, x = 0.5) => g.ink('slabs', 0x9a7a66, { age: 0.5, p: 0.3 }).flat([[x - w, z0], [x + w, z0], [x + w, z1], [x - w, z1]], 0.045); // prettier-ignore
  lane(109, 136, 1.9);
  lane(193, 256, 1.9, 1.6);
  for (const [x, z, w, l] of [
    [66.2, 97.1, 22, 21.6],
    [-74.8, 82.4, 22, 21.6],
    [66.9, -80.6, 22, 21.6],
    [-58.7, -102.8, 12.4, 15.2],
  ]) {
    // prettier-ignore
    g.solid(false).ink('water', 0x4a5a3c).flat([[x - w / 2, z - l / 2], [x + w / 2, z - l / 2], [x + w / 2, z + l / 2], [x - w / 2, z + l / 2]], 0.08).solid(true); // prettier-ignore
    rim(g, L, x, z, w, l, 0, 0.3, 0.9);
    rim(g, L, x, z, w + 1.8, l + 1.8, 0, 0.14, 0.8);
  }
}
function life(P) {
  // rain trees with their wide crowns, along the walls and on the lawns; the line of the gates stays free
  let s = 5;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647; // prettier-ignore
  for (const [x, z, h, k = 'rain'] of [[-52, 60, 15], [50, 58, 16], [92, 40, 16], [-94, 50, 15], [-95, -60, 16], [93, -46, 15], [60, -112, 14], [-20, -100, 15], [28, -96, 16], [38, 128, 14], [-44, 124, 15], [88, 126, 13], [-92, 118, 13], [12, -62, 13, 'tamarind'], [-24, -60, 12, 'tamarind'], [56, 14, 12, 'tamarind'], [57, -22, 12, 'fig'], [-90, 0, 13, 'tamarind'], [92, 0, 13, 'angsana'], [31, 72, 11, 'tamarind'], [-34, 98, 11, 'tamarind'], [90, 84, 12, 'mango'], [-46, 42, 9, 'frangipani'], [47, 38, 8, 'frangipani'], [-46, -40, 8, 'frangipani'], [14, 172, 12, 'rain'], [-14, 184, 11, 'angsana'], [16, 206, 12, 'rain'], [-10, 232, 11, 'rain'], [12, 236, 10, 'tamarind'], [-46, 236, 10, 'flame'], [-48, 196, 9, 'flame'], [-28, 197, 9, 'flame']]) P.tree(k, x + r() * 3, z + r() * 3, h, { turn: r() * 360, wide: k === 'rain' ? 1.25 : 1 }); // prettier-ignore
  P.crowd(0.5, 114, 6, 5);
  P.crowd(8, 20, 5, 3, { turn: 200 });
  P.crowd(-1, 30, 4, 2.5);
  P.crowd(2, 198, 6, 5, { turn: 180 });
  P.walk([[1.6, 250], [1.6, 200]], { width: 3, perMetre: 0.12 }); // prettier-ignore
  P.walk([[0, 135], [0, 110]], { width: 3, perMetre: 0.12 }); // prettier-ignore
  P.walk([[20, 40], [22, 0], [15, -18], [-15, -18], [-20, 10], [-22, 36]], { width: 3, perMetre: 0.06 }); // prettier-ignore
  for (const [x, z] of [[10, 9], [-10, 9], [9, -12], [-9, -12], [9, 26], [-9, 22], [20, 34], [-20, 34], [2, 62], [-14, 60], [16, 60], [0, 110], [-6, 178], [9, 178], [2, 200]]) P.lamp(x, 0.6, z, 0.4, 0xffc080); // prettier-ignore
  P.sound('birds', 50, 10, 50, { r: 90 });
  P.sound('birds', -60, 10, 100, { r: 90 });
  P.point({ id: 'bridge', name: 'Bridge of the serpents', local: 'สะพานนาคราช', x: 1.5, z: 196, r: 6, kind: 'view', about: 'Seven-headed nagas and two lions keep the way into the temple, the crossing from the world of people to that of the gods.' }); // prettier-ignore
  P.point({ id: 'way', name: 'The raised way', local: 'ชาลาทางเดิน', x: 0, z: 104, r: 6, kind: 'view', about: 'Three lanes between sunken basins lead from the outer gate to the inner one. Stumps of pillars show that a roof once stood over them.' }); // prettier-ignore
  P.point({ id: 'tower', name: 'The white tower', local: 'ปรางค์ประธาน', x: 0, z: 34, r: 5, kind: 'view', about: 'Twenty-eight metres of white sandstone, begun at the end of the 11th century. Its rounded outline is thought to have been a model for the towers of Angkor Wat.' }); // prettier-ignore
  P.point({ id: 'image', name: 'The image under the serpent', local: 'พระพุทธรูปนาคปรก', x: 0, z: 2.6, r: 3, kind: 'shrine', about: 'In the dark room below the tower the Buddha sits in meditation, and the king of the serpents shelters him from the rain with his hood.' }); // prettier-ignore
  P.point({ id: 'red', name: 'Tower of red stone', local: 'ปรางค์หินแดง', x: -11, z: 41, r: 4, kind: 'view', about: 'About fifteen metres of red sandstone, worn slender by eight centuries. Its neighbour across the way is built of laterite.' }); // prettier-ignore
}
