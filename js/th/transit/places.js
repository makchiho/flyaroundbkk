// Stations: platforms that follow the line, and the houses, roofs and small things on them. Built on the worker as one Shape around the
// middle of the station: x up the line, y from the top of the rails, z to its right. Runs in Node.
//   station({ rank, th, en, side, apart(x), bend(x, left) , style }, text)
import { Shape } from './shape.js';
import { K } from './kinds.js';
import { lift } from './halls.js';
const CREAM = 0xe9dcb4,
  BROWN = 0x7a4a2c,
  RED = 0x8f2f26,
  TILE = 0x8d4a34,
  IRON = 0x3c3a38;
export const EDGE = 1.56, // from the middle of a track to the platform
  LOW = 0.55, // height of a platform above the rails: most one climbs from
  HIGH = 1.08; // and the new ones, level with the floor of the carriage

// ---- roofs. y: height of the eaves, up: rise to the ridge ----
const slope = (S, q) => {
  // coordinates on the tiles: s level, t down the slope
  const [a, b, , d] = q,
    L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
    ux = (b[0] - a[0]) / L,
    uz = (b[2] - a[2]) / L;
  void d;
  S.face(
    q,
    q.map((p) => {
      const s = (p[0] - a[0]) * ux + (p[2] - a[2]) * uz,
        x = p[0] - a[0] - s * ux,
        z = p[2] - a[2] - s * uz;
      return [s + 100, 40 - Math.hypot(x, z, p[1] - a[1])];
    }),
  );
};
// hipped: the ridge along x, shorter than the eaves by `cut` at both ends; cut 0: a gable
export function roof(
  S,
  x0,
  x1,
  z0,
  z1,
  y,
  up,
  { cut = null, kind = K.tiles, colour = TILE, soffit = 0xcfc3a4, gable = null } = {},
) {
  const c = cut ?? Math.min((z1 - z0) / 2, (x1 - x0) / 2),
    zm = (z0 + z1) / 2,
    r0 = [x0 + c, y + up, zm],
    r1 = [x1 - c, y + up, zm],
    A = [x0, y, z1],
    B = [x1, y, z1],
    C = [x1, y, z0],
    D = [x0, y, z0];
  S.ink(kind, colour);
  slope(S, [A, B, r1, r0]);
  slope(S, [C, D, r0, r1]);
  if (c > 0.05) {
    slope(S, [B, C, r1]);
    slope(S, [D, A, r0]);
  } else if (gable) {
    S.ink(...gable);
    S.face([[x1 - 0.3, y, z1], [x1 - 0.3, y, z0], [x1 - 0.3, y + up - 0.12, zm]], [[z1, 0], [z0, 0], [zm, up]]); // prettier-ignore
    S.face([[x0 + 0.3, y, z0], [x0 + 0.3, y, z1], [x0 + 0.3, y + up - 0.12, zm]], [[z0, 0], [z1, 0], [zm, up]]); // prettier-ignore
  }
  // underside, eaves board and ridge
  S.ink(K.boards, soffit);
  S.face([[x0, y - 0.05, z0], [x1, y - 0.05, z0], [x1, y - 0.05, z1], [x0, y - 0.05, z1]]); // prettier-ignore
  S.box(x0, y - 0.2, z1 - 0.03, x1, y + 0.02, z1 + 0.02).box(x0, y - 0.2, z0 - 0.02, x1, y + 0.02, z0 + 0.03);
  S.box(x1 - 0.03, y - 0.2, z0, x1 + 0.02, y + 0.02, z1).box(x0 - 0.02, y - 0.2, z0, x0 + 0.03, y + 0.02, z1);
  if (r1[0] > r0[0]) S.ink(kind === K.tiles ? K.concrete : K.gear, 0x7d5344).box(r0[0] - 0.1, y + up - 0.08, zm - 0.12, r1[0] + 0.1, y + up + 0.1, zm + 0.12); // prettier-ignore
}
const post = (S, x, z, y0, y1, r = 0.09) => S.box(x - r, y0, z - r, x + r, y1, z + r, 'yY');

// ---- furniture ----
export function bench(S, x, z, y, face, long = 1.8) {
  S.stop(x - long / 2, y, z - 0.22, x + long / 2, y + 0.45, z + 0.22);
  S.ink(K.wood, 0x9c6a3a);
  S.box(x - long / 2, y + 0.4, z - 0.22, x + long / 2, y + 0.45, z + 0.22);
  S.box(x - long / 2, y + 0.55, z - face * 0.24 - 0.02, x + long / 2, y + 0.88, z - face * 0.24 + 0.02);
  S.ink(K.gear, IRON);
  for (const e of [-1, 1]) S.box(x + e * (long / 2 - 0.2) - 0.03, y, z - 0.2, x + e * (long / 2 - 0.2) + 0.03, y + 0.4, z + 0.2, 'yY').box(x + e * (long / 2 - 0.2) - 0.03, y, z - face * 0.27 - 0.02, x + e * (long / 2 - 0.2) + 0.03, y + 0.9, z - face * 0.27 + 0.02, 'y'); // prettier-ignore
}
export function lamp(S, x, z, y, arms = [1, -1]) {
  S.pole(x, z, 0.09, y, y + 3.8).shine(x, y + 3.55, z);
  S.ink(K.gear, 0x35433d)
    .rod([x, y, z], [x, y + 0.6, z], 0.09, { n: 8 })
    .rod([x, y + 0.6, z], [x, y + 3.9, z], 0.05, { n: 8 });
  for (const a of arms) {
    S.pipe([[x, y + 3.6, z], [x + a * 0.35, y + 3.95, z], [x + a * 0.62, y + 3.85, z]], 0.02, 5); // prettier-ignore
    S.ink(K.lamp, 0xffe2b0, { light: 0.9, seed: 3 });
    S.loft([3.52, 3.6, 3.74, 3.8].map((h, i) => Array.from({ length: 10 }, (_, q) => [x + a * 0.62 + Math.cos((q / 10) * 6.2832) * [0.05, 0.13, 0.13, 0.04][i], y + h, z - Math.sin((q / 10) * 6.2832) * [0.05, 0.13, 0.13, 0.04][i]]))); // prettier-ignore
    S.ink(K.gear, 0x35433d).box(x + a * 0.62 - 0.12, y + 3.79, z - 0.12, x + a * 0.62 + 0.12, y + 3.84, z + 0.12);
  }
}
// a name board between two posts, readable from both sides; face along x (seen from a train coming in) or along z
export function board(S, uv, x, z, y, across, { w = 2.6, up = 1.5, post: p = 0xe8e4d8 } = {}) {
  const h = w / uv[4];
  S.put(x, y, z, across ? Math.PI / 2 : 0, () => {
    S.ink(K.concrete, p);
    S.stop(-w / 2 - 0.12, 0, -0.06, w / 2 + 0.12, up + h, 0.06);
    for (const e of [-1, 1]) S.box(e * (w / 2 + 0.06) - 0.07, 0, -0.07, e * (w / 2 + 0.06) + 0.07, up + h + 0.15, 0.07, 'y');
    S.box(-w / 2, up - 0.04, -0.035, w / 2, up + h + 0.04, 0.035);
    S.ink(K.text, 0xffffff, { more: 1 });
    for (const f of [1, -1])
      S.face([[(-f * w) / 2, up, f * 0.045], [(f * w) / 2, up, f * 0.045], [(f * w) / 2, up + h, f * 0.045], [(-f * w) / 2, up + h, f * 0.045]], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]); // prettier-ignore
  });
}
export function pots(S, x, z, y, n = 3) {
  for (let i = 0; i < n; i++) {
    const X = x + i * 0.7,
      r = (k) => ((Math.sin((X * 12.9 + z * 78.2 + k * 37.7) * 43.7) * 43758.5) % 1 + 1) % 1; // prettier-ignore
    S.ink(K.plaster, 0xa8593a);
    S.loft([0, 0.32, 0.36].map((h, q) => Array.from({ length: 9 }, (_, k) => [X + Math.cos((k / 9) * 6.2832) * [0.14, 0.2, 0.22][q], y + h, z - Math.sin((k / 9) * 6.2832) * [0.14, 0.2, 0.22][q]]))); // prettier-ignore
    for (let k = 0; k < 9; k++) {
      const a = r(k) * 6.28,
        l = 0.3 + r(k + 9) * 0.35,
        h = y + 0.36 + 0.25 + r(k + 20) * 0.4,
        c = Math.cos(a),
        s = Math.sin(a);
      S.ink(K.curtain, k % 4 === 0 && r(3) > 0.4 ? 0xc24a6a : 0x4d7a35, { seed: k * 20 });
      S.face([[X, y + 0.34, z], [X + c * l - s * 0.09, h, z + s * l + c * 0.09], [X + c * l * 1.25, h + 0.05, z + s * l * 1.25], [X + c * l + s * 0.09, h, z + s * l - c * 0.09]]); // prettier-ignore
    }
  }
}
// the brass bell that is rung before every train, on its bracket
const bell = (S, x, y, z) => {
  S.ink(K.steel, 0xc79a45);
  S.loft([[0.02, -0], [0.05, -0.04], [0.08, -0.14], [0.13, -0.24]].map(([r, h]) => Array.from({ length: 12 }, (_, q) => [x + Math.cos((q / 12) * 6.2832) * r, y + h, z - Math.sin((q / 12) * 6.2832) * r])), { flip: true }); // prettier-ignore
  S.ink(K.gear, IRON).box(x - 0.02, y, z - 0.35, x + 0.02, y + 0.05, z + 0.02);
};
const clock = (S, x, y, z, f) => {
  S.ink(K.gear, 0x2d2a28).rod([x, y, z - 0.05 * f], [x, y, z + 0.05 * f], 0.36, { n: 20, cap: true });
  S.ink(K.neon, 0xf4f0e2, { light: 0.25 }).rod([x, y, z + 0.05 * f], [x, y, z + 0.056 * f], 0.32, { n: 20, cap: true });
  S.ink(K.gear, 0x111111).box(
    x - 0.012,
    y,
    z + Math.min(0.06 * f, 0.065 * f),
    x + 0.012,
    y + 0.26,
    z + Math.max(0.06 * f, 0.065 * f),
  );
  S.box(x, y - 0.012, z + Math.min(0.06 * f, 0.065 * f), x + 0.17, y + 0.012, z + Math.max(0.06 * f, 0.065 * f));
};

// ---- walls with openings: along x from x0 to x1 at z, looking to f (1: +z) ----
function front(S, x0, x1, y0, y1, z, f, open, wall, trim) {
  S.ink(...wall);
  // open: [x0, y0, x1, y1, what]; between them the wall in upright strips
  const xs = [x0, ...open.flatMap((o) => [o[0], o[2]]), x1],
    face = (a, b, c, d, zz = z) => {
      if (c - a < 1e-3 || d - b < 1e-3) return;
      const q = [[a, b, zz], [c, b, zz], [c, d, zz], [a, d, zz]]; // prettier-ignore
      S.face(
        f > 0 ? q : [q[1], q[0], q[3], q[2]],
        (f > 0 ? q : [q[1], q[0], q[3], q[2]]).map((p) => [p[0], p[1]]),
      );
    };
  for (let i = 0; i < xs.length; i += 2) face(xs[i], y0, xs[i + 1], y1);
  for (const [a, b, c, d, what] of open) {
    S.ink(...wall);
    face(a, y0, c, b);
    face(a, d, c, y1);
    const zz = z - f * 0.1,
      Z = (p, q) => [Math.min(z + f * p, z + f * q), Math.max(z + f * p, z + f * q)];
    if (what === 'dark') S.ink(K.dark, 0x15130f);
    else if (what === 'door') S.ink(K.boards, trim);
    else S.ink(K.slats, what);
    const q = [[a, b, zz], [c, b, zz], [c, d, zz], [a, d, zz]]; // prettier-ignore
    S.face(
      f > 0 ? q : [q[1], q[0], q[3], q[2]],
      (f > 0 ? q : [q[1], q[0], q[3], q[2]]).map((p) => (what === 'dark' ? [p[0], (p[1] - b) / (d - b)] : [p[0], p[1]])),
    );
    S.ink(K.boards, trim);
    const [p0, p1] = Z(-0.1, 0.05);
    S.box(a - 0.08, b - 0.08, p0, a, d + 0.08, p1)
      .box(c, b - 0.08, p0, c + 0.08, d + 0.08, p1)
      .box(a, d, p0, c, d + 0.08, p1);
    if (b > y0 + 0.2) S.box(a - 0.12, b - 0.09, Z(-0.1, 0.12)[0], c + 0.12, b, Z(-0.1, 0.12)[1]);
    if (what === 'dark' && b > y0 + 0.2)
      S.box((a + c) / 2 - 0.03, b, Z(-0.09, -0.04)[0], (a + c) / 2 + 0.03, d, Z(-0.09, -0.04)[1]);
  }
}
const ends = (S, x, z0, z1, y0, y1, f, wall) => {
  S.ink(...wall);
  const q = [[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]]; // prettier-ignore
  S.face(
    f > 0 ? q : [q[1], q[0], q[3], q[2]],
    (f > 0 ? q : [q[1], q[0], q[3], q[2]]).map((p) => [p[2], p[1]]),
  );
};

// ---- the houses. Drawn with the track to -z (the front at z = 0) and moved to their side afterwards ----
// The timber station of a small town: an open waiting hall in the middle, the office on one side, a verandah along the platform
function timber(S, uv, text, y, o) {
  const [wallC, trim, tile] = o.colours,
    wall = [K.boards, wallC],
    L = o.long ?? 11,
    D = 6.4,
    H = 3.5;
  S.stop(-L - 0.6, y - 1.2, -2.4, L + 0.6, y + 0.03, D + 0.6);
  S.ink(K.concrete, 0xa8a196).box(-L - 0.6, y - 1.2, -2.4, L + 0.6, y + 0.02, D + 0.6, 'y');
  S.ink(K.paving, 0x9d5a44, { seed: 1 }).face([[-L - 0.5, y + 0.03, D + 0.5], [L + 0.5, y + 0.03, D + 0.5], [L + 0.5, y + 0.03, -2.3], [-L - 0.5, y + 0.03, -2.3]]); // prettier-ignore
  const win = (x) => [x - 0.55, y + 1.0, x + 0.55, y + 2.4, 0x6f8a74],
    glass = (x) => [x - 0.7, y + 1.0, x + 0.7, y + 2.3, 'dark'],
    door = (x) => [x - 0.5, y + 0.03, x + 0.5, y + 2.3, 'door'];
  for (const m of [1, -1]) {
    const a = m > 0 ? 3.4 : -L,
      b = m > 0 ? L : -3.4,
      w = b - a;
    S.stop(a, y, 0, b, y + H, D);
    front(S, a, b, y, y + H, 0, -1, m > 0 ? [glass(a + 1.3), door(a + 3.2), win(a + 5), win(a + 6.6)].filter((q) => q[2] < b - 0.2) : [win(a + 1.1), win(a + 2.8), door(a + 4.6), glass(a + 6.4)].filter((q) => q[2] < b - 0.1), wall, trim); // prettier-ignore
    front(S, a, b, y, y + H, D, 1, [win(a + 1.4), door(a + w / 2), win(b - 1.4)], wall, trim);
    ends(S, a, 0, D, y, y + H, -1, wall);
    ends(S, b, 0, D, y, y + H, 1, wall);
    // corner boards and a plinth
    S.ink(K.boards, trim);
    for (const x of [a, b]) for (const z of [0, D]) S.box(x - 0.09, y, z - 0.09, x + 0.09, y + H, z + 0.09, 'yY');
    S.box(a - 0.05, y, -0.05, b + 0.05, y + 0.3, D + 0.05, 'yY');
  }
  // the hall
  bench(S, -1.2, 1.2, y + 0.03, -1, 2.4);
  bench(S, 1.4, 3.1, y + 0.03, -1, 2.4);
  bench(S, -1.4, 5.1, y + 0.03, 1, 2.4);
  S.shine(0, y + H - 0.36, 2.95, 1)
    .ink(K.lamp, 0xf6f8ff, { light: 0.7, seed: 3 })
    .box(-0.7, y + H - 0.32, 2.9, 0.7, y + H - 0.26, 3.0);
  // verandah: posts with curved brackets
  const n = Math.round((2 * L) / 3.1);
  for (let i = 0; i <= n; i++) {
    const x = -L + (i * 2 * L) / n;
    S.pole(x, -2.1, 0.12, y, y + 3.1);
    S.ink(K.boards, trim);
    post(S, x, -2.1, y, y + 3.15, 0.085);
    for (const e of [-1, 1]) S.pipe([[x, y + 2.3, -2.1], [x + e * 0.24, y + 2.78, -2.1], [x + e * 0.62, y + 3.02, -2.1]], 0.04, 4); // prettier-ignore
    S.pipe([[x, y + 2.3, -2.1], [x, y + 2.85, -1.8], [x, y + 3.1, -1.2]], 0.04, 4); // prettier-ignore
    S.ink(K.concrete, 0x9a948a).box(x - 0.14, y, -2.24, x + 0.14, y + 0.35, -1.96, 'y');
  }
  // fretwork below the eaves
  S.ink(K.mesh, trim, { more: 14 }).sheet([L, y + 2.95, -2.1], [-L, y + 2.95, -2.1], [-L, y + 3.2, -2.1], [L, y + 3.2, -2.1]);
  S.ink(K.sheet, o.lean ?? 0x9a8f86);
  slope(S, [[L + 0.7, y + 3.12, -2.75], [-L - 0.7, y + 3.12, -2.75], [-L - 0.7, y + 3.75, 0.05], [L + 0.7, y + 3.75, 0.05]]); // prettier-ignore
  S.ink(K.boards, wallC).face([[-L - 0.7, y + 3.08, -2.75], [L + 0.7, y + 3.08, -2.75], [L + 0.7, y + 3.7, 0.05], [-L - 0.7, y + 3.7, 0.05]]); // prettier-ignore
  roof(S, -L - 0.9, L + 0.9, -0.55, D + 0.9, y + H + 0.1, 2.5, { colour: tile, cut: 3.2 });
  // a small gable over the hall, with the name
  const g = 2.6;
  S.ink(K.tiles, tile);
  slope(S, [[g + 0.4, y + H + 0.25, 3], [g + 0.4, y + H + 0.25, -0.9], [0, y + H + 2.2, -0.9], [0, y + H + 2.2, 3]]); // prettier-ignore
  slope(S, [[-g - 0.4, y + H + 0.25, -0.9], [-g - 0.4, y + H + 0.25, 3], [0, y + H + 2.2, 3], [0, y + H + 2.2, -0.9]]); // prettier-ignore
  S.ink(...wall).face([[g, y + H - 0.1, -0.6], [-g, y + H - 0.1, -0.6], [-g, y + H + 0.3, -0.6], [0, y + H + 2.0, -0.6], [g, y + H + 0.3, -0.6]], [[g, 0], [-g, 0], [-g, 0.4], [0, 2.1], [g, 0.4]]); // prettier-ignore
  S.ink(K.boards, trim);
  for (const e of [1, -1]) S.pipe([[e * (g + 0.45), y + H + 0.2, -0.92], [0, y + H + 2.24, -0.92]], 0.07, 4); // prettier-ignore
  S.put(0, y + H + 0.18, -0.64, Math.PI, () => {
    const w = 2.5,
      h = w / uv[4];
    S.ink(K.text, 0xffffff, { more: 1 }).face([[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]); // prettier-ignore
  });
  bell(S, 4.1, y + 2.6, -0.3);
  clock(S, -3.0, y + 2.75, -0.12, -1);
  // what it says over the window where the tickets are sold
  const t = text('จำหน่ายตั๋ว  Tickets', 'sign');
  S.put(4.7, y + 2.5, -0.09, Math.PI, () => {
    const h = 0.26,
      w = h * t[4];
    S.ink(K.text, 0xffffff, { more: 1 }).face([[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]], [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]]); // prettier-ignore
  });
}
// The seaside station: pavilions of cream boards with red frames, steep roofs that cross
function pavilion(S, uv, text, y, o) {
  timber(S, uv, text, y, { ...o, long: 14 });
  const red = [K.boards, RED],
    cream = [K.boards, 0xf0e6c8];
  // the frames that show on the walls, and two cross gables with crossed braces
  for (const x of [-9.5, 9.5]) {
    const g = 3.1,
      z = -2.9,
      e = y + 3.5;
    S.ink(K.tiles, TILE);
    slope(S, [[x + g + 0.5, e, 3], [x + g + 0.5, e, z - 0.4], [x, e + 3.3, z - 0.4], [x, e + 3.3, 3]]); // prettier-ignore
    slope(S, [[x - g - 0.5, e, z - 0.4], [x - g - 0.5, e, 3], [x, e + 3.3, 3], [x, e + 3.3, z - 0.4]]); // prettier-ignore
    S.ink(...cream).face([[x + g, e, z], [x - g, e, z], [x, e + 3.05, z]], [[g, 0], [-g, 0], [0, 3]]); // prettier-ignore
    S.ink(...red);
    S.pipe([[x - g - 0.5, e, z - 0.42], [x, e + 3.35, z - 0.42], [x + g + 0.5, e, z - 0.42]], 0.09, 4); // prettier-ignore
    S.box(x - g, e - 0.1, z - 0.06, x + g, e + 0.08, z + 0.02).box(x - 0.07, e, z - 0.05, x + 0.07, e + 2.9, z + 0.01);
    for (const k of [1, -1]) S.pipe([[x, e + 0.1, z - 0.03], [x + k * 1.5, e + 1.5, z - 0.03]], 0.05, 4).pipe([[x + k * g * 0.95, e + 0.1, z - 0.03], [x + k * 0.1, e + 1.5, z - 0.03]], 0.05, 4); // prettier-ignore
    for (const k of [-1, 1]) post(S, x + k * (g - 0.2), z + 0.15, y, e, 0.1);
  }
}
// The concrete station of a provincial town: two storeys in the middle, wings with an arcade
function town(S, uv, text, y, o) {
  const wall = [K.plaster, o.colours[0]],
    trim = o.colours[1],
    L = 22,
    D = 9;
  S.stop(-L - 0.6, y - 1.2, -0.5, L + 0.6, y + 0.03, D + 1.6)
    .stop(-L, y, 0, L, y + 4.2, D)
    .stop(-7, y, -0.6, 7, y + 8.2, D + 0.6);
  S.ink(K.concrete, 0xa8a196).box(-L - 0.6, y - 1.2, -0.5, L + 0.6, y + 0.03, D + 1.6, 'y');
  const dark = (x, w = 0.8, h = 2.5) => [x - w, y + 0.95, x + w, y + h, 'dark'],
    gate = (x, w = 1.2) => [x - w, y + 0.03, x + w, y + 2.8, 'dark'];
  for (const [f, z] of [
    [-1, 0],
    [1, D],
  ]) {
    // prettier-ignore
    front(S, -L, -7, y, y + 4.2, z, f, [dark(-L + 1.6), dark(-L + 4.4), dark(-L + 7.2), gate(-L + 10.4), dark(-L + 13)], wall, trim); // prettier-ignore
    front(S, 7, L, y, y + 4.2, z, f, [dark(8.8), gate(11.4), dark(14.4), dark(17.2), dark(20)], wall, trim);
    const zz = z + f * 0.6;
    front(S, -7, 7, y, y + 8.2, zz, f, [gate(-4.4, 1.5), gate(0, 1.5), gate(4.4, 1.5)], wall, trim);
    for (const x of [-4.4, 0, 4.4]) for (const q of [-0.8, 0.8]) { S.ink(K.dark, 0x15181a); const a = [[x + q - 0.6, y + 4.9, zz + f * 0.02], [x + q + 0.6, y + 4.9, zz + f * 0.02], [x + q + 0.6, y + 6.9, zz + f * 0.02], [x + q - 0.6, y + 6.9, zz + f * 0.02]]; S.face(f > 0 ? a : [a[1], a[0], a[3], a[2]], [[x, 0], [x + 1, 0], [x + 1, 1], [x, 1]]); } // prettier-ignore
    S.ink(K.concrete, trim);
    for (const x of [-7, -2.2, 2.2, 7])
      S.box(x - 0.22, y, Math.min(zz, zz + f * 0.2), x + 0.22, y + 8.2, Math.max(zz, zz + f * 0.2), 'yY');
    S.box(-7.3, y + 3.9, Math.min(zz, zz + f * 1.4), 7.3, y + 4.1, Math.max(zz, zz + f * 1.4));
  }
  for (const m of [1, -1]) {
    ends(S, m * L, 0, D, y, y + 4.2, m, wall);
    ends(S, m * 7, -0.6, D + 0.6, y + 4.0, y + 8.2, m, wall);
    roof(S, m > 0 ? 6.6 : -L - 0.9, m > 0 ? L + 0.9 : -6.6, -0.9, D + 0.9, y + 4.2, 2.3, {
      colour: o.colours[2],
      cut: 0.02,
      gable: wall,
    });
  }
  roof(S, -8, 8, -1.6, D + 1.6, y + 8.2, 3.1, { colour: o.colours[2] });
  for (const f of [1, -1])
    S.put(0, y + 4.22, f > 0 ? D + 2.05 : -2.05, f > 0 ? 0 : Math.PI, () => {
      const w = 5.4,
        h = w / uv[4];
      S.ink(K.text, 0xffffff, { more: 1 }).face([[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]); // prettier-ignore
    });
  clock(S, 0, y + 7.55, -0.72, -1);
}

// ---- the whole place ----
/** Where a station has roofs, besides building them the measures for whoever wants to know, the sound of the rain for one (js/sound/roofs.js):
 *  [{ m, x0, x1, z0, z1, y, of: 'tin' | 'tile', canopy }], m: side of the line, x along it, z from the edge of the platform, y above it.
 *  The canopies are built from this list; that the houses fit it is tested in tools/test/sound.mjs */
export function roofsOf({ rank, m, two, high, plain, style }) {
  if (plain) return [];
  const half = HALF(rank),
    deep = DEEP(rank),
    list = [],
    put = (m, x0, x1, z0, z1, y, of, canopy = false) => list.push({ m, x0, x1, z0, z1, y, of, canopy }),
    canopy = (m, L, z0, w) => put(m, -L, L, z0, z0 + w, 3.8, 'tin', true),
    shelter = (m, x, z) => put(m, x - 3.7, x + 3.7, z - 2.4, z + 0.6, 2.5, 'tin');
  if (high) {
    canopy(m, half * 0.7, 0.8, 5.5);
    if (two) canopy(-m, half * 0.7, 0.6, 4.2);
  } else if (rank <= 2) {
    canopy(m, half * (rank <= 1 ? 0.75 : 0.42), 1.2, deep - 1.8);
    if (two) canopy(-m, half * (rank <= 1 ? 0.6 : 0.3), 0.6, 4);
    put(m, -22.9, 22.9, deep - 0.3, deep + 10.5, 4.2, 'tile');
  } else if (rank <= 4) {
    // the house, and the lean-to of sheets along its front
    const L = style === 'seaside' ? 14 : 11;
    // by the sea two cross gables of tiles reach out over it
    if (style === 'seaside') for (const x of [-9.5, 9.5]) put(m, x - 3.6, x + 3.6, deep - 3.7, deep + 2.6, 3.5, 'tile');
    put(m, -L - 0.9, L + 0.9, deep - 0.95, deep + 6.9, 3.6, 'tile');
    put(m, -L - 0.7, L + 0.7, deep - 3.15, deep - 0.95, 3.1, 'tin');
    if (two) shelter(-m, 18, 2.6);
  } else shelter(m, 0, 2.7);
  return list;
}
// how far a platform goes to either side of the station and how deep it is, by rank
export const HALF = (rank) => (rank <= 1 ? 125 : rank <= 2 ? 110 : rank <= 4 ? 75 : 28),
  DEEP = (rank) => (rank <= 2 ? 8.5 : rank <= 4 ? 6.4 : 3.2);
const RAMP = 5.5; // metres the end of a platform slopes down
/** what a road across the line leaves of the platforms: cuts, [from, to] along the line, taken out of -half .. half -> [[from, to], ...] of level platform,
 *  each with its ramp before the road. Crumbs are left out, unless nothing else is there */
export function pieces(half, cuts = []) {
  let L = [[-half, half]];
  for (const [a, b] of cuts)
    L = L.flatMap(([p, q]) =>
      b + RAMP <= p || a - RAMP >= q
        ? [[p, q]]
        : [
            [p, Math.min(q, a - RAMP)],
            [Math.max(p, b + RAMP), q],
          ].filter(([u, v]) => v - u > 0.5),
    );
  const big = L.filter(([p, q]) => q - p > 10);
  return big.length ? big : L.sort((a, b) => b[1] - b[0] - a[1] + a[0]).slice(0, 1);
}
/** where on them something of half that width stands: as near to x as it can, or in the middle of the longest */
export function room(P, x, w) {
  let best = null;
  for (const [a, b] of P) {
    if (b - a < 2 * w) continue;
    const q = Math.max(a + w, Math.min(b - w, x));
    if (best === null || Math.abs(q - x) < Math.abs(best - x)) best = q;
  }
  if (best !== null || !P.length) return best ?? x;
  const [a, b] = P.reduce((u, v) => (v[1] - v[0] > u[1] - u[0] ? v : u));
  return (a + b) / 2;
}
/** half the width of the house by rank */
/** from the middle of the line to the back of a platform; first: the one with the house */
export const behind = (rank, apart, first) => apart + EDGE + (first ? DEEP(rank) : rank <= 2 ? 5 : 3);
export const HOUSE = (rank) => (rank <= 2 ? 23.5 : rank <= 4 ? 15 : 4.2);
export function station(o, text) {
  const S = new Shape(),
    { rank, side, uv } = o,
    m = side > 0 ? 1 : -1, // 1: the house stands to the right of the line
    d = o.apart, // of the tracks from the middle
    high = o.high,
    y = high || rank <= 1 ? HIGH : LOW,
    half = o.half ?? HALF(rank),
    reach = Math.max(139.99, half + 9.99),
    wide = DEEP(rank),
    e = d + EDGE,
    // the line as a table every 10 m
    line = (x) => {
      if (o.bend) return o.bend(x);
      const c = Math.max(-reach, Math.min(reach, x)),
        i = Math.floor(c / 10) * 10,
        t = (c - i) / 10,
        a = o.bends[i],
        b = o.bends[i + 10];
      return a.map((v, k) => v + (b[k] - v) * t);
    },
    // a piece of the station that stands at x along the line, z = 0 at the edge of the platform and growing away from the track
    here = (x, q, f) => {
      const [X, Z, a, Y] = line(x);
      S.put(X, Y, Z, a, () => (q > 0 ? S.put(0, 0, e, 0, f) : S.put(0, 0, -e, Math.PI, f)));
    };
  const gap = rank <= 4 ? 25 : 28,
    cuts = o.cuts || [],
    level = pieces(half, cuts),
    free = (x, w = 0.5) => !cuts.length || level.some(([a, b]) => x - w > a && x + w < b),
    mid = cuts.length ? room(level, 0, HOUSE(rank)) : 0;
  const platform = (q, w, h) => {
    for (const [from, to] of level) part_(q, from, to, w, h);
  };
  const part_ = (q, from, to, w, h) => {
    const n = Math.ceil((to - from) / 12),
      ups = (o.lifts || []).filter((a) => a[0] === q),
      cut = []; // where it is cut besides: at the sides of a shaft, and of the bridge to one
    for (const [, x, out] of ups) for (const k of [-1, 1]) cut.push(x + k * (out < 0 ? 1.22 : 0.95));
    for (let i = 0; i <= n; i++) cut.push(from + ((to - from) * i) / n);
    const at = cut.filter((x) => x >= from && x <= to).sort((a, b) => a - b);
    for (let i = 0; i + 1 < at.length; i++) {
      const l = at[i + 1] - at[i],
        mid = (at[i] + at[i + 1]) / 2,
        up = ups.find((a) => Math.abs(a[1] - mid) < (a[2] < 0 ? 1.22 : 0.95)),
        hole = up && up[2] < 0 ? [w + up[2] - 0.12, w + up[2] + 2.32] : null;
      if (l < 0.02) continue;
      const p = [];
      for (const x of [at[i], at[i + 1]]) {
        const [X, Z, a, Y] = line(x);
        p.push((z, up) => [X + Math.sin(a) * (q * (e + z)), Y + up, Z + Math.cos(a) * (q * (e + z))]);
      }
      here(mid, q, () => {
        const e = hole ? 0 : 0.05;
        for (const [a, b] of hole ? [[0.02, hole[0]], [hole[1], w]] : [[0.02, w]]) S.stop(-l / 2 - e, -1.4, a, l / 2 + e, h, b); // prettier-ignore
        if (high && !(up && !hole)) S.stop(-l / 2 - 0.05, h, w - 0.14, l / 2 + 0.05, h + 1.15, w);
      });
      const x0 = at[i],
        x1 = x0 + l,
        strip = (z0, y0, z1, y1) => {
          const A = [p[0](z0, y0), p[1](z0, y0), p[1](z1, y1), p[0](z1, y1)],
            T = [[x0, z0 + y0], [x1, z0 + y0], [x1, z1 + y1], [x0, z1 + y1]]; // prettier-ignore
          q > 0 ? S.face(A.reverse(), T.reverse()) : S.face(A, T);
        };
      S.ink(K.concrete, 0xb0a99c);
      (strip(0.12, -1.0, 0.12, h - 0.14), strip(0.12, h - 0.14, 0, h - 0.14), strip(0, h - 0.14, 0, h), strip(0, h, 0.35, h));
      S.ink(K.concrete, 0xd8b13a);
      strip(0.35, h + 0.001, 0.62, h + 0.001);
      S.ink(K.paving, rank <= 2 ? 0xa39c90 : 0x9b6350, { seed: 1 });
      if (hole) (strip(0.62, h, hole[0], h), strip(hole[1], h, w, h));
      else strip(0.62, h, w, h);
      S.ink(K.concrete, 0x9f988b);
      strip(w, h, w, -1.6);
      if (high) {
        // seen from the street, and a wall along the back but for the bridge to a lift
        if (hole)
          (strip(w, -1.6, hole[1], -1.6), strip(hole[0], -1.6, 0.12, -1.6), strip(hole[0], h, hole[0], -1.6), strip(hole[1], -1.6, hole[1], h)); // prettier-ignore
        else strip(w, -1.6, 0.12, -1.6);
        strip(0.12, -1.6, 0.12, -1);
        if (!up || hole) (strip(w - 0.14, h, w - 0.14, h + 1.1), strip(w - 0.14, h + 1.1, w, h + 1.1), strip(w, h + 1.1, w, h));
      }
    }
    for (const k of [1, -1]) {
      // ramps at both ends
      here(k * q > 0 ? to : from, q, () => {
        S.ink(K.concrete, 0xa39c90);
        const x = k * RAMP,
          a = [[0, h, 0], [x, -0.7, 0], [x, -0.7, w], [0, h, w]]; // prettier-ignore
        S.deck(a);
        S.face(k > 0 ? a : a.reverse());
        S.face([[0, h, w], [x, -0.7, w], [x, -1.4, w], [0, -1.4, w]][k > 0 ? 'reverse' : 'slice']()); // prettier-ignore
        S.face([[0, h, 0], [0, -1.4, 0], [x, -1.4, 0], [x, -0.7, 0]][k > 0 ? 'reverse' : 'slice']()); // prettier-ignore
      });
    }
  };
  // a long roof on steel posts, bay by bay along the line
  const canopy = (q, L, z0, w, h, colour) => {
    const n = Math.round((2 * L) / 7);
    for (let i = 0; i < n; i++) {
      const at = (-L + (i + 0.5) * ((2 * L) / n)) * q;
      if (!free(at, L / n)) continue;
      here(at, q, () => {
        const b = L / n + 0.02,
          zp = z0 + w * 0.5;
        S.pole(0, zp, 0.12, h, h + 3.7);
        S.ink(K.gear, 0x55656b);
        post(S, 0, zp, h, h + 3.7, 0.1);
        for (const k of [1, -1]) S.rod([0, h + 2.9, zp], [0, h + 3.95, zp + k * w * 0.36], 0.05, { n: 5 });
        for (const z of [z0 + 0.3, zp, z0 + w - 0.3])
          S.box(-b, h + 3.92 + (z === zp ? -0.28 : 0.02), z - 0.05, b, h + 4.04 + (z === zp ? -0.28 : 0.02), z + 0.05, 'xX');
        S.ink(K.sheet, colour, { seed: 0 });
        for (const k of [1, -1]) {
          const z1 = zp + (k * w) / 2,
            a = [[-b, h + 3.8, zp], [b, h + 3.8, zp], [b, h + 4.25, z1], [-b, h + 4.25, z1]]; // prettier-ignore
          S.face(
            k > 0 ? a.slice().reverse() : a,
            (k > 0 ? a.slice().reverse() : a).map((p) => [p[0], p[2]]),
          );
        }
        if (i % 2 === 0)
          S.shine(0, h + 3.4, zp + 0.56, 1)
            .ink(K.lamp, 0xf4f8ff, { light: 0.6, seed: 3 })
            .box(-0.7, h + 3.45, zp + 0.5, 0.7, h + 3.52, zp + 0.62);
        if (i % 3 === 1) bench(S, 1.9, zp, h, -1, 2.2);
      });
    }
  };
  platform(m, wide, y);
  const two = d > 1 && rank <= 4;
  // glass lifts from the street; the cabins move by the clock (elevator.js)
  for (const [q, x, out] of o.lifts || []) {
    const [X, Z, a, Y] = line(x),
      w = behind(rank, d, q === m);
    S.put(X, -o.tall, Z, a, () =>
      lift(S, { k: q, x: 0, z: w + out, C: o.tall + Y + y, w: out < 0 ? w + out : w, L: { wall: 0xd5d8d6 }, fine: true }),
    );
  }
  if (two) platform(-m, rank <= 2 ? 5 : 3, y);
  S.extra = { half, wide, edge: e, y, side: m, two, second: rank <= 2 ? 5 : 3 };
  if (o.plain) {
    // only lamps, and none before the house, which brings its own
    for (let x = -half + 6; x <= half - 5; x += gap) if (Math.abs(x) > 56 && free(x)) here(x, m, () => lamp(S, 0, wide - 0.6, y));
    return S;
  }
  const old = o.style === 'seaside' ? pavilion : rank <= 2 ? town : timber,
    set = o.seed ?? 0,
    colours =
      o.style === 'seaside'
        ? [0xf0e6c8, RED, TILE]
        : rank <= 2
          ? [[0xe8dcc0, 0xe6e2d8, 0xe5cfa6][set % 3], [0x8d8478, 0x7c4a34, 0x6b7a72][set % 3], [0x8a4934, 0x6d3b33, 0x4f6a5c][set % 3]]
          : [[CREAM, 0xe3cf94, 0xd8dcc6, 0xe9dcb4][set % 4], [BROWN, 0x6b4a34, 0x3f6652, RED][set % 4], [TILE, 0x7b4537, 0x8d4a34, 0x6f3d34][set % 4]]; // prettier-ignore
  const covers = (colour) => {
    for (const r of roofsOf({ rank, m, two, high, style: o.style }))
      if (r.canopy) canopy(r.m, r.x1, r.z0, r.z1 - r.z0, y, colour(r.m));
  };
  if (high) {
    // up on the viaduct: a slab under the platforms, roofs over both, stairs down
    covers(() => 0xd9dcda);
  } else if (rank <= 4) {
    here(mid, m, () => S.put(0, 0, wide + (rank <= 2 ? 0.6 : -0.4), 0, () => old(S, uv, text, y, { colours, seed: set })));
    if (rank <= 2) covers((q) => (q === m ? [0xb9bdb8, 0xa4b3a4, 0xb0a79a][set % 3] : 0xb9bdb8));
    if (two && rank > 2) here(cuts.length ? room(level, 18, 4) : 18, -m, () => shelter(S, y, 0xa89a88));
  } else here(mid, m, () => shelter(S, y, [0x9c8f80, 0x7d8f84, 0xa0604c][set % 3], 2.7));
  // boards, lamps, benches, flowers
  const back = wide - 0.5;
  for (const x of rank <= 4 ? [-half + 9, half - 9] : [-half + 5])
    here(room(level, x, 4), m, () => board(S, uv, 0, back - 0.7, y, false));
  if (rank <= 4) here(room(level, half * 0.42, 4), m, () => board(S, uv, 0, back - 0.4, y, false));
  if (two) here(room(level, -half * 0.3, 4), -m, () => board(S, uv, 0, (rank <= 2 ? 5 : 3) - 0.5, y, false));
  for (let x = -half + 6; x <= half - 5; x += gap)
    if ((rank > 4 || Math.abs(x) > 24 || rank > 2) && free(x)) here(x, m, () => lamp(S, 0, back - 0.1, y));
  if (rank <= 4 && rank > 2)
    for (const x of [-40, -27, 26, 39])
      if (free(x, 4.5) && Math.abs(x - mid) > 18)
        here(x, m, () => (bench(S, 0, back - 0.6, y, -1), pots(S, 1.8, back - 0.3, y, 4), pots(S, -3.9, back - 0.3, y, 3)));
  if ((rank === 3 || rank === 2) && free(-half * 0.8, 3)) here(-half * 0.8, m, () => tank(S, 0, wide + 4));
  return S;
}
function shelter(S, y, colour, z = 2.6) {
  S.ink(K.gear, 0x6b6f6a);
  for (const x of [-3, 0, 3]) (post(S, x, z, y, y + 3.0, 0.07), post(S, x, z - 1.9, y, y + 2.55, 0.07));
  for (const x of [-3, 0, 3]) S.pole(x, z, 0.09, y, y + 3).pole(x, z - 1.9, 0.09, y, y + 2.5);
  S.ink(K.sheet, colour, { seed: 40 });
  const q = [[-3.7, y + 2.5, z - 2.4], [3.7, y + 2.5, z - 2.4], [3.7, y + 3.15, z + 0.6], [-3.7, y + 3.15, z + 0.6]]; // prettier-ignore
  S.face(q.slice().reverse(), q.slice().reverse().map((p) => [p[0], p[2]])); // prettier-ignore
  bench(S, -1.5, z - 0.35, y, -1, 2.4);
  bench(S, 1.5, z - 0.35, y, -1, 2.4);
}
// the old water tank for steam engines, still standing in many yards
function tank(S, x, z) {
  for (const a of [-1.3, 1.3]) for (const b of [-1.3, 1.3]) S.pole(x + a, z + b, 0.15, -1.5, 4.6);
  S.ink(K.boards, 0x5e4a38);
  for (const a of [-1.3, 1.3])
    for (const b of [-1.3, 1.3]) S.box(x + a - 0.12, -1.5, z + b - 0.12, x + a + 0.12, 4.6, z + b + 0.12, 'yY');
  for (const a of [-1.3, 1.3])
    S.rod([x + a, 0.4, z - 1.3], [x + a, 4.2, z + 1.3], 0.06, { n: 5 }).rod([x - 1.3, 4.2, z + a], [x + 1.3, 0.4, z + a], 0.06, {
      n: 5,
    });
  S.box(x - 1.7, 4.6, z - 1.7, x + 1.7, 4.8, z + 1.7);
  S.ink(K.paint, 0x5b6b66).box(x - 1.6, 4.8, z - 1.6, x + 1.6, 6.9, z + 1.6);
  S.ink(K.gear, 0x46534f);
  for (const h of [5.5, 6.2]) S.box(x - 1.64, h, z - 1.64, x + 1.64, h + 0.06, z + 1.64);
  S.pipe([[x, 4.8, z - 1.7], [x, 4.4, z - 2.3], [x, 3.4, z - 2.6]], 0.09, 8); // prettier-ignore
}
export const STATIC = { station };
