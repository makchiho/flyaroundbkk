// The meshes for the ground: all corners along the rim, only every 2nd, 4th, 8th or 16th in the middle (js/land/coarse.js says which will do). A square
// is drawn whole, or where some of it needs more, by its quarters, each as it needs
export const WHOLE = [4, 8, 16],
  PART = [1, 2, 4],
  M = 32, // meshes along a side
  W = M + 1;
/** the triangles of a square of m x m meshes with every `by`th corner in its middle, as numbers of a mesh of 33 x 33: 32 is a whole one, 16 a quarter */
export function corners(by, m = M) {
  const I = [],
    at = (i, j) => j * W + i,
    put = (a, b, c) => {
      const turn = ((b % W) - (a % W)) * (((c / W) | 0) - ((a / W) | 0)) - (((b / W) | 0) - ((a / W) | 0)) * ((c % W) - (a % W));
      turn > 0 ? I.push(a, b, c) : I.push(a, c, b);
    },
    in_ = by > 1 ? by : 0;
  for (let j = in_; j < m - in_; j += by)
    for (let i = in_; i < m - in_; i += by) {
      put(at(i, j), at(i + by, j), at(i + by, j + by));
      put(at(i, j), at(i + by, j + by), at(i, j + by));
    }
  if (!in_) return I;
  // the frame: along each side all the corners outside, every by-th inside
  for (const p of [(u, v) => at(u, v), (u, v) => at(m - v, u), (u, v) => at(m - u, m - v), (u, v) => at(v, m - u)])
    for (let o = 0, q = by; o < m || q < m - by;)
      if (o < m && (q >= m - by || o + 0.5 < q + by / 2)) (put(p(o, 0), p(o + 1, 0), p(q, by)), o++);
      else (put(p(q, by), p(o, 0), p(q + by, by)), (q += by));
  return I;
}
