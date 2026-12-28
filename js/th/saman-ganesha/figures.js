// The reclining Ganesha, the small images in the niches round his base, and the mouse that listens. Our own figures after the old rules of his image:
// elephant's head, one broken tusk, four arms, a lotus. No copy of any sculptor's work. The skins are grown in one piece (kit/flesh.js).
import { Flesh, lay, limb } from '../kit/flesh.js';
import { curve } from '../kit/mesh.js';
const { sin, cos, PI, hypot } = Math;
const PINK = 0xe8809c, PALE = 0xf6b4c0, SILK = 0xa8204e, GOLD = 0xe0a838; // prettier-ignore
const gold = (g, o) => g.ink('gold', GOLD, { age: 0.12, ...o });
const skin = (g, c = PINK) => g.ink('paint', c, { age: 0.14 });
const cell = (g) => (g.close ? 0.0125 : g.fine ? 0.021 : 0.055);

// ---- lines that lie on a skin ----
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }; // prettier-ignore
const line = (g, B, L, r, up = 0.004, closed = false) => {
  // with points in between, or it would cut through where the body is round
  const M = closed ? L : curve(L, 3);
  const Q = M.map((p) => [...B.on(p[0], p[1], p[2], up), r]);
  g.tube(closed ? [...Q, Q[0], Q[1]] : Q, g.close ? 6 : 4, { smooth: closed ? 2 : 0 });
};
// a ring round a limb: its middle c, the way the limb runs, about how wide it is there
const ring = (g, B, c, way, R, r, n = 14) => {
  const w = unit(way), a = unit(cross(w, abs1(w))), b = cross(w, a); // prettier-ignore
  line(g, B, Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI; return c.map((v, k) => v + R * (a[k] * cos(t) + b[k] * sin(t))); }), r, r * 0.4, true); // prettier-ignore
};
const abs1 = (w) => (Math.abs(w[1]) < 0.8 ? [0, 1, 0] : [0, 0, 1]);

// ---- the head: the middle between the ears at 0, looking to +z, about 0.4 wide without them ----
const HEAD = new Flesh([
  { of: [[0, 0.05, -0.03, 0.165, 0, -0.02, 0.05, 0.15]] },
  { of: [[0.066, 0.115, 0.0, 0.092, 0.06, 0.15, 0.03, 0.082], [-0.066, 0.115, 0.0, 0.092, -0.06, 0.15, 0.03, 0.082]], k: 0.03, join: 0.05 }, // prettier-ignore
  { of: [[0.095, -0.05, 0.05, 0.075, 0.075, -0.12, 0.1, 0.058], [-0.095, -0.05, 0.05, 0.075, -0.075, -0.12, 0.1, 0.058]], k: 0.03, join: 0.06 }, // prettier-ignore
  { of: limb([[0, 0.02, 0.11, 0.1], [0, -0.1, 0.185, 0.084], [0.01, -0.25, 0.225, 0.068], [0.05, -0.39, 0.235, 0.057], [0.125, -0.475, 0.25, 0.049], [0.2, -0.455, 0.27, 0.042], [0.205, -0.39, 0.285, 0.036], [0.165, -0.37, 0.29, 0.03]], 5), join: 0.05 }, // prettier-ignore
  { of: [[0, -0.15, 0.07, 0.07, 0, -0.2, 0.125, 0.042]], join: 0.03 },
]);
function ear(g, inner) {
  const k = inner ? 0.8 : 1;
  g.sheet(
    (u, v) => {
      const a = -1.25 + v * 2.5, r = 0.31 * u * k * (0.86 + 0.2 * sin(v * PI) + 0.1 * cos(v * 7)); // prettier-ignore
      return [0.125 + cos(a) * r * 1.08, 0.02 + sin(a) * r * 0.98 - 0.07 * u * u, 0.012 * inner - 0.02 + 0.075 * sin(u * 2.6) - 0.05 * u + 0.012 * u * sin(v * 15)]; // prettier-ignore
    },
    g.close ? 12 : g.fine ? 7 : 3,
    g.close ? 26 : g.fine ? 14 : 5,
    { thick: inner ? 0 : 0.018 },
  );
}
export function head(g, { grand = false } = {}) {
  lay(g, HEAD, cell(g) * (grand ? 0.85 : 1.6), [[() => skin(g)]]);
  g.both((g) => ear(skin(g), 0));
  if (g.fine) g.both((g) => ear(skin(g, PALE), 1));
  // the tusks: his right one is broken off short and has a band of gold
  g.ink('plain', 0xf6efdc, { age: 0.1 });
  g.tube([[0.082, -0.125, 0.12, 0.03], [0.108, -0.175, 0.2, 0.028], [0.128, -0.185, 0.29, 0.02], [0.135, -0.165, 0.36, 0]], g.fine ? 9 : 5, { smooth: 3 }); // prettier-ignore
  g.tube(
    [
      [-0.082, -0.125, 0.12, 0.03],
      [-0.1, -0.165, 0.185, 0.028],
    ],
    g.fine ? 9 : 5,
  );
  if (!g.fine) return hat(g);
  gold(g).tube(
    [
      [-0.092, -0.148, 0.16, 0.034],
      [-0.096, -0.157, 0.174, 0.034],
    ],
    9,
  );
  // eyes, half closed with content, under gilded brows
  g.both((g) => {
    const e = HEAD.on(0.098, 0.018, 0.15, 0);
    g.ink('glaze', 0xf8f4ea, { age: 0 }).ball(...e, 0.034, 0.0145, 0.016, 10);
    g.ink('glaze', 0x1c1210, { age: 0 }).ball(e[0] - 0.002, e[1] - 0.001, e[2] + 0.0105, 0.0165, 0.0135, 0.0095, 9);
    skin(g, 0xc8547a);
    line(g, HEAD, [[0.05, 0.02, 0.17], [0.075, 0.031, 0.17], [0.1, 0.032, 0.155], [0.125, 0.022, 0.13], [0.145, 0.0, 0.11]], 0.0105, 0.009); // prettier-ignore
    line(
      g,
      HEAD,
      [
        [0.06, 0.008, 0.17],
        [0.095, -0.002, 0.155],
        [0.135, 0.006, 0.115],
      ],
      0.006,
      0.006,
    );
    gold(g);
    line(
      g,
      HEAD,
      [
        [0.045, 0.085, 0.17],
        [0.075, 0.092, 0.16],
        [0.11, 0.078, 0.14],
        [0.147, 0.04, 0.1],
      ],
      0.0075,
    );
  });
  // the mark on the forehead, and gold down the trunk
  g.ink('paint', 0xc01c28, { age: 0 });
  line(
    g,
    HEAD,
    [
      [0, 0.05, 0.22],
      [0, 0.085, 0.2],
      [0, 0.12, 0.18],
    ],
    0.012,
    0.002,
  );
  gold(g);
  line(
    g,
    HEAD,
    [
      [-0.03, 0.12, 0.16],
      [-0.026, 0.06, 0.2],
      [0, 0.03, 0.22],
      [0.026, 0.06, 0.2],
      [0.03, 0.12, 0.16],
    ],
    0.006,
  );
  if (grand)
    for (const [y, z, w] of [[-0.03, 0.26, 0.085], [-0.075, 0.28, 0.08], [-0.12, 0.29, 0.074]])
      line(g, HEAD, [[-w, y + 0.03, z - 0.06], [-w * 0.5, y + 0.006, z], [0, y - 0.01, z + 0.02], [w * 0.5, y + 0.006, z], [w, y + 0.03, z - 0.06]], 0.005); // prettier-ignore
  return hat(g);
}
// a crown of three tiers with a spire
function hat(g) {
  const n = g.close ? 28 : g.fine ? 18 : 8;
  g.push().move(0, 0.135, -0.02).tilt(-7);
  gold(g).round([[0.163, 0], [0.176, 0.012], [0.176, 0.045], [0.16, 0.058], [0.15, 0.09], [0.158, 0.1], [0.13, 0.135], [0.112, 0.165], [0.12, 0.175], [0.092, 0.21], [0.075, 0.24], [0.082, 0.25], [0.056, 0.285], [0.034, 0.33], [0.04, 0.342], [0.018, 0.375], [0, 0.44]], n); // prettier-ignore
  if (g.fine) {
    // petals that stand round the brim, larger in front
    for (let i = 0; i < 13; i++) {
      const a = ((i - 6) / 13) * 2 * PI, s = 0.055 + 0.04 * Math.max(0, cos(a)) ** 2; // prettier-ignore
      g.at(0.168 * sin(a), 0.045, 0.168 * cos(a), (a * 180) / PI, 1, (g) => gold(g).tube([[0, 0, 0, s * 0.35], [0, s * 0.45, 0.008, s * 0.42], [0, s, 0.002, s * 0.22], [0, s * 1.5, -0.012, 0]], 6, { flat: 0.35, smooth: 2 })); // prettier-ignore
    }
    if (g.close)
      for (let i = 0; i < 18; i++) g.ink('glaze', i % 2 ? 0xb01828 : 0x18785a, { age: 0 }).ball(0.176 * sin((i / 18) * 2 * PI), 0.028, 0.176 * cos((i / 18) * 2 * PI), 0.0115, 0.0115, 0.0115, 6); // prettier-ignore
  }
  return g.pop();
}

// ---- the great one: he lies on his right side, the elbow on a bolster, one knee drawn up; +x is where his feet are. 1.6 high, 2.4 long ----
const seg = (...P) => limb(P, 5);
// a fist round something that stands upright at x, y, z; s: the side the arm comes from
const fist = (x, y, z, s) => [
  { of: [[x + 0.02 * s, y - 0.05, z - 0.02, 0.036, x + 0.025 * s, y + 0.02, z - 0.012, 0.04]], join: 0.03 },
  ...[0, 1, 2, 3].map((i) => ({ of: limb([[x + 0.04 * s, y + 0.036 - i * 0.025, z + 0.005, 0.015], [x + 0.014 * s, y + 0.036 - i * 0.025, z + 0.036, 0.0145], [x - 0.02 * s, y + 0.034 - i * 0.024, z + 0.03, 0.0135], [x - 0.027 * s, y + 0.033 - i * 0.024, z + 0.004, 0.011]], 3), join: 0.008 })), // prettier-ignore
  { of: limb([[x + 0.02 * s, y + 0.01, z - 0.03, 0.017], [x - 0.02 * s, y + 0.04, z - 0.018, 0.015], [x - 0.025 * s, y + 0.055, z + 0.012, 0.012]], 3), join: 0.012 }, // prettier-ignore
];
const LOTUS = [-0.79, 0.62, 0.27], AXE = [-0.93, 1.06, -0.06], RING = [0.4, 1.17, -0.06]; // prettier-ignore
const BODY = new Flesh(
  [
    { of: seg([0.2, 0.2, -0.02, 0.19], [0.03, 0.33, -0.01, 0.255], [-0.14, 0.5, -0.02, 0.24], [-0.26, 0.66, -0.03, 0.18]) },
    { of: [[0.05, 0.37, 0.15, 0.27, -0.06, 0.44, 0.15, 0.245]], join: 0.1 },
    { of: [[-0.3, 0.6, 0.12, 0.085, -0.34, 0.63, 0.08, 0.09], [-0.14, 0.7, 0.12, 0.085, -0.14, 0.75, 0.08, 0.09]], k: 0.03, join: 0.08 }, // prettier-ignore
    { of: [[-0.43, 0.6, -0.01, 0.1, -0.1, 0.79, -0.01, 0.1]], join: 0.09 },
    { of: [[-0.28, 0.7, -0.01, 0.125, -0.3, 0.88, 0.01, 0.12]], join: 0.08 },
    // the arm he leans on, a lotus in the hand
    { of: seg([-0.45, 0.6, 0.02, 0.092], [-0.62, 0.45, 0.07, 0.08], [-0.75, 0.32, 0.12, 0.066]), join: 0.05 },
    { of: seg([-0.75, 0.32, 0.12, 0.066], [-0.775, 0.46, 0.2, 0.06], [-0.775, 0.58, 0.25, 0.042]), join: 0.025 },
    ...fist(...LOTUS, 1),
    // the other one rests on the knee
    { of: seg([-0.08, 0.79, 0.03, 0.092], [0.1, 0.7, 0.13, 0.079], [0.25, 0.63, 0.18, 0.064]), join: 0.05 },
    { of: seg([0.25, 0.63, 0.18, 0.064], [0.38, 0.66, 0.15, 0.056], [0.49, 0.69, 0.1, 0.041]), join: 0.025 },
    { of: [[0.5, 0.69, 0.09, 0.04, 0.565, 0.68, 0.07, 0.036]], join: 0.03 },
    ...[0, 1, 2, 3].map((i) => ({ of: limb([[0.58, 0.685, 0.11 - i * 0.026, 0.0165], [0.625, 0.665, 0.115 - i * 0.03, 0.0155], [0.652, 0.62, 0.115 - i * 0.031, 0.012]], 3), join: 0.012 })), // prettier-ignore
    {
      of: limb(
        [
          [0.51, 0.68, 0.12, 0.019],
          [0.55, 0.65, 0.15, 0.016],
          [0.575, 0.625, 0.155, 0.012],
        ],
        3,
      ),
      join: 0.015,
    },
    // the two behind
    { of: seg([-0.42, 0.66, -0.09, 0.085], [-0.63, 0.7, -0.12, 0.073], [-0.83, 0.78, -0.12, 0.058]), join: 0.05 },
    { of: seg([-0.83, 0.78, -0.12, 0.058], [-0.89, 0.9, -0.11, 0.054], [-0.905, 1.01, -0.08, 0.039]), join: 0.025 },
    ...fist(...AXE, 1),
    { of: seg([-0.08, 0.82, -0.09, 0.085], [0.14, 0.86, -0.12, 0.073], [0.33, 0.89, -0.12, 0.058]), join: 0.05 },
    { of: seg([0.33, 0.89, -0.12, 0.058], [0.38, 1.0, -0.11, 0.054], [0.385, 1.12, -0.08, 0.039]), join: 0.025 },
    ...fist(...RING, -1),
  ],
  { floor: 0 },
);
const toes = (x, y, z, dx, dz) => [0, 1, 2, 3, 4].map((i) => [x + dx * (i - 2), y - 0.004 * i, z + dz * (i - 2), 0.025 - 0.002 * i, x + 0.05 + dx * (i - 2) - 0.004 * i, y - 0.002 * i, z + dz * (i - 2) * 1.1, 0.021 - 0.002 * i]); // prettier-ignore
const LEGS = new Flesh(
  [
    { of: [[0.12, 0.23, 0.02, 0.215, 0.2, 0.2, 0.02, 0.2]] },
    { of: seg([0.16, 0.2, 0.1, 0.165], [0.46, 0.17, 0.27, 0.15], [0.74, 0.12, 0.31, 0.108]), join: 0.07 },
    { of: seg([0.74, 0.12, 0.31, 0.106], [0.96, 0.1, 0.25, 0.09], [1.17, 0.075, 0.17, 0.066]), join: 0.03 },
    // the foot stands on its edge, its sole to those who come
    {
      of: [
        [1.17, 0.07, 0.165, 0.062, 1.27, 0.13, 0.2, 0.062],
        [1.17, 0.07, 0.165, 0.062, 1.27, 0.06, 0.21, 0.056],
        [1.27, 0.13, 0.2, 0.06, 1.33, 0.17, 0.215, 0.05],
        [1.27, 0.06, 0.21, 0.054, 1.35, 0.075, 0.225, 0.044],
      ],
      k: 0.03,
      join: 0.03,
    },
    {
      of: [0, 1, 2, 3, 4].map((i) => [
        1.34 + 0.01 * i,
        0.205 - 0.037 * i,
        0.222,
        0.027 - 0.002 * i,
        1.4 - 0.004 * i * i,
        0.232 - 0.042 * i,
        0.24,
        0.024 - 0.002 * i,
      ]),
      k: 0.004,
      join: 0.014,
    },
    { of: seg([0.16, 0.23, -0.07, 0.17], [0.38, 0.43, -0.03, 0.145], [0.58, 0.565, 0.03, 0.11]), join: 0.06 },
    { of: seg([0.58, 0.56, 0.03, 0.108], [0.67, 0.34, 0.02, 0.095], [0.75, 0.12, 0, 0.07]), join: 0.03 },
    { of: seg([0.74, 0.08, 0, 0.07], [0.85, 0.065, 0.0, 0.066], [0.97, 0.045, 0.02, 0.05]), join: 0.04 },
    { of: toes(0.99, 0.036, 0.02, -0.004, 0.03), k: 0.004, join: 0.014 },
  ],
  { floor: 0 },
);
// bare below the hem
const bare = (p) => Math.max(p[0] - 1.06 - 0.05 * sin(p[1] * 30), Math.min(0.2 - p[1], p[0] - 0.6, 0.12 - p[2]));
export function reclining(g) {
  const c = cell(g);
  lay(g, BODY, c, [[() => skin(g)]]);
  lay(
    g,
    LEGS,
    c,
    [
      [() => skin(g), bare],
      [() => g.ink('paint', SILK, { age: 0.16 }), null, 0.004],
    ],
    (l, closed) => {
      // prettier-ignore
      if (!g.fine || l.length < 6) return;
      gold(g).tube(l.filter((_, i) => i % 3 === 0).map((p) => [...p, 0.013]), 6); // prettier-ignore
    },
  );
  g.at(-0.31, 1.03, 0.055, -4, 1, (g) => head(g, { grand: true }));
  if (g.fine) dress(g);
  // what he holds: a lotus, an axe, a noose, and the piece of the tusk
  g.at(LOTUS[0], LOTUS[1], LOTUS[2], 0, 1, (g) => {
    g.ink('plain', 0x4a7a3c).tube(
      [
        [0, -0.1, 0, 0.009],
        [0, 0.1, 0, 0.0085],
        [-0.012, 0.17, 0.01, 0.009],
      ],
      6,
    );
    g.push().move(-0.012, 0.17, 0.01).tilt(14);
    lotus(g, 0.085);
    g.pop();
  });
  g.at(AXE[0], AXE[1], AXE[2], 0, 1, (g) => {
    gold(g).tube(
      [
        [0, -0.16, 0, 0.012],
        [0, 0.26, 0, 0.012],
        [0, 0.3, 0, 0],
      ],
      8,
    );
    g.ink('steel', 0xc8ccd0, { age: 0.1 }).tube([[0.0, 0.2, 0, 0.03], [-0.06, 0.2, 0, 0.045], [-0.105, 0.2, 0, 0.075], [-0.125, 0.2, 0, 0.085], [-0.127, 0.2, 0, 0]], 10, { flat: 0.2, up: [0, 0, 1] }); // prettier-ignore
  });
  g.at(RING[0], RING[1], RING[2], 0, 1, (g) => gold(g).tube(Array.from({ length: 17 }, (_, i) => [0.075 * sin((i / 16) * 2 * PI), 0.075 - 0.105 * cos((i / 16) * 2 * PI) + 0.03, 0.008 * sin(i), 0.012]), 7).tube([[0, -0.09, 0, 0.012], [0.012, -0.15, 0.01, 0.016], [0.006, -0.19, 0.01, 0]], 6)); // prettier-ignore
  g.ink('plain', 0xf6efdc, { age: 0.1 }).tube([[0.57, 0.7, 0.155, 0.022], [0.62, 0.7, 0.18, 0.02], [0.69, 0.72, 0.2, 0]], 8, { smooth: 2 }); // prettier-ignore
  // the bolster under his elbow, and the mat
  g.ink('paint', 0x6a2a80, { age: 0.15 }).tube([[-0.8, 0.135, -0.36, 0.04], [-0.8, 0.135, -0.35, 0.12], [-0.8, 0.135, -0.3, 0.145], [-0.8, 0.135, 0.3, 0.145], [-0.8, 0.135, 0.35, 0.12], [-0.8, 0.135, 0.36, 0.04]], g.fine ? 26 : 9); // prettier-ignore
  if (g.fine) for (const z of [-0.3, -0.1, 0.1, 0.3]) gold(g).tube([[-0.8, 0.135, z - 0.012, 0.15], [-0.8, 0.135, z + 0.012, 0.15]], 26); // prettier-ignore
  if (g.fine) gold(g).ball(-0.8, 0.135, 0.37, 0.05, 0.05, 0.03, 12);
}
export function lotus(g, r) {
  for (const [n, R, h, c] of [[9, 1, 0.75, 0xf08cb0], [7, 0.72, 1.05, 0xf6b4cc], [5, 0.4, 1.15, 0xfad4e0]]) // prettier-ignore
    for (let i = 0; i < n; i++) g.at(0, 0, 0, (i / n) * 360 + R * 40, 1, (g) => g.ink('paint', c, { age: 0 }).tube([[0, 0, 0.05 * r, 0.12 * r], [0, h * r * 0.4, 0.62 * R * r, 0.34 * r], [0, h * r * 0.85, 0.72 * R * r, 0.24 * r], [0, h * r * 1.25, 0.62 * R * r, 0]], g.fine ? 6 : 4, { flat: 0.3, smooth: g.fine ? 2 : 0 })); // prettier-ignore
}
function dress(g) {
  gold(g);
  // collars, a long chain, the cord across the belly
  const up = [-0.03, 0.18, 0.1];
  ring(g, BODY, [-0.29, 0.8, 0.0], up, 0.17, 0.016, 18);
  ring(g, BODY, [-0.3, 0.755, 0.01], up, 0.18, 0.02, 20);
  line(g, BODY, [[-0.41, 0.74, 0.12], [-0.4, 0.64, 0.24], [-0.31, 0.54, 0.34], [-0.2, 0.56, 0.36], [-0.14, 0.66, 0.28], [-0.17, 0.8, 0.13]], 0.014); // prettier-ignore
  if (g.close) for (let i = 0; i <= 10; i++) { const t = i / 10, a = [-0.4 + 0.25 * t, 0.63 - 0.12 * sin(PI * t) + 0.05 * t, 0.24 + 0.12 * sin(PI * t)]; g.ink('glaze', i % 2 ? 0x18785a : 0xb01828, { age: 0 }).ball(...BODY.on(...a, 0.006), 0.013, 0.013, 0.013, 6); } // prettier-ignore
  const jewel = BODY.on(-0.25, 0.51, 0.38, 0.01);
  gold(g).ball(...jewel, 0.036, 0.042, 0.02, 12);
  g.ink('glaze', 0xb01828, { age: 0 }).ball(jewel[0], jewel[1], jewel[2] + 0.014, 0.018, 0.022, 0.014, 10);
  g.ink('paint', 0xf4e8c8, { age: 0 });
  line(
    g,
    BODY,
    [
      [-0.09, 0.84, 0.09],
      [-0.09, 0.72, 0.25],
      [-0.1, 0.55, 0.42],
      [-0.18, 0.38, 0.4],
      [-0.24, 0.27, 0.2],
    ],
    0.008,
  );
  skin(g, 0xc8547a).ball(...BODY.on(0.02, 0.4, 0.5, -0.006), 0.017, 0.017, 0.012, 8);
  // bands on the arms, at the wrists and the ankles
  gold(g);
  for (const [c, w, R] of [[[-0.56, 0.505, 0.05], [-0.15, -0.14, 0.05], 0.085], [[0.04, 0.735, 0.1], [0.17, -0.08, 0.08], 0.085], [[-0.56, 0.69, -0.11], [-0.2, 0.05, 0], 0.08], [[0.07, 0.845, -0.11], [0.2, 0.04, 0], 0.08]]) for (const k of [-0.022, 0.022]) ring(g, BODY, c.map((v, i) => v + unit(w)[i] * k), w, R, 0.013); // prettier-ignore
  for (const [c, w] of [[[-0.777, 0.55, 0.237], [0, 0.12, 0.05]], [[0.455, 0.682, 0.115], [0.11, 0.03, -0.05]], [[-0.902, 0.975, -0.09], [0, 0.1, 0.02]], [[0.384, 1.085, -0.09], [0, 0.1, 0.02]]]) for (const k of [-0.014, 0.012]) ring(g, BODY, c.map((v, i) => v + unit(w)[i] * k), w, 0.05, 0.011); // prettier-ignore
  for (const [c, w] of [[[1.16, 0.075, 0.175], [0.24, -0.03, -0.09]], [[0.735, 0.145, 0], [0.08, -0.24, -0.02]]]) for (const k of [-0.014, 0.014]) ring(g, LEGS, c.map((v, i) => v + unit(w)[i] * k), w, 0.08, 0.012); // prettier-ignore
  // the belt, folds of the silk, and its end that falls over the edge of the mat
  line(g, BODY, [[-0.13, 0.11, 0.2], [-0.02, 0.14, 0.38], [0.14, 0.2, 0.44], [0.27, 0.33, 0.36], [0.28, 0.46, 0.12], [0.18, 0.47, -0.1]], 0.024, 0.004); // prettier-ignore
  g.ink('paint', 0x861540, { age: 0.2 });
  for (let i = 0; i < 9; i++) { const t = i / 8, x = 0.3 + 0.7 * t; line(g, LEGS, [[x - 0.05, 0.3, 0.2], [x, 0.24, 0.42 - 0.12 * t], [x + 0.05, 0.1, 0.46 - 0.17 * t], [x + 0.07, 0.03, 0.42 - 0.17 * t]], 0.0075, 0.002); } // prettier-ignore
  for (let i = 0; i < 6; i++) { const t = i / 5, x = 0.6 + 0.12 * t, y = 0.52 - 0.3 * t; line(g, LEGS, [[x - 0.12, y - 0.02, 0.08], [x - 0.04, y - 0.05, 0.15], [x + 0.08, y - 0.02, 0.13], [x + 0.14, y + 0.03, 0.03]], 0.007, 0.002); } // prettier-ignore
  gold(g);
  line(
    g,
    LEGS,
    [
      [0.3, 0.32, 0.24],
      [0.5, 0.29, 0.33],
      [0.72, 0.21, 0.36],
      [0.95, 0.18, 0.28],
      [1.05, 0.15, 0.22],
    ],
    0.01,
    0.004,
  );
}

// ---- a small one in a niche, seated, 1 high. k: which of them, 0 to 7 ----
const SMALL = new Flesh(
  [
    {
      of: [
        [0, 0.16, 0, 0.17, 0, 0.3, 0.01, 0.17],
        [0, 0.42, -0.02, 0.13, 0, 0.5, -0.02, 0.1],
      ],
      k: 0.06,
    },
    { of: [[0.12, 0.08, 0, 0.085, 0.3, 0.06, 0.12, 0.07], [0.3, 0.06, 0.12, 0.065, 0.02, 0.045, 0.24, 0.045], [-0.12, 0.08, 0, 0.085, -0.3, 0.06, 0.12, 0.07], [-0.3, 0.06, 0.12, 0.065, -0.02, 0.045, 0.24, 0.045]], k: 0.02, join: 0.05 }, // prettier-ignore
    { of: [[0.15, 0.44, -0.02, 0.06, 0.26, 0.28, 0.04, 0.05], [0.26, 0.28, 0.04, 0.048, 0.26, 0.17, 0.17, 0.04], [-0.15, 0.44, -0.02, 0.06, -0.27, 0.29, 0.04, 0.05], [-0.27, 0.29, 0.04, 0.048, -0.25, 0.42, 0.15, 0.04]], k: 0.012, join: 0.04 }, // prettier-ignore
  ],
  { floor: 0 },
);
const COATS = [0xe8b84a, 0xe07a92, 0xd8d4c8, 0x5a86b8, 0xc8503c, 0x5a9a70, 0x9a6ab0, 0xe0905a];
export function small(g, k = 0) {
  const c = COATS[k % 8];
  if (!g.fine)
    return g.ink('paint', c).round(
      [
        [0.32, 0],
        [0.3, 0.16],
        [0.17, 0.4],
        [0.13, 0.56],
        [0.2, 0.68],
        [0.12, 0.86],
        [0, 1],
      ],
      7,
    );
  lay(g, SMALL, g.close ? 0.026 : 0.05, [[() => g.ink('paint', c, { age: 0.2 })]]);
  g.at(0, 0.66, 0.02, 0, 0.62, (g) => {
    lay(g, HEAD, g.close ? 0.035 : 0.06, [[() => g.ink('paint', c, { age: 0.2 })]]);
    g.both((g) => ear(g.ink('paint', c, { age: 0.2 }), 0));
    g.ink('plain', 0xf6efdc).tube(
      [
        [0.082, -0.125, 0.12, 0.03],
        [0.12, -0.18, 0.24, 0.026],
        [0.13, -0.17, 0.33, 0],
      ],
      6,
    );
    g.both((g) => g.ink('glaze', 0x1c1210).ball(...HEAD.on(0.098, 0.018, 0.15, 0.002), 0.02, 0.014, 0.012, 6));
    hat({ __proto__: g, close: false });
  });
  gold(g).tube(Array.from({ length: 13 }, (_, i) => [0.14 * sin((i / 12) * 2 * PI), 0.47 + 0.05 * -cos((i / 12) * 2 * PI), 0.0 + 0.12 * cos((i / 12) * 2 * PI), 0.014]), 5); // prettier-ignore
}

// ---- the mouse, 1 high without its ears: one hand behind the ear, a sweet in the other ----
const MOUSE = new Flesh(
  [
    {
      of: [
        [0, 0.24, 0, 0.19, 0, 0.42, 0.01, 0.165],
        [0, 0.42, 0.01, 0.16, 0, 0.6, 0, 0.115],
      ],
      k: 0.05,
    },
    { of: [[0, 0.77, 0.01, 0.15, 0, 0.75, 0.09, 0.11]], join: 0.06 },
    {
      of: limb(
        [
          [0, 0.735, 0.13, 0.085],
          [0, 0.71, 0.21, 0.052],
          [0, 0.71, 0.265, 0.028],
        ],
        3,
      ),
      join: 0.05,
    },
    { of: [[0.1, 0.05, 0.02, 0.07, 0.12, 0.035, 0.2, 0.05], [-0.1, 0.05, 0.02, 0.07, -0.12, 0.035, 0.2, 0.05]], k: 0.01, join: 0.05 }, // prettier-ignore
    { of: limb([[0.12, 0.55, 0, 0.06], [0.24, 0.42, 0.05, 0.048], [0.13, 0.4, 0.19, 0.038], [0.08, 0.41, 0.21, 0.042]], 4), join: 0.04 }, // prettier-ignore
    {
      of: limb(
        [
          [-0.12, 0.55, 0, 0.06],
          [-0.32, 0.6, 0.04, 0.048],
          [-0.31, 0.78, 0.05, 0.04],
        ],
        4,
      ),
      join: 0.04,
    },
    {
      of: [
        [-0.3, 0.8, 0.045, 0.036, -0.262, 0.93, 0.055, 0.03],
        [-0.29, 0.81, 0.06, 0.03, -0.215, 0.85, 0.075, 0.02],
      ],
      k: 0.02,
      join: 0.03,
    },
    { of: limb([[0.02, 0.14, -0.15, 0.05], [0.12, 0.05, -0.3, 0.036], [0.3, 0.035, -0.3, 0.026], [0.42, 0.05, -0.16, 0.016]], 4), join: 0.05 }, // prettier-ignore
  ],
  { floor: 0 },
);
export function mouse(g, c = 0xb8aca0) {
  const fur = () => g.ink('paint', c, { age: 0.2 });
  lay(g, MOUSE, g.close ? 0.014 : g.fine ? 0.024 : 0.06, [[() => g.ink('paint', 0xb02840, { age: 0.2 }), (p) => Math.min(p[1] - 0.27, 0.6 - p[1], 0.2 - Math.abs(p[0]), 0.205 - Math.hypot(p[0], p[2])), 0.006], [fur]], (l) => g.fine && l.length > 5 && gold(g).tube(l.filter((_, i) => i % 3 === 0).map((p) => [...p, 0.012]), 5)); // prettier-ignore
  g.both((g) => {
    fur();
    g.at(0.155, 0.92, -0.01, 18, 1, (g) => g.ball(0, 0, 0, 0.125, 0.13, 0.026, g.fine ? 18 : 8).ink('paint', 0xe8a0a8).ball(0, -0.004, 0.012, 0.095, 0.1, 0.022, g.fine ? 16 : 6)); // prettier-ignore
  });
  if (!g.fine) return;
  g.both((g) => g.ink('glaze', 0x14100e, { age: 0 }).ball(...MOUSE.on(0.075, 0.8, 0.17, 0.004), 0.025, 0.03, 0.02, 10)
    .ink('plain', 0xffffff).ball(...MOUSE.on(0.066, 0.812, 0.2, 0.02), 0.007, 0.007, 0.007, 5)); // prettier-ignore
  g.ink('glaze', 0xd86a7a, { age: 0 }).ball(0, 0.722, 0.29, 0.024, 0.02, 0.018, 8);
  g.ink('plain', 0xf4efe2).both((g) => g.box(0.009, 0.655, 0.24, 0.016, 0.035, 0.008));
  if (g.close) g.both((g) => { for (const a of [-0.03, 0, 0.03]) g.ink('plain', 0x4a4038).tube([[0.03, 0.72, 0.24, 0.0025], [0.16, 0.725 + a * 1.6, 0.25, 0.001]], 3); }); // prettier-ignore
  // the sweet that he likes: a dumpling with a tip
  g.at(0.06, 0.02, 0.24, 0, 1, (g) =>
    g.ink('plain', 0xf0dca0).round(
      [
        [0, 0.4],
        [0.05, 0.415],
        [0.062, 0.445],
        [0.03, 0.49],
        [0, 0.515],
      ],
      10,
      { full: true },
    ),
  );
  gold(g).tube(Array.from({ length: 15 }, (_, i) => [0.125 * sin((i / 14) * 2 * PI), 0.615 - 0.02 * cos((i / 14) * 2 * PI), 0.01 + 0.125 * cos((i / 14) * 2 * PI), 0.016]), 6); // prettier-ignore
}
