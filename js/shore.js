// The shores of all water: { r: rings to a shape, n: corners to a ring, x, y: plan metres }, from the small copy of data/water.png where the city
// has one (CITY.shore, made by tools/shore.mjs), else from that file.
import { grab, table } from './data.js';
import { CITY } from './city.js';
export async function shores(base) {
  if (CITY.shore)
    try {
      const r = await grab(new URL(`../${CITY.shore}`, import.meta.url).href);
      if (!r.ok) throw new Error(r.url + ' ' + r.status);
      return unpack(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    } catch (e) {
      console.warn('shores', e.message);
    }
  return table(base + 'water.png');
}
export function unpack(b) {
  const [step, nr, nn, N] = new Uint32Array(b, 0, 4),
    r = new Uint16Array(b, 16, nr),
    n = new Uint16Array(b, 16 + nr * 2, nn),
    p = new Uint8Array(b, 16 + (nr + nn) * 2),
    [x, y] = [0, 1].map((c) => {
      const o = new Float32Array(N),
        k = c * 3 * N;
      let v = 0;
      for (const m of n)
        for (let j = 0, at = 0; j < m; j++, v++) {
          const z = p[k + v] | (p[k + N + v] << 8) | (p[k + 2 * N + v] << 16);
          at += z & 1 ? -(z + 1) / 2 : z / 2;
          o[v] = at / step;
        }
      return o;
    });
  return { r, n, x, y };
}
