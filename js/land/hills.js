// The small hills of limestone that the filter of the heights took for roofs and trees, given back: js/land/hills/, one small file for a square
// of 80 km, only where there are any, written by tools/dev/ground/hills/hills.py. Read by js/land/sources.js for whoever asks for heights.
import { table } from './unpack.js';
import { scrap } from '../row.js';
const POINTS = 512, // steps of 39 m along a tile, four tiles to a square
  sheets = new Map();
let squares = null,
  said = false;
// These hills are an extra: a file that is missing, broken or does not answer must never keep the land waiting. Once more tried, then there are none
async function extra(get) {
  try {
    return await get();
  } catch {
    try {
      await new Promise((ok) => setTimeout(ok, 400));
      return await get();
    } catch (e) {
      if (!said) console.warn('land: small hills are left out,', e?.message || e);
      said = true;
      return null;
    }
  }
}
const PATIENCE = 6000; // ms for a file of a few kilobytes
async function sheet(a, b) {
  squares ??= extra(() => import('./hills/list.js').then((m) => m.squares));
  const k = a + '_' + b;
  if (!(await squares)?.has(k)) return null;
  if (!sheets.has(k)) {
    const url = new URL(`./hills/${k}.png`, import.meta.url).href;
    sheets.set(
      k,
      extra(() => table(url, { signal: AbortSignal.timeout(PATIENCE) }).then(boxes)),
    );
  }
  return sheets.get(k);
}
// [{ x, y, w, h: points of the square from its south-west corner, v: what to add, in steps of c.unit metres }]
function boxes({ c: { unit }, b, v }) {
  const out = [];
  for (let i = 0, p = 0; i < b.length; i += 4) {
    const [x, y, w, h] = b.subarray(i, i + 4),
      o = new Uint8Array(w * h);
    for (let r = 0, q = 0; r < h; r++)
      for (let c = 0; c < w; c++, q++, p++) {
        const west = c ? o[q - 1] : 0,
          south = r ? o[q - w] : 0;
        o[q] = west + south - (c && r ? o[q - w - 1] : 0) + (v[p] & 1 ? -((v[p] + 1) >> 1) : v[p] >> 1);
      }
    out.push({ x, y, w, h, v: o, unit });
  }
  scrap(b);
  scrap(v);
  return out;
}
/** Adds to the heights h of tile A, B, n x n of them (513 or 1025) from the south-west corner, what is missing; one metre is `unit` of h */
export async function raise(h, n, A, B, unit = 1) {
  const list = await sheet(Math.floor(A / 4), Math.floor(B / 4));
  if (!list) return h;
  const X = (A & 3) * POINTS,
    Y = (B & 3) * POINTS,
    fine = (n - 1) / POINTS;
  for (const q of list) {
    if (q.x > X + POINTS || q.y > Y + POINTS || q.x + q.w <= X || q.y + q.h <= Y) continue;
    const at = (x, y) => (x < 0 || y < 0 || x >= q.w || y >= q.h ? 0 : q.v[y * q.w + x]),
      // halfway between two points: an even curve through four. Straight on the edges of a tile, where the neighbour may know every other point only
      half = (a, b, c, d) => Math.max(0, (9 * (b + c) - a - d) / 16),
      along = (x, y) =>
        fine === 1 || !(x & 1)
          ? at(x / fine, y)
          : half(at((x - 3) / 2, y), at((x - 1) / 2, y), at((x + 1) / 2, y), at((x + 3) / 2, y));
    const x0 = (q.x - X) * fine,
      y0 = (q.y - Y) * fine;
    for (let y = -fine + 1; y < q.h * fine; y++) {
      const j = y0 + y;
      if (j < 0 || j >= n) continue;
      for (let x = -fine + 1; x < q.w * fine; x++) {
        const i = x0 + x;
        if (i < 0 || i >= n) continue;
        let m;
        if (fine === 1 || !(y & 1))
          m =
            (j === 0 || j === n - 1) && fine > 1 && x & 1
              ? (at((x - 1) / 2, y / fine) + at((x + 1) / 2, y / fine)) / 2
              : along(x, y / fine);
        else {
          const r = (y - 1) / 2;
          m =
            i === 0 || i === n - 1
              ? (along(x, r) + along(x, r + 1)) / 2
              : half(along(x, r - 1), along(x, r), along(x, r + 1), along(x, r + 2));
        }
        if (m) h[j * n + i] += m * unit * q.unit;
      }
    }
  }
  return h;
}
/** The same for a square of 80 km, every fourth point */
export async function raiseWide(h, n, a, b, unit = 1) {
  const list = await sheet(a, b),
    step = (4 * POINTS) / (n - 1);
  if (list)
    for (const q of list)
      for (let y = Math.ceil(q.y / step) * step; y < q.y + q.h; y += step)
        for (let x = Math.ceil(q.x / step) * step; x < q.x + q.w; x += step)
          h[(y / step) * n + x / step] += q.v[(y - q.y) * q.w + x - q.x] * unit * q.unit;
  return h;
}
