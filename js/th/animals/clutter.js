// What stands about on the pavement and stops nobody (heaps of crates, carts, tables of a market): the game has no solid shape for it, but no
// cat should sleep inside. Whoever puts such things down says so, once or again: clutter(east, north, radius) in country metres.
const G = 4,
  grid = new Map(), // 'i,j' -> Map(place -> [E, N, r])
  key = (i, j) => i * 1048576 + j;
export function clutter(E, N, r = 0.8) {
  const k = key(Math.floor(E / G), Math.floor(N / G));
  (grid.get(k) || grid.set(k, new Map()).get(k)).set(`${E.toFixed(1)},${N.toFixed(1)}`, [E, N, r]);
}
// does something of the kind stand within d metres?
export function cluttered(E, N, d = 0) {
  const i = Math.floor(E / G),
    j = Math.floor(N / G);
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++)
      for (const [e, n, r] of grid.get(key(a, b))?.values() || []) if (Math.hypot(e - E, n - N) < r + d) return true;
  return false;
}
