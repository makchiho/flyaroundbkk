// The kolae boat of the far south: open, high at both ends, and painted from the waterline to the rail. The painter works freehand: a wave that
// runs the whole length with a curl on every crest, flowers in its troughs, teeth and lozenges under the rail. All of it is drawn here as thin
// skins on the planks, in a pattern of its own. Same axes as the other boats (boats.js), with the same engine on its long shaft.
import { K } from '../../traffic/kinds.js';
import { mix, curve } from '../../traffic/clay.js';
const PLANK = 23; // see boats.js
const { sin, cos, PI, max, min, hypot } = Math;
const BODY = [1, 1, 1],
  WHITE = [0.78, 0.74, 0.62],
  YELLOW = [0.78, 0.42, 0.025],
  RED = [0.5, 0.028, 0.018],
  BLUE = [0.018, 0.07, 0.34],
  GREEN = [0.02, 0.2, 0.1],
  PINK = [0.68, 0.14, 0.2],
  DARK = [0.012, 0.014, 0.03];
const HULL = {
  wide: curve([[-5.0, 0.5], [-4.2, 0.68], [-2.4, 0.88], [0, 0.95], [2, 0.84], [3.6, 0.52], [4.7, 0.23], [5.7, 0.05]]), // prettier-ignore
  top: curve([[-5.0, 0.62], [-4.2, 0.62], [-3, 0.66], [-1, 0.66], [1.4, 0.7], [3.2, 0.92], [4.5, 1.36], [5.7, 2.25]]), // prettier-ignore
  keel: curve([[-5.0, -0.1], [-3.5, -0.24], [0, -0.28], [2.6, -0.2], [3.9, 0.06], [4.8, 0.62], [5.7, 1.86]]), // prettier-ignore
};
const { wide, top, keel } = HULL,
  RING = [[0, 0], [0.42, 0.03], [0.76, 0.16], [0.93, 0.42], [0.985, 0.7], [1, 1]], // prettier-ignore
  // half width at the share v of the height
  girth = (v) => { for (let i = 1; i < 6; i++) if (v <= RING[i][1]) return mix(RING[i - 1][0], RING[i][0], (v - RING[i - 1][1]) / (RING[i][1] - RING[i - 1][1])); return 1; }, // prettier-ignore
  // a point of the skin, v: 0 at the keel to 1 at the rail, d metres outside it
  skin = (x, v, d = 0) => [x, mix(keel(x), top(x), v), max(wide(x), 0.012) * girth(max(0, min(1, v))) + d],
  tall = (x) => top(x) - keel(x);
export { skin, tall };
export const L = 1.32, // from crest to crest
  BARE = 2.85, // so far the old man came
  wave = (x) => 0.625 + 0.105 * sin(((x + 5) / L) * 2 * PI);
/** Draws it into b. rough: for far away; bare: the wave at the bow is still missing, js/th/kolae-yard has such a one. The engine is not in it */
export function kolae(b, { rough = false, bare = false } = {}) {
  const n = rough ? 11 : 31,
    X = Array.from({ length: n }, (_, i) => mix(-5.0, 5.7, i / (n - 1))),
    side = (rows, o = {}) => b.sheet(rows, { mirror: true, out: [0, 0.35, 0], ...o }),
    // it bends where the frames bend, or the painter's lines would lie under the planks here and there
    band = (v0, v1, c, d = 0, xs = X) => {
      const V = [v0, ...RING.map((q) => q[1]).filter((v) => v > v0 + 0.01 && v < v1 - 0.01), v1];
      b.ink(c, K.flat);
      side(xs.map((x) => V.map((v) => skin(x, v, d))));
    };
  // the planks: red under water, then the ground everything is painted on
  band(0, 0.4, RED);
  band(0.4, 0.86, BODY);
  band(0.86, 1, RED);
  if (!rough) paint(b, side, band, bare);
  // inside, rail, stern board
  b.ink([0.27, 0.13, 0.055], PLANK);
  side(X.slice(0, -1).map((x) => RING.map(([u, v]) => [x, mix(keel(x) + 0.04, top(x) - 0.012, v), max(wide(x) - 0.04, 0.008) * u]).reverse()), { out: [0, 6, 0], uv: (i, j) => [X[i], j / 5] }); // prettier-ignore
  b.ink(BLUE, K.flat);
  side(X.map((x) => { const w = wide(x), t = top(x); return [[x, t - 0.05, w + 0.004], [x, t - 0.04, w + 0.03], [x, t + 0.022, w + 0.03], [x, t + 0.03, w - 0.02], [x, t - 0.02, w - 0.05]]; })); // prettier-ignore
  b.ink(RED, K.flat).sheet([RING.map(([, v]) => skin(-5.0, v)), RING.map(([, v]) => [-5.0, mix(keel(-5), top(-5), v), 0])], { mirror: true, out: [-4, 0.3, 0] }); // prettier-ignore
  // the horns of the stern, leaning out, and the bow post with its bud
  for (const s of [1, -1]) {
    b.ink(BLUE, K.flat).tube([[-4.86, 0.5, s * 0.5], [-5.02, 0.86, s * 0.55], [-5.3, 1.16, s * 0.6]], [0.055, 0.05, 0.03], rough ? 5 : 9); // prettier-ignore
    b.ink(YELLOW, K.flat).ball(-5.33, 1.2, s * 0.605, 0.05, 0.075, 0.05, rough ? 5 : 10, 6);
    if (!rough) for (const k of [0.3, 0.6]) b.ink(WHITE, K.flat).ball(mix(-4.9, -5.3, k), mix(0.6, 1.16, k), s * mix(0.51, 0.6, k), 0.06, 0.022, 0.06, 10, 4); // prettier-ignore
  }
  const post = [[5.35, 1.72, 0], [5.68, 2.18, 0], [5.92, 2.62, 0], [5.98, 2.86, 0]]; // prettier-ignore
  b.ink(RED, K.flat).tube(post, [0.075, 0.085, 0.06, 0.035], rough ? 5 : 10);
  b.ink(YELLOW, K.flat).ball(5.99, 2.95, 0, 0.065, 0.12, 0.065, rough ? 6 : 12, 7);
  if (rough) return b;
  for (const [k, c] of [[0.35, WHITE], [0.62, YELLOW], [0.85, WHITE]]) { const i = k * 3 | 0, u = k * 3 - i; b.ink(c, K.flat).ball(mix(post[i][0], post[i + 1][0], u), mix(post[i][1], post[i + 1][1], u), 0, 0.1, 0.028, 0.1, 12, 4); } // prettier-ignore
  // cloths of three colours at the bow, for luck
  [YELLOW, PINK, GREEN].forEach((c, k) => {
    b.ink(c, K.rough).tube([[5.5 + 0.03 * k, 1.98 + 0.05 * k, 0.1], [5.66 + 0.03 * k, 2.0 + 0.05 * k, 0], [5.5 + 0.03 * k, 1.98 + 0.05 * k, -0.1], [5.38, 1.9 + 0.05 * k, 0], [5.5 + 0.03 * k, 1.98 + 0.05 * k, 0.1]], 0.028, 6); // prettier-ignore
    for (const s of [1, -1]) b.sheet([0, 1, 2, 3].map((i) => [[5.5 - i * 0.05 - k * 0.05, 1.95 - i * 0.14, s * (0.12 + 0.02 * k + 0.02 * sin(i * 2 + k))], [5.57 - i * 0.05 - k * 0.05, 1.93 - i * 0.14, s * (0.12 + 0.02 * k + 0.02 * cos(i * 2 + k))]]), { out: s > 0 ? [5.5, 1.8, -1] : [5.5, 1.8, 1] }); // prettier-ignore
  });
  // floor, ribs, thwarts; the one behind the bow is wide
  b.ink([0.24, 0.12, 0.055], PLANK);
  for (const z of [-0.36, -0.12, 0.12, 0.36]) b.box(-0.7, -0.04, z, 6.6, 0.025, 0.225);
  b.ink([0.15, 0.06, 0.024], PLANK);
  for (let i = 0; i < 15; i++) {
    const x = -4.4 + i * 0.55,
      R = RING.map(([u, v]) => [x, mix(keel(x) + 0.044, top(x) - 0.03, v), (wide(x) - 0.045) * u]).reverse();
    b.sheet([R.map((p) => [x - 0.022, p[1] + 0.014, p[2] * 0.97]), R.map((p) => [x + 0.022, p[1] + 0.014, p[2] * 0.97])], { mirror: true, out: [x, 6, 0] }); // prettier-ignore
  }
  for (const x of [2.2, 1.2, 0.2, -0.8, -1.8]) {
    b.ink([0.25, 0.12, 0.05], PLANK).box(x, 0.13, 0, 0.32, 0.035, 2 * wide(x) - 0.24);
    b.ink(x === 0.2 ? YELLOW : BLUE, K.flat).box(x + 0.165, 0.13, 0, 0.012, 0.045, 2 * wide(x) - 0.26);
  }
  b.ink([0.25, 0.12, 0.05], PLANK).sheet([3.3, 3.8, 4.3, 4.7].map((x) => [[x, top(x) - 0.1, wide(x) - 0.05], [x, top(x) - 0.07, 0]]), { mirror: true, out: [4, 0, 0] }); // prettier-ignore
  // the crutch the mast is laid in: a bird's neck and head
  b.ink(GREEN, K.flat).tube(
    [
      [-2.75, 0.1, 0.62],
      [-2.75, 0.75, 0.66],
      [-2.68, 1.05, 0.66],
      [-2.72, 1.28, 0.66],
    ],
    [0.045, 0.045, 0.035, 0.03],
    9,
  );
  b.ink(YELLOW, K.flat).ball(-2.7, 1.34, 0.66, 0.075, 0.06, 0.05, 12, 7).tube([[-2.64, 1.35, 0.66], [-2.5, 1.3, 0.66], [-2.44, 1.22, 0.66]], [0.03, 0.02, 0.006], 7); // prettier-ignore
  b.ink(DARK, K.flat).ball(-2.67, 1.36, 0.708, 0.012, 0.012, 0.008, 8, 5);
  // nets with their floats, a coil of rope, two crates
  b.ink([0.03, 0.2, 0.19], K.rough).ball(3.0, 0.24, 0, 0.42, 0.24, 0.36, 16, 8, -0.2);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.12 + 0.017 * i; b.ink(i % 3 ? WHITE : [0.75, 0.14, 0.03], K.vinyl).ball(3.0 + cos(a) * r, 0.47 - r * r * 1.1, sin(a) * r * 0.85, 0.045, 0.032, 0.032, 8, 5); } // prettier-ignore
  b.ink([0.4, 0.33, 0.2], K.rough);
  for (let k = 0; k < 4; k++) b.lathe([-2.9, 0.0 + k * 0.035, -0.3], 1, [[0.14, -0.018], [0.18, 0], [0.14, 0.018], [0.1, 0], [0.14, -0.018]], 16); // prettier-ignore
  b.ink(BODY, K.head).quad([5.76, 2.2, 0.035], [5.76, 2.2, -0.035], [5.8, 2.27, -0.035], [5.8, 2.27, 0.035], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [1, 0, 0]); // prettier-ignore
  return b;
}
function paint(b, side, band, bare) {
  const on = skin,
    // a ribbon along points [x, v], w: half its breadth in metres there
    ribbon = (pts, w, c, d) => {
      b.ink(c, K.flat);
      side(
        pts.map((p, i) => {
          const a = pts[max(0, i - 1)],
            e = pts[min(pts.length - 1, i + 1)],
            h = tall(p[0]),
            dx = e[0] - a[0],
            dy = (e[1] - a[1]) * h,
            l = hypot(dx, dy) || 1,
            r = typeof w === 'number' ? w : w(i / (pts.length - 1));
          return [on(p[0] - (dy / l) * r, p[1] + ((dx / l) * r) / h, d), on(p[0] + (dy / l) * r, p[1] - ((dx / l) * r) / h, d)];
        }),
        { out: [0, 0.35, 0] },
      );
    },
    // a leaf or petal from [x, v], along the angle a, l metres long and w half broad
    leaf = (x, v, a, l, w, c, d) => ribbon([0, 0.25, 0.55, 0.8, 1].map((k) => [x + cos(a) * l * k, v + (sin(a) * l * k) / tall(x)]), (k) => w * [0.25, 0.8, 1, 0.65, 0.04][Math.round(k * 4)], c, d), // prettier-ignore
    disc = (x, v, r, c, d) => {
      b.ink(c, K.flat);
      side(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 2 * PI; return [on(x, v, d), on(x + cos(a) * r, v + (sin(a) * r) / tall(x), d)]; })); // prettier-ignore
    };
  const fine = Array.from({ length: 61 }, (_, i) => mix(-4.98, 5.6, i / 60));
  // lines between the fields
  band(0.385, 0.415, WHITE, 0.004, fine);
  band(0.43, 0.445, YELLOW, 0.004, fine);
  band(0.835, 0.862, YELLOW, 0.004, fine);
  // teeth under the rail, white and yellow by turns, a dot over each gap
  const T = 46;
  for (let i = 0; i < T; i++) {
    const x = mix(-4.9, 5.35, (i + 0.5) / T),
      r = 0.085;
    b.ink(i % 2 ? WHITE : YELLOW, K.flat);
    side([[on(x - r, 0.868, 0.005), on(x, 0.868, 0.005), on(x + r, 0.868, 0.005)], [on(x - 0.004, 0.955, 0.005), on(x, 0.955, 0.005), on(x + 0.004, 0.955, 0.005)]]); // prettier-ignore
  }
  // the wave: one line from stern to bow, a dark one under it, a curl on every crest and a flower in every trough
  const run = Array.from({ length: 121 }, (_, i) => mix(-4.95, bare ? BARE - 0.1 : 5.2, i / 120));
  ribbon(run.map((x) => [x, wave(x) - 0.03]), 0.05, BLUE, 0.005); // prettier-ignore
  ribbon(run.map((x) => [x, wave(x)]), 0.026, WHITE, 0.008); // prettier-ignore
  for (let k = 0; k < 8; k++) {
    const crest = -5 + L * (k + 0.25),
      low = -5 + L * (k + 0.75),
      small = 1 - 0.35 * max(0, (crest - 2) / 3);
    if (crest < (bare ? BARE : 5)) {
      const h = tall(crest),
        R = 0.16 * small;
      // the curl: a spiral that breaks forward
      const curl = Array.from({ length: 17 }, (_, i) => { const u = i / 16, a = PI * 0.95 - u * PI * 2.4, r = R * (1 - 0.72 * u); return [crest + 0.1 * small + cos(a) * r, wave(crest) - 0.035 + (sin(a) * r) / h]; }); // prettier-ignore
      ribbon(curl, (u) => 0.05 * small * (1 - 0.7 * u), BLUE, 0.0095);
      ribbon(curl, (u) => 0.03 * small * (1 - 0.7 * u), WHITE, 0.0125);
      for (let i = 0; i < 3; i++) leaf(crest - 0.12 - i * 0.09, wave(crest - 0.12 - i * 0.09) + 0.03, PI * 0.62 + i * 0.12, 0.1 * small, 0.022, [GREEN, PINK, GREEN][i], 0.01); // prettier-ignore
    }
    if (low < 5) {
      const r = 0.085 * (1 - 0.3 * max(0, (low - 2) / 3)),
        v = wave(low) + 0.115;
      for (let i = 0; i < 6; i++) leaf(low, v, (i / 6) * 2 * PI + 0.26, r, r * 0.36, k % 2 ? PINK : RED, 0.009 + 0.0006 * i);
      for (let i = 0; i < 6; i++) leaf(low, v, (i / 6) * 2 * PI + 0.78, r * 0.62, r * 0.2, WHITE, 0.0135);
      disc(low, v, r * 0.24, YELLOW, 0.016);
      for (const s of [1, -1]) leaf(low + s * r * 1.05, v - 0.02, s > 0 ? 0.35 : PI - 0.35, 0.15, 0.03, GREEN, 0.008);
      // lozenges in the field below the wave
      const y = 0.5 - 0.02;
      for (const s of [-0.42, 0.42]) b.ink(YELLOW, K.flat), side([[on(low + s * L - 0.06, y, 0.006), on(low + s * L - 0.06, y, 0.006)], [on(low + s * L, y + 0.05, 0.006), on(low + s * L, y - 0.05, 0.006)], [on(low + s * L + 0.06, y, 0.006), on(low + s * L + 0.06, y, 0.006)]]); // prettier-ignore
    }
  }
  // an eye at the bow, to find the way home
  disc(4.62, 0.62, 0.085, WHITE, 0.012);
  disc(4.64, 0.62, 0.05, DARK, 0.0145);
  disc(4.66, 0.65, 0.016, WHITE, 0.017);
}
