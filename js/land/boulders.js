// Boulders: the stones one cannot step over. Set out here once, for the picture (stones.js) and for those who walk (js/play/solid.js), so
// that what is seen is what one bumps into. Smaller stones are left to the graphics card. No three.js: tools/test/boulders.mjs runs it in Node.
import { land, cover } from './index.js';
import { WEST, SOUTH } from './height.js';
import { old } from '../border.js';
import { kept } from '../th/pads.js';
import { O } from './frame.js';
import { hash, noise, smooth } from './noise.js';
import { hooks } from '../hooks.js';
import { clear as tracks, clearNear } from '../th/transit/clear.js';
export const SIDE = 48, // of a block
  LEAST = 0.3; // metres from the middle to the outside: below that it is a stone (js/shade/land-stones.js)
const CELL = 3,
  n = SIDE / CELL,
  blocks = new Map(); // number of a block -> { i, j, list: [{ E, N, y, size, tall, deep, turn, seed, moss }], low, high: of their feet }
export const all = blocks;
// size of the boulder in one of the cells, 0: none
function size(k, a, b, E, N) {
  const big = a ** 9;
  if (k === 13) return hash(E * 8, N * 8, 153) < 0.07 ? 0.1 + 0.4 * b + 1.5 * big : 0; // bare rock would fill the list (MANY in stones.js)
  if (k === 1)
    return hash(E * 8, N * 8, 153) < 0.5 * smooth(-0.1, 0.4, noise(E / 30, N / 30, 154)) ? 0.08 + 0.22 * b + 0.8 * big : 0;
  if (k === 7 || k === 2) return hash(E * 8, N * 8, 153) < 0.28 ? 0.05 + 0.1 * b + 0.45 * big : 0;
  return 0;
}
const near = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [6 * Math.cos(i * 0.7854), 6 * Math.sin(i * 0.7854)]);
// At the foot of a cape the sea has left the large ones, in heaps, on the rock and in the shallows before it
const ring = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [10 * Math.cos(i * 0.7854), 10 * Math.sin(i * 0.7854)]),
  salt = (x, z) => {
    const w = land.water(x, z);
    return w !== null && Math.abs(w) < 0.3;
  };
function heap(x, z, a, b, E, N) {
  const k = land.kind(x, z);
  if (k !== 13 && k !== 9) return 0;
  if (hash(E * 8, N * 8, 155) > 0.75 * smooth(-0.35, 0.25, noise(E / 14, N / 14, 156))) return 0;
  const wet = salt(x, z);
  if (wet ? land.at(x, z) < -1.7 || !ring.some(([u, v]) => land.kind(x + u, z + v) === 13) : k !== 13 || !ring.some(([u, v]) => salt(x + u, z + v))) return 0; // prettier-ignore
  return 0.35 + 0.6 * b + 1.9 * a ** 3;
}
/** the boulders of a block; finished(x, z): the height with the roads cut into it, scene */
export function make(i, j, finished = (x, z) => land.at(x, z)) {
  const list = [];
  for (let v = 0; v < n; v++)
    for (let u = 0; u < n; u++) {
      const p = i * n + u,
        q = j * n + v,
        E = WEST + (p + hash(p, q, 145)) * CELL,
        N = SOUTH + (q + hash(p, q, 146)) * CELL,
        x = E - O.x,
        z = -N - O.z,
        [a, b] = [hash(p, q, 147), hash(p, q, 148)],
        sea = heap(x, z, a, b, E, N),
        s = sea || size(land.kind(x, z), a, b, E, N);
      if (s < LEAST || old(E, N) || !kept(E, N, 'tree') || tracks(E, N, s, 'tree') || (!sea && land.water(x, z) !== null))
        continue;
      const y = land.at(x, z);
      // not on a road, nor on the bank beside it, nor against a wall
      if (Math.abs(finished(x, z) - y) > 0.05 || near.some(([u, v]) => land.kind(x + u, z + v) >= 25)) continue;
      list.push({ E, N, y, size: s, tall: 0.55 + 0.35 * hash(p, q, 149), deep: 0.85 + 0.3 * hash(p, q, 150), turn: hash(p, q, 151) * 6.283, seed: hash(p, q, 152), moss: sea ? -1 : land.kind(x, z) === 1 ? 1 : 0 }); // prettier-ignore
    }
  return list;
}
/** the ground there has been painted: before that only its rough kind is known */
export const known = (E, N) => {
  const i = Math.floor((E - WEST) / cover.step),
    j = Math.floor((N - SOUTH) / cover.step);
  return cover.a && i >= cover.i0 && i < cover.i1 && j >= cover.j0 && j < cover.j1;
};
const asked = new Map(); // squares of 1536 m -> are the railways there known?
function rails(i, j) {
  const k = id(i >> 5, j >> 5);
  if (!asked.has(k)) {
    const E = WEST + (i >> 5) * 32 * SIDE,
      N = SOUTH + (j >> 5) * 32 * SIDE,
      done = () => asked.set(k, true);
    asked.set(k, false);
    clearNear(E, N, E + 32 * SIDE, N + 32 * SIDE).then(done, done);
  }
  return asked.get(k);
}
// Looked through anew only when the eye has moved some steps, or something is still missing: in a city there is nothing to do in most frames
const STEP = 6; // metres
let at = null, // { E, N, reach } of the last look that found all there
  rest = 0; // frames to wait for ground that has not come yet
const away = (i, j, E, N) => {
  const x = WEST + (i + 0.5) * SIDE - E,
    y = SOUTH + (j + 0.5) * SIDE - N;
  return Math.sqrt(x * x + y * y);
};
const id = (i, j) => (i + 32768) * 65536 + j + 32768;
/** Once a frame: makes the nearest block that is missing within reach, and lets go of those left behind. true: something has changed */
export function follow(eye, reach, finished) {
  const eE = eye.x + O.x,
    eN = -(eye.z + O.z);
  if (at && at.reach === reach && Math.abs(at.E - eE) < STEP && Math.abs(at.N - eN) < STEP) return false;
  if (rest > 0) return (rest--, false);
  let changed = false,
    bi = 0,
    bj = 0,
    far = reach;
  for (const [k, b] of blocks) {
    if (away(b.i, b.j, eE, eN) < reach + 80) continue;
    if (b.list.length) for (const f of hooks.wild) f(`stones ${b.i}_${b.j}`, null);
    blocks.delete(k);
    changed = true;
  }
  const r = Math.ceil(reach / SIDE),
    I = Math.floor((eE - WEST) / SIDE),
    J = Math.floor((eN - SOUTH) / SIDE);
  for (let j = J - r; j <= J + r; j++)
    for (let i = I - r; i <= I + r; i++) {
      const d = away(i, j, eE, eN);
      if (d < far && !blocks.has(id(i, j))) ((far = d), (bi = i), (bj = j));
    }
  if (far === reach) {
    at ??= { E: 0, N: 0, reach: 0 };
    ((at.E = eE), (at.N = eN), (at.reach = reach));
    return changed;
  }
  at = null;
  const E = WEST + bi * SIDE,
    N = SOUTH + bj * SIDE;
  if (
    !rails(bi, bj) ||
    !known(E - 6, N - 6) ||
    !known(E + SIDE + 6, N + SIDE + 6) ||
    !land.ready(E + SIDE / 2 - O.x, -(N + SIDE / 2) - O.z)
  ) {
    rest = 5;
    return changed;
  }
  const list = make(bi, bj, finished);
  let low = Infinity,
    high = -Infinity;
  for (const s of list) ((low = Math.min(low, s.y)), (high = Math.max(high, s.y)));
  blocks.set(id(bi, bj), { i: bi, j: bj, list, low, high });
  if (list.length) for (const f of hooks.wild) f(`stones ${bi}_${bj}`, { x: E, z: -N, side: SIDE, stones: list });
  return true;
}
/** how far a boulder reaches out, and how high: a little less than it looks, for it is no cylinder */
export const girth = (s) => s.size * (0.5 + 0.5 * s.deep) * 0.88;
export const crown = (s) => s.size * (0.18 + 0.9 * s.tall);
