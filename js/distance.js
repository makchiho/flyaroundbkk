// In a worker: the far view of a frame of 80 km, main roads and large buildings only, made ready for js/horizon.js. Everything comes sorted by
// the squares of 5 km of the map tiles, because each square gives way to its own tile when that has arrived.
//
//   sky    { 'a_b': { a, b, ag } }   the boxes of js/shade/box.js, places counted over the 5 km
//   major  { 'a_b': { g, d } }       ribbons of road and decks, x and z in metres from the middle of the frame
import { SIDE } from './land/frame.js';
import { own } from './country.js';
import { BRIDGE, TUNNEL } from './roadbed.js';
const WEST = -25500,
  SOUTH = -30000,
  TILE = 5000,
  STEP = 90; // metres between the points of a road where the ground is not level
const soup = () => ({ p: [], n: [], a: [], i: [] });
const square = (E, N) => [Math.floor((E - WEST) / TILE), Math.floor((N - SOUTH) / TILE)];
// at: height of the land in country metres, good enough for the distance; looms(E, N, high): whether the box of a house
// stays where a place made by hand has its own (js/th/pads.js). Else a tower of the map would stand there until the near tile comes
export async function distance(X, Z, { farView, at, looms }, { ribbons, worth }) {
  const T = await farView(X, Z);
  if (!T) return null;
  const E0 = X * SIDE,
    N0 = -Z * SIDE,
    sky = {},
    major = {},
    out = { sky, major, bytes: T.bytes, tr: [] };
  const S = T.sky,
    G = new Map();
  for (let i = 0; i < (S?.x.length || 0); i++) {
    const [a, b] = square(E0 + S.x[i], N0 + S.y[i]),
      k = a + '_' + b;
    if (own(a, b)) continue; // Bangkok's have their own file
    if (looms && !looms(E0 + S.x[i], N0 + S.y[i], S.h[i] / 20)) continue;
    G.has(k) ? G.get(k).push(i) : G.set(k, [i]);
  }
  for (const [k, L] of G) {
    const [a, b] = k.split('_').map(Number),
      o = { a: new Uint16Array(L.length * 4), b: new Uint16Array(L.length * 4), ag: new Float32Array(L.length * 2) };
    L.forEach((i, j) => {
      const E = E0 + S.x[i],
        N = N0 + S.y[i];
      o.a[j * 4] = ((E - WEST) / TILE - a) * 65535;
      o.a[j * 4 + 1] = ((N - SOUTH) / TILE - b) * 65535;
      o.a[j * 4 + 2] = S.l[i];
      o.a[j * 4 + 3] = S.w[i];
      o.b[j * 4] = S.a[i];
      o.b[j * 4 + 1] = S.h[i];
      o.b[j * 4 + 2] = S.c[i];
      o.b[j * 4 + 3] = S.b[i] * 256 + S.k[i];
      o.ag[j * 2] = at(E, N);
      o.ag[j * 2 + 1] = 12; // these heights are rough, so the foot goes well down
    });
    sky[k] = o;
    out.tr.push(o.a.buffer, o.b.buffer, o.ag.buffer);
  }
  const M = T.major,
    R = new Map();
  for (let i = 0, v = 0; i < (M?.n.length || 0); i++) {
    const n = M.n[i],
      from = v;
    v += n;
    if (n < 2 || M.f[i] & TUNNEL) continue;
    const m = from + (n >> 1),
      o = n === 2 ? from : m, // of two points neither is the middle
      [a, b] = square(E0 + (M.x[m] + M.x[o]) / 2, N0 + (M.y[m] + M.y[o]) / 2);
    if (own(a, b)) continue;
    const x = [],
      y = [],
      h = [],
      put = (p, q, t) => {
        x.push(M.x[p] + (M.x[q] - M.x[p]) * t);
        y.push(M.y[p] + (M.y[q] - M.y[p]) * t);
        h.push((M.h[p] + (M.h[q] - M.h[p]) * t) / 4);
      };
    put(from, from, 0);
    for (let p = from + 1; p < v; p++) {
      const s = Math.max(1, Math.round(Math.hypot(M.x[p] - M.x[p - 1], M.y[p] - M.y[p - 1]) / STEP));
      for (let j = 1; j <= s; j++) put(p - 1, p, j / s);
    }
    const g = x.map((q, j) => at(E0 + q, N0 + y[j])),
      e = g.length - 1;
    // a bridge hangs on the line from bank to bank
    if (M.f[i] & BRIDGE) for (let j = 0; j <= e; j++) h[j] += Math.max(0, g[0] + ((g[e] - g[0]) * j) / e - g[j]);
    const L = { x, y, h: h.some((q) => q > 0) ? h : null, g, w: M.w[i] / 10, c: M.c[i], f: M.f[i] },
      k = a + '_' + b;
    (R.get(k) || R.set(k, []).get(k)).push({ ...L, ...worth(L, 1.5, 1.5) });
  }
  for (const [k, L] of R) {
    const o = { g: soup(), e: soup(), far: true };
    for (const l of L.sort((p, q) => p.c - q.c)) ribbons(l, o);
    major[k] = {};
    for (const s of ['g', 'e'])
      if (o[s].i.length) {
        const q = o[s],
          f = { p: Float32Array.from(q.p), n: null, a: Float32Array.from(q.a), i: Uint32Array.from(q.i) };
        major[k][s === 'e' ? 'd' : s] = f;
        out.tr.push(f.p.buffer, f.a.buffer, f.i.buffer);
      }
  }
  return out;
}
