// Large tables that say the same thing over and over, in a fraction of their memory, and every number in them as quick to find as before. No number changes.
//   tight(k, w)       bytes, w in a row -> { at, of, w, n }: blocks of 4 x 4, each that occurs is kept once. What covers a tile of the land: 4.2 MB -> 0.8
//   byte(t, x, y)     one of them
//   sparse(a, by)     numbers in groups of `by`, most of them all nothing -> { at, of, by }: of[at[group] + i]
//   clear(o)          gives the memory of all lists in o back at once, and of the lists in what o holds
import { scrap } from '../row.js';
const BITS = 19;
export function tight(k, w) {
  const h = Math.ceil(k.length / w),
    bw = (w + 3) >> 2,
    bh = (h + 3) >> 2,
    at = new Uint32Array(bw * bh);
  let of = new Uint32Array(4096 * 4), // a block: four rows of four bytes
    many = 0;
  const slots = new Uint32Array(1 << BITS); // number of the block that lies there, + 1
  const get = (x, y) => (x < w && y < h ? k[y * w + x] : 0),
    row = (x, y) => get(x, y) | (get(x + 1, y) << 8) | (get(x + 2, y) << 16) | (get(x + 3, y) << 24);
  for (let j = 0, q = 0; j < bh; j++)
    for (let i = 0; i < bw; i++, q++) {
      const a = row(i * 4, j * 4) >>> 0,
        b = row(i * 4, j * 4 + 1) >>> 0,
        c = row(i * 4, j * 4 + 2) >>> 0,
        d = row(i * 4, j * 4 + 3) >>> 0;
      let s = Math.imul(Math.imul(Math.imul(a ^ (a >>> 15), 0x2c1b3c6d) ^ b, 0x297a2d39) ^ c, 0x5bd1e995) ^ d;
      s = Math.imul(s ^ (s >>> 13), 0x2c1b3c6d) >>> (32 - BITS);
      for (;;) {
        const n = slots[s];
        if (!n) {
          if (many * 4 === of.length) {
            const more = new Uint32Array(of.length * 2);
            more.set(of);
            scrap(of);
            of = more;
          }
          of[many * 4] = a;
          of[many * 4 + 1] = b;
          of[many * 4 + 2] = c;
          of[many * 4 + 3] = d;
          slots[s] = ++many;
          at[q] = many - 1;
          break;
        }
        const o = (n - 1) * 4;
        if (of[o] === a && of[o + 1] === b && of[o + 2] === c && of[o + 3] === d) {
          at[q] = n - 1;
          break;
        }
        s = (s + 1) & ((1 << BITS) - 1);
      }
    }
  const out = { at: many > 65536 ? at : Uint16Array.from(at), of: new Uint8Array(many * 16), w, n: k.length, bw };
  new Uint32Array(out.of.buffer).set(of.subarray(0, many * 4));
  scrap(of);
  scrap(slots);
  if (out.at !== at) scrap(at);
  return out;
}
export const byte = (t, x, y) => t.of[(t.at[(y >> 2) * t.bw + (x >> 2)] << 4) | ((y & 3) << 2) | (x & 3)];
export function sparse(a, by) {
  const n = a.length / by,
    at = new Uint32Array(n);
  let many = 1; // the first is the one of nothing
  const full = (g) => {
    for (let i = g * by; i < g * by + by; i++) if (a[i] !== 0) return true;
    return false;
  };
  for (let g = 0; g < n; g++) if (full(g)) at[g] = many++ * by;
  const of = new a.constructor(many * by);
  for (let g = 0; g < n; g++) if (at[g]) for (let i = 0; i < by; i++) of[at[g] + i] = a[g * by + i];
  return { at, of, by };
}
export function clear(o) {
  for (const i in o)
    if (ArrayBuffer.isView(o[i])) scrap(o[i]);
    else if (o[i] && typeof o[i] === 'object') clear(o[i]);
}
