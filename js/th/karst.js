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
//   seal(x, y, z) where the rims of the tiles go on into the rock: for caves, where a gap between two grains would let the day in
//   fine          [[x, z, r], ...]: the tiles within r metres of there are cut in four, each with a grain half as large at arm's length
//   trees         metres between two trees on the crown (0: none), tall: [low, high] metres
//   hung          metres of the grid on which dripstone under roofs and creepers over edges are looked for (3.2; 0: none)
//   keep(x, z, y) false where nothing may grow
import { field, fielding, skin, light, coarse } from './karst-field.js';
import { seek, book } from './karst-seek.js';
import { thin } from './karst-thin.js';
import { LIME_GLSL, KARST_GLSL, LIME_MAIN } from '../shade/limestone.js';
import * as tiles from './karst-tiles.js';
export { field };
const { max, min, ceil, floor, round } = Math;
export const ROCK = 0x8f8a7e;
/** the net of one box of rock */
export function hew(F, box, cell, unit, level) {
  const c = unit / round(unit / (cell * [0.5, 0.68, 0.8][level]));
  return light(F, thin(skin(F, box, c), cell * [0.13, 0.1, 0.07][level]));
}
/** the same, from a file where there is one (karst-tiles.js); body: the rock as it was given to fielding(). `const m = yield* piece(...)` */
function* piece(F, body, box, cell, unit, level) {
  const name = tiles.nameOf(body, box, cell, unit, level), file = tiles.ask(name, level); // prettier-ignore
  if (tiles.tally.list) return void tiles.tally.list.push(name); // tools/karst.mjs --check
  let m = null;
  if (file) yield file.then((r) => (m = r));
  tiles.done(name);
  tiles.tally[m ? 'file' : 'made']++;
  if (!m) m = hew(F, box, cell, unit, level);
  tiles.tally.keep?.(name, m, level);
  return m;
}
/** one box of rock, drawn into the clay */
export function draw(g, F, box, cell, o = {}) {
  // worked out finer than asked for and then thinned, so that the triangles are where the shape needs them. The grain has to go into `unit`, which
  // goes into the box: so parts side by side meet
  const unit = o.unit ?? cell,
    m = o.piece ?? hew(F, box, cell, unit, g.level);
  g.push().ink('rock', o.colour ?? ROCK, { q: o.green ?? 0.6, age: o.age ?? 0.7 });
  if (o.foot !== undefined) g.base(o.foot);
  const b = g.n;
  for (let i = 0; i < m.n; i++) {
    const p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]];
    g.v(p, [m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]], p[0] + p[2], p[1], undefined, m.O[i], m.H[i]);
  }
  for (let i = 0; i < m.I.length; i += 3) g.face(b + m.I[i], b + m.I[i + 1], b + m.I[i + 2]);
  if (o.seal && g.level) seal(g, m, b, box, o.seal);
  g.pop();
  return m;
}
/** Parts side by side in different grain meet only nearly. In the open nobody sees it; in a cave the day comes in through the gap. So the rim of a
    part goes on into the rock where where(x, y, z) says so. Only outwards: from the other side the neighbour's rim is before it */
function seal(g, m, b, [x0, , z0, x1, , z1], where, deep = 0.5) {
  const once = new Map(), at = (i, k) => m.P[i * 3 + k], in_ = new Map(); // prettier-ignore
  for (let i = 0; i < m.I.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = m.I[i + k], c = m.I[i + ((k + 1) % 3)], key = a < c ? a * m.n + c : c * m.n + a; // prettier-ignore
      once.set(key, once.has(key) ? null : [a, c]);
    }
  const side = (i) => min(at(i, 0) - x0, x1 - at(i, 0), at(i, 2) - z0, z1 - at(i, 2)) < 1 && where(at(i, 0), at(i, 1), at(i, 2));
  const down = (i) => {
    if (!in_.has(i)) {
      const p = [0, 1, 2].map((k) => at(i, k) - m.N[i * 3 + k] * deep);
      in_.set(i, g.n);
      g.v(p, [m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]], p[0] + p[2], p[1], undefined, m.O[i], m.H[i]);
    }
    return in_.get(i);
  };
  for (const e of once.values()) {
    if (!e || !side(e[0]) || !side(e[1])) continue;
    const [i, j] = e, p = b + i, q = b + j, r = down(i), t = down(j); // prettier-ignore
    g.face(q, p, t);
    g.face(t, p, r);
  }
}
/** A rock as parts of the place P. -> its body: f(x, y, z), top(x, z) ... Say `yield* karst(P, ...)` in `function* build(P)` */
export function* karst(P, name, rock) {
  yield book(P.spec.id);
  tiles.from(P.files);
  const { near = 320, close = 34, tile = 48, cells = [tile / 8, tile / 26, tile / 64], trees = 6.5, tall = [5, 11], keep, colour, green, age, solid = true, fine = [], seal, ...body } = rock, // prettier-ignore
    F = yield* fielding(body),
    [x0, y0, z0, x1, y1, z1] = F.box;
  const put = (x, z, w, d, grain) => {
    const box = [x, y0, z, x + w, y1, z + d];
    // ahead: fetches the file while the smith is still at something else
    P.part(`${name} ${round(x)} ${round(z)}`, { near, close, solid, ahead: (l) => tiles.ask(tiles.nameOf(body, box, grain[l], grain[0], l), l) }, function* (g) {
      const piece_ = yield* piece(F, body, box, grain[g.level], grain[0], g.level);
      if (piece_) draw(g, F, box, grain[g.level], { colour, green, age, foot: 0, unit: grain[0], piece: piece_, seal });
    }); // prettier-ignore
  };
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
        else put(x, z, t, t, grain);
      }
  };
  if (x1 - x0 < tile * 1.33 && z1 - z0 < tile * 1.33) {
    const c = cells[0], x = floor(x0 / c) * c, z = floor(z0 / c) * c; // prettier-ignore
    put(x, z, ceil((x1 - x) / c) * c, ceil((z1 - z) / c) * c, cells);
  } else squares(x0, z0, x1, z1, tile, cells, true);
  if (trees && !P.brief) yield* grow(P, body, F, trees, tall, body.seed ?? 1, keep, cells[0]);
  yield* hang(P, body, F, body.seed ?? 1, rock.hung ?? (P.small ? 5 : 3.2), keep, cells[1] * 0.45, cells[0]);
  return F;
}
// ---- what hangs from it ----
// a stalactite, its root at 0, one metre long: ribbed, a little bent
export const drop = (k) => (g) => {
  const n = g.level > 1 ? 9 : g.level ? 5 : 2, r = [0.15, 0.11, 0.2][k]; // prettier-ignore
  g.ink('rock', ROCK, { p: 0.85, q: 0, age: 0.6 }).base(-9);
  const rod = (x, z, l, r) =>
    g.tube(
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        return [x + 0.05 * t * t * (k - 1), 0.25 - t * (l + 0.25), z + 0.03 * Math.sin(t * 5 + k), r * ((1 - t) ** 0.8 * (1 + 0.16 * Math.sin(t * 19 + k * 2)) + 0.03)];
      }),
      7,
    ); // prettier-ignore
  rod(0, 0, 1, r);
  if (!g.level) return;
  rod(r * 1.5, r * 0.4, 0.55 + 0.12 * k, r * 0.6);
  rod(-r * 1.2, -r * 0.7, 0.7 - 0.13 * k, r * 0.7);
  if (g.fine)
    for (let i = 0; i < 4; i++)
      rod(r * 2.4 * Math.sin(i * 2.4 + k), r * 2.4 * Math.cos(i * 2.4 + k), 0.2 + 0.09 * ((i * 7 + k) % 4), r * 0.35);
};
// a curtain of creepers over an edge, one metre long and wide: strings of leaves in front of each other; outwards is +z
const vine = (k) => (g) => {
  const N = [8, 11, 16][g.level], M = [6, 10, 15][g.level], leaf = [0.24, 0.17, 0.125][g.level], h = (a, b) => ((Math.sin(a * 12.9898 + b * 78.233 + k * 3.7) * 43758.5453) % 1 + 1) % 1; // prettier-ignore
  g.ink('leaf', 0x2a4116, { age: 0 }).base(-9);
  for (let i = 0; i < N; i++) {
    const x = ((i + 0.5) / N - 0.5) * 1.05 + 0.05 * (h(i, 1) - 0.5), l = 0.3 + 0.7 * h(i, 2) * (1 - 1.6 * x * x), z = 0.16 * h(i, 3); // prettier-ignore
    for (let j = 0; j < M; j++) {
      const t = (j + h(i, j)) / M, y = 0.12 - t * (l + 0.12), s = leaf * (0.7 + 0.6 * h(j, i)) * (1.15 - 0.55 * t), a = (h(i + 5, j) - 0.5) * 2.2, c = Math.cos(a) * s, d = Math.sin(a) * s, X = x + 0.05 * (h(j, i + 9) - 0.5), Z = z + 0.14 * Math.sin(Math.min(1, t * 4) * 1.57) + 0.05 * h(i, j + 3); // prettier-ignore
      // a leaf hangs with its tip down and stands off at the stem
      g.tri([X - c * 0.5, y, Z - d * 0.5], [X + c * 0.1, y - s * 1.25, Z + 0.35 * s], [X + c * 0.5, y + s * 0.15, Z + d * 0.5], {
        ao: 0.55 + 0.45 * h(i, j + 7),
      });
    }
  }
};
const HUNG = new WeakMap();
function* hang(P, body, F, seed, every, keep = () => true, rock = 0.8, grain = 6) {
  const S = [[], [], []], V = [[], []]; // prettier-ignore
  // brief: build() runs in the page, which has been told of every tree and every row already
  if (every && !P.brief) {
    const { roofs, lips } = yield* seek(P.spec.id, 'edges', body, F, every, seed, 2.5, rock);
    let s = seed * 3571 + 5;
    const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647;
    let n = 0;
    // they are seen for longer than the fine rock: what hangs on a point that the coarse one does not have would hang in the air
    const held = (x, y, z) => coarse(F.f, grain, x, y, z) > -3;
    for (const [x, y, z, air] of roofs) {
      if (++n % 6 === 0) yield;
      for (let i = 0, n = 2 + 3 * dice(); i < n; i++) {
        const l = Math.min(air * 0.5, 0.5 + 3.4 * dice() ** 2.2), w = l ** 0.72 * (0.8 + 0.5 * dice()), X = x + (dice() - 0.5) * every * 0.9, Z = z + (dice() - 0.5) * every * 0.9, r = dice(); // prettier-ignore
        // where the roof is a little higher or lower there
        let Y = y;
        for (let t = 0; t < 8 && F.f(X, Y, Z) > 0; t++) Y -= 0.3;
        for (let t = 0; t < 8 && F.f(X, Y + 0.3, Z) < 0; t++) Y += 0.3;
        // still in the rock from root to tip: nobody would ever see it
        if (F.f(X, Y, Z) > 0 && F.f(X, Y - l * 0.5, Z) > 0 && F.f(X, Y - l, Z) > 0) continue;
        if (!(l > 0.05) || F.f(X, Y + 0.5, Z) < 0 || Y - l < 1.2 || !keep(X, Z, Y) || !held(X, Y + 1, Z)) continue;
        S[floor(r * 3)].push([X, Y + 0.3, Z, r * 3600, [w, l, w]]);
      }
    }
    for (const [x, y, z, turn, air] of lips) {
      if (++n % 60 === 0) yield;
      if (!keep(x, z, y)) continue;
      const r = dice();
      const row = [x, y + 0.1, z, turn + (dice() - 0.5) * 30, [2.2 + 2.2 * dice(), Math.min(air * 0.7, 1.6 + 5 * dice() ** 2), 2.4]]; // prettier-ignore
      if (r < 0.72 && held(x, y - 1, z)) V[r < 0.36 ? 0 : 1].push(row);
      // a tree that has found hold right at the edge
      if (dice() < 0.3 && coarse(F.f, grain, x, y - 1.2, z) > (grain - 6) * 0.05)
        P.tree(dice() < 0.25 ? 'coconut' : 'mango', x, z, 1.6 + 2.8 * dice(), {
          y: y - 0.5,
          turn: dice() * 360,
          lamp: 0,
          roots: true,
        });
    }
  }
  // all rocks of a place share the same few sets, or each would cost a dozen draw calls
  let sets = HUNG.get(P);
  if (!sets) {
    const drips = { near: 27, close: 4, far: 420 },
      vines = { near: 60, close: 14, far: 600 };
    sets = [
      ...[0, 1, 2].map((k) => P.copies(`drip ${k}`, drips, drop(k), [])),
      ...[0, 1].map((k) => P.copies(`vines ${k}`, vines, vine(k), [])),
    ];
    HUNG.set(P, sets);
  }
  [...S, ...V].forEach((rows, k) => {
    for (const r of rows) sets[k].rows.push(r);
  });
}
/** Many small rocks as one part of the place: [rock, ...]. -> their bodies */
export function* rocks(P, name, list, { near = 260, close = 30, cells = [3, 1.2, 0.6], colour, green, age } = {}) {
  yield book(P.spec.id);
  tiles.from(P.files);
  const all = [];
  for (const { trees = 0, tall = [2, 4], keep, ...body } of list) {
    const F = yield* fielding(body);
    all.push([F, body]);
    if (trees && !P.brief) yield* grow(P, body, F, trees, tall, body.seed ?? 1, keep, cells[0]);
  }
  const boxOf = (F, l) => {
    const c = cells[l], a = (x) => floor(x / c) * c; // prettier-ignore
    return [a(F.box[0]), F.box[1], a(F.box[2]), a(F.box[3]) + c, F.box[4], a(F.box[5]) + c];
  };
  const ahead = (l) => {
    for (const [F, body] of all) tiles.ask(tiles.nameOf(body, boxOf(F, l), cells[l], cells[l], l), l);
  };
  P.part(name, { near, close, ahead }, function* (g) {
    const l = g.level;
    for (const [F, body] of all) {
      const box = boxOf(F, l), piece_ = yield* piece(F, body, box, cells[l], cells[l], l); // prettier-ignore
      if (piece_) draw(g, F, box, cells[l], { colour, green, age, foot: 0, unit: cells[l], piece: piece_ });
    }
  });
  return all.map(([F]) => F);
}
const CROWN = ['fig', 'tamarind', 'angsana', 'fig', 'mango', 'tamarind', 'bamboo'];
/** trees on the crown and shrubs on every ledge of a body */
export function* grow(P, body, F, every, [low, high], seed = 1, keep = () => true, grain = 0) {
  let s = seed * 104729 + 7;
  const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647;
  let n = 0;
  for (const [x, y, z, level, d] of yield* seek(P.spec.id, 'ledges', body, F, P.small ? every * 1.4 : every, seed, grain)) {
    const r = dice(), h = dice(); // prettier-ignore
    if (++n % 60 === 0) yield;
    if (level < 0.22 || !keep(x, z, y)) continue;
    // where the land rises through the back of a cliff the wood goes on upon it
    const land = P.flat ? -9 : P.ground(x, z);
    if (land > y - 0.4) {
      if (land < y + 25)
        P.tree(CROWN[floor(r * CROWN.length)], x, z, low + (high - low) * h * h, { turn: (r * 3600) % 360, lamp: 0 });
      continue;
    }
    if (level > 0.55 && d > 3)
      P.tree(CROWN[floor(r * CROWN.length)], x, z, low + (high - low) * h * h, {
        y: y - 0.4,
        turn: (r * 3600) % 360,
        lamp: 0,
        roots: true,
      });
    else
      P.tree(r < 0.12 ? 'coconut' : r < 0.2 ? 'bamboo' : 'mango', x, z, 1.4 + 2.8 * h, {
        y: y - 0.35,
        roots: true,
        turn: (r * 3600) % 360,
        lamp: 0,
      });
  }
}
/** Real limestone for the material `rock` of this place. Call it before anything else in build(P) */
export function stone(P) {
  P.skin?.({ glsl: LIME_GLSL + KARST_GLSL, main: LIME_MAIN, uniforms: ({ karst }) => ({ tKarst: karst(P.small) }) });
}
