// Which files the map is drawn from, square by square: Bangkok's own (data/) where it lies, the country's (th/) everywhere else. For the
// worker that draws (ink-worker.js) and the one that finds ways (desk-worker.js); each keeps what it has read for a while.
import { table, grab } from '../../data.js';
import { CITY } from '../../city.js';
import { linesOf, mainLines, TILE, WEST, SOUTH } from './roads.js';
export const base =
  typeof document === 'undefined' ? new URL('../../../', import.meta.url).href : new URL('./', document.baseURI).href;
const { grid } = CITY,
  inTown = (a, b) => a >= 0 && b >= 0 && a < grid.nx && b < grid.ny;
/** Remembers the last n answers; one that failed may be asked for again */
export const recall = (n, f) => {
  const M = new Map();
  return (key, ...a) => {
    let v = M.get(key);
    if (v !== undefined) (M.delete(key), M.set(key, v));
    else {
      M.set(key, (v = f(key, ...a)));
      v?.catch?.(() => M.delete(key));
      if (M.size > n) M.delete(M.keys().next().value);
    }
    return v;
  };
};
export const grabJson = (u) => grab(base + u).then((r) => (r.ok ? r.json() : null)).catch(() => null); // prettier-ignore
export const index = recall(1, () => grabJson('data/index.json'));
/** One map tile of 5 km, cut into its sixteen squares of 1250 m: [{ E, N, roads, houses }], or [] where there is nothing */
export const tile = recall(30, async (key) => {
  const [a, b] = key.split('_').map(Number);
  if (!inTown(a, b)) return [];
  const I = await index(0);
  if (I && !I.files.includes?.(key) && !I.files[key]) return [];
  const T = await table(`${base}data/t${key}.png`),
    cells = [];
  let r = 0,
    q = 0;
  const L = linesOf(T, a, b);
  for (let i = 0; i < 16; i++) {
    const c = T.c[i],
      n = c[0] + c[1] + c[2],
      mx = WEST + TILE * a + (i % 4) * 1250,
      my = SOUTH + TILE * b + (i >> 2) * 1250,
      H = {
        x: new Float32Array(n),
        y: new Float32Array(n),
        l: new Float32Array(n),
        w: new Float32Array(n),
        a: new Float32Array(n),
        h: new Float32Array(n),
      };
    for (let j = 0; j < n; j++, q++) {
      H.x[j] = mx + (T.bx[q] / 65535) * 1250;
      H.y[j] = my + (T.by[q] / 65535) * 1250;
      H.l[j] = T.bl[q] / 50;
      H.w[j] = T.bw[q] / 50;
      H.a[j] = (T.ba[q] / 65535) * Math.PI;
      H.h[j] = T.bh[q] / 20;
    }
    cells.push({ E: mx, N: my, houses: H, roads: L.slice(r, (r += c[5])) });
  }
  return cells;
});
/** The main roads by squares of 5 km */
export const main = recall(1, async () => {
  const L = mainLines(await table(base + 'data/major.png')),
    G = new Map();
  for (const l of L) box(l);
  return { lines: L, G };
});
const box = (l) => {
  let a = 1e12, b = 1e12, c = -1e12, d = -1e12; // prettier-ignore
  for (let i = 0; i < l.x.length; i++) {
    if (l.x[i] < a) a = l.x[i];
    if (l.x[i] > c) c = l.x[i];
    if (l.y[i] < b) b = l.y[i];
    if (l.y[i] > d) d = l.y[i];
  }
  l.box = [a, b, c, d];
  return l;
};
export const touches = (b, E0, N0, E1, N1) => b[0] < E1 && b[2] > E0 && b[1] < N1 && b[3] > N0;
/** The outlines of the water: [{ x, y, rings, box }] */
export const water = recall(1, async () => {
  const T = await table(base + 'data/water.png'),
    W = [];
  for (let i = 0, r = 0, v = 0; i < T.r.length; i++) {
    const s = v,
      rings = [0];
    for (let k = 0; k < T.r[i]; k++, r++) rings.push((v += T.n[r]) - s);
    W.push(box({ x: T.x.subarray(s, v), y: T.y.subarray(s, v), rings }));
  }
  return W;
});
/** Everything there is to draw between two corners at k metres to a pixel */
export async function gather(E0, N0, E1, N1, k) {
  const pad = 12 * k + 20,
    D = { roads: [], houses: [], water: [], parks: [], base: null };
  const [W] = await Promise.all([
    water(0).catch(() => []),
    k <= 4
      ? Promise.all(
          range((E0 - pad - WEST) / TILE, (E1 + pad - WEST) / TILE).flatMap((a) =>
            range((N0 - pad - SOUTH) / TILE, (N1 + pad - SOUTH) / TILE).map((b) => tile(a + '_' + b).catch(() => [])),
          ),
        ).then((T) => {
          for (const c of T.flat()) {
            if (c.E > E1 + pad || c.E + 1250 < E0 - pad || c.N > N1 + pad || c.N + 1250 < N0 - pad) continue;
            D.roads.push(...c.roads);
            if (k <= 2) D.houses.push(c.houses);
          }
        })
      : main(0)
          .then((M) => (D.roads = M.lines.filter((l) => touches(l.box, E0 - pad, N0 - pad, E1 + pad, N1 + pad))))
          .catch(() => {}),
  ]);
  D.water = W.filter((w) => touches(w.box, E0, N0, E1, N1) && (w.box[2] - w.box[0] > k * 1.5 || w.box[3] - w.box[1] > k * 1.5));
  D.parks = CITY.parks || [];
  return D;
}
const range = (a, b) => {
  const L = [];
  for (let i = Math.floor(a); i <= Math.floor(b); i++) L.push(i);
  return L;
};
