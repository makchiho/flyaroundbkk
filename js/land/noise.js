// Small repeatable random numbers for the land: the same place always gets the same field, gully and boulder, on the page and in every worker.
export const hash = (i, j, k = 0) => {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 16), 1540483477);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
// smooth noise, -1 to 1, about one hill and one hollow every two units
export function noise(x, y, k = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v),
    p = hash(i, j, k),
    q = hash(i + 1, j, k),
    r = hash(i, j + 1, k),
    s = hash(i + 1, j + 1, k);
  return (p + (q - p) * a + (r - p + (p - q - r + s) * a) * b) * 2 - 1;
}
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;
