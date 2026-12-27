// How a wall falls into bays, and the lots each bay draws: the same sums as in the GLSL of js/shade/low.js. No page, no shader: workers use it.
const uh = (x) => {
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
};
export const rnd = (key, n) => (uh((key + Math.imul(n, 0x9e3779b9)) >>> 0) >>> 8) / 16777216;
export const unitKey = (seed, l, face, i) =>
  (Math.imul(Math.floor(seed * 61), 73856093) ^
    Math.imul(Math.floor(l * 50 + 0.5), 19349663) ^
    Math.imul(face, 83492791) ^
    Math.imul(i, 0x9e3779b1)) >>>
  0;
// Two shops side by side with one owner: one trade, and one board over both of them. More of them in the high rows, which stand along the main
// streets. -> the number of the first bay, or -1. The same as owner() below
export const owner = (seed, l, face, i, n, H) => {
  const a = i & ~1;
  return H > 6.2 && a + 1 < n && rnd(unitKey(seed, l, face, a), 50) < (H > 9.5 ? 0.33 : 0.2) ? a : -1;
};
export const HIGH = 1.9; // metres: such a board
export function lay(l, H) {
  const n = Math.max(1, Math.floor(l / 4.1 + 0.5)),
    g = H < 5.2 ? Math.max(H - 0.5, 2.6) : 3.9,
    m = Math.floor((H - g) / 3.25 + 0.5);
  return { n, bw: l / n, g, m, fh: m < 1 ? Math.max(H - g, 0.5) : (H - g) / m };
}
