// A tea garden east of the village of Mae Salong, 900 m up on a shoulder of the hill that looks towards the sunrise. The slopes, the roads and where the
// fields lie are real; the tea house and its terrace are made up of what such houses have here, and no particular one is meant.
import { bench, jar, lantern, pot } from '../kit/parts.js';
import { dice } from '../kit/ruins.js';
import { guests } from '../andaman-life.js';
import { FIELDS, ROADS, place } from './place.js';
import { off, rows } from './rows.js';
export { place };
const { PI, sin, cos, max, min, floor, hypot, atan2, abs } = Math;
const DECK = 0.5, // the terrace over the ground of the yard
  HOUSE = [-31, -17.5, 207], // the tea house: x, z, turn: its front looks at the yard
  TIMBER = 0x4a2f20,
  LIME = 0xe9e2d2;
// footpaths down through the tea, from the terrace to the lookout and along the fall of the hill
const PATHS = [
  [[14, -13], [19, -40], [20, -70], [22, -96], [24, -122], [24, -148]],
  [[-120, -44], [-118, -90], [-124, -140], [-130, -202]],
  [[100, -22], [92, 10], [84, 40], [82, 80]],
]; // prettier-ignore
const RIM = Array.from({ length: 15 }, (_, i) => ((a) => [12 + 17 * cos(a), 14 + 17 * sin(a)])(((i / 14) * 1.25 - 0.55) * PI)); // the edge of the terrace over the drop
const CELL = 38;
const TABLE = [0x4f7430, 0x5a8034, 0x688c36, 0x779938, 0x86a63b, 0x97b440],
  FLANK = [0x36521f, 0x3b5924, 0x416027, 0x48682a, 0x50702b, 0x5a792d];
// a bush is never quite as wide or as high as its neighbour; the same from every side
const wild = (x, z, k = 1) => 0.5 + 0.5 * sin(x * 1.9 * k + 2.1 * sin(z * 1.3 * k)) * cos(z * 2.3 * k + 1.7 * sin(x * 0.9 * k));

// a footpath in pieces: it stops at the verge of a road and goes on beyond it
function verges(line) {
  const out = [[]];
  line.forEach((b, i) => {
    const a = line[i - 1] || b, n = max(1, floor(hypot(b[0] - a[0], b[1] - a[1]))); // prettier-ignore
    for (let k = i ? 1 : n; k <= n; k++) {
      const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      if (ROADS.some((r) => off(r, ...p) < 3.6)) out[out.length - 1].length && out.push([]);
      else out[out.length - 1].push(p);
    }
  });
  return out.filter((l) => l.length > 1);
}
/** the rows of all fields, cut into squares: { 'i_j': [[points, first, last], ...] }, worked out once */
let garden = null;
function tea(P) {
  if (garden) return garden;
  const ways = [...ROADS.map((line) => ({ line, w: 4.2 })), ...PATHS.map((line) => ({ line, w: 1.5 })), { line: [[24, -148], [24.1, -148]], w: 5.5 }]; // prettier-ignore
  garden = new Map();
  FIELDS.forEach((poly) => {
    for (const line of rows(P.ground, poly, ways)) {
      const pts = line.map(([x, z]) => [x, P.ground(x, z), z]);
      const cell = (i) => floor(pts[i][0] / CELL) + '_' + floor(pts[i][2] / CELL);
      for (let i = 0; i + 1 < pts.length;) {
        const k = cell(i);
        let j = i + 1;
        while (j + 1 < pts.length && cell(j) === k) j++;
        (garden.get(k) || garden.set(k, []).get(k)).push([pts, i, j]);
        i = j;
      }
    }
  });
  return garden;
}
// which squares there are must be known before the ground is: from the outlines alone
function squares() {
  const out = [];
  const xs = FIELDS.flat().map((p) => p[0]), zs = FIELDS.flat().map((p) => p[1]); // prettier-ignore
  for (let i = floor(min(...xs) / CELL); i <= max(...xs) / CELL; i++) for (let j = floor(min(...zs) / CELL); j <= max(...zs) / CELL; j++) out.push([i, j]); // prettier-ignore
  return out;
}
/** what one bumps into: the hard wood within a row, hidden by its leaves (a leaf stops nobody). Only the model from which the solids are read has it */
function wood(g, pts, a, b) {
  g.ink('bark', 0x2c2618, { age: 0.6 });
  const last = b === pts.length - 1 ? b - 1 : b;
  for (let i = a || 1; i < last; i += 4) {
    const p = pts[i], q = pts[min(last, i + 4)], l = hypot(q[0] - p[0], q[2] - p[2]) || 1, u = (-(q[2] - p[2]) / l) * 0.35, v = ((q[0] - p[0]) / l) * 0.35; // prettier-ignore
    const at = (e, s, y) => [e[0] + u * s, e[1] + y, e[2] + v * s];
    for (const s of [1, -1]) g.quad(at(p, s, -0.3), at(q, s, -0.3), at(q, s, 0.68), at(p, s, 0.68));
    g.quad(at(p, 1, 0.68), at(q, 1, 0.68), at(q, -1, 0.68), at(p, -1, 0.68)); // with a run one goes over it, a hand on top
  }
}
/** a clipped row of bushes along pts[a..b]: its table of young shoots light, its flanks dark */
function hedge(g, pts, a, b) {
  const every = g.close ? 1 : g.fine ? 3 : 15, at = []; // prettier-ignore
  for (let i = a; i < b; i += every) at.push(i);
  at.push(b);
  const cut = at.map((i) => {
    const p = pts[max(0, i - 1)], q = pts[min(pts.length - 1, i + 1)], l = hypot(q[0] - p[0], q[2] - p[2]) || 1; // prettier-ignore
    const [x, y, z] = pts[i], w = 0.5 + 0.12 * wild(x, z) + 0.05 * wild(z, x, 2.3), h = 0.74 + 0.14 * wild(x + 7, z), end = (i === 0 || i === pts.length - 1) && g.fine ? 0.55 : 1; // prettier-ignore
    const on = (s, up) => [x - ((q[2] - p[2]) / l) * s * end, y + up * (0.4 + 0.6 * end), z + ((q[0] - p[0]) / l) * s * end];
    return g.fine ? [on(-w * 0.86, -0.25), on(-w, h * 0.5), on(-w * 0.72, h * 0.94), on(0, h), on(w * 0.72, h * 0.94), on(w, h * 0.5), on(w * 0.86, -0.25)] : [on(-w, -0.2), on(-w * 0.8, h), on(w * 0.8, h), on(w, -0.2)]; // prettier-ignore
  });
  const [x, , z] = pts[a],
    n = cut[0].length - 1;
  // some slopes have just been picked and are dark, on others the new flush stands yellow-green; the one goes over into the other
  const flush = (x, z) => 0.6 * wild(x * 0.021, z * 0.027) + 0.32 * wild(z * 0.06, x * 0.05) + 0.16 * wild(x, z, 0.7);
  const tones = cut.map((c) => floor(max(0, min(5, (flush(c[1][0], c[1][2]) - 0.2) * 9))));
  for (let k = 0; k < n; k++) {
    const flank = k === 0 || k === n - 1;
    for (let i = 0; i + 1 < cut.length; i++) {
      if (!i || tones[i] !== tones[i - 1]) g.ink('leaf', (flank ? FLANK : TABLE)[tones[i]], { age: flank ? 0.35 : 0 });
      g.quad(cut[i][k + 1], cut[i + 1][k + 1], cut[i + 1][k], cut[i][k]);
    }
  }
  // the ends of a row are leafy too
  if (g.fine)
    for (const [c, i, on] of [[cut[0], 0, a === 0], [[...cut[cut.length - 1]].reverse(), cut.length - 1, b === pts.length - 1]]) {
      if (!on) continue;
      g.ink('leaf', FLANK[tones[i]], { age: 0.35 }).quad(c[0], c[1], c[5], c[6]).quad(c[1], c[2], c[4], c[5]).tri(c[2], c[3], c[4]);
    } // prettier-ignore
  if (!g.close) return;
  // young shoots over the table, two leaves and a bud
  const r = dice(floor(x * 13 + z * 7) & 1023);
  g.ink('leaf', tones[0] > 1 ? 0xa9c552 : 0x86a848, { age: 0 });
  for (let i = 0; i + 1 < cut.length; i++)
    for (let k = 0; k < 9; k++) {
      const t = r(), s = 2 + r() * 2, m = floor(min(3, s)), f = s - m, p = [0, 1, 2].map((c) => (cut[i][m][c] * (1 - t) + cut[i + 1][m][c] * t) * (1 - f) + (cut[i][m + 1][c] * (1 - t) + cut[i + 1][m + 1][c] * t) * f), e = r() * 2 * PI, h = 0.05 + 0.07 * r(); // prettier-ignore
      const c = cos(e) * 0.035, d = sin(e) * 0.035; // prettier-ignore
      g.tri([p[0] - c, p[1] - 0.02, p[2] - d], [p[0] + c, p[1] - 0.02, p[2] + d], [p[0] + d * 1.4, p[1] + h, p[2] - c * 1.4]);
      g.tri([p[0] + c, p[1] - 0.02, p[2] + d], [p[0] - c, p[1] - 0.02, p[2] - d], [p[0] - d * 1.4, p[1] + h, p[2] + c * 1.4]);
    }
}
/** a roof of grey tiles as they are built in Yunnan: the ridge sags, its ends and the corners of the eaves turn up */
function grey(g, w, l, y, rise, { over = 1.1 } = {}) {
  const W = w / 2 + over, L = l / 2 + over; // prettier-ignore
  const lift = (u) => 0.55 * abs(2 * u - 1) ** 4;
  g.both((g) => {
    const f = (u, v) => [
      W * (1 - v),
      y + rise * (0.62 * v + 0.38 * v * v) + lift(u) * (0.5 + 0.5 * v) * (1 - 0.2 * v),
      (0.5 - u) * 2 * L,
    ];
    g.ink('pantile', 0x5b5f60, { age: 0.55, q: 8 / 255 }).sheet(f, g.fine ? 14 : 4, g.fine ? 6 : 2, { U: (u, v) => [u * 2 * L, v * hypot(W, rise)], thick: 0.14 }); // prettier-ignore
    g.ink('teak', TIMBER, { age: 0.4 });
    if (g.fine) for (let i = 0; i <= 2 * L; i += 0.6) { const u = min(1, i / (2 * L)), a = f(u, 0.02), b = f(u, 0.3); g.beam([a[0], a[1] - 0.2, a[2]], [b[0], b[1] - 0.2, b[2]], 0.08, 0.1); } // prettier-ignore
  });
  const R = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [0, y + rise + lift(u) * 0.8 + 0.12 + 0.28 * abs(2 * u - 1) ** 8, (0.5 - u) * 2 * L * 1.02, 0.17]; }); // prettier-ignore
  g.ink('pantile', 0x4c5052, { age: 0.5 }).tube(R, 6);
  // gables: lime plaster within dark timber
  for (const s of [1, -1]) {
    const z = (s * l) / 2, a = [-w / 2, y - 0.05, z], b = [w / 2, y - 0.05, z], c = [0, y + rise - 0.1, z]; // prettier-ignore
    g.ink('wash', LIME, { age: 0.4 });
    s > 0 ? g.tri(a, b, c) : g.tri(b, a, c);
    s > 0 ? g.tri([b[0], b[1], z - 0.12], [a[0], a[1], z - 0.12], [0, c[1], z - 0.12]) : g.tri([a[0], a[1], z + 0.12], [b[0], b[1], z + 0.12], [0, c[1], z + 0.12]); // prettier-ignore
    g.ink('teak', TIMBER, { age: 0.4 }).beam([-w / 2, y, z + s * 0.05], [w / 2, y, z + s * 0.05], 0.16, 0.24).beam([0, y, z + s * 0.05], [0, y + rise - 0.2, z + s * 0.05], 0.14, 0.14); // prettier-ignore
  }
}
// a round lantern of red silk with its gold caps and tassel, hanging from 0, 0, 0
function red(g, d = 0.5) {
  g.ink('rope', 0x3a2418).beam([0, 0, 0], [0, -0.25, 0], 0.015, 0.015);
  g.ink('lamp', 0xd8301c, { p: 0.2 }).round([[0.1, -0.25 - d * 0.8], [d * 0.42, -0.25 - d * 0.66], [d * 0.5, -0.25 - d * 0.4], [d * 0.42, -0.25 - d * 0.14], [0.1, -0.25]], 12); // prettier-ignore
  g.ink('gilt', 0xe0b050)
    .round(
      [
        [0.11, -0.28],
        [0.11, -0.22],
      ],
      10,
    )
    .round(
      [
        [0.11, -0.28 - d * 0.8],
        [0.11, -0.22 - d * 0.8],
      ],
      10,
    );
  if (g.fine)
    g.ink('cloth', 0xc82818, { p: 0.3 }).round(
      [
        [0.035, -0.62 - d * 0.8],
        [0.02, -0.28 - d * 0.8],
      ],
      6,
    );
}
// a low tea table: a tray of slats, a pot of brown clay, cups, a kettle
function table(g, k = 0) {
  g.ink('teak', 0x6a4328, { age: 0.25, q: 1 }).box(0, 0.62, 0, 1.5, 0.07, 0.8, { under: true });
  for (const [x, z] of [[0.62, 0.3], [-0.62, 0.3], [0.62, -0.3], [-0.62, -0.3]]) g.box(x, 0, z, 0.08, 0.62, 0.08); // prettier-ignore
  if (!g.fine) return;
  g.ink('teak', 0x3c2416, { age: 0.2 }).box(-0.1, 0.69, 0, 0.72, 0.05, 0.42);
  g.ink('glaze', 0x6a3422).round([[0.05, 0.74], [0.09, 0.78], [0.08, 0.84], [0.03, 0.87], [0.015, 0.9], [0, 0.905]], 12).tube([[-0.02, 0.79, 0, 0.015], [-0.15, 0.85, 0, 0.01]], 5); // prettier-ignore
  g.ink('glaze', 0xf2eee4);
  for (let i = 0; i < 5; i++) g.at(-0.36 + i * 0.12, 0.74, 0.13 + 0.02 * ((i + k) % 2), 0, 1, (g) => g.round([[0.014, 0], [0.03, 0.035], [0.026, 0.035], [0.012, 0.006], [0, 0.006]], 9)); // prettier-ignore
  g.ink('steel', 0xb8bcc0, { age: 0.3 }).at(0.45, 0.69, -0.1, 0, 1, (g) => g.round([[0.1, 0], [0.1, 0.12], [0.05, 0.17], [0, 0.18]], 12)); // prettier-ignore
}
const stool = (g) => g.ink('teak', 0x6a4328, { age: 0.35 }).round([[0.15, 0], [0.17, 0.04], [0.16, 0.2], [0.19, 0.42], [0.19, 0.45], [0, 0.45]], 10); // prettier-ignore
// a shallow basket of split bamboo, d wide; tea: withering leaves in it
function basket(g, d, leaves = 0x5f7a34) {
  g.ink('bamboo', 0xc0a264, { age: 0.35 }).round(
    [
      [d * 0.46, 0],
      [d * 0.5, 0.09],
      [d * 0.47, 0.09],
      [d * 0.44, 0.03],
    ],
    16,
  );
  g.ink('leaf', leaves, { age: 0.3 }).round(
    [
      [d * 0.45, 0.03],
      [d * 0.3, 0.075],
      [0, 0.085],
    ],
    14,
  );
}

export function build(P) {
  P.flood(0xffb070, 0.7, 7);
  // who picks: women in a line between two rows, from the first light until the sun stands high, and again in the afternoon
  P.here((P) => {
    if (P.ticks) pickers(P);
  });
  // ---- the tea ----
  for (const [i, j] of squares()) {
    const near = FIELDS.some((F) => F.some(([x, z]) => floor(x / CELL) === i && floor(z / CELL) === j)) || FIELDS.some((F) => touches(F, i, j)); // prettier-ignore
    if (!near) continue;
    P.part(`tea ${i} ${j}`, { near: 170, close: 9, cast: true }, (g) => {
      for (const [pts, a, b] of tea(P).get(i + '_' + j) || []) (hedge(g, pts, a, b), g.level === 1 && wood(g, pts, a, b));
    });
  }
  P.part('paths', { near: 150, solid: false }, (g) => {
    for (const line of PATHS.flatMap(verges)) P.path(g, line, 1.3, { mat: 'mud', colour: 0x7c5f45, lift: 0.04, step: 2 });
    P.paving(g, [[-40, -19], [-17, -7.2], [-4, 0], [1.2, 6], [1.2, 18], [-6, 20], [-15, 8], [-36, -9]], { mat: 'gravel', colour: 0x9a7a5c, lift: 0.05, y: 0 }); // prettier-ignore
  });
  // ---- the tea house ----
  P.part('tea house', { near: 220, close: 24 }, (g) => g.at(HOUSE[0], 0, HOUSE[1], HOUSE[2], 1, (g) => house(P, g)));
  // ---- the terrace over the drop ----
  P.part('terrace', { near: 180, close: 24 }, (g) => terrace(P, g));
  P.bump({ walls: RIM.slice(1).map((b, i) => [...RIM[i], ...b, DECK, DECK + 1.05]) }); // prettier-ignore
  P.part('pavilion', { near: 220, close: 24 }, (g) =>
    g.at(14, DECK, 13, 90, 1, (g) => {
      const T = 0x5a3524;
      for (const x of [-3, 3]) for (const z of [-4.6, 0, 4.6]) { g.ink('granite', 0x9a948a, { age: 0.4 }).box(x, 0, z, 0.42, 0.18, 0.42).ink('teak', T, { age: 0.3 }).round([[0.14, 0.18], [0.13, 3.1]], 10, { }); void z; } // prettier-ignore
      for (const x of [-3, 3]) for (const z of [-4.6, 0, 4.6]) g.at(x, 0.18, z, 0, 1, (g) => g.ink('teak', T, { age: 0.3 }).round([[0.14, 0], [0.13, 2.95]], 10)); // prettier-ignore
      g.ink('teak', T, { age: 0.3 });
      for (const x of [-3, 3]) g.beam([x, 3, -5], [x, 3, 5], 0.16, 0.26);
      for (const z of [-4.6, 0, 4.6]) g.beam([-3.2, 3.1, z], [3.2, 3.1, z], 0.16, 0.22);
      grey(g, 6, 9.2, 3.2, 1.9, { over: 1.2 });
      for (const x of [-3.9, 3.9]) for (const z of [-3.2, -1.1, 1.1, 3.2]) g.at(x, 3.12, z, 0, 1, (g) => red(g, 0.46)); // prettier-ignore
      for (const z of [-2.6, 2.6]) g.at(0, 0, z, 90, 1, (g) => (table(g, z > 0), [[-0.45, 0.75], [0.45, 0.75], [-0.45, -0.75], [0.45, -0.75]].forEach(([x, z]) => g.at(x, 0, z, 0, 1, stool)))); // prettier-ignore
    }),
  );
  P.copies('table', { near: 60, far: 300, solid: true }, (g) => table(g), [[24.2, DECK, 4, 70], [26, DECK, 13, 90], [23.8, DECK, 23, 115]]); // prettier-ignore
  P.copies('stool', { near: 50, far: 250, solid: true }, stool, [[23, 4.6], [25.4, 3.4], [24.9, 12.6], [27.1, 13.4], [22.7, 22.4], [24.9, 23.6]].map(([x, z]) => [x, DECK, z])); // prettier-ignore
  // ---- leaves that wither in the sun, on racks and on a cloth ----
  P.copies('withering basket', { near: 60, far: 260 }, (g) => basket(g, 1.05), Array.from({ length: 21 }, (_, i) => [-27 + (i % 7) * 1.25 - floor(i / 7) * 0.4, 0.62, 5 + floor(i / 7) * 1.35 + (i % 7) * 0.62, i * 50])); // prettier-ignore
  P.part('racks', { near: 90 }, (g) => {
    for (let k = 0; k < 3; k++) {
      const a = [-28 - k * 0.4, 4.6 + k * 1.35], b = [a[0] + 9, a[1] + 4.46]; // prettier-ignore
      g.ink('bamboo', 0xb09458, { age: 0.5 });
      for (const s of [-0.35, 0.35]) g.beam([a[0], 0.57, a[1] + s], [b[0], 0.57, b[1] + s], 0.06, 0.06);
      for (const t of [0.02, 0.34, 0.66, 0.98]) for (const s of [-0.35, 0.35]) g.box(a[0] + 9 * t, 0, a[1] + 4.46 * t + s, 0.07, 0.57, 0.07); // prettier-ignore
    }
    // baskets that go on the back, beside the door
    for (const [x, z, s] of [[-19.4, -7.6, 1], [-18.6, -7.1, 0.9], [-20.2, -7.1, 1.05]]) g.at(x, 0, z, s * 80, s, (g) => (g.ink('bamboo', 0xb08e50, { age: 0.4 }).round([[0.17, 0], [0.27, 0.5], [0.24, 0.5], [0.15, 0.05]], 12), g.ink('leaf', 0x7a9a3e).round([[0.25, 0.44], [0.14, 0.52], [0, 0.55]], 10))); // prettier-ignore
    for (const [x, z] of [[-10.5, -7], [-9.2, -6.4], [-44, -17]]) g.at(x, 0, z, 0, 1, (g) => jar(g, 0.9)); // prettier-ignore
  });
  // a harvest on blue cloths in the yard, turned with a rake
  P.part('yard', { near: 120, close: 24 }, (g) => {
    for (const [x, z, w, l, t] of [
      [-34, 0.5, 4.2, 3, 27],
      [-12, 6, 4.6, 3.2, 20],
      [-7, 13.5, 3.6, 3, 24],
    ])
      // prettier-ignore
      g.at(x, 0.05, z, -t, 1, (g) => {
        g.ink('cloth', 0x2f62a8, { age: 0.4 }).box(0, 0, 0, w, 0.02, l);
        const h = (u, v) => 0.03 + 0.13 * max(0, 1 - (2 * u - 1) ** 4 - (2 * v - 1) ** 4) * (0.6 + 0.4 * wild(u * 9, v * 9 + x));
        g.ink('leaf', 0x4f5f2c, { age: 0.5 }).sheet((u, v) => [(u - 0.5) * w * 0.86, h(u, v), (0.5 - v) * l * 0.84], g.fine ? 14 : 3, g.fine ? 10 : 2); // prettier-ignore
        if (g.fine) g.ink('bamboo', 0xb59a5a).beam([w * 0.3, 0.2, 0.2], [w * 0.62, 0.05, 1.9], 0.035, 0.035).box(w * 0.3, 0.12, 0.2, 0.6, 0.05, 0.06); // prettier-ignore
      });
  });
  // ---- the lookout down in the tea ----
  P.part('lookout', { near: 140 }, (g) => {
    const y = P.ground(24, -148);
    P.paving(g, Array.from({ length: 11 }, (_, i) => ((a) => [24 + 3.1 * cos(a) * (1 + 0.12 * sin(i * 2.3)), -148 + 2.4 * sin(a) * (1 + 0.1 * cos(i * 1.7))])((i / 11) * 2 * PI)), { mat: 'gravel', colour: 0x8a7458, lift: 0.05 }); // prettier-ignore
    g.at(24, y, -149.6, 180, 1, (g) => bench(g, 2, 'teak', 0x7a5a3c));
  });
  for (const [x, z, h] of [[-3, 26, 1.8], [-9, 24, 1.5], [-20, 15, 1.6], [-42, -2, 1.9], [-48, -8, 1.6], [-1, -6, 1.7], [4, -9.5, 1.5], [-12, -13, 1.4], [-36, 5, 1.3], [6, 34.5, 1.6]]) P.tree('shrub', x, z, h); // prettier-ignore
  // the lane is cut into the slope: bushes hold its banks, thick on the side of the hill, a few on the other
  for (let i = 5, line = ROADS[0]; i < 10; i++) {
    const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
    for (let t = 0.8; t < l; t += 1.5)
      for (const d of [4.3, 6.1, 7.8, -4.6]) {
        const w = wild(a[0] + t * u + d, a[1] + t * v), e = d + (wild(t * 3.1, d + i) - 0.5) * 1.4, x = a[0] + t * u - v * e, z = a[1] + t * v + u * e; // prettier-ignore
        if (w < (d < 0 ? 0.72 : 0.34) || (d < 0 && z < 30) || x > 14) continue;
        if (ROADS.some((r) => off(r, x, z) < 3.7) || hypot(x + 6, z - 42) < 1.5) continue;
        P.tree(w > 0.96 ? 'banana' : 'shrub', x, z, w > 0.96 ? 2.8 : 0.8 + 1.1 * wild(x, z));
      }
  }
  P.tree('trumpet', 19, -145.6, 8.5, { wide: 5 });
  for (const [k, x, z, h] of [['trumpet', -60, -2, 9], ['trumpet', -6, 42, 8.5], ['trumpet', 8, 40, 9], ['trumpet', -66, -44, 8], ['trumpet', -40, 24, 9.5], ['pine', -48, 26, 15], ['pine', -56, 20, 17], ['bamboo', -26, 34, 11], ['young', -90, -26, 8], ['pine', 150, -70, 14], ['trumpet', 132, -64, 7.5]]) P.tree(k, x, z, h); // prettier-ignore
  // ---- by the road ----
  P.part('sign', { near: 120 }, (g) =>
    g.at(-3, 0, 24, 235, 1, (g) => {
      g.ink('teak', TIMBER, { age: 0.5 }).both((g) => g.box(1.7, 0, 0, 0.2, 2.6, 0.2));
      P.sign(g.move(0, 1.1, 0.12), ['ไร่ชาดอยแม่สลอง', 'MAE SALONG TEA · 900 m'], 3.5, 1.2, { back: 0x2c3c28, ink: 0xf2e6c4 });
    }),
  );
  // ---- light, sound, people ----
  for (const [x, y, z, s] of [[14, DECK + 2.6, 10, 0.6], [14, DECK + 2.6, 16, 0.5], [-26, 2.6, -9, 0.6], [-36, 2.6, -14, 0.5], [-31, 2.6, -18, 0.4]]) P.lamp(x, y, z, s, 0xff9a5a); // prettier-ignore
  P.seat([[24.9, DECK + 0.45, 12.6, 90], [22.7, DECK + 0.45, 22.4, 100], [13.2, DECK + 0.45, 11, 90]]); // prettier-ignore
  P.crowd(20, 27, 2, 1.6, { y: DECK });
  P.crowd(-22, -5, 2, 1.8);
  P.smoke([[-20.6, 1.1, -8.6, 0.8, 0], [14.2, DECK + 0.95, 10.5, 0.3, 0], [14.2, DECK + 0.95, 15.6, 0.3, 0]]); // prettier-ignore
  P.sound('birds', 60, -10, -40, { r: 160 });
  P.sound('birds', 0, -30, -150, { r: 160 });
  P.point({ id: 'terrace', name: 'The terrace over the tea', local: 'ระเบียงชมไร่ชา', x: 24, y: DECK, z: 14, r: 5, about: 'Come before the sun does. From December to February the cold air runs down the slopes at night, and at first light the valley to the east is a white sea with the hills standing in it.' }); // prettier-ignore
  P.point({ id: 'rows', name: 'In the rows', local: 'แถวต้นชา', x: 24, z: -148, r: 5, about: 'The rows are planted level, so that the rain stays with the roots. Two leaves and a bud are picked, by hand, every six weeks or so.' }); // prettier-ignore
}
const touches = (F, i, j) => {
  for (let a = 0; a <= 4; a++)
    for (let b = 0; b <= 4; b++) {
      // prettier-ignore
      const x = (i + a / 4) * CELL, z = (j + b / 4) * CELL; // prettier-ignore
      let on = false;
      for (let p = 0, q = F.length - 1; p < F.length; q = p++) if (F[q][1] > z !== F[p][1] > z && x < F[q][0] + ((z - F[q][1]) / (F[p][1] - F[q][1])) * (F[p][0] - F[q][0])) on = !on; // prettier-ignore
      if (on) return true;
    }
  return false;
};
function terrace(P, g) {
  // boards from the yard out over the slope, round towards the valley
  const inner = [[8, 31], [2, 26], [2, 0]], plan = [...inner.reverse(), ...RIM]; // prettier-ignore
  g.ink('teak', 0x8a6a4c, { age: 0.55, q: 1 }).flat(plan, DECK);
  g.ink('teak', TIMBER, { age: 0.5 }).solid(false);
  if (g.fine) g.flat(plan, DECK - 0.12, { down: true });
  g.solid(true);
  RIM.forEach(([x, z], i) => {
    const b = RIM[i + 1];
    if (b) {
      g.ink('teak', TIMBER, { age: 0.5 }).beam([x, DECK - 0.16, z], [b[0], DECK - 0.16, b[1]], 0.14, 0.34);
      g.ink('teak', 0x6a4430, { age: 0.45 }).beam([x, DECK + 1.02, z], [b[0], DECK + 1.02, b[1]], 0.1, 0.08).beam([x, DECK + 0.22, z], [b[0], DECK + 0.22, b[1]], 0.06, 0.06); // prettier-ignore
      // a lattice of the kind Chinese windows have
      if (g.fine) for (let k = 0; k <= 6; k++) { const t = k / 7, u = (k + 1) / 7, m = (t) => [x + (b[0] - x) * t, z + (b[1] - z) * t]; const [p, q] = [m(t), m(u)]; g.beam([p[0], DECK + (k % 2 ? 0.24 : 0.98), p[1]], [q[0], DECK + (k % 2 ? 0.98 : 0.24), q[1]], 0.035, 0.035); } // prettier-ignore
    }
    g.ink('teak', 0x5a3726, { age: 0.45 }).box(x, DECK - 0.3, z, 0.13, 1.45, 0.13);
    if (i % 2 === 0) for (const r of [1, 0.62]) { const X = 12 + (x - 12) * r, Z = 14 + (z - 14) * r, y = P.ground(X, Z) - 0.5; if (y < DECK - 0.6) g.ink('concrete', 0x8f887c, { age: 0.6 }).box(X, y, Z, 0.3, DECK - 0.3 - y, 0.3); } // prettier-ignore
  });
  // two steps up from the yard
  g.ink('teak', 0x5a3726, { age: 0.5 }).box(1.4, 0, 12, 0.5, 0.25, 6).box(1.95, 0, 12, 0.5, 0.5, 6);
  for (const [i, c] of [[1, 0xc8506a], [4, 0xe0b040], [7, 0xd86a3a], [10, 0xc8506a], [12, 0xe8e0e4]]) { const [x, z] = RIM[i]; g.at(12 + (x - 12) * 0.95, DECK, 14 + (z - 14) * 0.95, i * 40, 1, (g) => pot(g, 0.5, c)); } // prettier-ignore
}
/** the tea house: lime walls in dark timber, a gallery along the front, shelves with tins, a counter, a wok to roast in */
function house(P, g) {
  const W = 9,
    L = 21,
    H = 3.1; // it lies along x once turned
  g.push().turn(90);
  g.ink('granite', 0x958d80, { age: 0.5 }).box(0, -0.8, 0, W + 4.4, 1.05, L + 1.6);
  const y = 0.25, z0 = L / 2; // prettier-ignore
  // front: +x of this frame, looks at the yard
  const wall = (a, b) => g.ink('wash', LIME, { age: 0.45 }).beam([a[0], y + H / 2, a[1]], [b[0], y + H / 2, b[1]], 0.18, H);
  wall([-W / 2, -z0], [-W / 2, z0]);
  wall([-W / 2, -z0], [W / 2, -z0]);
  wall([-W / 2, z0], [W / 2, z0]);
  const bays = 7, b = L / bays; // prettier-ignore
  for (let i = 0; i <= bays; i++) {
    const z = -z0 + i * b;
    g.ink('teak', TIMBER, { age: 0.35 }).box(W / 2, y, z, 0.24, H, 0.24);
    g.at(W / 2 + 1.9, y, z, 0, 1, (g) => g.ink('granite', 0x9a948a).box(0, 0, 0, 0.36, 0.16, 0.36).ink('lacquer', 0x7c2a1e, { age: 0.35 }).round([[0.11, 0.16], [0.105, H - 0.25]], 10)); // prettier-ignore
    g.ink('teak', TIMBER, { age: 0.35 }).beam([W / 2, y + H - 0.15, z], [W / 2 + 2.6, y + H - 0.55, z], 0.12, 0.2);
    if (i === bays) break;
    const m = z + b / 2;
    if (i === 3) continue; // the door stands open
    if (i % 2 && i !== 3) {
      // a doorway with its leaves folded back
      g.ink('teak', 0x5a3524, { age: 0.3 }).both.call(g, () => {});
      for (const s of [1, -1]) lattice(g, W / 2, y, m + s * (b / 2 - 0.55), 0.85, 2.5);
      g.ink('wash', LIME, { age: 0.4 }).box(W / 2, y + 2.5, m, 0.14, H - 2.5, b - 0.24);
    } else {
      g.ink('wash', LIME, { age: 0.45 })
        .box(W / 2, y, m, 0.18, 0.9, b - 0.24)
        .box(W / 2, y + 2.3, m, 0.18, H - 2.3, b - 0.24);
      lattice(g, W / 2, y + 0.9, m, b - 0.3, 1.4);
    }
  }
  g.ink('teak', TIMBER, { age: 0.35 }).beam(
    [W / 2 + 1.9, y + H - 0.32, -z0 - 0.4],
    [W / 2 + 1.9, y + H - 0.32, z0 + 0.4],
    0.16,
    0.24,
  );
  grey(g, W, L, y + H, 2.7, { over: 0.7 });
  // the lower roof over the gallery
  const f = (u, v) => [W / 2 + 3.1 - 2.9 * v, y + H - 0.62 + 0.75 * v + 0.35 * abs(2 * u - 1) ** 6, (0.5 - u) * (L + 2.2)];
  g.ink('pantile', 0x5b5f60, { age: 0.55, q: 8 / 255 }).sheet(f, g.fine ? 14 : 3, g.fine ? 3 : 1, { U: (u, v) => [u * (L + 2.2), v * 3], thick: 0.12 }); // prettier-ignore
  for (let i = 0; i < 7; i++) g.at(W / 2 + 2.6, y + H - 0.6, -z0 + b * (i + 0.5), 0, 1, (g) => red(g, 0.55));
  if (g.fine) {
    // within: tins on shelves, a counter, two tables
    g.ink('teak', 0x5a3a26, { age: 0.25 });
    for (const h of [0.5, 1.05, 1.6, 2.15]) g.box(-W / 2 + 0.34, y + h, 0, 0.42, 0.05, L - 3);
    for (let i = 0; i <= 9; i++) g.box(-W / 2 + 0.34, y, -z0 + 1.5 + (i * (L - 3)) / 9, 0.42, 2.4, 0.06);
    const r = dice(4), C = [0xb8261c, 0x1f5a3a, 0xc8a040, 0x2a2a30, 0xd8d0c0]; // prettier-ignore
    for (const h of [0.55, 1.1, 1.65]) for (let z = -z0 + 1.8; z < z0 - 1.8; z += 0.24 + 0.12 * r()) if (r() < 0.86) g.ink('glaze', C[floor(r() * 5)], { age: 0.15 }).at(-W / 2 + 0.36, y + h, z, 0, 1, (g) => (g.close ? g.round([[0.075, 0], [0.075, 0.2], [0.05, 0.22], [0.05, 0.26], [0, 0.26]], 9) : g.box(0, 0, 0, 0.14, 0.24, 0.14))); // prettier-ignore
    g.ink('teak', 0x6a4630, { age: 0.2 })
      .box(-1.6, y, -4, 0.7, 0.95, 5)
      .box(-1.6, y + 0.95, -4, 0.85, 0.06, 5.2);
    for (const z of [2.6, 6.4]) g.at(0.2, y, z, 90, 1, (g) => (table(g), [[-0.45, 0.75], [0.45, 0.75], [-0.45, -0.75], [0.45, -0.75]].forEach(([x, z]) => g.at(x, 0, z, 0, 1, stool)))); // prettier-ignore
  }
  // pots of flowers along the foot of the gallery, the way in left free
  for (const [i, z] of [-9.6, -8.4, -6.6, -5.2, -3.6, 3.5, 5.1, 6.4, 8.2, 9.5].entries()) g.at(W / 2 + 2.85, 0, z, i * 47, 0.85 + 0.07 * (i % 4), (g) => pot(g, 0.5, [0xc8506a, 0xe0b040, 0xd86a3a, 0xe8e0e4, 0x9a4a8a][i % 5])); // prettier-ignore
  // the wok where the leaves are roasted, on its stove of brick, at the end of the gallery
  g.at(W / 2 + 1.1, y, z0 - 1.2, 0, 1, (g) => {
    g.ink('brick', 0x9a5a40, { age: 0.5 }).box(0, 0, 0, 1.1, 0.72, 1.1);
    g.ink('iron', 0x2c2a28, { age: 0.3 }).round(
      [
        [0.48, 0.8],
        [0.46, 0.8],
        [0.3, 0.66],
        [0, 0.6],
      ],
      16,
    );
    g.ink('leaf', 0x5a6e30, { age: 0.5 }).round(
      [
        [0.3, 0.68],
        [0.14, 0.73],
        [0, 0.75],
      ],
      10,
    );
  });
  // two lines for the new year, on both sides of the door
  for (const s of [1, -1]) g.ink('cloth', 0xc42a1c, { age: 0.2 }).box(W / 2 + 0.14, y + 0.9, s * (b / 2), 0.02, 1.5, 0.26);
  g.pop();
}
// a shutter or door of fretwork, w wide along z, h high, foot at y
function lattice(g, x, y, z, w, h) {
  g.ink('teak', 0x5a3020, { age: 0.3 });
  for (const s of [1, -1]) g.box(x, y, z + s * (w / 2 - 0.04), 0.08, h, 0.08);
  for (const k of [0, h - 0.08]) g.box(x, y + k, z, 0.08, 0.08, w);
  if (!g.fine) return void g.ink('room', 0x4a3020).box(x, y, z, 0.03, h, w - 0.1);
  const n = max(2, floor(w / 0.24)), m = max(3, floor(h / 0.3)); // prettier-ignore
  for (let i = 1; i < n; i++) g.box(x, y, z - w / 2 + (w * i) / n, 0.03, h, 0.03, { no: 'Y' });
  for (let j = 1; j < m; j++) g.box(x, y + (h * j) / m, z, 0.03, 0.03, w);
}
/** pickers in the rows below the terrace: x, z, n of them, side of the hill they look at */
function pickers(P) {
  const GROUPS = [[56, -46, 4, 1], [40, -66, 3, 5], [-6, -112, 4, 9], [78, -4, 3, 14]]; // prettier-ignore
  for (const [x, z, n, seed] of GROUPS)
    guests(P, [x, z], [6, 17], (folk, say) => {
      import('./pick.js')
        .then(({ line }) => line(P, folk, say, x, z, n, seed))
        .catch((e) => console.error('mae-salong', e.message));
    });
}
