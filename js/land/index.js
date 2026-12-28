// The ground of the country: how high it is, what grows on it and where the water stands. All places are scene metres (js/land/frame.js).
//
// The heights lie in five windows round the eye, each four times as wide as the one before (js/land/windows.js), filled by a worker that
// asks js/land/height.js. The graphics card has the same numbers in one picture, tLand, and landH() reads it exactly as land.at() reads
// the arrays, so that what stands on the ground stands on it. Where the windows have not arrived the coarse heights answer.
import { O } from './frame.js';
import { WEST, SOUTH, old } from './height.js';
import * as height from './height.js';
import { Window } from './windows.js';
export const KIND = {
  none: 0,
  forest: 1,
  shrub: 2,
  grass: 3,
  crop: 4,
  paddy: 5,
  town: 6,
  bare: 7,
  sand: 8,
  water: 9,
  marsh: 10,
  mangrove: 11,
  orchard: 12,
  rock: 13,
  rubber: 14,
  oilpalm: 15,
  coconut: 16,
  slab: 17, // rock that a river has worn bare: nothing grows there and no stone lies about
};
export const N = 512, // heights along the side of a window
  STEPS = [1.220703125, 4.8828125, 19.53125, 78.125, 312.5],
  DRY = -500; // stands for "no water near here"
export const levels = STEPS.map((step, l) =>
  Object.assign(new Window(N, step), {
    l,
    a: new Float32Array(N * N * 2), // height, surface of the water
    low: new Float32Array(32 * 32).fill(1e9), // lowest and highest in squares of 16 x 16, to leave out what cannot be seen
    high: new Float32Array(32 * 32).fill(-1e9),
    wet: new Uint8Array(32 * 32), // 1: water stands in it, 2: the ground can be seen, 4, 8: js/land/stream.js
  }),
);
export const changes = { ground: 0, beds: 0, cover: 0 }; // counted, for whoever keeps what follows from the heights, the roads and what covers the ground
export const C = { E: 0, N: 0 }; // the middle of all windows, country metres
// what covers the ground close by, on a grid of its own
export const cover = Object.assign(new Window(1024, 1.220703125, 128), { a: null, stage: null }); // stage: of the crop, 0 to 255 (js/land/paint.js)

const both = [0, 0];
function read(w, E, N_) {
  const x = (E - WEST) / w.step,
    y = (N_ - SOUTH) / w.step,
    i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    i0 = i & 511,
    i1 = (i + 1) & 511,
    j0 = (j & 511) * 512,
    j1 = ((j + 1) & 511) * 512,
    a = w.a,
    p = (1 - u) * (1 - v),
    q = u * (1 - v),
    r = (1 - u) * v,
    s = u * v,
    A = (j0 + i0) * 2,
    B = (j0 + i1) * 2,
    D = (j1 + i0) * 2,
    F = (j1 + i1) * 2;
  both[0] = a[A] * p + a[B] * q + a[D] * r + a[F] * s;
  both[1] = a[A + 1] * p + a[B + 1] * q + a[D + 1] * r + a[F + 1] * s;
  return both;
}
// the same steps as landW() below
function look(E, N_) {
  const d = Math.max(Math.abs(E - C.E), Math.abs(N_ - C.N));
  let l = 0;
  while (l < 4 && d >= levels[l].reach) l++;
  if (d >= levels[l].reach) return null;
  const w = levels[l],
    k = Math.min(1, Math.max(0, (d / w.reach - 0.8) * 5));
  read(w, E, N_);
  if (k > 0 && l < 4 && levels[l + 1].reach > d) {
    const a = both[0],
      b = both[1];
    read(levels[l + 1], E, N_);
    both[0] = a + (both[0] - a) * k;
    both[1] = b + (both[1] - b) * k;
  }
  return both;
}
export const land = {
  on: false,
  at(x, z) {
    const E = x + O.x,
      N_ = -(z + O.z);
    if (old(E, N_)) return 0;
    const q = look(E, N_);
    return q ? q[0] : height.at(E, N_);
  },
  normal(x, z, out = [0, 1, 0]) {
    const s = 0.8,
      a = this.at(x + s, z) - this.at(x - s, z),
      b = this.at(x, z + s) - this.at(x, z - s),
      l = Math.hypot(a, 2 * s, b);
    out[0] = -a / l;
    out[1] = (2 * s) / l;
    out[2] = -b / l;
    return out;
  },
  /** height of the water's surface there, or null on dry land */
  water(x, z) {
    const E = x + O.x,
      N_ = -(z + O.z);
    if (old(E, N_)) return height.water(E, N_);
    const q = look(E, N_);
    return !q ? height.water(E, N_) : q[1] > q[0] + 0.01 ? q[1] : null;
  },
  /** what covers the ground, a KIND */
  kind(x, z) {
    const E = x + O.x,
      N_ = -(z + O.z),
      i = Math.floor((E - WEST) / cover.step),
      j = Math.floor((N_ - SOUTH) / cover.step);
    if (cover.a && i >= cover.i0 && i < cover.i1 && j >= cover.j0 && j < cover.j1)
      return cover.a[(j & (cover.n - 1)) * cover.n + (i & (cover.n - 1))];
    return height.kind(E, N_);
  },
  /** a paddy under water: the height of its surface, else null */
  flood(x, z) {
    const i = Math.floor((x + O.x - WEST) / cover.step),
      j = Math.floor((-(z + O.z) - SOUTH) / cover.step);
    if (!cover.a || i < cover.i0 || i >= cover.i1 || j < cover.j0 || j >= cover.j1) return null;
    const q = (j & (cover.n - 1)) * cover.n + (i & (cover.n - 1)),
      s = cover.stage[q] / 255;
    return cover.a[q] === KIND.paddy && s > 0.17 && s < 0.5 ? this.at(x, z) : null;
  },
  /** the fine heights of that place have arrived */
  ready(x, z) {
    const E = x + O.x,
      N_ = -(z + O.z);
    return old(E, N_) || Math.max(Math.abs(E - C.E), Math.abs(N_ - C.N)) < levels[1].reach * 0.8 || height.ready(E, N_);
  },
};
// four numbers as the renderer likes them, for this file does without three.js
export const four = (x = 0, y = 0, z = 0, w = 0) => ({
  ...{ x, y, z, w, isVector4: true },
  toArray(a = [], o = 0) {
    ((a[o] = this.x), (a[o + 1] = this.y), (a[o + 2] = this.z), (a[o + 3] = this.w));
    return a;
  },
});
// what the shaders need, filled in by js/land/stream.js
export const uniforms = {
  uMonth: { value: 1 }, // js/land/rice.js
  tLand: { value: null },
  uLand: { value: STEPS.map((s) => four(0, 0, 1 / s, 0)) }, // west and north edge of a window in the scene, places to a metre, reach
  uLandC: { value: { x: 0, y: 0, isVector2: true } }, // the middle of them all
};
/** Writes the windows' places in the scene; after every change of the frame, the eye or the windows */
export function place() {
  for (const w of levels) {
    const u = uniforms.uLand.value[w.l],
      // counted from a multiple of n below the window, so that the places in it are small whole numbers above 0
      i = Math.floor(w.i0 / N) * N,
      j = Math.floor(w.j0 / N) * N;
    u.x = WEST + i * w.step - O.x;
    u.y = -(SOUTH + j * w.step) - O.z;
    u.w = w.reach;
  }
  uniforms.uLandC.value.x = C.E - O.x;
  uniforms.uLandC.value.y = -C.N - O.z;
}
// For vertex and fragment shaders alike. landW: height of the ground and of the water's surface (far below the ground where there is none)
export const LAND_GLSL = `
precision highp sampler2D;
uniform sampler2D tLand;
uniform vec4 uLand[5];
uniform vec2 uLandC;
vec2 landL(int l, vec2 xz) {
  vec4 w = uLand[l];
  vec2 p = vec2(xz.x - w.x, w.y - xz.y) * w.z, i = floor(p), f = p - i;
  ivec2 a = ivec2(i) & 511, b = (ivec2(i) + 1) & 511, o = ivec2(l % 3, l / 3) * 512;
  return mix(mix(texelFetch(tLand, o + a, 0).rg, texelFetch(tLand, o + ivec2(b.x, a.y), 0).rg, f.x),
             mix(texelFetch(tLand, o + ivec2(a.x, b.y), 0).rg, texelFetch(tLand, o + b, 0).rg, f.x), f.y);
}
vec2 landW(vec2 xz) {
  vec2 q = abs(xz - uLandC);
  float d = max(q.x, q.y);
  int l = d < uLand[0].w ? 0 : d < uLand[1].w ? 1 : d < uLand[2].w ? 2 : d < uLand[3].w ? 3 : 4;
  vec2 h = landL(l, xz);
  float k = clamp((d / max(uLand[l].w, 1.) - .8) * 5., 0., 1.);
  if (k > 0. && l < 4) h = mix(h, landL(l + 1, xz), k);
  return h;
}
float landH(vec2 xz) { return landW(xz).x; }
// the same without the blend between the tables: half the work, for searches along a ray
float landR(vec2 xz) {
  vec2 q = abs(xz - uLandC);
  float d = max(q.x, q.y);
  return landL(d < uLand[0].w ? 0 : d < uLand[1].w ? 1 : d < uLand[2].w ? 2 : d < uLand[3].w ? 3 : 4, xz).x;
}
// the nearest place of the table alone, a quarter of the reads
float landQ(vec2 xz) {
  vec2 q = abs(xz - uLandC);
  float d = max(q.x, q.y);
  int l = d < uLand[0].w ? 0 : d < uLand[1].w ? 1 : d < uLand[2].w ? 2 : d < uLand[3].w ? 3 : 4;
  vec4 w = uLand[l];
  return texelFetch(tLand, ivec2(l % 3, l / 3) * 512 + (ivec2(floor(vec2(xz.x - w.x, w.y - xz.y) * w.z + .5)) & 511), 0).r;
}
`;
// The part that draws needs the page and three.js, so it is only fetched when the engine asks for it
let show = null;
Object.assign(land, {
  init: async (ctx) => {
    show = await import('./show.js');
    await show.init(ctx);
  },
  stream: (eye, focus) => show?.follow(eye, focus),
  draw: (ctx) => show?.draw(ctx),
  busy: () => !!show?.busy(),
  dressed: () => !show || show.dressed(),
  /** the trees round a place of the scene stand */
  planted: (x, z) => show?.planted(x, z) ?? true,
  share: (x, z) => show?.share(x, z) ?? 1,
  shown: (x, z) => show?.shown(x, z) ?? true, // whether there is land to be seen round a place of the scene
});
