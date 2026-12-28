// Where people have built: roads and houses of the country's map tiles (js/land/mapfiles.js) drawn into a table of 2.44 m, for the worker that says
// what grows where. Nothing grows on a road or in a house, and round a house the earth is trodden.
import { mapIndex, mapTile, has } from './mapfiles.js';
import * as H from './height.js';
import { drop } from './spent.js';
import { scrap } from '../row.js';
import { strip } from '../th/houses/strip.js';
import { kept, covers, soil } from '../th/pads.js';
const { WEST, SOUTH } = H;
export const NEAR = 1, // twenty steps from a house: whatever the map says, no jungle
  YARD = 2,
  VERGE = 3, // the first step beside a road
  TRACK = 4,
  ROAD = 5,
  HOUSE = 6;
// a map tile that has been read out
const spent = (T) => {
  for (const k in T) scrap(T[k]);
};
const SIDE = 5000,
  N = 2048,
  Q = N / SIDE,
  CELL = SIDE / 4,
  FAR = 700; // so far a road may reach into the next tile
export const keep = { most: 5 }; // tables to hold on to, 4 MB each
const tables = new Map();
let ready = null;
// fills a thick line from a to b (metres from the tile's corner), r wide on each side, where nothing higher stands
function line(o, ax, ay, bx, by, r, v) {
  const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - r) * Q)),
    x1 = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + r) * Q)),
    y0 = Math.max(0, Math.floor((Math.min(ay, by) - r) * Q)),
    y1 = Math.min(N - 1, Math.ceil((Math.max(ay, by) + r) * Q)),
    dx = bx - ax,
    dy = by - ay,
    l = dx * dx + dy * dy || 1e-6;
  for (let y = y0; y <= y1; y++) {
    const py = (y + 0.5) / Q - ay;
    for (let x = x0; x <= x1; x++) {
      if (o[y * N + x] >= v) continue;
      const px = (x + 0.5) / Q - ax,
        t = Math.max(0, Math.min(1, (px * dx + py * dy) / l)),
        ex = px - t * dx,
        ey = py - t * dy;
      if (ex * ex + ey * ey < r * r) o[y * N + x] = v;
    }
  }
}
function draw(T) {
  const o = new Uint8Array(N * N);
  o.trees = 0; // one bit for each of the 16 cells whose trees the map has
  let b = 0,
    p = 0,
    ring = 0,
    v = 0;
  for (let k = 0; k < 16; k++) {
    const [c0, c1, c2, np, , , , trees] = T.c[k],
      X = (k % 4) * CELL,
      Y = (k >> 2) * CELL;
    if (trees) o.trees |= 1 << k;
    for (let i = 0; i < c0 + c1 + c2; i++, b++) {
      const x = X + (T.bx[b] / 65535) * CELL,
        y = Y + (T.by[b] / 65535) * CELL,
        a = (T.ba[b] / 65535) * Math.PI,
        l = T.bl[b] / 50,
        w = T.bw[b] / 50,
        long = Math.max(l, w),
        wide = Math.min(l, w),
        s = Math.max(0, long - wide) / 2,
        t = l >= w ? a : a + Math.PI / 2,
        ux = Math.cos(t) * s,
        uy = Math.sin(t) * s;
      line(o, x - ux, y - uy, x + ux, y + uy, wide / 2 + 17, NEAR);
      line(o, x - ux, y - uy, x + ux, y + uy, wide / 2 + 5, YARD);
      line(o, x - ux, y - uy, x + ux, y + uy, wide * 0.6 + 0.6, HOUSE);
    }
    for (let i = 0; i < np; i++, p++)
      for (let q = T.pr[p]; q > 0; q--) {
        const n = T.pn[ring++];
        for (let j = 0; j < n; j++) {
          const m = v + ((j + 1) % n),
            [ax, ay, bx, by] = [T.px[v + j], T.py[v + j], T.px[m], T.py[m]].map((c) => c / 20 + CELL / 2);
          line(o, X + ax, Y + ay, X + bx, Y + by, 17, NEAR);
          line(o, X + ax, Y + ay, X + bx, Y + by, 5, YARD);
          line(o, X + ax, Y + ay, X + bx, Y + by, 1.5, HOUSE);
        }
        v += n;
      }
  }
  roads(o, T, 0, 0);
  return o;
}
// the roads of a tile that lies dx, dy metres further east and north, as far as they reach into this one: many run on across the border
function roads(o, T, dx, dy) {
  let road = 0,
    rv = 0;
  for (let k = 0; k < 16; k++) {
    const X = (k % 4) * CELL + CELL / 2 + dx,
      Y = (k >> 2) * CELL + CELL / 2 + dy;
    for (let i = 0; i < T.c[k][5]; i++, road++) {
      const n = T.rn[road],
        f = T.rf[road],
        r = T.rw[road] / 20;
      if (!(f & (4 | 16 | 32)))
        for (let j = rv; j < rv + n - 1; j++) {
          const ax = X + T.rx[j] / 10,
            ay = Y + T.ry[j] / 10,
            bx = X + T.rx[j + 1] / 10,
            by = Y + T.ry[j + 1] / 10;
          if (Math.max(ax, bx) < -20 || Math.min(ax, bx) > SIDE + 20 || Math.max(ay, by) < -20 || Math.min(ay, by) > SIDE + 20)
            continue;
          line(o, ax, ay, bx, by, r + 1.4, VERGE);
          line(o, ax, ay, bx, by, r + 0.3, f & (8 | 64) ? TRACK : ROAD);
        }
      rv += n;
    }
  }
}
// A road lies whole in the tile of its middle, up to some hundred metres of it in the next one, which knows nothing of it: the pieces that leave
// tile a_b, as [ax, ay, bx, by (metres from its corner), half its width, flags]
const leaving = new Map();
function edges(a, b) {
  const k = a + '_' + b;
  let t = leaving.get(k);
  if (!t) {
    t = has(a, b)
      ? mapTile(a, b).then((T) => {
          const out = T ? over(T) : [];
          spent(T);
          return out;
        })
      : Promise.resolve([]);
    t.catch(() => leaving.delete(k));
  }
  leaving.delete(k);
  leaving.set(k, t);
  while (leaving.size > 40) leaving.delete(leaving.keys().next().value);
  return t;
}
function over(T) {
  const out = [];
  for (let k = 0, road = 0, rv = 0; k < 16; k++)
    for (let i = 0; i < T.c[k][5]; i++, road++) {
      const n = T.rn[road],
        f = T.rf[road],
        r = T.rw[road] / 20,
        X = ((k % 4) + 0.5) * CELL,
        Y = ((k >> 2) + 0.5) * CELL;
      if (!(f & (4 | 16 | 32)))
        for (let j = rv; j < rv + n - 1; j++) {
          const p = [X + T.rx[j] / 10, Y + T.ry[j] / 10, X + T.rx[j + 1] / 10, Y + T.ry[j + 1] / 10];
          if (Math.min(...p) < r + 1.4 || Math.max(...p) > SIDE - r - 1.4) out.push([...p, r, f]);
        }
      rv += n;
    }
  return out;
}
async function whole(a, b) {
  const T = await mapTile(a, b);
  if (!T) return T;
  // the shops and guest houses that js/worker.js puts along the streets behind a beach stand on made ground too
  const w = WEST + a * SIDE,
    s = SOUTH + b * SIDE;
  await H.need(w - 1000, s - 1000, w + SIDE + 1000, s + SIDE + 1000);
  strip(T, w, s, { at: H.at, kind: H.kind });
  const o = draw(T),
    next = [];
  spent(T);
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (i || j) next.push([i * SIDE, j * SIDE, edges(a + i, b + j)]);
  for (const [X, Y, e] of next)
    for (const [ax, ay, bx, by, r, f] of await e.catch(() => [])) {
      line(o, X + ax, Y + ay, X + bx, Y + by, r + 1.4, VERGE);
      line(o, X + ax, Y + ay, X + bx, Y + by, r + 0.3, f & (8 | 64) ? TRACK : ROAD);
    }
  return o;
}
function table(a, b) {
  const k = a + '_' + b;
  let t = tables.get(k);
  if (t === undefined) t = has(a, b) ? whole(a, b) : null;
  tables.delete(k);
  tables.set(k, t);
  while (tables.size > keep.most) {
    const old = tables.keys().next().value;
    drop(tables.get(old));
    tables.delete(old);
  }
  return t;
}
/**
 * -> (E, N) => what is built there, for a box in country metres; or null where nothing is. Its trees(E, N): whether the map brings the trees
 * of that town, as it does for all but villages
 */
export async function built(E0, N0, E1, N1) {
  ready ??= mapIndex(new URL('../../th/map/', import.meta.url).href).then(
    () => true,
    () => false,
  );
  if (!(await ready)) return null;
  const a0 = Math.floor((E0 - WEST) / SIDE),
    b0 = Math.floor((N0 - SOUTH) / SIDE),
    a1 = Math.floor((E1 - WEST) / SIDE),
    b1 = Math.floor((N1 - SOUTH) / SIDE),
    w = a1 - a0 + 1,
    all = [];
  for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) all.push(table(a, b));
  const T = await Promise.all(all.map((p) => Promise.resolve(p).catch(() => null)));
  if (!T.some(Boolean)) return null;
  // what comes over from the tiles next door, where the box is near enough to them for that
  await Promise.all(
    T.map(async (t, i) => {
      if (!t) return;
      const a = a0 + (i % w),
        b = b0 + Math.floor(i / w);
      t.next ??= new Map();
      for (let v = -1; v < 2; v++)
        for (let u = -1; u < 2; u++) {
          if ((!u && !v) || !has(a + u, b + v)) continue;
          const x0 = WEST + (a + u) * SIDE,
            y0 = SOUTH + (b + v) * SIDE;
          if (E1 < x0 - FAR || E0 > x0 + SIDE + FAR || N1 < y0 - FAR || N0 > y0 + SIDE + FAR) continue;
          const k = u + '_' + v;
          if (!t.next.has(k)) t.next.set(k, mapTile(a + u, b + v).then((q) => (q && roads(t, q, u * SIDE, v * SIDE), spent(q)), () => {})); // prettier-ignore
          await t.next.get(k);
        }
    }),
  );
  const at = (E, N_) => {
    const x = E - WEST - a0 * SIDE,
      y = N_ - SOUTH - b0 * SIDE,
      a = Math.floor(x / SIDE),
      b = Math.floor(y / SIDE),
      t = a >= 0 && a < w && b >= 0 ? T[b * w + a] : null;
    if (!t) return 0;
    const v = t[Math.floor((y - b * SIDE) * Q) * N + Math.floor((x - a * SIDE) * Q)];
    // where a place has taken the map's roads away nothing of them stays, and no yard where it says what its ground is
    return v > NEAR && !kept(E, N_, 'road') && ((v >= VERGE && v <= ROAD) || covers(E, N_) || soil(E, N_)) ? 0 : v;
  };
  at.trees = (E, N_) => {
    const i = Math.floor((E - WEST) / CELL) - a0 * 4,
      j = Math.floor((N_ - SOUTH) / CELL) - b0 * 4,
      t = i >= 0 && i < w * 4 && j >= 0 ? T[(j >> 2) * w + (i >> 2)] : null;
    return !!t && !!((t.trees >> ((j & 3) * 4 + (i & 3))) & 1);
  };
  return at;
}
