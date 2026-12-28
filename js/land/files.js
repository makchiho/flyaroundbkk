// Reads the files of the land (th/land/, described in th/FORMAT.md): heights, water, cover and pictures. Plain functions on typed arrays:
// no three.js, no page, so the page, its workers and Node read them alike. Nothing is kept here; whoever asks keeps what it gets.
// All grids run from the south-west corner eastwards, row after row to the north. Pictures are the exception: north is up.
import { grab, again, table } from '../data.js';
import { scrap } from '../row.js';

export const TILE = 20000, // metres: a land tile A, B
  WIDE = 80000, // a wide square a, b = floor(A / 4), floor(B / 4)
  WEST = -25500, // country metres of the corner of tile 0, 0 and of square 0, 0
  SOUTH = -30000,
  BASE = -100, // heights are whole numbers: metres = BASE + UNIT * number
  UNIT = 0.05;
export const WATER = { none: 0, sea: 1, river: 2, lake: 3, canal: 4, pond: 5 };
let root = new URL('../../th/land/', import.meta.url).href; // from here, not from the page: workers stand in other folders
export const setRoot = (where) => (root = where); // for tests, and workers that stand in another folder

const whole = (A, B) => `${Math.round(A)}_${Math.round(B)}`;
export async function index() {
  const r = await grab(root + 'index.json');
  if (!r.ok) throw new Error('land index ' + r.status);
  return r.json();
}

// ---- unpacking ----
// Every number is kept as the difference from what its neighbours to the west, south and south-west suggest; even: up, odd: down
function unfold(v, cols, out) {
  // (v >> 1) ^ -(v & 1) is that number. The first row and the first column have one neighbour only
  const n = v.length;
  out[0] = (v[0] >> 1) ^ -(v[0] & 1);
  for (let i = 1; i < cols; i++) out[i] = out[i - 1] + ((v[i] >> 1) ^ -(v[i] & 1));
  for (let r = cols; r < n; r += cols) {
    out[r] = out[r - cols] + ((v[r] >> 1) ^ -(v[r] & 1));
    for (let i = r + 1, end = r + cols; i < end; i++)
      out[i] = out[i - 1] + out[i - cols] - out[i - cols - 1] + ((v[i] >> 1) ^ -(v[i] & 1));
  }
  return out;
}
async function sheet(name, only) {
  let t;
  try {
    t = await table(root + name + '.png', undefined, only);
  } catch (e) {
    if (/ 404$/.test(e.message)) return null; // no land there
    throw e;
  }
  return t;
}

// One file holds everything about a tile but its picture. Ask for it once and take from it what you need:
//   const T = await tile(A, B);  if (T) { heights(T), water(T), shore(T), cover(T) }
// only: ['h'] for its 513 x 513 heights alone, a small part of the file
export const tile = (A, B, only) => sheet('g/' + whole(A, B), only);
// A wide square, 80 km. tools/wide.py makes lighter files of them, without their water, which nobody reads, and for a phone with a dot of cover for
// every 78 m; index.json says `slim` and `half` when they are there, and one that is missing all the same is taken from the full ones
export const wide = async (a, b, kind = 'full') => {
  const name = whole(a, b);
  return (kind !== 'full' && (await sheet((kind === 'phone' ? '../half/mg/' : 'ms/') + name))) || sheet('mg/' + name);
};
export const far = () => sheet('far'); // the whole country

// Heights of the ground as it would be without water (see bank() below): Uint16Array n x n, edges shared with the neighbours.
// n = 513 (39.0625 m apart) or 1025 (19.53 m: walls of rock come out better). Wide squares: 513, 156.25 m apart.
// The file holds every other point and what the finer ground adds to an even curve through them.
// The whole region has another shape: T.c.cols x T.c.rows points, T.c.step metres apart, the first at T.c.e, T.c.n (country metres).
export function heights(T, n = 513) {
  if (T.c.cols) return unfold(T.h, T.c.cols, new Uint16Array(T.h.length));
  const m = Math.sqrt(T.h.length),
    h = unfold(T.h, m, new Uint16Array(m * m));
  if (n === m) return h;
  const o = new Uint16Array(n * n),
    curve = (from, step) => {
      // the points between two others, along a line of the finer grid
      let a = o[from],
        b = a,
        c = o[from + 2 * step];
      for (let i = 1; i < n; i += 2) {
        const d = i + 3 < n ? o[from + (i + 3) * step] : c;
        o[from + i * step] = (9 * (b + c) - a - d + 8) >> 4;
        a = b;
        b = c;
        c = d;
      }
    };
  for (let r = 0; r < m; r++) for (let c = 0; c < m; c++) o[2 * r * n + 2 * c] = h[r * m + c];
  scrap(h);
  for (let c = 0; c < n; c += 2) curve(c, n);
  for (let r = 0; r < n; r++) curve(r * n, 1);
  if (T.e) for (let i = 0; i < o.length; i++) if (T.e[i]) o[i] += 8 * (T.e[i] & 1 ? -((T.e[i] + 1) >> 1) : T.e[i] >> 1);
  // straight along the edges, where a neighbour may know every other point only
  for (let i = 1; i < n; i += 2)
    for (const [at, step] of [
      [i, 1],
      [n * (n - 1) + i, 1],
      [i * n, n],
      [i * n + n - 1, n],
    ])
      o[at] = (o[at - step] + o[at + step]) >> 1;
  return o;
}

// The nearest water: height of its surface (numbers like heights) and what it is (WATER; 0 = none within 400 m), 513 x 513
export function water(T) {
  const n = Math.sqrt(T.w.length);
  return { n, level: unfold(T.w, n, new Uint16Array(T.w.length)), kind: unfold(T.t, n, new Uint8Array(T.t.length)) };
}

// What covers the ground, KIND of js/land/index.js and three more: 14 rubber, 15 oil palm, 16 coconut. n x n, points at (i + 0.5) / n.
export function cover(T) {
  const k = T.k,
    n = T.c.pcols || Math.sqrt(k.length),
    o = new Uint8Array(k.length);
  for (let i = 0; i < k.length; i++) o[i] = k[i] ? k[i] - 1 : o[i - n];
  return o;
}

// Shores of the whole region at the points of its heights: steps of 80 metres to the shore, positive on water, no more than 10 km;
// and 1 where the water is the sea.
export function farShore(T) {
  const d = unfold(T.d, T.c.cols, new Uint8Array(T.d.length)),
    m = new Int8Array(d.length);
  for (let i = 0; i < d.length; i++) m[i] = d[i] - 128;
  scrap(d);
  return { d: m, sea: unfold(T.s, T.c.cols, new Uint8Array(T.s.length)) };
}

// Metres to the shore in decimetres, positive on water, worked out from the outlines themselves: exact within 120 m of the shore whatever the
// distance of the points, to a few metres beyond, no more than +-508 m. n x n points of the square that begins `x`, `y` metres from the
// south-west corner of the tile and is `size` wide; points at (i + 0.5) / n, or with nodes: true at i / (n - 1), edges shared.
const NEAR = 120,
  STRIP = 256;
export function shore(T, { n = 2048, x = 0, y = 0, size = TILE, nodes = false } = {}) {
  const step = nodes ? size / (n - 1) : size / n,
    x0 = x + (nodes ? 0 : step / 2),
    y0 = y + (nodes ? 0 : step / 2),
    out = new Int16Array(n * n),
    near = new Float32Array(n * Math.min(n, STRIP)),
    inside = new Uint8Array(near.length),
    m = Math.sqrt(T.d.length),
    d = unfold(T.d, m, new Uint8Array(T.d.length)),
    px = new Float64Array(65536),
    py = new Float64Array(65536);
  // in strips from the south: all at once the two tables take 21 MB
  for (let top = 0; top < n; top += STRIP) {
    near.fill(NEAR * NEAR);
    inside.fill(0);
    outlines(T, { n, x0, y0, step, near, inside, px, py }, top, Math.min(n, top + STRIP));
    rows(d, m, { n, x0, y0, step, near, inside, out }, top, Math.min(n, top + STRIP));
  }
  for (const a of [near, inside, px, py, d]) scrap(a);
  return out;
}
// the outlines drawn into the strip from row `top` to row `end`: near, the square of the metres to the shore, inside, where water begins or ends
function outlines(T, { n, x0, y0, step, near, inside, px, py }, top, end) {
  const reach = NEAR / step;
  let X = 0,
    Y = 0,
    p = 0;
  for (const count of T.rn) {
    for (let i = 0; i < count; i++, p++) {
      X = (X + (T.rx[p] & 1 ? -((T.rx[p] + 1) >> 1) : T.rx[p] >> 1)) & 65535;
      Y = (Y + (T.ry[p] & 1 ? -((T.ry[p] + 1) >> 1) : T.ry[p] >> 1)) & 65535;
      px[i] = (X / 3.2 - 240 - x0) / step;
      py[i] = (Y / 3.2 - 240 - y0) / step;
    }
    const cut = [(-230 - x0) / step, (TILE + 230 - x0) / step, (-230 - y0) / step, (TILE + 230 - y0) / step];
    for (let i = 0, j = count - 1; i < count; j = i++) {
      const ax = px[j],
        ay = py[j],
        bx = px[i],
        by = py[i],
        dx = bx - ax,
        dy = by - ay;
      // inside or not: every edge turns over what lies east of it
      const lo = Math.max(top, Math.ceil(Math.min(ay, by))),
        hi = Math.min(end, Math.ceil(Math.max(ay, by)));
      for (let r = lo; r < hi; r++) {
        const c = Math.max(0, Math.ceil(ax + ((r - ay) * dx) / dy));
        if (c < n) inside[(r - top) * n + c] ^= 1;
      }
      // where the outline was cut off beyond the tile there is no shore
      const e = 1 / step;
      if (dx * dx < e * e * 0.2 && (Math.abs(ax - cut[0]) < e || Math.abs(ax - cut[1]) < e)) continue;
      if (dy * dy < e * e * 0.2 && (Math.abs(ay - cut[2]) < e || Math.abs(ay - cut[3]) < e)) continue;
      const c0 = Math.max(0, Math.ceil(Math.min(ax, bx) - reach)),
        c1 = Math.min(n - 1, Math.floor(Math.max(ax, bx) + reach)),
        r0 = Math.max(top, Math.ceil(Math.min(ay, by) - reach)),
        r1 = Math.min(end - 1, Math.floor(Math.max(ay, by) + reach)),
        len = dx * dx + dy * dy || 1e-9,
        s2 = step * step;
      for (let r = r0; r <= r1; r++) {
        // of a long slanting edge only the points beside it
        let a = c0,
          b = c1;
        if (dx * dx > 0.01 && dy * dy > 0.01) {
          const m = ax + ((r - ay) * dx) / dy,
            w = reach * Math.sqrt(1 + (dx * dx) / (dy * dy)) + 1;
          a = Math.max(a, Math.floor(m - w));
          b = Math.min(b, Math.ceil(m + w));
        }
        for (let c = a, q = (r - top) * n + a; c <= b; c++, q++) {
          let t = ((c - ax) * dx + (r - ay) * dy) / len;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const u = c - ax - t * dx,
            v = r - ay - t * dy,
            d = (u * u + v * v) * s2;
          if (d < near[q]) near[q] = d;
        }
      }
    }
  }
}
// and that strip written out: near the shore by the outlines, further off by the table d of the file, m x m
function rows(d, m, { n, x0, y0, step, near, inside, out }, top, end) {
  const k = (m - 1) / TILE;
  for (let r = top, q = 0; r < end; r++) {
    const fy = Math.min(m - 1.001, Math.max(0, (y0 + r * step) * k)),
      iy = fy | 0,
      v = fy - iy;
    let wet = 0;
    for (let c = 0; c < n; c++, q++) {
      wet ^= inside[q];
      let s = Math.sqrt(near[q]);
      if (s > NEAR * 0.7) {
        const fx = Math.min(m - 1.001, Math.max(0, (x0 + c * step) * k)),
          ix = fx | 0,
          u = fx - ix,
          i = iy * m + ix,
          g = Math.abs((d[i] * (1 - u) + d[i + 1] * u) * (1 - v) + (d[i + m] * (1 - u) + d[i + m + 1] * u) * v - 128) * 4,
          t = (s / NEAR - 0.7) / 0.3;
        s = s * (1 - t) + Math.max(g, NEAR * 0.9) * t;
      }
      out[top * n + q] = (wet ? s : -s) * 10;
    }
  }
}

// ---- where land and water meet ----
// The heights tell how high the bank stands, also over the water beside it: so a cliff keeps its wall up to the very shore, however far apart
// the points are. The ground itself is this: h height of the bank, d metres to the shore (positive on water), w surface of the water,
// sea: 1 for the sea, whose bottom falls gently. The same in GLSL below.
export function bank(h, d, w, sea) {
  if (d <= 0) {
    const t = -d;
    return Math.min(h, w - 0.05 + t * (0.45 + 0.3 * t));
  }
  return w - 0.05 - Math.min(d * (sea ? 0.07 : 0.5), sea ? 9 : 3);
}
export const BANK_GLSL = `float bank(float h, float d, float w, float sea) {
  float t = max(-d, 0.);
  float up = min(h, w - .05 + t * (.45 + .3 * t));
  float down = w - .05 - min(max(d, 0.) * mix(.5, .07, sea), mix(3., 9., sea));
  return d <= 0. ? up : down;
}
`;

// ---- pictures ---- (page and workers only) ImageBitmap, north up; flip: south up, as the other grids
const packed = new Map(); // the last ones as they came, a hundred kilobytes each: paint.js unpacks them again and again
const image = (name, flip) => again(() => unpacked(name, flip));
async function unpacked(name, flip) {
  let b = packed.get(name);
  if (!b) {
    const r = await grab(root + name + '.webp');
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(r.url + ' ' + r.status);
    b = await r.blob();
    while (packed.size >= 16) packed.delete(packed.keys().next().value);
    packed.set(name, b);
  }
  return createImageBitmap(b, {
    imageOrientation: flip ? 'flipY' : 'none',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
}
export const picture = (A, B, flip = false) => image('c/' + whole(A, B), flip); // 2048 x 2048, 9.77 m
export const widePicture = (a, b, flip = false) => image('mc/' + whole(a, b), flip); // 2048 x 2048, 39 m
export const farPicture = (flip = false) => image('far', flip);
