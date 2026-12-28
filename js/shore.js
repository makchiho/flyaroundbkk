// The shores of all water: { r: rings to a shape, n: corners to a ring, x, y: plan metres }, from the small copy of data/water.png where the city
// has one (CITY.shore, made by tools/shore.mjs), else from that file.
import { grab, table } from './data.js';
import { CITY } from './city.js';
export const shores = async (base) => (await short(CITY.shore, unpack)) ?? table(base + 'water.png');
/** The main roads and railways: { n, c, f, w, x, y, h } of data/major.png */
export const mains = async (base) => (await short(CITY.mains, roads)) ?? table(base + 'major.png');
/** The bytes of js/triangles.js, or null: then data/watercut.png it is */
export const cut = () => short(CITY.cut, (b) => new Uint8Array(b));
async function short(file, read) {
  if (!file) return null;
  try {
    const r = await grab(new URL(`../${file}`, import.meta.url).href);
    if (!r.ok) throw new Error(r.url + ' ' + r.status);
    return read(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  } catch (e) {
    console.warn(file, e.message);
    return null;
  }
}
// Corners as steps on from the one before; `on`: the first of a line on from the first of the line before, else from 0
function corners(p, n, N, step, on) {
  return [0, 1].map((c) => {
    const o = new Float32Array(N),
      k = c * 3 * N;
    let v = 0,
      first = 0;
    for (const m of n)
      for (let j = 0, at = on ? first : 0; j < m; j++, v++) {
        const z = p[k + v] | (p[k + N + v] << 8) | (p[k + 2 * N + v] << 16);
        at += z & 1 ? -(z + 1) / 2 : z / 2;
        if (!j) first = at;
        o[v] = at / step;
      }
    return o;
  });
}
export function roads(b) {
  const [step, m, N] = new Uint32Array(b, 0, 3),
    n = new Uint16Array(b, 12, m),
    p = new Uint8Array(b, 12 + m * 2),
    [c, f, w] = [0, 1, 2].map((i) => p.subarray(i * m, (i + 1) * m)),
    h = p.subarray(3 * m, 3 * m + N),
    [x, y] = corners(p.subarray(3 * m + N), n, N, step, true);
  return { n, c, f, w, x, y, h };
}
export function unpack(b) {
  const [step, nr, nn, N] = new Uint32Array(b, 0, 4),
    r = new Uint16Array(b, 16, nr),
    n = new Uint16Array(b, 16 + nr * 2, nn),
    p = new Uint8Array(b, 16 + (nr + nn) * 2),
    [x, y] = corners(p, n, N, step, false);
  return { r, n, x, y };
}
