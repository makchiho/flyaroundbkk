// Which files the map is drawn from, square by square: Bangkok's own (data/) where it lies, the country's (th/) everywhere else. For the
// worker that draws (ink-worker.js) and the one that finds ways (desk-worker.js); each keeps what it has read for a while.
import { table, grab } from '../../data.js';
import { CITY } from '../../city.js';
import { own } from '../../border.js';
import { INK, shown } from './ink.js';
import { linesOf, mainLines, TILE, WEST, SOUTH } from './roads.js';
import { mapIndex, mapTile, has, farView } from '../../land/mapfiles.js';
import * as land from '../../land/files.js';
import { relief, shores } from './relief.js';
import { netFiles, landOf, LAND } from './nets.js';
import { areas } from './areas.js';
export const base =
  typeof document === 'undefined' ? new URL('../../../', import.meta.url).href : new URL('./', document.baseURI).href;
land.setRoot(base + 'th/land/');
const inTown = own;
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
const country = recall(1, () => mapIndex(base + 'th/map/').then(() => true, () => false)), // prettier-ignore
  nets = netFiles(base + 'th/net/');
/** One map tile of 5 km, cut into its sixteen squares of 1250 m: [{ E, N, roads, houses }], or [] where there is nothing */
export const tile = recall(30, async (key) => {
  const [a, b] = key.split('_').map(Number);
  let T;
  if (inTown(a, b)) {
    const I = await index(0);
    if (I && !I.files.includes?.(key) && !I.files[key]) return [];
    T = await table(`${base}data/t${key}.png`);
  } else if (!(await country(0)) || !has(a, b) || !(T = await mapTile(a, b))) return [];
  const cells = [];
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
/** Provinces and districts, see areas.js; null where they are not to be had */
export const borders = recall(1, () => areas(base + 'th/areas.png').catch(() => null));

// ---- the ground ----
// 20 km, 80 km or the whole country, whichever is just fine enough: { E, N, w, h metres, pic a canvas }
const there = recall(1, () => grabJson('th/land/index.json')),
  KINDS = {
    g: { side: 20000, read: land.tile, list: 'tiles' },
    m: { side: 80000, read: land.wide, list: 'wide' },
  },
  canvasOf = (P) => {
    const c = new OffscreenCanvas(P.w, P.h);
    c.getContext('2d').putImageData(new ImageData(P.data, P.w, P.h), 0, 0);
    return c;
  };
// where no square of the same kind lies beside it, a picture fades out towards that side, into the coarser one below it
const soften = ({ w, h, data }, beside) => {
  const W = !beside(-1, 0),
    E = !beside(1, 0),
    N = !beside(0, 1),
    S = !beside(0, -1),
    band = w * 0.14,
    ease = (t) => (t >= 1 ? 1 : t * t * (3 - 2 * t));
  if (!(W || E || N || S)) return;
  for (let y = 0; y < h; y++) {
    const v = ease((N ? y : band) / band) * ease((S ? h - 1 - y : band) / band);
    for (let x = 0; x < w; x++)
      data[(y * w + x) * 4 + 3] *= v * ease((W ? x : band) / band) * ease((E ? w - 1 - x : band) / band);
  }
};
let coarse = null; // the whole country, once it has been painted: it serves until the finer hills are ready
const ground = recall(14, async (key) => {
  const I = await there(0);
  if (key === 'far') {
    if (I && !I.far) return null;
    const T = await land.far();
    if (!T) return null;
    return (coarse = {
      E: T.c.e,
      N: T.c.n,
      w: T.c.step * (T.c.cols - 1),
      h: T.c.step * (T.c.rows - 1),
      pic: canvasOf(relief(T, 1000)),
    });
  }
  const [kind, name] = key.split(' '),
    K = KINDS[kind];
  if (I && !I[K.list]?.includes(name)) return null;
  const [a, b] = name.split('_').map(Number),
    T = await K.read(a, b);
  if (!T) return null;
  T.size = K.side;
  const E = land.WEST + a * K.side,
    N = land.SOUTH + b * K.side;
  const P = relief(T);
  if (I?.[K.list]) soften(P, (x, y) => I[K.list].includes(`${a + x}_${b + y}`));
  return { E, N, w: K.side, h: K.side, pic: canvasOf(P), wet: kind === 'g' ? shores(T, E, N) : null };
});
const grounds = async (E0, N0, E1, N1, k) => {
  if (typeof OffscreenCanvas === 'undefined') return [];
  const some = (kind) => {
      const s = KINDS[kind].side;
      return Promise.all(
        range((E0 - WEST) / s, (E1 - WEST) / s).flatMap((a) =>
          range((N0 - SOUTH) / s, (N1 - SOUTH) / s).map((b) => ground(`${kind} ${a}_${b}`).catch(() => null)),
        ),
      ).then((L) => L.filter(Boolean));
    },
    kind = k < 48 ? 'g' : k < 320 ? 'm' : null,
    fine = kind ? await some(kind) : [],
    // what is not there that finely shows the next coarser picture
    s = KINDS[kind]?.side,
    whole =
      kind && fine.length >= range((E0 - WEST) / s, (E1 - WEST) / s).length * range((N0 - SOUTH) / s, (N1 - SOUTH) / s).length,
    middle = whole || kind !== 'g' ? [] : await some('m'),
    all = whole && k <= 24 ? null : await ground('far').catch(() => null);
  return [all, ...middle, ...fine].filter(Boolean);
};
const layDown =
  (L) =>
  (g, { E, N, k, size, s }) => {
    const f = s / k;
    g.fillStyle = L.length && k > 24 ? INK.water : INK.land;
    g.fillRect(0, 0, size * s, size * s);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    for (const q of L) g.drawImage(q.pic, (q.E - E) * f, (N - q.N - q.h) * f, q.w * f + 0.6, q.h * f + 0.6);
  };

// ---- the roads between two corners ----
// the main roads of the whole country by squares of 20 km, coarser and coarser classes further out
const byLand = recall(1, async () => {
  const M = await nets.main();
  if (!M) return null;
  const G = new Map();
  for (let e = 0; e < M.edges; e++) {
    const x = M.px.subarray(M.at[e], M.at[e + 1]),
      y = M.py.subarray(M.at[e], M.at[e + 1]),
      l = { x, y, c: M.c[e], f: M.f[e], w: [22, 16, 13, 10, 8][M.c[e]] || 6 },
      key = landOf(x[0], y[0]).join('_');
    (G.get(key) ?? G.set(key, []).get(key)).push(l);
  }
  return G;
});
const farLines = recall(8, async (key) => {
  const [X, Z] = key.split('_').map(Number),
    V = (await country(0)) && (await farView(X, Z).catch(() => null));
  if (!V?.major) return [];
  const L = mainLines(V.major);
  for (const l of L) {
    // there x and y count from the middle of the frame
    l.x = Float32Array.from(l.x, (v) => v + X * 80000);
    l.y = Float32Array.from(l.y, (v) => v - Z * 80000);
    box(l);
  }
  return L;
});
const netLines = recall(8, async (key) => {
  const F = await nets.file(key).catch(() => null);
  if (!F) return [];
  const L = [];
  for (let e = 0; e < F.edges; e++) {
    if (F.cls[e] > 4) continue;
    const a = F.first[e],
      n = F.first[e + 1] - a + 2,
      x = new Float32Array(n),
      y = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const at = i ? null : F.from[e],
        end = i === n - 1 ? F.to[e] : at;
      x[i] = (end === null ? F.px[a + i - 1] : F.x[end]) / 10;
      y[i] = (end === null ? F.py[a + i - 1] : F.y[end]) / 10;
    }
    L.push(box({ x, y, c: F.cls[e], f: F.flags[e] & 3, w: [22, 16, 13, 10, 8][F.cls[e]] }));
  }
  return L;
});
async function distant(E0, N0, E1, N1, k) {
  const [a0, b0] = landOf(E0, N0),
    [a1, b1] = landOf(E1, N1),
    G = await byLand(0).catch(() => null);
  if (G) {
    const L = [];
    for (let a = a0 - 1; a <= a1 + 1; a++)
      for (let b = b0 - 1; b <= b1 + 1; b++) for (const l of G.get(a + '_' + b) || []) if (shown(l.c, k)) L.push(l);
    return L;
  }
  // until that is there: Bangkok's own main roads, and what the squares of the country hold
  const L = [main(0).then((M) => M.lines)];
  if (k < 60)
    for (let a = a0; a <= a1; a++)
      for (let b = b0; b <= b1; b++) (a < 0 || b < 0 || a > 3 || b > 2) && L.push(netLines(a + '_' + b));
  if (k < 600)
    for (const X of range(E0 / 80000 + 0.5, E1 / 80000 + 0.5))
      for (const Z of range(-N1 / 80000 + 0.5, -N0 / 80000 + 0.5)) L.push(farLines(X + '_' + Z));
  const R = await Promise.all(L.map((p) => p.catch(() => [])));
  return R.flat().filter((l) => touches(l.box, E0, N0, E1, N1));
}
/**
 * Everything there is to draw between two corners at k metres to a pixel. Hills and borders take the longest and need not be waited for:
 * D.late() fetches them and puts them into D, whenever whoever draws has time for it
 */
export async function gather(E0, N0, E1, N1, k) {
  const pad = 12 * k + 20,
    D = { roads: [], houses: [], water: [], parks: CITY.parks || [], base: null, wet: [], borders: null, late: null },
    old = E1 > WEST && E0 < WEST + 70000 && N1 > SOUTH && N0 < SOUTH + 60000, // where Bangkok's own files lie
    hills = async () => {
      const [L, A] = await Promise.all([grounds(E0, N0, E1, N1, k), k > 6 ? borders(0) : null]);
      if (L.length) D.base = layDown(L);
      // the shores themselves are finer than any picture of them; Bangkok has its own
      if (k <= 24)
        D.wet = L.filter((q) => q.wet && !(q.E >= WEST && q.E < WEST + 70000 && q.N >= SOUTH && q.N < SOUTH + 60000)).map((q) => q.wet); // prettier-ignore
      const seen = (l) => l.filter((q) => touches(q.box, E0, N0, E1, N1));
      if (A) D.borders = [k < 96 ? seen(A.districts) : [], seen(A.provinces)];
      D.late = null;
    };
  D.late = hills;
  // away from Bangkok a map without its hills is an empty sheet: there the coarse ones are worth the wait, which is once
  if (!coarse && !old) await ground('far').catch(() => null);
  if (coarse) D.base = layDown([coarse]);
  const W = old || k > 24 ? water(0).catch(() => []) : [];
  if (k <= 8 && !(old && k > 4)) {
    const T = await Promise.all(
      range((E0 - pad - WEST) / TILE, (E1 + pad - WEST) / TILE).flatMap((a) =>
        range((N0 - pad - SOUTH) / TILE, (N1 + pad - SOUTH) / TILE).map((b) => tile(a + '_' + b).catch(() => [])),
      ),
    );
    for (const c of T.flat()) {
      if (c.E > E1 + pad || c.E + 1250 < E0 - pad || c.N > N1 + pad || c.N + 1250 < N0 - pad) continue;
      D.roads.push(...c.roads);
      if (k <= 2) D.houses.push(c.houses);
    }
  } else D.roads = await distant(E0 - pad, N0 - pad, E1 + pad, N1 + pad, k);
  const big = (w) => w.box[2] - w.box[0] > k * 1.5 || w.box[3] - w.box[1] > k * 1.5;
  D.water = (await W).filter((w) => touches(w.box, E0, N0, E1, N1) && big(w));
  return D;
}
const range = (a, b) => {
  const L = [];
  for (let i = Math.floor(a); i <= Math.floor(b); i++) L.push(i);
  return L;
};
