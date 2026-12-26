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
//   trees         metres between two trees on the crown (0: none), tall: [low, high] metres
//   keep(x, z, y) false where nothing may grow
import { field, fielding, skin, ledges } from './karst-field.js';
import { LIME_GLSL, LIME_MAIN } from '../shade/limestone.js';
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
  const { near = 320, close = 34, tile = 48, cells = [tile / 8, tile / 26, tile / 64], trees = 6.5, tall = [5, 11], keep, colour, green, age, solid = true, ...body } = rock, // prettier-ignore
    F = yield* fielding(body),
    [x0, y0, z0, x1, y1, z1] = F.box;
  for (let z = floor(z0 / tile) * tile; z < z1; z += tile)
    for (let x = floor(x0 / tile) * tile; x < x1; x += tile) {
      // is there any rock in this square?
      let on = false;
      for (let j = 0; j <= 8 && !on; j++)
        for (let i = 0; i <= 8 && !on; i++) on = F.inside(x + (i * tile) / 8, z + (j * tile) / 8) > -2;
      if (!on) continue;
      P.part(`${name} ${round(x)} ${round(z)}`, { near, close, solid }, (g) =>
        draw(g, F, [x, y0, z, x + tile, y1, z + tile], cells[g.level], { colour, green, age, foot: 0 }),
      );
    }
  if (trees && !smith) yield* grow(P, F, trees, tall, body.seed ?? 1, keep);
  return F;
}
const CROWN = ['fig', 'tamarind', 'angsana', 'fig', 'mango', 'tamarind', 'bamboo'];
/** trees on the crown and shrubs on every ledge of a body */
export function* grow(P, F, every, [low, high], seed = 1, keep = () => true) {
  let s = seed * 104729 + 7;
  const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647;
  for (const [x, y, z, level, d] of yield* ledges(F, P.small ? every * 1.4 : every, seed)) {
    const r = dice(), h = dice(); // prettier-ignore
    if (level < 0.22 || !keep(x, z, y)) continue;
    if (level > 0.55 && d > 3)
      P.tree(CROWN[floor(r * CROWN.length)], x, z, low + (high - low) * h * h, { y: y - 0.4, turn: (r * 3600) % 360, lamp: 0 });
    else P.tree('shrub', x, z, 1.4 + 2.6 * h, { y: y - 0.35, turn: (r * 3600) % 360, lamp: 0 });
  }
}
/** Real limestone for the material `rock` of this place. Call it before anything else in build(P) */
export function stone(P) {
  P.skin?.({ glsl: LIME_GLSL, main: LIME_MAIN });
}
