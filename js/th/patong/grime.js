// What years of rain, salt and business leave on a town by the sea: bare flank walls with their paintings and scrawls, pipes, machines, cables, scooters, crates.
const { sin, cos, PI, floor, max, min, round } = Math;
export const any = (n, k = 0) => { const x = sin(n * 73.3 + k * 151.9) * 43758.5453; return x - floor(x); }; // prettier-ignore
const arc = (x, y, r, a, b, n = 12, k = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * PI) / 180; return [x + r * cos(t), y + r * k * sin(t)]; }); // prettier-ignore
const SPRAY = [0xe83a7a, 0x2ab8c8, 0xf0c030, 0x6a3ab0, 0xf0f0ea, 0x3ab05a, 0xe86a2a];

/** a painting over a whole wall, l wide and h high, its lower edge at y = 0: the bay at evening with a boat, a fish leaping, or great leaves */
function mural(g, l, h, k) {
  const P = (c, pts, z) => g.ink('paint', c, { age: 0.95, glow: 0.3 }).plate(pts, 0.015 + z * 0.013, 0); // prettier-ignore
  const a = l / 2;
  g.solid(false);
  if (k % 3 === 0) {
    const C = [0x2c2f6a, 0x7a3a7a, 0xd85a6a, 0xf09a4a, 0xf6cc6a]; // prettier-ignore
    C.forEach((c, i) => P(c, [[-a, h * (0.34 + i * 0) ], [a, h * 0.34], [a, h * (1 - i * 0.135)], [-a, h * (1 - i * 0.12)]], i)); // prettier-ignore
    P(0xfff0c0, arc(a * 0.2, h * 0.36, h * 0.2, 0, 180, 18), 6);
    P(0x1e4a6a, [[-a, 0], [a, 0], [a, h * 0.36], [-a, h * 0.36]], 7); // prettier-ignore
    for (let i = 0; i < 9; i++) { const y = h * (0.33 - i * 0.034), w = a * (0.1 + 0.05 * i) * (0.7 + 0.5 * any(i, k)), x = a * 0.2 + a * 0.12 * (any(i, 3) - 0.5); P(i % 2 ? 0xf6cc6a : 0xe8825a, [[x - w, y], [x + w, y], [x + w * 0.8, y + h * 0.014], [x - w * 0.8, y + h * 0.014]], 8); } // prettier-ignore
    // hills of the headland and a long-tail in front, dark against it
    P(0x2a2348, [[-a, h * 0.36], [-a * 0.25, h * 0.36], [-a * 0.36, h * 0.44], [-a * 0.55, h * 0.47], [-a * 0.7, h * 0.56], [-a, h * 0.6]], 9); // prettier-ignore
    P(0x1a1626, [[-a * 0.5, h * 0.2], [a * 0.34, h * 0.17], [a * 0.62, h * 0.24], [a * 0.76, h * 0.42], [a * 0.71, h * 0.42], [a * 0.5, h * 0.27], [a * 0.1, h * 0.235], [-a * 0.58, h * 0.245]], 10); // prettier-ignore
    P(
      0xe8303a,
      [
        [a * 0.69, h * 0.33],
        [a * 0.75, h * 0.33],
        [a * 0.77, h * 0.2],
        [a * 0.7, h * 0.23],
      ],
      11,
    );
  } else if (k % 3 === 1) {
    P(
      0x1c7a8a,
      [
        [-a, 0],
        [a, 0],
        [a, h],
        [-a, h],
      ],
      0,
    );
    for (let r = 0; r < 5; r++) for (let i = 0; i < round(l / 1.5); i++) { const x = -a + (i + (r % 2) / 2 + 0.25) * 1.5, y = h * (0.06 + r * 0.075); if (x + 0.72 < a) P([0x2a9aa8, 0x58b8b8, 0x18606e][(r + i) % 3], arc(x, y, 0.72, 0, 180, 10), 1 + r); } // prettier-ignore
    const s = min(h * 0.32, a * 0.6),
      y = h * 0.66; // a fish in a leap
    P(0xf0883a, Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * 2 * PI, u = cos(t), v = sin(t) * 0.46 * (1 - 0.25 * u); return [u * s, y + v * s - 0.3 * s * u * u]; }), 8); // prettier-ignore
    P(0xd8502a, [[-s * 0.86, y - s * 0.24], [-s * 1.45, y - s * 0.02], [-s * 1.28, y - s * 0.36], [-s * 1.4, y - s * 0.78]], 9); // prettier-ignore
    P(
      0xd8502a,
      [
        [-s * 0.4, y + s * 0.36],
        [s * 0.2, y + s * 0.42],
        [-s * 0.12, y + s * 0.74],
      ],
      9,
    );
    for (let i = 0; i < 4; i++) P(0xfbe4c0, [[s * (0.36 - i * 0.28), y + s * 0.32], [s * (0.44 - i * 0.28), y + s * 0.32], [s * (0.36 - i * 0.28), y - s * 0.4], [s * (0.28 - i * 0.28), y - s * 0.4]].reverse(), 10); // prettier-ignore
    P(0xffffff, arc(s * 0.66, y - s * 0.02, s * 0.11, 0, 345, 14), 11), P(0x14141c, arc(s * 0.68, y - s * 0.02, s * 0.055, 0, 345, 12), 12); // prettier-ignore
  } else {
    P(
      0xf0d8b0,
      [
        [-a, 0],
        [a, 0],
        [a, h],
        [-a, h],
      ],
      0,
    );
    P(0xe8604a, arc(a * 0.25, h * 0.62, min(h * 0.26, a * 0.5), 0, 352, 28), 1);
    for (let i = 0; i < 11; i++) { const x = -a + (i + 0.5) * (l / 11), H = h * (0.45 + 0.42 * any(i, k)), w = l * 0.07, c = [0x1f5a4a, 0x2f8a5a, 0x14403a, 0x5aa04a][i % 4], b = l * 0.05 * (any(i, 2) - 0.5); P(c, [[x - 0.08, 0], [x + 0.08, 0], [x + w, H * 0.45], [x + w * 0.7 + b, H * 0.78], [x + b * 2, H], [x - w * 0.7 + b, H * 0.78], [x - w, H * 0.45]].map(([p, q]) => [max(-a, min(a, p)), q]), 2 + (i % 5)); } // prettier-ignore
  }
  g.solid(true);
}
/** letters nobody can read, as they are sprayed on walls: w wide */
function scrawl(g, w, h, k) {
  const c = SPRAY[floor(any(k) * 7)], d = SPRAY[floor(any(k, 2) * 7)], n = 3 + floor(any(k, 3) * 3), s = w / n; // prettier-ignore
  g.solid(false);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * s - w / 2, y = h * 0.1 * (any(k, i) - 0.5), t = 4 + floor(any(k + i, 5) * 3); // prettier-ignore
    const blob = (r, z, col) => g.ink('paint', col, { age: 0.3, glow: 0.4 }).plate(Array.from({ length: t * 2 }, (_, j) => { const a = (j / t) * PI + 0.4 * any(i, k), q = r * (j % 2 ? 0.82 : 1.1); return [x + cos(a) * q * s * 0.55, h / 2 + y + sin(a) * q * h * 0.5]; }), z * 2, 0); // prettier-ignore
    blob(1.12, 0.008 + i * 0.002, 0x18161c), blob(0.94, 0.016 + i * 0.002, i % 2 ? c : d), blob(0.34, 0.024 + i * 0.002, 0x18161c); // prettier-ignore
  }
  g.solid(true);
}
/** The side of a house that no neighbour hides. s: 1 the right one, -1 the left one, seen from the street; low: how high the neighbour reaches; big: a painting over the front part */
export function flank(g, U, s, low, big) {
  const { w, seed: k, floors } = U, D = min(U.d, 26), H = U.h1 + floors * 3.3; // prettier-ignore
  if (H - low < 1.6) return;
  g.push()
    .move((s * w) / 2, 0, 0)
    .turn(s * 90);
  const at = (d, y, z, f) => g.at(s * d, y, z, 0, 1, f); // d metres back from the street
  const front = big ? min(D * 0.62, 11.5) : 0;
  // the painting goes down to a plinth at the foot of the wall and has a pale border
  if (big && low < 1) {
    const h = H - 1.05;
    at(0.35 + front / 2, 0.55, 0.005, (g) => {
      mural(g, front, h, k);
      if (!g.fine) return;
      g.solid(false).ink('paint', 0xe6dcc4, { age: 0.9, glow: 0.2 });
      for (const y of [0, h - 0.12]) g.box(0, y, 0.1, front, 0.12, 0.2, { no: 'z', under: true });
      for (const x of [-1, 1]) g.box(x * (front / 2 - 0.06), 0, 0.1, 0.12, h, 0.2, { no: 'z' });
      g.ink('paint', 0x4a4644, { age: 0.9 }).box(0, -0.55, 0.03, front, 0.55, 0.06, { no: 'z' }).solid(true);
    });
  }
  if (!g.fine) return g.pop();
  // where the plaster has come off, brick
  for (let i = 0; i < 4; i++) {
    const d = front + 2.4 + any(k, i) * (D - front - 3.8), y = low + 0.3 + any(k, i + 9) * (H - low - 2.4), n = 5 + floor(any(k, i + 4) * 5), l = 0.35 + 0.4 * any(k, i + 6); // prettier-ignore
    if (d > D - 1.2) continue;
    // its edge follows the bricks: every course ends somewhere else, by halves of a brick
    const L = [], R = []; // prettier-ignore
    for (let r = 0; r < n; r++) {
      const w = l * (0.45 + 0.75 * sin(((r + 0.7) / (n + 0.4)) * PI)), a = -floor((w * (0.7 + 0.6 * any(k + r, i))) / 0.11) * 0.11 - 0.055 * (r % 2), b = floor((w * (0.7 + 0.6 * any(k + r, i + 3))) / 0.11) * 0.11 + 0.055 * (r % 2); // prettier-ignore
      L.push([a, r * 0.15], [a, (r + 1) * 0.15]), R.push([b + 0.11, r * 0.15], [b + 0.11, (r + 1) * 0.15]); // prettier-ignore
    }
    at(d, y, 0, (g) => g.ink('brick', 0x8a5a48, { p: 0.15, age: 0.6 }).plate([...R, ...L.reverse()], 0.012, 0));
  }
  // small windows with bars, a light in some, and the machines under them
  for (let f = 0; f <= floors; f++)
    for (let d = front + 2.2; d < D - 1.4; d += 3.4) {
      const y = f * 3.3 + 1.7, q = any(k + f * 3, d); // prettier-ignore
      if (y < low + 0.6 || q < 0.22) continue;
      at(d, y, 0, (g) => {
        g.ink(q > 0.62 ? 'room' : 'glass', q > 0.62 ? 0x7a6048 : 0x3c484c, {
          p: 0.5,
          seed: q,
        }).box(0, 0, 0, 0.95, 1.1, 0.03, { no: 'z' });
        g.ink('paint', 0xcfc8b8, { age: 0.8 }).box(0, -0.12, 0.06, 1.2, 0.1, 0.22, { under: true }).box(0, 1.12, 0.1, 1.3, 0.07, 0.4, { under: true }); // prettier-ignore
        g.ink('metal', 0x5a4438, { age: 0.9 }).solid(false);
        for (let i = -3; i <= 3; i++) g.box(i * 0.14, 0, 0.1, 0.018, 1.1, 0.018, { no: 'yY' });
        g.solid(true);
        if (q < 0.75) g.at(1.15 * s, -0.75, 0, 0, 1, machine);
      });
    }
  // drains down the wall, blue and grey, and a tangle of cables along it
  const pipe = (d, c, r, top = H - 0.2) => at(d, 0, 0.09, (g) => { g.ink('plain', c).tube([[0, max(0, low - 0.3), 0, r], [0, top, 0, r]], 7, { caps: false }); for (let y = max(1, low + 1); y < top; y += 2.2) g.box(0, y, -0.03, r * 3, 0.05, 0.12, { no: 'z' }); }); // prettier-ignore
  pipe(front + 0.8, 0x4a6a86, 0.055), pipe(front + 1.02, 0x8c8a84, 0.04, H * 0.7), pipe(D - 0.7, 0x8c8a84, 0.075); // prettier-ignore
  g.solid(false).ink('metal', 0x1c1c1e);
  for (let c = 0; c < 4; c++) g.tube(Array.from({ length: 9 }, (_, i) => [s * (0.2 + (i / 8) * (D - 0.6)), max(low + 0.4, 3.25) + c * 0.07 - 0.22 * sin((i * PI) / 2 + c) ** 2, 0.05 + 0.02 * c, 0.013]), 3, { caps: false }); // prettier-ignore
  g.solid(true);
  if (low < 0.5) {
    if (!big) at(D * 0.3, 0.35, 0.005, (g) => scrawl(g, 3.4, 1.35, k));
    at(D * 0.72, 0.3, 0.005, (g) => scrawl(g, 2.6, 1.1, k + 5));
    // the meters of the house in a row, and what is left to be fetched
    at(front + 1.9, 1.5, 0, (g) => { for (let i = 0; i < 4; i++) g.ink('metal', 0x9a9c98, { age: 0.5 }).box(i * 0.34, 0, 0.09, 0.26, 0.36, 0.18, { under: true }).ink('glass', 0x6a7a7c).box(i * 0.34, 0.16, 0.19, 0.15, 0.13, 0.02); }); // prettier-ignore
    at(D * 0.5, 0, 0.5, (g) => crates(g, k));
  }
  g.pop();
}
/** the outer half of an air conditioner on its arms, with rust below */
export function machine(g) {
  g.ink('metal', 0xc9c6ba, { age: 0.75 }).box(0, 0, 0.3, 0.82, 0.58, 0.32, { under: true }).ink('plain', 0x2a2c2c).push().move(-0.12, 0.29, 0.465).tilt(90).round([[0.22, 0], [0, 0.004]], 12).pop(); // prettier-ignore
  g.ink('metal', 0x7a4a30, { age: 1 }).both((g) => g.box(0.3, -0.06, 0.24, 0.05, 0.06, 0.48, { under: true }));
}
/** crates of bottles, bins and black bags behind a house */
export function crate(g, c, x, y, z, a) {
  g.at(x, y, z, a, 1, (g) => {
    g.ink('plain', 0x0c0c0d).box(0, 0.01, 0, 0.42, 0.21, 0.3);
    g.ink('plain', c, { age: 0.8 })
      .box(0, 0, 0, 0.46, 0.05, 0.34, { under: true })
      .box(0, 0.19, 0, 0.46, 0.055, 0.34, { under: true });
    if (!g.close) return void g.box(0, 0.1, 0, 0.45, 0.04, 0.33);
    g.box(0, 0.1, 0, 0.45, 0.025, 0.33, { under: true }).both((g) => { for (const x of [0.215, 0.13, 0.045]) g.box(x, 0.05, 0, 0.025, 0.14, 0.336, { no: 'yY' }); g.box(0.218, 0.05, 0, 0.02, 0.14, 0.05, { no: 'yY' }); }); // prettier-ignore
  });
}
export function crates(g, k = 1) {
  for (let i = 0; i < 5; i++) { const n = 1 + floor(any(k, i) * 4); for (let j = 0; j < n; j++) crate(g, [0x7e2c22, 0x24503c, 0x9a7a2c, 0x28486e][floor(any(k + i, j) * 4)], i * 0.52 - 1.3, j * 0.27, 0.06 * any(i, j), 6 * (any(j, i) - 0.5)); } // prettier-ignore
  g.ink('plain', 0x26442f, { age: 0.8 }).at(1.7, 0, 0, 8, 1, (g) =>
    g.box(0, 0.08, 0, 0.56, 0.85, 0.6, { top: 1.12 }).box(0, 0.95, 0.02, 0.66, 0.07, 0.72, { under: true }),
  );
  for (const [x, z, r] of [[2.35, 0.1, 0.34], [2.7, -0.12, 0.28], [2.5, 0.42, 0.26]]) g.ink('plain', 0x1a1a1e).ball(x, r * 0.72, z, r, r * 0.78, r * 0.9, 9).ball(x, r * 1.42, z, r * 0.16, r * 0.24, r * 0.16, 6); // prettier-ignore
}
/** a scooter on its stand, its front wheel to +z; 1.9 m long */
export function scooter(g, colour) {
  const n = g.sides(16, 7);
  for (const z of [0.64, -0.62]) g.at(0, 0.28, z, 0, 1, (g) => g.push().roll(90).ink('plain', 0x18181a).round([[0.2, -0.05], [0.28, -0.035], [0.28, 0.035], [0.2, 0.05]], n).ink('steel', g.fine ? 0x8a8c90 : 0x3c3e42).round([[g.fine ? 0.12 : 0.2, 0.02], [0, 0.05]], n).round([[0, -0.05], [g.fine ? 0.12 : 0.2, -0.02]], n).pop()); // prettier-ignore
  const body = () => g.ink('glaze', colour, { age: 0.25 });
  body().loft([[0.8, 0.3], [1, 0.42], [1, 0.62], [0.82, 0.74]], [[0.15, -0.28], [0.14, -0.75], [0.05, -0.98], [-0.05, -0.98], [-0.14, -0.75], [-0.15, -0.28]]); // prettier-ignore
  g.box(0, 0.24, 0.02, 0.3, 0.09, 0.62, { under: true });
  g.quad([-0.17, 0.32, 0.38], [0.17, 0.32, 0.38], [0.15, 0.92, 0.5], [-0.15, 0.92, 0.5]).quad([0.17, 0.32, 0.32], [-0.17, 0.32, 0.32], [-0.15, 0.92, 0.44], [0.15, 0.92, 0.44]); // prettier-ignore
  g.box(0, 0.55, 0.64, 0.13, 0.05, 0.5, { under: true });
  g.ink('cloth', 0x1c1a1c).box(0, 0.73, -0.5, 0.26, 0.09, 0.72, {
    under: true,
    top: 0.85,
  });
  g.ink('steel', 0x4a4a4e).beam([0, 0.3, 0.66], [0, 1.0, 0.44], 0.05).beam([-0.32, 1.02, 0.36], [0.32, 1.02, 0.36], 0.035);
  g.ink('lamp', 0xf4f0e0, { p: 0.1, glow: 0.1 }).box(0, 0.86, 0.53, 0.16, 0.12, 0.05).ink('plain', 0xb8201c).box(0, 0.6, -1.0, 0.14, 0.07, 0.04, { under: true }); // prettier-ignore
  if (g.fine) g.ink('steel', 0x3a3a3e).both((g) => g.beam([0.24, 1.02, 0.38], [0.3, 1.24, 0.42], 0.018).box(0.31, 1.22, 0.42, 0.13, 0.08, 0.015)).tube([[0.16, 0.24, -0.2, 0.045], [0.18, 0.3, -0.9, 0.05]], 6); // prettier-ignore
}
/** a pole of concrete with its boxes and arms, h high; the cables: cable(g, a, b, n) */
export function pole(g, h = 9) {
  g.ink('concrete', 0x9a948a, { age: 0.7 }).box(0, 0, 0, 0.28, h, 0.28, {
    top: 0.7,
  });
  if (!g.fine) return;
  g.ink('steel', 0x6a6a66)
    .box(0, h - 0.6, 0, 1.9, 0.1, 0.1, { under: true })
    .box(0, h - 1.7, 0, 1.3, 0.08, 0.08, { under: true });
  g.ink('china', 0x8a4a2a).each([-0.8, -0.3, 0.3, 0.8].map((x) => [x, h - 0.5, 0]), (g) => g.round([[0.05, 0], [0.09, 0.04], [0.05, 0.09], [0.08, 0.13], [0, 0.2]], 8)); // prettier-ignore
  g.ink('metal', 0x8a8c88, { age: 0.6 }).box(0.22, h - 3.9, 0, 0.4, 0.6, 0.34, { under: true }).box(-0.2, 2.6, 0.02, 0.3, 0.5, 0.24, { under: true }); // prettier-ignore
  // coils of cable nobody has taken down
  g.ink('metal', 0x1a1a1c).solid(false);
  for (let i = 0; i < 5; i++) g.tube(arc(0.18 + 0.03 * i, h - 2.9 - 0.1 * i, 0.34 - 0.03 * i, 0, 360, 14, 1.25).map(([x, y]) => [x, y, 0.17 + 0.03 * i, 0.013]), 3, { caps: false }); // prettier-ignore
  g.solid(true);
}
export function cables(g, a, b, n = 7) {
  g.ink('metal', 0x18181a).solid(false);
  for (let c = 0; c < n; c++) {
    const y = [-0.35, -0.35, -0.37, -1.55, -1.75, -1.95, -2.15, -2.3, -2.5][c] ?? -2, o = ((c % 3) - 1) * (c < 3 ? 0.7 : 0.16), S = 0.35 + 0.12 * c + 0.25 * any(c, a[0]); // prettier-ignore
    g.tube(Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [a[0] + (b[0] - a[0]) * t + o, a[1] + (b[1] - a[1]) * t + y - 4 * S * t * (1 - t), a[2] + (b[2] - a[2]) * t, c > 5 ? 0.028 : 0.014]; }), c > 5 ? 4 : 3, { caps: false }); // prettier-ignore
  }
  g.solid(true);
}
