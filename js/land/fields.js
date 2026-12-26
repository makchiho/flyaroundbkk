// Where one field ends and the next begins. Nobody has mapped Thailand's forty million fields, so they are laid out here: blocks of about
// 400 m, each with its own direction, cut into rows and the rows into fields, as families have divided their land over the years.
// The same function serves the heights (every paddy is level, with a bund round it), the colours and the plants.
import { hash, noise, smooth } from './noise.js';
const G = 420, // how far apart the middles of the blocks are, metres
  mid = [0, 0, 0],
  F = { id: 0, seed: 0, e: 0, n: 0, edge: 0, lane: 0, turn: 0, long: false };
// middle of block i, j
function block(i, j) {
  mid[0] = (i + 0.5 + (hash(i, j, 11) - 0.5) * 0.72) * G;
  mid[1] = (j + 0.5 + (hash(i, j, 12) - 0.5) * 0.72) * G;
}
/**
 * The field at a point of the country. Answers one object that is used again by the next call:
 * id: whole number, the same for all of a field    seed: 0..1    e, n: its middle    edge: metres to the nearest bund
 * lane: metres to the nearest edge of the block, where a track, a ditch or a row of palms runs    turn: direction of its rows, radians
 */
export function field(E, N) {
  // hands, not rulers, have drawn the lines
  const x = E + noise(E / 37, N / 37, 21) * 2.2 + noise(E / 210, N / 210, 23) * 14,
    y = N + noise(E / 37, N / 37, 22) * 2.2 + noise(E / 210, N / 210, 24) * 14,
    I = Math.floor(x / G),
    J = Math.floor(y / G);
  let d1 = 1e12,
    bi = 0,
    bj = 0,
    bx = 0,
    by = 0;
  for (let j = J - 1; j <= J + 1; j++)
    for (let i = I - 1; i <= I + 1; i++) {
      block(i, j);
      const d = (x - mid[0]) ** 2 + (y - mid[1]) ** 2;
      if (d < d1) [d1, bi, bj, bx, by] = [d, i, j, mid[0], mid[1]];
    }
  let lane = 1e9;
  for (let j = J - 1; j <= J + 1; j++)
    for (let i = I - 1; i <= I + 1; i++) {
      if (i === bi && j === bj) continue;
      block(i, j);
      const dx = mid[0] - bx,
        dy = mid[1] - by,
        l = Math.hypot(dx, dy),
        d = l / 2 - ((x - bx) * dx + (y - by) * dy) / l;
      if (d < lane) lane = d;
    }
  // neighbours lie much the same way, for the land falls the same way
  const turn = noise(bx / 5200, by / 5200, 31) * 1.9 + (hash(bi, bj, 13) - 0.5) * 0.3,
    c = Math.cos(turn),
    s = Math.sin(turn),
    u = (x - bx) * c + (y - by) * s,
    v = (y - by) * c - (x - bx) * s,
    deep = 24 + 20 * hash(bi, bj, 14), // from bund to bund across a row
    wide = (noise(bx / 9000, by / 9000, 32) > 0.1 ? 95 : 38) * (0.8 + 0.5 * hash(bi, bj, 15)),
    r = Math.floor(v / deep),
    fv = v - r * deep,
    k = u / wide + hash(bi, r, 16),
    cut = (c) => c + (hash(c, r, bi * 7 + bj) - 0.5) * 0.5;
  let q = Math.floor(k);
  if (k < cut(q)) q--;
  else if (k >= cut(q + 1)) q++;
  const a = cut(q),
    b = cut(q + 1),
    mu = ((a + b) / 2 - hash(bi, r, 16)) * wide,
    mv = (r + 0.5) * deep;
  F.id = Math.floor(hash(bi * 31 + q, bj * 37 + r, 17) * 4294967295);
  F.seed = hash(q + bi * 5, r + bj * 9, 18);
  F.e = bx + mu * c - mv * s;
  F.n = by + mu * s + mv * c;
  F.lane = lane;
  F.edge = Math.min(fv, deep - fv, (k - a) * wide, (b - k) * wide, lane);
  F.turn = turn;
  return F;
}
// what rises between the fields: bunds of trodden earth a foot high, and higher banks along the tracks
export const bund = (edge, lane) => Math.max(0.3 * smooth(1.5, 0.35, edge), 0.75 * smooth(4.2, 2.2, lane));
