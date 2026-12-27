// The elevated stations of Bangkok's city trains, as js/th/transit/halls.js builds them: which of them stand just now, and how fine; and the plain slabs
// the map has in their place, which are folded away. Asked by the page and by the workers of the city; no three.js.
import { floorOf, RUN, STAIR } from './halls.js';
let L = null,
  asked = null;
const files = new URL('./data/halls.json', import.meta.url);
export const known = () =>
  (asked ??= fetch(files)
    .then((r) => r.json())
    .then((d) => (L = d))
    .catch((e) => (console.warn('halls', e), (L = []))));
/** the list, if it has come */
export const list = () => L;
let spans = null;
const decks = () =>
  (spans ??= fetch(new URL('./data/viaducts.json', import.meta.url))
    .then((r) => r.json())
    .then((d) => (laid = d))
    .catch((e) => (console.warn('viaducts', e), {})));
let laid = {};
/** the viaducts of the city's trains in cell k of a tile, as the lines js/worker.js makes bridges of; after fold() */
export const viaducts = (tile, k) =>
  (laid[tile]?.cells[k] ?? []).map(([w, c, ...P]) => {
    const pick = (o) => Float32Array.from({ length: P.length / 3 }, (_, i) => P[i * 3 + o] / 10);
    return { x: pick(0), y: pick(1), h: pick(2), w: w / 10, c, f: 4, own: true };
  });
/** parts of piers (js/piers.js) without those that would stand in a station, which has columns of its own; X, Y: where their 0, 0 lies */
export const clear = (parts, X, Y) => {
  const out = [];
  for (let i = 0; i < parts.length; i += 9) {
    const E = parts[i] + X,
      N = parts[i + 1] + Y,
      held = L?.some((o) => {
        const c = Math.cos(o.a),
          s = Math.sin(o.a);
        return Math.abs((E - o.E) * c + (N - o.N) * s) < o.l - 1 && Math.abs((N - o.N) * c - (E - o.E) * s) < o.w + 14;
      });
    if (!held) out.push(...parts.subarray(i, i + 9));
  }
  return Float32Array.from(out);
};
const slabs = () => (L.slabs ??= L.flatMap((o) => o.out));
const on = (x, y) => slabs().some((q) => Math.abs(q[0] - x) < 1.5 && Math.abs(q[1] - y) < 1.5);
/** is this outline of the map one of them? For the far view (js/static.js); known() first */
export const slab = (x, y) => !!L && on(x, y);
/** the same in a tile of the city (T as in js/worker.js, tile '5_6'), before its houses are moved out of the streets */
export async function fold(T, tile) {
  await known();
  // the map's raised tracks make room for viaducts without holes, see viaducts()
  for (const r of (await decks())[tile]?.drop ?? []) T.rw[r] = 0;
  const [fx, fy] = tile.split('_').map(Number),
    x0 = -25500 + fx * 5000,
    y0 = -30000 + fy * 5000;
  if (!slabs().some((q) => q[0] > x0 - 200 && q[0] < x0 + 5200 && q[1] > y0 - 200 && q[1] < y0 + 5200)) return;
  let b = 0,
    p = 0,
    r = 0,
    v = 0;
  for (let k = 0; k < 16; k++) {
    const [n0, n1, n2, np] = T.c[k],
      ox = x0 + (k % 4) * 1250,
      oy = y0 + (k >> 2) * 1250;
    for (const e = b + n0 + n1 + n2; b < e; b++)
      if (T.bl[b] && on(ox + (T.bx[b] / 65535) * 1250, oy + (T.by[b] / 65535) * 1250)) T.bl[b] = T.bw[b] = T.bh[b] = 0;
    for (const e = p + np; p < e; p++)
      for (let q = 0; q < T.pr[p]; q++) {
        const n = T.pn[r++];
        let x = 0,
          y = 0;
        for (let j = 0; j < n; j++) ((x += T.px[v + j] / 20 / n), (y += T.py[v + j] / 20 / n));
        if (!q && on(ox + 625 + x, oy + 625 + y)) {
          for (let j = 1; j < n; j++) ((T.px[v + j] = T.px[v]), (T.py[v + j] = T.py[v]));
          T.ph[p] = 0;
        }
        v += n;
      }
  }
}
/** where the stairs and lifts of stations stand in and near a tile, and the viaducts, as streets that no leg of a bridge may stand in (js/piers.js): [line, x, y] for
 *  Field.add, from the corner of the tile. After fold() */
export function feet(tile) {
  const [fx, fy] = tile.split('_').map(Number),
    x0 = -25500 + fx * 5000,
    y0 = -30000 + fy * 5000,
    out = [];
  for (let k = 0; k < 16; k++) for (const v of viaducts(tile, k)) out.push({ ...v, x: v.x.map((q) => q + ((k % 4) + 0.5) * 1250), y: v.y.map((q) => q + ((k >> 2) + 0.5) * 1250) }); // prettier-ignore
  for (const o of L || []) {
    if (o.E < x0 - 300 || o.E > x0 + 5300 || o.N < y0 - 300 || o.N > y0 + 5300) continue;
    const c = Math.cos(o.a),
      s = Math.sin(o.a),
      run = floorOf(o.up) * RUN + 3.2,
      strip = (a, b, left) => {
        const P = [a, (a + b) / 2, b].map((x) => {
          const y = left + bendOf(o, x);
          return [o.E + x * c - y * s, o.N + x * s + y * c];
        });
        out.push({ x: P.map((q) => q[0] - x0), y: P.map((q) => q[1] - y0), w: STAIR + 0.6, c: 0, h: null });
      };
    for (const [side, , off, x, dir] of o.st) strip(x - dir * 1.2, x + dir * (run + 0.8), side * (o.w + off + STAIR / 2));
    for (const [side, x, off] of o.lf || []) strip(x - 1.4, x + 1.4, side * (o.w + off + STAIR / 2));
  }
  return out;
}
export const bendOf = (o, x) => {
  if (!o.bend) return 0;
  const q = Math.max(0, Math.min(11.999, (x + 120) / 20)),
    i = Math.floor(q);
  return o.bend[i] + (o.bend[i + 1] - o.bend[i]) * (q - i);
};
/** what is to stand: [[metres away, key, station, lod]]; keep(key) for each that may stay. A station is never gone while its other version is made */
export function things(E, N, high, small, wanted, keep) {
  const out = [];
  if (!L) return (known(), out);
  const fine = small ? 220 : 420,
    far = Math.min(14000, (small ? 3500 : 7000) + high * 5);
  L.forEach((o, i) => {
    const d = Math.hypot(o.E - E, o.N - N, high * 0.7),
      a = 'hall ' + i,
      b = 'hall far ' + i;
    if (d > far * 1.1) return;
    const near = d < fine * (wanted.has(a) ? 1.2 : 1),
      [key, other] = near ? [a, b] : [b, a];
    keep(key);
    if (wanted.get(key) !== 'there') keep(other);
    if (!wanted.has(key) && d < far) out.push([near ? d : d + 300, key, o, near ? 0 : 1]);
  });
  return out;
}
