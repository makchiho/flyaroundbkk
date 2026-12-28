// The map tiles of the country (th/map/, layout in th/FORMAT.md) for the page, its workers and Node: which squares of 5 km there are, and
// each as the very table js/data.js gives for a tile of Bangkok (c, bx, by ... th), with `names` (of roads: [English, Thai, number]), uses (bu, pu)
// and points beside the road (sx, sy, sk, sq)
// and `bytes`, what came over the line for it: 0 when a neighbour brought it along.
import { bytes } from './unpack.js';
import { plain } from './brands.js';

let base = 'th/map/';
let index = null,
  wait = null;
const packs = new Map(); // address -> { data, head, at }: files of several tiles, kept for a while
let KEEP = 24;
export const keepPacks = (n) => (KEEP = n);
const mod = (v, n) => ((v % n) + n) % n;
const Q = 'abcd';

// url: where th/map/ lies, with a slash at the end, for workers and tests
export function mapIndex(url) {
  if (url) base = url;
  return (wait ??= fetch(base + 'index.json')
    .then((r) => {
      if (!r.ok) throw new Error(r.url + ' ' + r.status);
      return r.json();
    })
    .then((v) => (index = v))
    .catch((e) => {
      wait = null;
      throw e;
    }));
}
// is there anything in map tile a_b? Only after mapIndex()
export const has = (a, b) => fileOf(a, b) !== null;

// the file a tile lies in: a land tile of 4 x 4 tiles is one file, or up to four, or some of those quarters are cut into single tiles
export function fileOf(a, b) {
  const i = mod(a, 4),
    j = mod(b, 4),
    land = `${(a - i) / 4}_${(b - j) / 4}`,
    [mask, cut] = index?.land[land] || [0, 0];
  if (!((mask >> (i + 4 * j)) & 1)) return null;
  if (cut === 16) return land;
  const q = (i >> 1) + 2 * (j >> 1);
  return land + Q[q] + ((cut >> q) & 1 ? Q[(i & 1) + 2 * (j & 1)] : '');
}
async function pack(file) {
  let p = packs.get(file);
  if (!p) {
    p = bytes(base + file + '.png').then((data) => {
      const n = new DataView(data.buffer).getUint32(0, true);
      return { data, fresh: data.packed, head: JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + n))), at: 4 + n };
    });
    packs.set(file, p);
    p.catch(() => packs.delete(file));
  } else {
    packs.delete(file); // the one used last goes to the end
    packs.set(file, p);
  }
  while (packs.size > KEEP) packs.delete(packs.keys().next().value);
  return p;
}
export async function mapTile(a, b) {
  if (!index) await mapIndex();
  const file = fileOf(a, b);
  if (file === null) return null;
  const p = await pack(file),
    [at, n] = p.head[`${a}_${b}`],
    t = unpack(p.data.subarray(p.at + at, p.at + at + n));
  t.bytes = p.fresh;
  p.fresh = 0;
  return t;
}

// The far view of a frame of 80 km (js/land/frame.js: X = O.x / 80000, Z = O.z / 80000): { major, sky }, the tables of data/major.png (classes
// 0 to 3 and rail) and data/sky.png (buildings higher than 25 m or larger than 3000 m2), or null. x is east and y north of the frame's middle.
export async function farView(X, Z) {
  if (!index) await mapIndex();
  if (!index.far?.includes(`${X}_${Z}`)) return null;
  const b = await bytes(`${base}far/${X}_${Z}.png`),
    n = new DataView(b.buffer).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))),
    out = { bytes: b.packed };
  for (const k in head) {
    const [at, size] = head[k],
      t = (out[k] = unpack(b.subarray(4 + n + at, 4 + n + at + size)));
    for (const q of ['x', 'y']) t[q] = Float32Array.from(t[q], (v) => v * t.unit);
  }
  return out;
}

const ALL = {
  H: ['bx', 'by', 'bl', 'bw', 'ba', 'bh', 'bc', 'pn', 'ph', 'pc', 'rn', 'rq', 'tx', 'ty', 'sx', 'sy', 'sq'],
  h: ['px', 'py', 'rx', 'ry'],
  B: ['bb', 'bk', 'bu', 'pr', 'pk', 'pu', 'rc', 'rf', 'rw', 'rh', 'th', 'sk'],
};
// a table from its bytes: header length, JSON header, arrays, 16-bit ones with all low bytes first
export function unpack(b) {
  const n = b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24),
    H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))),
    { n: heads, names, ...rest } = H,
    o = { ...rest, names: (names || []).map((s) => plain(s.split('|'))) }; // c, and whatever else a head says
  for (const k in heads) {
    const [t, off, len] = heads[k],
      q = 4 + n + off;
    if (t === 'B') o[k] = b.slice(q, q + len);
    else if (t === 'f') o[k] = new Float32Array(b.slice(q, q + len * 4).buffer);
    else {
      const v = new Uint16Array(len);
      for (let i = 0; i < len; i++) v[i] = b[q + i] | (b[q + len + i] << 8);
      o[k] = t === 'H' ? v : new Int16Array(v.buffer);
    }
  }
  if (H.d) {
    // lines and outlines are kept as steps from point to point
    sums(o.px, o.pn);
    sums(o.py, o.pn);
    sums(o.rx, o.rn);
    sums(o.ry, o.rn);
  }
  if (!H.c) return o;
  for (const k of ALL.H) o[k] ??= new Uint16Array(0);
  for (const k of ALL.h) o[k] ??= new Int16Array(0);
  for (const k of ALL.B) o[k] ??= new Uint8Array(0);
  return o;
}
function sums(v, count) {
  if (!v) return;
  let i = 0;
  for (const n of count) for (let e = i++ + n; i < e; i++) v[i] += v[i - 1];
}
