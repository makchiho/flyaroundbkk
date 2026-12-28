// The meshes of a square of ground: all corners along the rim, every 2nd, 4th, 8th or 16th in the middle (js/land/coarse.js says which will do)
export const STEPS = [1, 2, 4, 8, 16],
  M = 32, // meshes along a side
  W = M + 1;
/** a quarter of a square, the south-western one, with every `by`th corner */
export function quarter(by) {
  const I = [];
  for (let j = 0; j < M / 2; j += by)
    for (let i = 0; i < M / 2; i += by) {
      const [a, b, c, d] = [j * W + i, j * W + i + by, (j + by) * W + i + by, (j + by) * W + i];
      I.push(a, b, c, a, c, d);
    }
  return I;
}
/** the triangles of a square with every `by`th corner in its middle, as numbers of a mesh of 33 x 33 */
export function corners(by) {
  const I = [],
    at = (i, j) => j * W + i,
    put = (a, b, c) => {
      const turn = ((b % W) - (a % W)) * (((c / W) | 0) - ((a / W) | 0)) - (((b / W) | 0) - ((a / W) | 0)) * ((c % W) - (a % W));
      turn > 0 ? I.push(a, b, c) : I.push(a, c, b);
    },
    in_ = by > 1 ? by : 0;
  for (let j = in_; j < M - in_; j += by)
    for (let i = in_; i < M - in_; i += by) {
      put(at(i, j), at(i + by, j), at(i + by, j + by));
      put(at(i, j), at(i + by, j + by), at(i, j + by));
    }
  if (!in_) return I;
  // the frame: along each side all the corners outside, every by-th inside
  for (const p of [(u, v) => at(u, v), (u, v) => at(M - v, u), (u, v) => at(M - u, M - v), (u, v) => at(v, M - u)])
    for (let o = 0, q = by; o < M || q < M - by;)
      if (o < M && (q >= M - by || o + 0.5 < q + by / 2)) (put(p(o, 0), p(o + 1, 0), p(q, by)), o++);
      else (put(p(q, by), p(o, 0), p(q + by, by)), (q += by));
  return I;
}
