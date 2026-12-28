import { CITY } from './city.js';
// The kinds of tree, 32 at the most, and the rule that decides which one stands where.
// H: height of the model in metres. wide: crown radius as a share of the height. bloom: share of these trees in flower.
// Colours are linear reflectance, dark leaf to light leaf (a, b), dark petal to light petal (f, g), and bark (w).
export const SPECIES = [
  { id: 'rain', H: 17, wide: 0.72, bloom: 0, a: [0.03, 0.06, 0.013], b: [0.088, 0.132, 0.03], w: [0.075, 0.062, 0.05] },
  { id: 'rain2', H: 15, wide: 0.84, bloom: 0, a: [0.034, 0.062, 0.014], b: [0.1, 0.138, 0.034], w: [0.07, 0.058, 0.047] },
  { id: 'fig', H: 15, wide: 0.62, bloom: 0, a: [0.016, 0.039, 0.012], b: [0.056, 0.096, 0.027], w: [0.135, 0.122, 0.1] },
  { id: 'tamarind', H: 13, wide: 0.5, bloom: 0, a: [0.034, 0.056, 0.016], b: [0.098, 0.124, 0.036], w: [0.06, 0.052, 0.044] },
  { id: 'mango', H: 9, wide: 0.5, bloom: 0, a: [0.016, 0.042, 0.012], b: [0.078, 0.104, 0.026], w: [0.09, 0.076, 0.06] },
  { id: 'angsana', H: 14, wide: 0.52, bloom: 0, a: [0.026, 0.062, 0.012], b: [0.1, 0.152, 0.028], w: [0.1, 0.085, 0.066] },
  {
    id: 'shrub',
    H: 3,
    wide: 0.62,
    bloom: 0.24,
    a: [0.028, 0.06, 0.014],
    b: [0.108, 0.148, 0.034],
    f: [0.4, 0.02, 0.16],
    g: [0.86, 0.12, 0.42],
    w: [0.08, 0.066, 0.05],
  },
  { id: 'mast', H: 13, wide: 0.16, bloom: 0, a: [0.018, 0.045, 0.012], b: [0.066, 0.122, 0.024], w: [0.1, 0.09, 0.075] },
  {
    id: 'flame',
    H: 10,
    wide: 0.78,
    bloom: 0.62,
    a: [0.03, 0.062, 0.014],
    b: [0.096, 0.15, 0.03],
    f: [0.36, 0.016, 0.006],
    g: [0.92, 0.15, 0.022],
    w: [0.15, 0.135, 0.115],
  },
  {
    id: 'shower',
    H: 9,
    wide: 0.46,
    bloom: 0.72,
    a: [0.03, 0.068, 0.014],
    b: [0.1, 0.16, 0.03],
    f: [0.56, 0.31, 0.01],
    g: [0.96, 0.74, 0.07],
    w: [0.13, 0.118, 0.095],
  },
  {
    id: 'trumpet',
    H: 11,
    wide: 0.44,
    bloom: 0.8,
    a: [0.03, 0.062, 0.016],
    b: [0.098, 0.14, 0.036],
    f: [0.5, 0.15, 0.24],
    g: [0.95, 0.56, 0.64],
    w: [0.12, 0.105, 0.085],
  },
  {
    id: 'frangipani',
    H: 5,
    wide: 0.58,
    bloom: 0.75,
    a: [0.024, 0.056, 0.014],
    b: [0.088, 0.142, 0.03],
    f: [0.78, 0.55, 0.2],
    g: [0.95, 0.9, 0.78],
    w: [0.2, 0.185, 0.16],
  },
  { id: 'bamboo', H: 11, wide: 0.46, bloom: 0, a: [0.048, 0.08, 0.014], b: [0.155, 0.19, 0.045], w: [0.14, 0.16, 0.045] },
  { id: 'coconut', H: 13, wide: 0.33, bloom: 0, a: [0.03, 0.056, 0.012], b: [0.112, 0.136, 0.03], w: [0.16, 0.142, 0.118] },
  { id: 'royal', H: 14, wide: 0.27, bloom: 0, a: [0.022, 0.052, 0.012], b: [0.086, 0.132, 0.028], w: [0.25, 0.238, 0.21] },
  { id: 'banana', H: 4.5, wide: 0.52, bloom: 0, a: [0.038, 0.085, 0.013], b: [0.142, 0.21, 0.04], w: [0.12, 0.13, 0.05] },
  // ---- the country's own (js/land/woods.js says where they grow) ----
  { id: 'rubber', H: 16, wide: 0.27, bloom: 0, a: [0.034, 0.074, 0.013], b: [0.128, 0.19, 0.034], w: [0.27, 0.25, 0.215] },
  { id: 'sugar', H: 17, wide: 0.22, bloom: 0, a: [0.016, 0.034, 0.013], b: [0.066, 0.1, 0.036], w: [0.085, 0.076, 0.066] },
  { id: 'oilpalm', H: 9, wide: 0.52, bloom: 0, a: [0.02, 0.046, 0.012], b: [0.082, 0.122, 0.028], w: [0.075, 0.062, 0.045] },
  { id: 'beachpalm', H: 13, wide: 0.33, bloom: 0, a: [0.03, 0.056, 0.012], b: [0.116, 0.138, 0.03], w: [0.17, 0.152, 0.126] },
  { id: 'yang', H: 34, wide: 0.2, bloom: 0, a: [0.022, 0.046, 0.013], b: [0.082, 0.122, 0.032], w: [0.21, 0.195, 0.165] },
  { id: 'teak', H: 20, wide: 0.22, bloom: 0, a: [0.034, 0.066, 0.015], b: [0.118, 0.158, 0.038], w: [0.15, 0.128, 0.1] },
  { id: 'teak2', H: 20, wide: 0.22, bloom: 0, a: [0.07, 0.048, 0.02], b: [0.19, 0.135, 0.06], w: [0.165, 0.145, 0.118] },
  { id: 'casuarina', H: 17, wide: 0.24, bloom: 0, a: [0.026, 0.044, 0.02], b: [0.088, 0.112, 0.046], w: [0.088, 0.072, 0.056] },
  { id: 'mangrove', H: 8, wide: 0.36, bloom: 0, a: [0.024, 0.056, 0.012], b: [0.094, 0.142, 0.028], w: [0.12, 0.1, 0.08] },
  { id: 'pine', H: 22, wide: 0.21, bloom: 0, a: [0.018, 0.04, 0.014], b: [0.074, 0.108, 0.034], w: [0.135, 0.082, 0.052] },
  { id: 'banyan', H: 18, wide: 0.76, bloom: 0, a: [0.018, 0.041, 0.012], b: [0.062, 0.102, 0.028], w: [0.15, 0.137, 0.113] },
  { id: 'jungle1', H: 25, wide: 0.32, bloom: 0, a: [0.02, 0.043, 0.013], b: [0.074, 0.116, 0.03], w: [0.17, 0.155, 0.128] },
  { id: 'jungle2', H: 17, wide: 0.42, bloom: 0, a: [0.03, 0.06, 0.013], b: [0.1, 0.15, 0.03], w: [0.1, 0.086, 0.068] },
  { id: 'young', H: 8, wide: 0.23, bloom: 0, a: [0.026, 0.06, 0.013], b: [0.094, 0.146, 0.03], w: [0.11, 0.096, 0.076] },
  { id: 'pandan', H: 5, wide: 0.55, bloom: 0, a: [0.03, 0.056, 0.022], b: [0.105, 0.148, 0.055], w: [0.17, 0.155, 0.13] },
  {
    id: 'hibiscus',
    H: 5,
    wide: 0.62,
    bloom: 0.9,
    a: [0.028, 0.062, 0.014],
    b: [0.1, 0.158, 0.034],
    f: [0.5, 0.3, 0.03],
    g: [0.95, 0.78, 0.16],
    w: [0.13, 0.115, 0.095],
  },
  // number 32 has no room in the five bits of a tree: see pack()
  { id: 'treefern', H: 4.6, wide: 0.5, bloom: 0, a: [0.018, 0.052, 0.012], b: [0.07, 0.142, 0.026], w: [0.05, 0.036, 0.025] },
];
// radius of the trunk for every metre of the tree's height, by kind (js/tree); 0: nothing to bump into
export const GIRTH = [
  ...[0.031, 0.037, 0.041, 0.031, 0.029, 0.024, 0, 0.013, 0.028, 0.018, 0.018, 0.032, 0.075, 0.012, 0.02, 0.06, 0.008, 0.012],
  ...[0.04, 0.011, 0.0165, 0.0105, 0.0105, 0.014, 0.06, 0.013, 0.056, 0.0145, 0.014, 0.006, 0.026, 0, 0.018],
];
// how much wider than its trunk a tree is at the foot, buttresses and all, as drawn (tools/dev/trees/feet.mjs; props of banyan and mangrove only in part)
export const FOOT = [
  ...[1.2, 1.4, 1.5, 1.2, 1.2, 1.4, 0, 1, 1.3, 1.2, 1.1, 1, 1, 1.4, 1.1, 1, 1.2, 1.4, 1.1, 1],
  ...[1.6, 1.4, 1.4, 1.3, 2.4, 1.3, 1.7, 2.4, 1.5, 1, 2.6, 0, 1.7],
];
// what share of them is in flower, January to December: pink trumpet trees from January to April and never else, golden shower in the hot one,
// flame trees until the rains are well under way. Out of season a few of these two flower all the same, as planted ones do. Others: SPECIES.bloom all year
export const SEASON = {
  trumpet: [0.45, 0.85, 0.95, 0.7, 0, 0, 0, 0, 0, 0, 0, 0],
  shower: [0.2, 0.35, 0.8, 0.95, 0.9, 0.5, 0.25, 0.2, 0.18, 0.18, 0.18, 0.2],
  flame: [0.2, 0.2, 0.35, 0.75, 0.95, 0.85, 0.5, 0.3, 0.25, 0.22, 0.2, 0.2],
};
export const slotOf = Object.fromEntries(SPECIES.map((s, i) => [s.id, i]));
// How a tree is packed into four numbers of 16 bits: place in its square (0 to 65535, x east and y north), then
//   height (8 bits: sevenths of a metre up to 32, half metres beyond, up to 47.5), kind (5 bits), light of street lamps 0 to 7 (3 bits); then seed (13 bits), width 0 to 7 for .6 to 1.3 of the usual (3 bits)
// The tree fern of the cloud forest is an oil palm in the faintest lamplight (1 of 7), which no oil palm ever stands in
const PALM = slotOf.oilpalm;
export const FERN = slotOf.treefern;
export const pack = (h, kind, lamp = 0) => {
    const l = Math.round(lamp * 7);
    return (
      Math.max(1, Math.min(255, Math.round(h <= 32 ? h * 7 : 160 + h * 2))) +
      256 * (kind === FERN ? PALM : kind) +
      8192 * (kind === FERN ? 1 : kind === PALM && l === 1 ? 0 : l)
    );
  },
  heightOf = (v) => ((v & 255) <= 224 ? (v & 255) / 7 : (v & 255) / 2 - 80),
  kindOf = (v) => (((v >> 8) & 255) === PALM + 32 ? FERN : (v >> 8) & 31),
  lampOf = (v) => (v >> 13) / 7;

// how likely each kind is for a given height and room to spread
const W = (h, room) => {
  const big = Math.max(0, Math.min(1, (h - 8) / 5)),
    small = Math.max(0, Math.min(1, (6.5 - h) / 2.5)),
    mid = Math.max(0, 1 - big - small),
    tall = Math.max(0, Math.min(1, (h - 17) / 6)),
    open = Math.max(0, Math.min(1, (room - 2.5) / 5));
  const all = [
    big * 26 * open,
    big * 17 * open + mid * 3 * open,
    (big * 12 + mid * 3) * (0.3 + open),
    big * 9 + mid * 12,
    mid * 22 + small * 8 + big * 3,
    big * 20 + mid * 17,
    small * 40,
    (big * 7 + mid * 4) * (open < 0.4 ? 3 : 1),
    (mid * 9 + big * 3) * open,
    mid * 8 + small * 2,
    mid * 6 + big * 3,
    small * 13 + mid * 1.5,
    (mid * 4 + big * 2) * (0.4 + open),
    big * 7 + mid * 7,
    (big * 4 + mid * 3) * (open < 0.4 ? 2 : 1),
    small * 11,
    ...[0, 0, 0, 0], // rubber, sugar, oil palm, palms by the sea: not in a town
    // the tallest are of the narrow kinds
    tall * 13,
    big * 5 + mid * 2,
    ...[0, 0, 0, 0],
    big * 2 * open,
    tall * 14,
    big * 8 + mid * 5,
    small * 5,
  ];
  for (let k = 0; k < all.length; k++) if (SPECIES[k].wide * h * 0.6 > room + 3.5) all[k] *= 0.02; // no crown that would fill the house beside it
  return all;
};
const fr = (x) => x - Math.floor(x),
  hash = (a, b, c) => fr(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453);
const pick = (w, r) => {
  let t = 0;
  for (const q of w) t += q;
  r *= t;
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return i;
  return w.length - 1;
};
// Neighbours tend to be of one kind, as when a street or a garden was planted: each 80 m patch has two favourites.
export function species(x, y, h, room, seed) {
  const w = W(h, room);
  if (h < 3.4) return pick(w, seed);
  const px = Math.floor(x / 80 + 0.35 * hash(Math.floor(y / 80), 3, 1)),
    py = Math.floor(y / 80 + 0.35 * hash(Math.floor(x / 80), 5, 2)),
    k = fr(seed * 97.3);
  return pick(w, k < 0.45 ? hash(px, py, 1) : k < 0.68 ? hash(px, py, 2) : fr(seed * 31.7));
}
// Put a square's trees in order of 16 x 16 small squares, so that the ones around the eye can be found without looking at the rest.
export function byBins(a) {
  const n = a.length / 4,
    bins = new Uint32Array(257),
    b = (i) => (a[i * 4 + 1] >> 12) * 16 + (a[i * 4] >> 12);
  for (let i = 0; i < n; i++) bins[b(i) + 1]++;
  for (let i = 0; i < 256; i++) bins[i + 1] += bins[i];
  const at = bins.slice(),
    t = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) t.set(a.subarray(i * 4, i * 4 + 4), at[b(i)]++ * 4);
  // and once more by size, with some luck
  const luck = Float32Array.from(
      { length: n },
      (_, i) => (a[i * 4 + 2] & 255) * (0.45 + (((a[i * 4 + 3] >> 3) * 0.6180339) % 1)),
    ),
    order = Uint32Array.from(luck, (_, i) => i).sort((p, q) => luck[q] - luck[p]),
    show = new Uint16Array(n * 4);
  order.forEach((i, j) => show.set(a.subarray(i * 4, i * 4 + 4), j * 4));
  return { t, bins, show };
}
// The large parks, as circles: x east, y north, radius. Their paths are lit after dark by low lamps among the trees.
const PARKS = CITY.parks || [];
// a lamp beside every tree that has none within 24 m, away from houses and lit streets; out: the packed trees of a cell
function pathLamps(out, near, X0, Y0, S) {
  const L = [],
    P = PARKS.filter(([x, y, r]) => Math.hypot(Math.max(X0 - x, 0, x - X0 - S), Math.max(Y0 - y, 0, y - Y0 - S)) < r);
  if (!P.length) return L;
  for (let i = 0; i < out.length; i += 4) {
    const a = (out[i + 3] % 64) * 0.098,
      x = (out[i] / 65535) * S + Math.cos(a) * 2.6,
      y = (out[i + 1] / 65535) * S + Math.sin(a) * 2.6;
    if (x < 0 || y < 0 || x >= S || y >= S || (out[i + 2] & 255) < 28) continue;
    if (!P.some((p) => Math.hypot(X0 + x - p[0], Y0 + y - p[1]) < p[2])) continue;
    if (L.some((q) => (q[0] - x) ** 2 + (q[1] - y) ** 2 < 576)) continue;
    const [room, road] = near(x, y);
    if (room > 5 && road > 13) L.push([x, y]);
  }
  for (let i = 0; i < out.length; i += 4) {
    const x = (out[i] / 65535) * S,
      y = (out[i + 1] / 65535) * S;
    let d = 1e6;
    for (const q of L) d = Math.min(d, (q[0] - x) ** 2 + (q[1] - y) ** 2);
    const k = Math.round(6 * Math.max(0, 1 - Math.sqrt(d) / 17));
    if (k > out[i + 2] >> 13) out[i + 2] = (out[i + 2] & 8191) + 8192 * k;
  }
  return L.map(([x, y]) => [X0 + x, 3.7, -(Y0 + y), 0.3]);
}
// Thin a cell's raw tree spots into real crowns, choose a kind for each, and note how near a lit street it stands.
// spots: [x, y, h] in metres from the cell's south-west corner; near(x, y) gives [metres to the nearest building, metres to the nearest street edge]
// The old gardens (CITY.gardens): 0 outside, 1 well inside
const GARDENS = CITY.gardens || [];
export const garden = (x, y) => {
  let g = 0;
  for (const [a, b, r, s] of GARDENS) g = Math.max(g, Math.min(1, (1 - Math.hypot((x - a) / r, (y - b) / s)) * 12));
  return g;
};
const soft = (x, y, n) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t)),
    a = hash(i, j, n) * (1 - u) + hash(i + 1, j, n) * u,
    b = hash(i, j + 1, n) * (1 - u) + hash(i + 1, j + 1, n) * u;
  return a * (1 - v) + b * v;
};
// what stands there: gaps where the light comes in, coconuts in companies, few crowns high over all others. -> [height, kind], or null
function planted(x, y, h, room, seed) {
  const q = fr(seed * 53.7),
    r = fr(seed * 211.3);
  if (soft(x / 34, y / 34, 21) < 0.27) {
    if (r < 0.45) return null;
    return q < 0.45 ? [3 + 1.6 * r, slotOf.banana] : q < 0.62 ? [7 + 6 * r, slotOf.coconut] : [2 + 2 * r, slotOf.hibiscus];
  }
  if (h < 5.5 && q < 0.42) return [2.8 + 1.8 * r, slotOf.banana];
  if (h > 5 && q < 0.1 + 0.5 * Math.max(0, Math.min(1, (soft(x / 62, y / 62, 22) - 0.42) * 4)))
    return [Math.min(21, h * 0.7 + 6 + 5 * r), slotOf.coconut];
  if (h > 7 && room > 4 && q > 0.95)
    return [Math.min(29, 19 + 9 * r), [slotOf.yang, slotOf.jungle1, slotOf.jungle1, slotOf.rain][Math.floor(r * 3.99)]];
  if (h > 6 && q > 0.8) return [h * (0.9 + 0.35 * r), q > 0.88 ? slotOf.jungle2 : slotOf.fig];
  return [h, -1];
}
// where the undergrowth of such a garden stands: under and beside its trees, not in a house, on a street or in the river
const GROW = 2.5; // metres to a dot
function floor(out, near, X0, Y0, S) {
  const n = S / GROW,
    a = new Uint8Array(n * n),
    r = 4; // dots from a trunk
  for (let i = 0; i < out.length; i += 4) {
    const u = Math.floor(((out[i] / 65535) * S) / GROW),
      v = Math.floor(((out[i + 1] / 65535) * S) / GROW);
    if (!garden(X0 + u * GROW, Y0 + v * GROW)) continue;
    for (let j = Math.max(0, v - r); j <= Math.min(n - 1, v + r); j++)
      for (let k = Math.max(0, u - r); k <= Math.min(n - 1, u + r); k++) {
        if (a[j * n + k] || (j - v) ** 2 + (k - u) ** 2 > r * r + 1) continue;
        const [room, road] = near((k + 0.5) * GROW, (j + 0.5) * GROW);
        a[j * n + k] = room > 1.5 && road > 1 ? 2 : 1;
      }
  }
  return { a, n, step: GROW, x: X0, y: Y0 };
}
const WIDEST = 11.5; // metres from trunk to rim: more than that hardly any tree in a town has
export function wood(spots, near, X0, Y0, S) {
  const G = 10,
    n = Math.ceil(S / G) + 5, // two more on every side
    grid = new Array(n * n),
    out = [];
  spots.sort((a, b) => b[2] - a[2]);
  let lush = false;
  for (let [x, y, h] of spots) {
    let own = -1;
    const seed = hash(x, y, 7),
      cx = Math.floor(x / G),
      cy = Math.floor(y / G);
    let ok = true;
    for (let j = -2; j <= 2 && ok; j++)
      for (let i = -2; i <= 2 && ok; i++) {
        const q = grid[(cy + j + 2) * n + cx + i + 2];
        if (q)
          for (let e = 0; e < q.length; e += 3) {
            const dx = q[e] - x,
              dy = q[e + 1] - y;
            if (dx * dx + dy * dy < q[e + 2]) {
              ok = false;
              break;
            }
          }
      }
    if (!ok) continue;
    const [room, road] = near(x, y);
    if (garden(X0 + x, Y0 + y) > fr(seed * 7.7)) {
      lush = true;
      const p = planted(X0 + x, Y0 + y, h, room, seed);
      if (!p) continue;
      [h, own] = p;
    }
    let k = own < 0 ? species(X0 + x, Y0 + y, h, room, seed) : own;
    if (k === slotOf.banyan && road < 14) k = slotOf.fig; // no roots hang over a road
    if (road < 6.5 && GIRTH[k] * h > 0.55) k = slotOf.angsana; // no trunk wider than a door right beside a road
    if (k === slotOf.mast && room > 14) k = h > 11 ? slotOf.jungle2 : slotOf.angsana; // planted beside houses, never wild
    const r = SPECIES[k].wide * h,
      wd = Math.max(
        0,
        Math.min(
          7,
          Math.round((Math.min(1.25, WIDEST / r, Math.max(0.6, (room + 2.2) / r)) * (0.86 + 0.28 * fr(seed * 13.7)) - 0.6) * 10),
        ),
      ),
      R = r * (0.6 + 0.1 * wd),
      lamp = Math.max(0, Math.min(1, 1 - (road - 5) / 16));
    (grid[(cy + 2) * n + cx + 2] ??= []).push(x, y, (R * 0.74) ** 2);
    out.push((x / S) * 65535, (y / S) * 65535, pack(h, k, lamp), Math.floor(seed * 8191) * 8 + wd);
  }
  const a = Uint16Array.from(out);
  return { lamps: pathLamps(a, near, X0, Y0, S), grow: lush ? floor(out, near, X0, Y0, S) : null, ...byBins(a) };
}
