// What the houses of the people from Yunnan have in common: roofs of grey tiles, fretwork, red lanterns, tea tables. Fronts look towards +x or +z as said.
const { max, min, floor, hypot, abs } = Math;
export const TIMBER = 0x4a2f20,
  LIME = 0xe9e2d2;
/** a roof of grey tiles as they are built in Yunnan: the ridge sags, its ends and the corners of the eaves turn up */
export function grey(g, w, l, y, rise, { over = 1.1, ends = over, gables = true } = {}) {
  const W = w / 2 + over, L = l / 2 + ends; // prettier-ignore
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
  if (gables)
    for (const s of [1, -1]) {
      const z = (s * l) / 2, a = [-w / 2, y - 0.05, z], b = [w / 2, y - 0.05, z], c = [0, y + rise - 0.1, z]; // prettier-ignore
      g.ink('wash', LIME, { age: 0.4 });
      s > 0 ? g.tri(a, b, c) : g.tri(b, a, c);
      s > 0 ? g.tri([b[0], b[1], z - 0.12], [a[0], a[1], z - 0.12], [0, c[1], z - 0.12]) : g.tri([a[0], a[1], z + 0.12], [b[0], b[1], z + 0.12], [0, c[1], z + 0.12]); // prettier-ignore
      g.ink('teak', TIMBER, { age: 0.4 }).beam([-w / 2, y, z + s * 0.05], [w / 2, y, z + s * 0.05], 0.16, 0.24).beam([0, y, z + s * 0.05], [0, y + rise - 0.2, z + s * 0.05], 0.14, 0.14); // prettier-ignore
    }
}
// a round lantern of red silk with its gold caps and tassel, hanging from 0, 0, 0
export function red(g, d = 0.5) {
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
export function table(g, k = 0) {
  g.ink('teak', 0x6a4328, { age: 0.25, q: 1 }).box(0, 0.62, 0, 1.5, 0.07, 0.8, { under: true });
  for (const [x, z] of [[0.62, 0.3], [-0.62, 0.3], [0.62, -0.3], [-0.62, -0.3]]) g.box(x, 0, z, 0.08, 0.62, 0.08); // prettier-ignore
  if (!g.fine) return;
  g.ink('teak', 0x3c2416, { age: 0.2 }).box(-0.1, 0.69, 0, 0.72, 0.05, 0.42);
  g.ink('glaze', 0x6a3422).round([[0.05, 0.74], [0.09, 0.78], [0.08, 0.84], [0.03, 0.87], [0.015, 0.9], [0, 0.905]], 12).tube([[-0.02, 0.79, 0, 0.015], [-0.15, 0.85, 0, 0.01]], 5); // prettier-ignore
  g.ink('glaze', 0xf2eee4);
  for (let i = 0; i < 5; i++) g.at(-0.36 + i * 0.12, 0.74, 0.13 + 0.02 * ((i + k) % 2), 0, 1, (g) => g.round([[0.014, 0], [0.03, 0.035], [0.026, 0.035], [0.012, 0.006], [0, 0.006]], 9)); // prettier-ignore
  g.ink('steel', 0xb8bcc0, { age: 0.3 }).at(0.45, 0.69, -0.1, 0, 1, (g) => g.round([[0.1, 0], [0.1, 0.12], [0.05, 0.17], [0, 0.18]], 12)); // prettier-ignore
}
export const stool = (g) => g.ink('teak', 0x6a4328, { age: 0.35 }).round([[0.15, 0], [0.17, 0.04], [0.16, 0.2], [0.19, 0.42], [0.19, 0.45], [0, 0.45]], 10); // prettier-ignore
// a shallow basket of split bamboo, d wide; tea: withering leaves in it
export function basket(g, d, leaves = 0x5f7a34) {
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

// a shutter or door of fretwork, w wide along z, h high, foot at y
export function lattice(g, x, y, z, w, h) {
  g.ink('teak', 0x5a3020, { age: 0.3 });
  for (const s of [1, -1]) g.box(x, y, z + s * (w / 2 - 0.04), 0.08, h, 0.08);
  for (const k of [0, h - 0.08]) g.box(x, y + k, z, 0.08, 0.08, w);
  if (!g.fine) return void g.ink('room', 0x4a3020).box(x, y, z, 0.03, h, w - 0.1);
  const n = max(2, floor(w / 0.24)), m = max(3, floor(h / 0.3)); // prettier-ignore
  for (let i = 1; i < n; i++) g.box(x, y, z - w / 2 + (w * i) / n, 0.03, h, 0.03, { no: 'Y' });
  for (let j = 1; j < m; j++) g.box(x, y + (h * j) / m, z, 0.03, 0.03, w);
}
