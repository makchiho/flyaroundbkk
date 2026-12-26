// The real land under a place, before its pads: node tools/dev/isan/ground.mjs PLACE [x0 x1 stepx z0 z1 stepz]
// A table of heights over the zero of the place (its level, or the land at its origin), in metres of the place.
import { readFile } from 'node:fs/promises';
globalThis.fetch = async (name) => {
  try {
    return new Response(await readFile(name));
  } catch {
    return Object.defineProperty(new Response(null, { status: 404 }), 'url', { value: name });
  }
};
const R = new URL('../../../', import.meta.url),
  L = await import(new URL('js/land/files.js', R)),
  { site } = await import(new URL('js/th/site.js', R)),
  [id, ...a] = process.argv.slice(2),
  { place } = await import(new URL(`js/th/${id}/place.js`, R)),
  s = site(place),
  [x0 = -100, x1 = 100, dx = 20, z0 = -100, z1 = 100, dz = 20] = a.map(Number);
L.setRoot(new URL('th/land/', R).pathname);
const kept = new Map();
export async function at(E, N) {
  const A = Math.floor((E - L.WEST) / L.TILE),
    B = Math.floor((N - L.SOUTH) / L.TILE),
    k = A + '_' + B;
  if (!kept.has(k)) {
    const T = await L.tile(A, B);
    kept.set(k, T && { h: L.heights(T, 1025) });
  }
  const t = kept.get(k);
  if (!t) return [NaN, null];
  const f = (g, n) => {
    const u = ((E - L.WEST) / L.TILE - A) * (n - 1),
      v = ((N - L.SOUTH) / L.TILE - B) * (n - 1),
      i = Math.min(n - 2, Math.floor(u)),
      j = Math.min(n - 2, Math.floor(v)),
      [p, q] = [u - i, v - j],
      o = j * n + i;
    return (g[o] * (1 - p) + g[o + 1] * p) * (1 - q) + (g[o + n] * (1 - p) + g[o + n + 1] * p) * q;
  };
  return [f(t.h, 1025) * L.UNIT + L.BASE];
}
const zero = place.level ?? (await at(s.E, s.N))[0];
console.log(id, 'zero at', zero.toFixed(2), 'land at the origin', (await at(s.E, s.N))[0].toFixed(2));
console.log('z \\ x'.padEnd(7) + Array.from({ length: Math.floor((x1 - x0) / dx) + 1 }, (_, i) => String(x0 + i * dx).padStart(7)).join(''));
for (let z = z0; z <= z1; z += dz) {
  let row = String(z).padEnd(7);
  for (let x = x0; x <= x1; x += dx) {
    const X = x * s.c + z * s.s, Z = -x * s.s + z * s.c; // prettier-ignore
    row += ((await at(s.E + X, s.N - Z))[0] - zero).toFixed(1).padStart(7);
  }
  console.log(row);
}
