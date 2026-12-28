// The shapes of the park's ground: the flat sheet, mound, banks, decks of the bridges and the cycle lane, and the list of its trees. Built in the
// yard (yard.js), drawn by ground.js. No drawing code in here.
import earcut from '../../../lib/earcut.js';
import { ready } from '../ready.js';
import * as PLAN from './plan.js';
import { PLAZA, PITS, SHADE_TREES, CIRCLE, read, rows, LOOP, BRIDGES, deck, mound, onBridge, edge, shoreline } from './lay.js';
const pack = (o) => {
  const q = { p: Float32Array.from(o.p), i: o.p.length > 196000 ? Uint32Array.from(o.i) : Uint16Array.from(o.i) };
  for (const k of ['n', 'e', 'k']) if (o[k]) q[k] = Float32Array.from(o[k]);
  return ready(q);
};
export function flat() {
  const p = [],
    I = [];
  for (const P of [read(PLAN.PARK[0]), PLAZA]) {
    const k = p.length / 3;
    p.push(...P.flatMap(([x, y]) => [x, 0, -y]));
    I.push(...earcut(P.flat()).map((i) => i + k));
  }
  return pack({ p, i: I });
}
// a ribbon along the cycle lane; on the bridges it climbs with the deck
// its points, itself, and the pieces on the bridges, see solid()
export function lane() {
  const strip = (P, lift, u0) => {
    const o = { p: [], n: [], e: [], i: [] };
    let u = u0;
    P.forEach(([x, y], i) => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(P.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = -(b[1] - a[1]) / l,
        ny = (b[0] - a[0]) / l;
      if (i) u += Math.hypot(x - P[i - 1][0], y - P[i - 1][1]);
      for (const w of [1.25, -1.25]) {
        o.p.push(x + nx * w, lift ? Math.max(onBridge(x, y), 0.06) + 0.012 : 0, -(y + ny * w));
        o.n.push(0, 1, 0);
        o.e.push(u, w);
      }
      if (i) o.i.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    });
    return o;
  };
  // evenly spaced and rounded
  const Q = [];
  for (let i = 0; i + 1 < LOOP.length; i++) {
    const g = (j) => LOOP[(j + LOOP.length - 1) % (LOOP.length - 1)],
      [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)],
      n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      Q.push(
        [0, 1].map(
          (z) =>
            0.5 *
            (2 * b[z] +
              (c[z] - a[z]) * t +
              (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t * t +
              (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t * t * t),
        ),
      );
    }
  }
  // the map's few points make the lane swerve; a rider would cut those corners
  for (let k = 0; k < 7; k++)
    Q.splice(0, Q.length, ...Q.map((q, i) => [0, 1].map((z) => q[z] * 0.4 + (Q.at(i - 1)[z] + Q[(i + 1) % Q.length][z]) * 0.3)));
  Q.push(Q[0]);
  const low = strip(Q, false, 0);
  low.k = low.n.map(() => 3).slice(0, low.p.length / 3);
  // and again over the bridges
  const all = { p: [], n: [], e: [], i: [] };
  const fine = Q.slice(1).flatMap((q, i) => [0, 1, 2, 3].map((k) => [0, 1].map((z) => Q[i][z] + ((q[z] - Q[i][z]) * k) / 4))),
    over = fine.map(([x, y]) => onBridge(x, y) > 0);
  // from one step before a bridge to one step behind it
  for (let i = 0; i < fine.length; i++) {
    if (!over[i]) continue;
    let j = i;
    while (over[j + 1]) j++;
    const s = strip(fine.slice(Math.max(0, i - 1), j + 2), true, i),
      k = all.p.length / 3;
    for (const key of ['p', 'n', 'e']) all[key].push(...s[key]);
    all.i.push(...s.i.map((v) => v + k));
    i = j;
  }
  return { Q, low: pack(low), raised: all };
}
// mound, banks, decks and the lane on the bridges: real shapes with the same skin, drawn as one
export function solid(parts) {
  const o = { p: [], n: [], e: [], i: [], k: [] };
  parts.forEach((s, kind) => {
    const k = o.k.length;
    for (const key of ['p', 'n', 'e']) for (const v of s[key]) o[key].push(v);
    for (const v of s.i) o.i.push(v + k);
    for (let i = 0; i < s.p.length / 3; i++) o.k.push(kind);
  });
  return pack(o);
}
export function hills() {
  const o = { p: [], n: [], e: [], i: [] },
    x0 = 1118,
    y0 = -1504,
    s = 4,
    nx = 37,
    ny = 26;
  const id = new Map();
  const v = (i, j) => {
    const k = i + j * 100;
    if (id.has(k)) return id.get(k);
    const x = x0 + i * s,
      y = y0 + j * s,
      h = mound(x, y),
      e = 0.6,
      a = mound(x + e, y) - mound(x - e, y),
      b = mound(x, y + e) - mound(x, y - e),
      l = Math.hypot(a, 2 * e, b);
    o.p.push(x, h - 0.012, -y);
    o.n.push(-a / l, (2 * e) / l, b / l);
    o.e.push(0, 0);
    id.set(k, o.p.length / 3 - 1);
    return o.p.length / 3 - 1;
  };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const c = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ];
      if (!c.some(([a, b]) => mound(x0 + a * s, y0 + b * s) > 0)) continue;
      const [p, q, r, t] = c.map(([a, b]) => v(a, b));
      o.i.push(p, q, r, p, r, t);
    }
  return o;
}
const ROLL = [0, 0.24, 0.52]; // how far the turned edge of the lawn leans: rounded, so that no crease shows against the light
// down the bank: metres from the waterline towards the water, height, share of the way down
const BANK = [
  [-0.35, 0.012, 0],
  [0, 0.02, 0.05],
  [1.0, -0.62, 0.42],
  [1.7, -1.26, 0.63],
  [1.78, -1.14, 0.66],
  [2.15, -1.18, 0.78],
  [2.3, -1.95, 1],
];
export function banks() {
  const o = { p: [], n: [], e: [], i: [] };
  for (const R of shoreline()) {
    const n = R.length;
    let u = 0;
    for (let i = 0; i <= n; i++) {
      const [x, y, ox, oy] = R[i % n],
        a = R[(i + n - 1) % n],
        b = R[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        m = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
        q = o.p.length / 3;
      if (i) u += Math.hypot(x - a[0], y - a[1]);
      // level grass from the old outline to the new
      o.p.push(ox - m[0] * 0.25, 0.008, -(oy - m[1] * 0.25));
      o.n.push(0, 1, 0);
      o.e.push(u, 0);
      BANK.forEach(([d, h, t], k) => {
        o.p.push(x + m[0] * d, h, -(y + m[1] * d));
        const [d0, h0] = BANK[Math.max(k - 1, 0)],
          [d1, h1] = BANK[Math.min(k + 1, BANK.length - 1)],
          s = Math.hypot(d1 - d0, h1 - h0),
          e = ROLL[k] ?? Math.min(0.9, (h0 - h1) / s);
        o.n.push(m[0] * e, Math.sqrt(1 - e * e), -m[1] * e);
        o.e.push(u, t);
      });
      const w = BANK.length + 1;
      if (i) for (let k = 0; k + 1 < w; k++) o.i.push(q + k - w, q + k, q + k + 1, q + k - w, q + k + 1, q + k + 1 - w);
    }
  }
  return o;
}
export function decks() {
  const o = { p: [], n: [], e: [], i: [] };
  for (const b of BRIDGES) {
    if (b.kind === 'wood') continue;
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 * b.l - b.l,
        h = deck(b, u) - 0.03,
        g = (deck(b, u + 0.1) - deck(b, u - 0.1)) / 0.2,
        l = Math.hypot(1, g),
        k = o.p.length / 3;
      for (const w of [b.w / 2, -b.w / 2]) {
        o.p.push(b.x + b.c * u - b.s * w, h, -(b.y + b.s * u + b.c * w));
        o.n.push((-g / l) * b.c, 1 / l, (g / l) * b.s);
        o.e.push(u, w);
      }
      if (i) o.i.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  return o;
}
// a tree is x, y, height, kind; the circle in the forecourt gets a ring of palms round a spreading fig
export const trees = () => {
  const K = PLAN.KINDS.split(' '),
    id = Object.fromEntries(K.map((k, i) => [k, i])),
    ways = [PLAN.ROADS, PLAN.PATHS].map((L) =>
      L.map(read).map((P) => {
        const X = P.map((p) => p[0]),
          Y = P.map((p) => p[1]);
        return [P, Math.min(...X) - 5, Math.max(...X) + 5, Math.min(...Y) - 5, Math.max(...Y) + 5];
      }),
    ),
    off = (L, x, y) => L.reduce((d, [P, a, b, c, e]) => (x < a || x > b || y < c || y > e ? d : Math.min(d, edge(P, x, y))), 99);
  // the view from the lawn to the bandstand stays open
  const L = rows(PLAN.TREES)
      .filter(([x, y]) => {
        const u = (x - 1437.6) * 0.92 + (y + 1571) * 0.39,
          v = (y + 1571) * 0.92 - (x - 1437.6) * 0.39;
        return !(v > 0 && v < 36 && Math.abs(u) < 17);
      })
      // Old rain trees arch over the roads, their lowest boughs well above a head; nothing hangs into the way
      .map((t, i) => {
        const [x, y, h, k] = t,
          low = ['fig', 'tamarind', 'mango', 'shower'].includes(K[k]),
          r = (i * 0.618034) % 1,
          road = off(ways[0], x, y),
          path = road < 6 ? 99 : off(ways[1], x, y);
        if (!low && !['rain', 'rain2', 'angsana', 'flame', 'trumpet'].includes(K[k])) return t;
        if (road < 4.5) {
          const kind =
              !low && K[k] !== 'trumpet' && r < 0.7
                ? K[k]
                : r < 0.42
                  ? 'rain'
                  : r < 0.74
                    ? 'rain2'
                    : r < 0.94
                      ? 'angsana'
                      : 'flame',
            tall = { rain: 16.5, rain2: 15.5, angsana: 20, flame: 13 }[kind];
          return [x, y, Math.min(24, Math.max(h * 1.08, tall + 3.2 * ((i * 0.7549) % 1))), id[kind], i % 3 ? 2 : 4];
        }
        if (path < 3.5) {
          const kind = low ? (r < 0.4 ? 'rain' : r < 0.7 ? 'rain2' : r < 0.85 ? 'angsana' : 'flame') : K[k];
          return [
            x,
            y,
            Math.max(h, { rain: 12, rain2: 11, angsana: 14.5, flame: 9.5, trumpet: 13 }[kind] + 2 * ((i * 0.7549) % 1)),
            id[kind],
            3,
          ];
        }
        return t;
      }),
    [x, y] = CIRCLE;
  for (let i = 0; i < 8; i++)
    L.push([x + 6.8 * Math.cos(i * 0.785), y + 6.8 * Math.sin(i * 0.785), 13 + (i % 3) * 0.6, id.royal]);
  L.push([x, y, 9.5, id.fig]);
  PITS.forEach(([x, y], i) => L.push([x, y, 6 + (i % 3) * 0.7, id[i % 5 ? 'angsana' : 'flame']]));
  SHADE_TREES.forEach(([x, y], i) => L.push([x, y, 8 + (i % 3), id[i % 2 ? 'angsana' : 'trumpet']]));
  return L;
};
