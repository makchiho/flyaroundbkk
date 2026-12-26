// Towers and cliffs of limestone for places made by hand: from the outline of the real rock and its height to parts one can see from afar, walk
// on, bump into and grow trees on. The body itself is a sum in space, js/th/karst-field.js (what a rock is described by stands there).
//
//   import { karst, stone } from '../karst.js';
//   stone(P);                                       once, first thing in build(P): real stone for the material `rock`
//   yield* karst(P, 'tapu', { plan, h: 20, seed: 3, notch: 2, near: 400, trees: 6 })
//
//   near, close   metres at which the finer shapes come (320 and 34)
//   tile          metres of rock in one part (48; larger for large massifs)
//   cells         sizes of the grain at the three levels, whole parts of the tile ([tile / 8, tile / 26, tile / 64])
//                 A rock not wider than one and a third of a tile is one part.
//   fine          [[x, z, r], ...]: the tiles within r metres of there are cut in four, each with a grain half as large at arm's length
//   trees         metres between two trees on the crown (0: none), tall: [low, high] metres
//   keep(x, z, y) false where nothing may grow
import { field, fielding, skin, ledges } from './karst-field.js';
import { LIME_GLSL, KARST_GLSL, LIME_MAIN } from '../shade/limestone.js';
export { field };
// only the page plants trees; the worker that makes the models need not look for places for them
const smith = typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope;
const { max, min, ceil, floor, round } = Math;
export const ROCK = 0x8f8a7e;
/** one box of rock, drawn into the clay */
export function draw(g, F, box, cell, o = {}) {
  const m = skin(F, box, cell);
  g.push().ink('rock', o.colour ?? ROCK, { q: o.green ?? 0.6, age: o.age ?? 0.7 });
  if (o.foot !== undefined) g.base(o.foot);
  const b = g.n;
  for (let i = 0; i < m.n; i++) {
    const p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]];
    g.v(p, [m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]], p[0] + p[2], p[1], undefined, m.O[i], m.H[i]);
  }
  for (let i = 0; i < m.I.length; i += 3) g.face(b + m.I[i], b + m.I[i + 1], b + m.I[i + 2]);
  g.pop();
  return m;
}
/** A rock as parts of the place P. -> its body: f(x, y, z), top(x, z) ... Say `yield* karst(P, ...)` in `function* build(P)` */
export function* karst(P, name, rock) {
  const { near = 320, close = 34, tile = 48, cells = [tile / 8, tile / 26, tile / 64], trees = 6.5, tall = [5, 11], keep, colour, green, age, solid = true, fine = [], ...body } = rock, // prettier-ignore
    F = yield* fielding(body),
    [x0, y0, z0, x1, y1, z1] = F.box;
  const piece = (x, z, w, d, grain) =>
    P.part(`${name} ${round(x)} ${round(z)}`, { near, close, solid }, (g) =>
      draw(g, F, [x, y0, z, x + w, y1, z + d], grain[g.level], { colour, green, age, foot: 0 }),
    );
  const squares = (x0, z0, x1, z1, t, grain, whole) => {
    for (let z = floor(z0 / t) * t; z < z1; z += t)
      for (let x = floor(x0 / t) * t; x < x1; x += t) {
        // is there any rock in this square?
        let on = false;
        for (let j = 0; j <= 8 && !on; j++)
          for (let i = 0; i <= 8 && !on; i++) on = F.inside(x + (i * t) / 8, z + (j * t) / 8) > -2;
        if (!on) continue;
        if (whole && fine.some(([a, b, r]) => a > x - r && a < x + t + r && b > z - r && b < z + t + r))
          squares(x, z, x + t, z + t, t / 2, [grain[0], grain[1], grain[2] / 2], false);
        else piece(x, z, t, t, grain);
      }
  };
  if (x1 - x0 < tile * 1.33 && z1 - z0 < tile * 1.33) {
    const c = cells[0], x = floor(x0 / c) * c, z = floor(z0 / c) * c; // prettier-ignore
    piece(x, z, ceil((x1 - x) / c) * c, ceil((z1 - z) / c) * c, cells);
  } else squares(x0, z0, x1, z1, tile, cells, true);
  if (trees && !smith) yield* grow(P, F, trees, tall, body.seed ?? 1, keep);
  return F;
}
/** Many small rocks as one part of the place: [rock, ...]. -> their bodies */
export function* rocks(P, name, list, { near = 260, close = 30, cells = [3, 1.2, 0.6], colour, green, age } = {}) {
  const all = [];
  for (const { trees = 0, tall = [2, 4], keep, ...body } of list) {
    const F = yield* fielding(body);
    all.push(F);
    if (trees && !smith) yield* grow(P, F, trees, tall, body.seed ?? 1, keep);
  }
  P.part(name, { near, close }, (g) => {
    const c = cells[g.level], a = (x) => floor(x / c) * c; // prettier-ignore
    for (const F of all) draw(g, F, [a(F.box[0]), F.box[1], a(F.box[2]), a(F.box[3]) + c, F.box[4], a(F.box[5]) + c], c, { colour, green, age, foot: 0 }); // prettier-ignore
  });
  return all;
}
const CROWN = ['fig', 'tamarind', 'angsana', 'fig', 'mango', 'tamarind', 'bamboo'];
/** trees on the crown and shrubs on every ledge of a body */
export function* grow(P, F, every, [low, high], seed = 1, keep = () => true) {
  let s = seed * 104729 + 7;
  const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647;
  for (const [x, y, z, level, d] of yield* ledges(F, P.small ? every * 1.4 : every, seed)) {
    const r = dice(), h = dice(); // prettier-ignore
    if (level < 0.22 || !keep(x, z, y)) continue;
    // where the land rises through the back of a cliff the wood goes on upon it
    const land = P.flat ? -9 : P.ground(x, z);
    if (land > y - 0.4) {
      if (land < y + 25)
        P.tree(CROWN[floor(r * CROWN.length)], x, z, low + (high - low) * h * h, { turn: (r * 3600) % 360, lamp: 0 });
      continue;
    }
    if (level > 0.55 && d > 3)
      P.tree(CROWN[floor(r * CROWN.length)], x, z, low + (high - low) * h * h, { y: y - 0.4, turn: (r * 3600) % 360, lamp: 0 });
    else P.tree('shrub', x, z, 1.4 + 2.6 * h, { y: y - 0.35, turn: (r * 3600) % 360, lamp: 0 });
  }
}
/** Real limestone for the material `rock` of this place. Call it before anything else in build(P) */
export function stone(P) {
  P.skin?.({ glsl: LIME_GLSL + KARST_GLSL, main: LIME_MAIN, uniforms: ({ karst }) => ({ tKarst: karst(P.small) }) });
}
