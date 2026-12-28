// Khmer building in stone, for Phanom Rung and Phimai: naves under stone vaults, portals with colonettes, lintels and pediments, towers in
// tiers, naga rails. Fronts look at +z, a wall's outer face lies at z = 0. s is what a building is made of: see STONE.
// Carving is real relief: strokes are drawn into a field of heights, which becomes a mesh of 2 cm cells at arm's length, of 6 cm near by,
// and a flat face with a carved pattern from afar.
import { wall } from '../kit/halls.js';
import { curve } from '../kit/mesh.js';
import { lotus, polygon, square } from '../kit/outline.js';
const { max, min, round, sin, cos, PI, hypot, abs, sqrt, floor, ceil, atan2 } = Math;
// wall: dressed blocks; low: plinths and what the rain has blackened; roof: vaults cut like tiles; top: weathered carving high up;
// carve: patterned faces; block: single stones for relief
const stone = (w, l, r, t, c, b, age = 0.45, mat = 'sandstone') => ({
  wall: [mat, w, { age }],
  low: [mat, l, { age: age + 0.2 }],
  roof: ['ribbed', r, { age: 0.6 }],
  top: ['carved', t, { age: age + 0.2 }],
  tier: ['sandstone', t, { age: age + 0.2 }],
  carve: ['carved', c, { age }],
  block: ['concrete', b, { age: age * 0.8 }],
});
export const STONE = {
  rose: stone(0xb9947c, 0x94796a, 0x8e6d5a, 0xa38a76, 0xb49078, 0xb8947c, 0.42),
  white: stone(0xd6c8a4, 0xa89a7e, 0xa08a68, 0xbbab8c, 0xcabd9c, 0xd0c4a4, 0.42),
  red: stone(0x9c5c4a, 0x865446, 0x7c5a4c, 0x8a5a4a, 0x95604e, 0xa49888, 0.5),
  laterite: stone(0x865a45, 0x6e4c3c, 0x74503e, 0x7a5442, 0x8c5a42, 0xa8988a, 0.72, 'laterite'),
};
export const skin = (g, s, k, more) => g.ink(s[k][0], s[k][1], { glow: 0.8, ...s[k][2], ...more });

// ---- what grows where stone meets earth ----
/** tufts of grass, small ferns and dead leaves along the foot of walls: lines [x0, z0, x1, z1, height = y] in metres of the place; they grow to the right of the way from one to the other, seen from above */
export function weeds(P, lines, { y = 0, seed = 5, every = 0.42 } = {}) {
  const r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed * 7919), rows = [[], []]; // prettier-ignore
  for (const [x0, z0, x1, z1, up = y] of lines) {
    const l = hypot(x1 - x0, z1 - z0), n = ceil(l / every), ox = (z0 - z1) / l, oz = (x1 - x0) / l; // prettier-ignore
    let thick = 0.5;
    for (let i = 0; i < n; i++) {
      thick = min(1, max(0, thick + (r() - 0.5) * 0.7)); // they come in patches
      const t = (i + r()) / n, d = r() ** 2 * 0.7, k = r() < 0.7 ? 0 : 1, big = 0.5 + 0.8 * r(), turn = r() * 360; // prettier-ignore
      if (r() < thick) rows[k].push([x0 + (x1 - x0) * t + ox * d, up, z0 + (z1 - z0) * t + oz * d, turn, big * (k ? 1 : 1 - d * 0.5), [0xffffff, 0xe8e0a0, 0xd0c890][floor(r() * 3)]]); // prettier-ignore
    }
  }
  const blade = (g, a, h, lean, w, r0) => {
    const c = cos(a), s = sin(a), p = [c * (r0 + lean * 0.3), h * 0.62, s * (r0 + lean * 0.3)], q = [c * (r0 + lean), h, s * (r0 + lean)], u = -s * w, v = c * w, x = c * r0, z = s * r0; // prettier-ignore
    g.quad([x - u, 0, z - v], [x + u, 0, z + v], [p[0] + u, p[1], p[2] + v], [p[0] - u, p[1], p[2] - v]).tri([p[0] - u, p[1], p[2] - v], [p[0] + u, p[1], p[2] + v], q); // prettier-ignore
    g.quad([p[0] - u, p[1], p[2] - v], [p[0] + u, p[1], p[2] + v], [x + u, 0, z + v], [x - u, 0, z - v]).tri(q, [p[0] + u, p[1], p[2] + v], [p[0] - u, p[1], p[2] - v]); // prettier-ignore
  };
  P.copies('grass at the walls', { near: 26, close: 7, far: 70, solid: false }, (g) => {
    g.ink('cloth', 0x71803a);
    for (let i = 0, n = [3, 7, 15][g.level]; i < n; i++) blade(g, i * 2.4, 0.14 + 0.16 * ((i * 0.37) % 1), 0.05 + 0.1 * ((i * 0.61) % 1), [0.02, 0.011, 0.006][g.level], 0.02 + 0.05 * ((i * 0.23) % 1)); // prettier-ignore
  }, rows[0]); // prettier-ignore
  P.copies('leaves at the walls', { near: 20, close: 7, far: 45, solid: false }, (g) => {
    for (let i = 0, n = [2, 6, 12][g.level]; i < n; i++) {
      const a = i * 2.4, d = 0.05 + 0.05 * i, x = cos(a) * d, z = sin(a) * d, l = 0.05 + 0.03 * ((i * 0.37) % 1), c = cos(a * 3) * l, s = sin(a * 3) * l; // prettier-ignore
      g.ink('cloth', [0x8a5a2c, 0xa8803c, 0x6a4426][i % 3]).quad([x - c, 0.012, z - s], [x + s * 0.5, 0.02, z - c * 0.5], [x + c, 0.025, z + s], [x - s * 0.5, 0.012, z + c * 0.5]); // prettier-ignore
    }
  }, rows[1]); // prettier-ignore
}

// ---- relief ----
/** a field of heights w wide (from its middle) and h high; res: metres between its points near by and very near */
export class Carve {
  constructor(g, w, h, res = [0.06, 0.028]) {
    this.g = g;
    this.w = w;
    this.h = h;
    this.on = g.fine;
    if (!this.on) return;
    const r = res[g.level - 1] ?? res[1];
    this.nx = max(4, ceil(w / r));
    this.ny = max(4, ceil(h / r));
    this.dx = w / this.nx;
    this.dy = h / this.ny;
    this.H = new Float32Array((this.nx + 1) * (this.ny + 1));
    this.lift = 0; // what comes next lies this much higher: eyes on a face, a face on foliage
    this.r = r;
  }
  // f(x, y) -> 0..1 within the box, drawn k high
  within(x0, y0, x1, y1, k, f) {
    const { nx, ny, dx, dy, w, H, lift } = this;
    for (let j = max(0, floor(y0 / dy)); j <= min(ny, ceil(y1 / dy)); j++)
      for (let i = max(0, floor((x0 + w / 2) / dx)); i <= min(nx, ceil((x1 + w / 2) / dx)); i++) {
        const v = f(i * dx - w / 2, j * dy);
        if (v > 0) H[j * (nx + 1) + i] = max(H[j * (nx + 1) + i], lift + v * k);
      }
  }
  /** a rounded ridge along points [x, y, half width] */
  line(P, k = 0.03) {
    if (!this.on) return this;
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, ay, ar] = P[i], [bx, by, br] = P[i + 1], ux = bx - ax, uy = by - ay, l2 = ux * ux + uy * uy || 1e-9, R = max(ar, br, this.r * 0.6); // prettier-ignore
      this.within(min(ax, bx) - R, min(ay, by) - R, max(ax, bx) + R, max(ay, by) + R, k, (x, y) => {
        const t = max(0, min(1, ((x - ax) * ux + (y - ay) * uy) / l2)), r = max(ar + (br - ar) * t, this.r * 0.5), d = hypot(x - ax - ux * t, y - ay - uy * t) / r; // prettier-ignore
        return d < 1 ? (1 - d * d) ** 0.72 : 0;
      });
    }
    return this;
  }
  dot(x, y, rx, ry = rx, k = 0.03, a = 0) {
    if (!this.on) return this;
    const c = cos(a), s = sin(a), R = max(rx, ry); // prettier-ignore
    this.within(x - R, y - R, x + R, y + R, k, (X, Y) => {
      const p = ((X - x) * c + (Y - y) * s) / rx, q = ((Y - y) * c - (X - x) * s) / ry, d = p * p + q * q; // prettier-ignore
      return d < 1 ? (1 - d) ** 0.7 : 0;
    });
    return this;
  }
  /** a flat slab with soft edges */
  slab(x0, y0, x1, y1, k) {
    if (this.on) this.within(x0, y0, x1, y1, k, () => 1);
    return this;
  }
  /** a tendril that rolls up to a bud: r: its width, dir: 1 or -1, a: radians where it starts */
  curl(x, y, r, dir = 1, a = 0, th = r * 0.17, k = 0.03, turns = 1.5) {
    const P = [];
    for (let i = 0; i <= 18; i++) { const t = i / 18, q = a + dir * t * turns * 2 * PI, e = r * (1 - t) ** 0.8 + r * 0.08; P.push([x + cos(q) * e, y + sin(q) * e, th * (1 - 0.35 * t)]); } // prettier-ignore
    return this.line(P, k).dot(x, y, r * 0.2, r * 0.2, k * 1.2);
  }
  /** a pointed leaf from x, y in the direction a, l long */
  leaf(x, y, a, l, w = l * 0.24, k = 0.03, bend = 0) {
    const P = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6, q = a + bend * t; P.push([x + cos(q) * l * t, y + sin(q) * l * t, w * sin(PI * min(1, t * 0.8 + 0.22)) ** 0.8 + 0.002]); } // prettier-ignore
    return this.line(P, k);
  }
  beads(x0, x1, y, r, k = 0.02) {
    if (!this.on || r < this.r * 0.8) return this.line([[x0, y, r], [x1, y, r]], k * 0.7); // prettier-ignore
    const n = max(1, round((x1 - x0) / (r * 2.3)));
    for (let i = 0; i <= n; i++) this.dot(x0 + ((x1 - x0) * i) / n, y, r, r, k);
    return this;
  }
  /** covers what is still bare with small tendrils, as the old carvers did; step: metres between them */
  fill(x0, y0, x1, y1, step, k) {
    if (!this.on || step < this.r * 4) return this;
    for (let y = y0 + step / 2, j = 0; y < y1; y += step * 0.86, j++) for (let x = x0 + (j & 1 ? step : step / 2); x < x1; x += step) this.curl(x, y, step * 0.44, (j & 1) * 2 - 1, x * 9, step * 0.1, k, 1.1); // prettier-ignore
    return this;
  }
  /** a person or a god s high: 'sit' in meditation, 'dance', 'stand' with a club, 'lie' on the side, 'pray'. arms: pairs of them */
  figure(x, y, s, pose = 'sit', k = s * 0.12, arms = 1) {
    if (!this.on) return this;
    const m = (P) => curve(P, this.r < 0.035 ? 4 : 1).map(([a, b, r]) => [x + a * s, y + b * s, r * s]);
    const head = (a, b, z = 1) => {
      this.dot(x + a * s, y + b * s, 0.085 * s * z, 0.1 * s * z, k * 1.15);
      this.line(
        m([
          [a - 0.05 * z, b + 0.055 * z, 0.022 * z],
          [a, b + 0.065 * z, 0.026 * z],
          [a + 0.05 * z, b + 0.055 * z, 0.022 * z],
        ]),
        k * 1.3,
      ); // the diadem, and the tall crown
      this.line(
        m([
          [a, b + 0.08 * z, 0.07 * z],
          [a, b + 0.2 * z, 0.045 * z],
          [a, b + 0.27 * z, 0.012],
        ]),
        k,
      );
      if (s > this.r * 22) (this.dot(x + a * s, y + (b - 0.005) * s, 0.014 * s, 0.03 * s, k * 1.35), this.line(m([[a - 0.03 * z, b - 0.045 * z, 0.01], [a + 0.03 * z, b - 0.045 * z, 0.01]]), k * 1.25)); // prettier-ignore
      if (this.r < 0.03) (this.dot(x + (a - 0.1 * z) * s, y + (b - 0.02) * s, 0.02 * s, 0.05 * s, k), this.dot(x + (a + 0.1 * z) * s, y + (b - 0.02) * s, 0.02 * s, 0.05 * s, k)); // prettier-ignore
    };
    if (pose === 'sit' || pose === 'pray') {
      this.line(m([[-0.3, 0.09, 0.075], [-0.1, 0.07, 0.085], [0.16, 0.12, 0.07]]), k).line(m([[0.3, 0.09, 0.075], [0.1, 0.07, 0.085], [-0.16, 0.12, 0.07]]), k * 1.05); // prettier-ignore
      this.line(
        m([
          [0, 0.16, 0.13],
          [0, 0.36, 0.1],
          [0, 0.5, 0.15],
        ]),
        k,
      );
      if (pose === 'pray')
        this.line(m([[-0.17, 0.5, 0.05], [-0.22, 0.34, 0.04], [0, 0.42, 0.035]]), k * 1.2).line(m([[0.17, 0.5, 0.05], [0.22, 0.34, 0.04], [0, 0.42, 0.035]]), k * 1.2); // prettier-ignore
      else
        for (const q of [-1, 1])
          this.line(
            m([
              [0.17 * q, 0.51, 0.05],
              [0.25 * q, 0.34, 0.042],
              [0.14 * q, 0.2, 0.036],
            ]),
            k * 1.1,
          );
      head(0, 0.67);
    } else if (pose === 'dance') {
      // one foot on the ground, both knees bent, the arms fanned out
      this.line(m([[-0.04, 0.3, 0.09], [-0.24, 0.22, 0.07], [-0.12, 0.02, 0.045], [-0.2, 0, 0.03]]), k).line(m([[0.04, 0.3, 0.09], [0.26, 0.26, 0.07], [0.2, 0.08, 0.045], [0.1, 0.06, 0.03]]), k); // prettier-ignore
      this.line(
        m([
          [0, 0.3, 0.11],
          [0.02, 0.45, 0.085],
          [0, 0.6, 0.13],
        ]),
        k,
      );
      for (let i = 0; i < arms; i++) for (const q of [-1, 1]) { const a = 1.2 - i * 0.62, e = 0.2, f = 0.36; this.line(m([[0.13 * q, 0.61, 0.045], [q * (0.13 + cos(a - 0.5) * e), 0.6 + sin(a - 0.5) * e, 0.036], [q * (0.13 + cos(a) * f), 0.6 + sin(a) * f, 0.026]]), k * 0.9); } // prettier-ignore
      head(0.01, 0.76);
    } else if (pose === 'stand') {
      this.line(
        m([
          [-0.05, 0, 0.035],
          [-0.05, 0.42, 0.055],
        ]),
        k,
      ).line(
        m([
          [0.05, 0, 0.035],
          [0.05, 0.42, 0.055],
        ]),
        k,
      );
      this.line(
        m([
          [0, 0.4, 0.1],
          [0, 0.52, 0.07],
          [0, 0.66, 0.105],
        ]),
        k,
      );
      this.line(m([[-0.11, 0.67, 0.035], [-0.15, 0.52, 0.028], [-0.1, 0.4, 0.024]]), k).line(m([[0.11, 0.67, 0.035], [0.16, 0.55, 0.028], [0.12, 0.68, 0.028]]), k); // prettier-ignore
      this.line(
        m([
          [-0.1, 0.4, 0.05],
          [0.1, 0.4, 0.05],
        ]),
        k * 1.1,
      );
      head(0, 0.79, 0.72);
    } else {
      // lying on the right side, head to the left, the legs held by the figure at the feet
      this.line(
        m([
          [-0.3, 0.14, 0.085],
          [-0.12, 0.12, 0.075],
          [0.06, 0.12, 0.085],
          [0.3, 0.1, 0.06],
          [0.52, 0.09, 0.035],
        ]),
        k,
      );
      this.line(m([[-0.28, 0.2, 0.035], [-0.2, 0.05, 0.03], [-0.42, 0.06, 0.028]]), k * 1.2).line(m([[-0.26, 0.2, 0.034], [-0.04, 0.24, 0.028], [0.12, 0.19, 0.028]]), k * 1.2); // prettier-ignore
      this.dot(x - 0.42 * s, y + 0.2 * s, 0.062 * s, 0.072 * s, k * 1.2);
      this.line(
        m([
          [-0.47, 0.25, 0.05],
          [-0.56, 0.32, 0.02],
        ]),
        k,
      );
    }
    return this;
  }
  /** the face of Time: bulging eyes, a broad grin with teeth and no lower jaw */
  kala(x, y, s, k = 0.06) {
    if (!this.on) return this;
    const m = (P) => P.map(([a, b, r]) => [x + a * s, y + b * s, r * s]);
    this.dot(x, y + 0.4 * s, 0.5 * s, 0.42 * s, k);
    const l = this.lift;
    this.lift += k * 0.72;
    for (const q of [-1, 1]) {
      this.dot(x + q * 0.2 * s, y + 0.55 * s, 0.115 * s, 0.105 * s, k * 0.8);
      this.line(
        m([
          [0.05 * q, 0.66, 0.03],
          [0.22 * q, 0.74, 0.045],
          [0.4 * q, 0.62, 0.03],
        ]),
        k * 0.6,
      );
      this.line(
        m([
          [0.12 * q, 0.34, 0.05],
          [0.32 * q, 0.38, 0.06],
          [0.42 * q, 0.5, 0.03],
        ]),
        k * 0.6,
      );
      this.line(
        m([
          [0.4 * q, 0.75, 0.05],
          [0.56 * q, 0.92, 0.03],
          [0.5 * q, 1.0, 0.01],
        ]),
        k * 0.5,
      ); // horns
      this.line(
        m([
          [0.5 * q, 0.1, 0.07],
          [0.62 * q, 0.22, 0.06],
          [0.7 * q, 0.06, 0.05],
        ]),
        k * 0.5,
      ); // paws
    }
    this.dot(x, y + 0.45 * s, 0.09 * s, 0.075 * s, k * 0.7);
    this.line(
      m([
        [-0.36, 0.2, 0.035],
        [0, 0.26, 0.04],
        [0.36, 0.2, 0.035],
      ]),
      k * 0.5,
    );
    for (let i = -4; i <= 4; i++) this.dot(x + i * 0.08 * s, y + (0.14 - abs(i) * 0.008) * s, 0.034 * s, 0.06 * s, k * 0.5);
    this.lift = l;
    return this;
  }
  /** writes it on the plane z = 0 of the frame in use; keep(x, y): where there is stone at all */
  draw(keep) {
    const { g, nx, ny, dx, dy, w, H } = this;
    if (!this.on) return g;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) if (!i || !j || i === nx || j === ny) H[j * (nx + 1) + i] = 0; // closed at the rim
    const n = nx + 1, ids = new Int32Array(n * (ny + 1)).fill(-1), b = max(1, round(0.05 / dx)), at = (i, j) => H[max(0, min(ny, j)) * n + max(0, min(nx, i))]; // prettier-ignore
    const id = (i, j) => {
      const q = j * n + i;
      if (ids[q] >= 0) return ids[q];
      const h = H[q], N = [(at(i - 1, j) - at(i + 1, j)) / (2 * dx), (at(i, j - 1) - at(i, j + 1)) / (2 * dy), 1], round_ = (at(i - b, j) + at(i + b, j) + at(i, j - b) + at(i, j + b)) / 4; // prettier-ignore
      return (ids[q] = g.v([i * dx - w / 2, j * dy, h], N, i * dx, j * dy, undefined, max(0.25, min(1, 0.92 - (round_ - h) * 14 + h * 2)))); // prettier-ignore
    };
    // where the ground of the relief is level, one face does for four
    const level = (i, j) => { const h = H[j * n + i]; for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) if (abs(H[(j + q) * n + i + p] - h) > 5e-4) return false; return true; }; // prettier-ignore
    const done = new Uint8Array(nx * ny);
    for (let j = 0; j + 1 < ny; j += 2)
      for (let i = 0; i + 1 < nx; i += 2) {
        if (!level(i, j)) continue;
        if (keep && ![0, 1].every((q) => [0, 1].every((p) => keep((i + p + 0.5) * dx - w / 2, (j + q + 0.5) * dy)))) continue;
        for (const q of [0, 1]) for (const p of [0, 1]) done[(j + q) * nx + i + p] = 1;
        const a = id(i, j), c = id(i + 2, j + 2); // prettier-ignore
        g.face(a, id(i + 2, j), c);
        g.face(a, c, id(i, j + 2));
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (done[j * nx + i]) continue;
        if (keep && !keep((i + 0.5) * dx - w / 2, (j + 0.5) * dy)) continue;
        const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1); // prettier-ignore
        g.face(a, b, c);
        g.face(a, c, d);
      }
    return g;
  }
}
// a branch that runs out from the middle with leaves above and rolled tendrils below
function garland(C, w, h, from, n = 4) {
  const k = h * 0.075;
  C.beads(-w * 0.49, w * 0.49, h * 0.95, h * 0.028, k * 0.5).line([[-w / 2, h * 0.895, h * 0.014], [w / 2, h * 0.895, h * 0.014]], k * 0.6).line([[-w / 2, h * 0.03, h * 0.025], [w / 2, h * 0.03, h * 0.025]], k * 0.6); // prettier-ignore
  for (const q of [-1, 1]) {
    const L = w * 0.47 - from, P = []; // prettier-ignore
    for (let i = 0; i <= 12; i++) { const t = i / 12; P.push([q * (from + L * t), h * (0.5 + 0.05 * sin(t * PI * 3)), h * 0.05]); } // prettier-ignore
    C.line(P, k * 1.5);
    for (let i = 0; i < n; i++) {
      const x = from + (L * (i + 0.5)) / n, r = min(h * 0.17, (L / n) * 0.46); // prettier-ignore
      C.curl(q * x, h * 0.25, r, q * (i & 1 ? -1 : 1), PI * 0.5, r * 0.2, k * 1.1);
      C.leaf(q * (x - (L / n) * 0.42), h * 0.42, -PI / 2, h * 0.3, h * 0.03, k * 0.8, q * 0.5);
      for (const e of [-0.3, 0.02, 0.34])
        C.leaf(q * (x + (e * L) / n), h * 0.55, PI / 2 - q * 0.35, h * 0.33, h * 0.055, k, -q * 0.5);
    }
    C.curl(q * w * 0.45, h * 0.3, h * 0.15, -q, PI / 2, h * 0.035, k * 1.3);
  }
  return C;
}
/** A lintel w by h, standing on 0 at z = 0, d thick. scene: 'kala', 'deva' (a god seated on the face of Time), 'narai' (the god asleep on the serpent, with the lotus that bears a new world), 'buddha', 'foliage' */
export function lintel(g, s, w, h, { scene = 'deva', d = 0.28 } = {}) {
  if (!g.fine) return skin(g, s, 'carve').box(0, 0, d / 2, w, h, d, { no: 'z' });
  skin(g, s, 'block').box(0, 0, d / 2 - 0.002, w, h, d, { no: 'zZ', under: true });
  const C = new Carve(g, w, h, [0.055, 0.019]), k = h * 0.09; // prettier-ignore
  if (scene === 'narai') {
    C.fill(-w / 2, h * 0.24, w / 2, h * 0.92, h * 0.15, k * 0.45);
    // the sleeper on the coils in the middle, stems and blossoms above him, a rider and a face of Time at each end
    C.beads(-w * 0.49, w * 0.49, h * 0.955, h * 0.024, k * 0.4);
    C.line([[-w * 0.3, h * 0.17, h * 0.05], [0, h * 0.12, h * 0.06], [w * 0.27, h * 0.17, h * 0.05]], k * 1.3).line([[-w * 0.3, h * 0.1, h * 0.03], [w * 0.29, h * 0.1, h * 0.03]], k); // prettier-ignore
    for (const a of [-0.55, -0.28, 0, 0.28, 0.55]) C.leaf(-w * 0.27, h * 0.3, PI * 0.72 + a, h * 0.36, h * 0.05, k * 0.9);
    C.figure(0, h * 0.18, w * 0.44, 'lie', k * 1.7);
    C.figure(w * 0.215, h * 0.2, h * 0.42, 'pray', k * 1.3);
    C.line(
      [
        [0.02 * w, h * 0.42, h * 0.018],
        [0, h * 0.55, h * 0.018],
        [0.01 * w, h * 0.68, h * 0.02],
      ],
      k * 1.2,
    );
    for (let i = -3; i <= 3; i++) C.leaf(0.01 * w, h * 0.63, PI / 2 + i * 0.42, h * 0.13, h * 0.03, k * 1.1);
    C.figure(0.01 * w, h * 0.7, h * 0.24, 'sit', k * 1.3);
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) (C.line([[q * 0.03 * w, h * 0.46, h * 0.012], [q * (0.05 + 0.035 * i) * w, h * (0.7 - 0.07 * i), h * 0.012]], k), C.dot(q * (0.055 + 0.035 * i) * w, h * (0.74 - 0.075 * i), h * 0.05, h * 0.06, k)); // prettier-ignore
    for (const q of [-1, 1]) {
      C.kala(q * w * 0.39, h * 0.1, h * 0.34, k);
      C.figure(q * w * 0.385, h * 0.46, h * 0.36, 'dance', k * 1.2);
      for (const e of [-1, 1]) (C.curl(q * w * 0.39 + e * h * 0.23, h * 0.62, h * 0.1, e, PI / 2, h * 0.022, k), C.curl(q * w * 0.39 + e * h * 0.25, h * 0.33, h * 0.09, -e, -PI / 2, h * 0.02, k)); // prettier-ignore
    }
  } else {
    garland(C, w, h, h * (scene === 'foliage' ? 0.1 : 0.34), max(2, round(w / h)));
    if (scene === 'foliage')
      for (let i = 0; i < 3; i++) C.leaf(0, h * (0.1 + i * 0.22), PI / 2, h * 0.34, h * (0.13 - i * 0.025), k * (1 + i * 0.2));
    else C.kala(0, h * 0.04, h * 0.46, k * 1.2);
    if (scene === 'deva') C.dot(0, h * 0.72, h * 0.2, h * 0.24, k * 0.5).figure(0, h * 0.48, h * 0.46, 'sit', k * 1.4);
    if (scene === 'buddha') for (const x of [-1.5, -0.75, 0, 0.75, 1.5]) C.dot(x * h * 0.62, h * 0.68, h * 0.17, h * 0.24, k * 0.4).figure(x * h * 0.62, h * 0.48, h * (x ? 0.4 : 0.5), 'sit', k * 1.3); // prettier-ignore
    if (scene === 'kala') C.leaf(0, h * 0.5, PI / 2, h * 0.4, h * 0.12, k * 1.1);
  }
  return g.at(0, 0, d, 0, 1, () => C.draw());
}

// ---- small stones ----
/** a leaf of stone standing on 0, bulging to +z: w wide, h high */
export function antefix(g, s, w, h, { figure = false, t = w * 0.35 } = {}) {
  if (g.close && figure) {
    skin(g, s, 'block', { age: 0.5 });
    g.box(0, 0, t * 0.3, w * 1.02, h * 0.1, t * 1.2);
    const C = new Carve(g, w * 1.04, h, [0.05, 0.042]), f = (y) => w * 0.5 * (1 - max(0, y / h - 0.3) ** 1.7 * 1.55) ** 0.6 * (0.86 + 0.14 * min(1, (y / h) * 3.4)); // prettier-ignore
    C.within(-w, 0, w, h, t * 0.55, (x, y) => { const e = f(y); return e > 0 && abs(x) < e ? 0.5 + 0.5 * sqrt(1 - (x / e) ** 2) : 0; }); // prettier-ignore
    C.lift = t * 0.5;
    for (const y of [0.2, 0.36, 0.52, 0.68]) for (const q of [-1, 1]) C.leaf(q * f(y * h) * 0.62, y * h, PI / 2 - q * 0.9, h * 0.15, h * 0.03, t * 0.2, q * 0.6); // prettier-ignore
    C.figure(0, h * 0.13, h * 0.62, 'stand', t * 0.34);
    return C.draw((x, y) => abs(x) < f(y));
  }
  const P = g.fine ? [[0.44, 0], [0.5, 0.3], [0.42, 0.6], [0.22, 0.85]] : [[0.5, 0], [0.4, 0.6]], b = t * 0.8; // prettier-ignore
  g.both((g) => {
    for (let i = 0; i < P.length; i++) {
      const [x, y] = P[i], [X, Y] = P[i + 1] || [0, 1], c = b * (1 - y * 0.7), d = b * (1 - Y * 0.7); // prettier-ignore
      if (P[i + 1]) g.quad([0, y * h, c], [x * w, y * h, 0], [X * w, Y * h, 0], [0, Y * h, d], { E: false });
      else g.tri([0, y * h, c], [x * w, y * h, 0], [0, h, 0], { E: false });
    }
  });
  return g;
}
/** the finials along a ridge: from z = z0 to z1 at height y */
export function crest(g, s, z0, z1, y, h = 0.5, every = 0.36) {
  skin(g, s, 'top', { age: 0.8 });
  if (!g.fine) return g.quad([0, y, z0], [0, y, z1], [0, y + h * 0.75, z1], [0, y + h * 0.75, z0], { E: false });
  g.box(0, y - 0.02, (z0 + z1) / 2, 0.34, 0.1, z1 - z0, { no: 'zZ' });
  const n = max(1, round((z1 - z0) / every));
  g.push().solid(false);
  for (let i = 0; i < n; i++) g.at(0, y + 0.06, z0 + ((i + 0.5) * (z1 - z0)) / n, 0, h, (g) => (g.close ? g.round([[0.17, 0], [0.13, 0.12], [0.2, 0.3], [0.21, 0.42], [0.12, 0.62], [0.14, 0.7], [0, 1]], 5) : g.loft([[0.14, 0], [0.2, 0.36], [0, 1]], SQ))); // prettier-ignore
  return g.pop();
}
const SQ = square(2);
/** a post turned like a chair leg, eight-sided, with rings: beside doors */
export function colonette(g, s, r, h) {
  skin(g, s, 'block');
  if (!g.fine) return g.box(0, 0, 0, r * 1.8, h, r * 1.8, { no: 'zY' });
  const n = g.close ? 7 : 4, P = [[1.35, 0], [1.35, 0.06]]; // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const y = 0.1 + (0.8 * i) / n, d = 0.8 / n; // prettier-ignore
    P.push([0.98, y - d * 0.16], [1.12, y - d * 0.12], [1.12, y - d * 0.05], [1.32, y - d * 0.02], [1.32, y + d * 0.04], [1.12, y + d * 0.07], [1.12, y + d * 0.13], [0.98, y + d * 0.17]); // prettier-ignore
    if (g.close && i < n) P.push([0.96, y + d * 0.44], [1.06, y + d * 0.46], [1.06, y + d * 0.53], [0.96, y + d * 0.55]);
  }
  P.push([1.4, 0.95], [1.4, 1]);
  return g.loft(P.map(([a, b]) => [a * r, b * h]), OCT); // prettier-ignore
}
const OCT = polygon(1.08, 8, 22.5);
/** n balusters in an opening w by h whose foot is at 0, 0, 0 */
export function balusters(g, s, w, h, n = 5) {
  skin(g, s, 'block');
  if (!g.fine) return g;
  const r = min(0.085, (w / n) * 0.4), P = g.close ? [[1, 0], [1, 0.08], [0.6, 0.1], [0.95, 0.15], [0.95, 0.19], [0.62, 0.22], [0.92, 0.32], [0.92, 0.38], [0.6, 0.42], [1, 0.47], [1, 0.53], [0.6, 0.58], [0.92, 0.62], [0.92, 0.68], [0.62, 0.78], [0.95, 0.81], [0.95, 0.85], [0.6, 0.9], [1, 0.92], [1, 1]] : [[1, 0], [0.7, 0.2], [1, 0.5], [0.7, 0.8], [1, 1]]; // prettier-ignore
  for (let i = 0; i < n; i++) g.at(((i + 0.5) / n - 0.5) * w, 0, 0, 0, 1, (g) => g.round(P.map(([a, b]) => [a * r, b * h]), g.close ? 6 : 5)); // prettier-ignore
  return g;
}
/** stone worked like timber round an opening w by h (foot at 0): two set-back bands, f wide in all */
export function jambs(g, s, w, h, f = 0.26, sill = true) {
  if (!g.fine) return g;
  skin(g, s, 'block');
  for (const [a, b, d] of [
    [0, 0.55, 0.05],
    [0.55, 1, 0.1],
  ]) {
    // prettier-ignore
    const x0 = w / 2 + a * f, x1 = w / 2 + b * f, y1 = h + b * f; // prettier-ignore
    g.both((g) => g.box((x0 + x1) / 2, sill ? -b * f * 0.6 : 0, d / 2, x1 - x0, y1 + (sill ? b * f * 0.6 : 0), d, { no: 'z' }));
    g.box(0, h + a * f, d / 2, x0 * 2, (b - a) * f, d, { no: 'zxX', under: true });
    if (sill) g.box(0, -b * f * 0.6, d / 2, x0 * 2, (b - a) * f * 0.6, d, { no: 'zxX' });
  }
  return g;
}
/** a course of moulding l long on a wall at z = 0: prof [[out, height], ...] */
export function band(g, l, prof, y = 0, ends = true) {
  const Q = g.fine ? prof : [prof[0], ...prof.slice(1, -1).filter((p) => p[0] > 0.9 * max(...prof.map((q) => q[0]))).slice(0, 2), prof[prof.length - 1]]; // prettier-ignore
  let v = 0;
  for (let i = 0; i + 1 < Q.length; i++) {
    const [a, b] = Q[i], [c, d] = Q[i + 1], e = hypot(a - c, b - d); // prettier-ignore
    if (e < 1e-4) continue;
    g.quad([-l / 2, y + b, a], [l / 2, y + b, a], [l / 2, y + d, c], [-l / 2, y + d, c], { w: v });
    v += e;
  }
  if (ends && g.fine) g.both((g) => { for (let i = 0; i + 1 < Q.length; i++) g.quad([l / 2, y + Q[i][1], Q[i][0]], [l / 2, y + Q[i][1], 0], [l / 2, y + Q[i + 1][1], 0], [l / 2, y + Q[i + 1][1], Q[i + 1][0]], { E: false }); }); // prettier-ignore
  return g;
}
export const FOOT = (h, o) => [...lotus(h, o, { band: 1 }), [0, h]];
export const CORNICE = (h, o) => [[0, 0], [0.18, 0.02], [0.2, 0.12], [0.1, 0.16], [0.16, 0.24], [0.42, 0.36], [0.5, 0.44], [0.5, 0.52], [0.62, 0.55], [0.86, 0.72], [0.92, 0.8], [0.86, 0.86], [1, 0.88], [1, 1], [0, 1]].map(([a, b]) => [a * o, b * h]); // prettier-ignore

// ---- naga ----
/** The hood of a five-headed serpent, h high, its neck standing at 0, 0, 0, looking at +z */
export function nagaHood(g, s, h, { heads = 5, mat = 'block', scales = true } = {}) {
  skin(g, s, mat, { age: 0.55 });
  const W = (v) => (v < 0.24 ? 0.13 + 0.1 * (v / 0.24) ** 2 : v < 0.55 ? 0.23 + 0.17 * sin(((v - 0.24) / 0.31) * PI * 0.5) : 0.4 * (1 - ((v - 0.55) / 0.45) ** 1.55) ** 0.85); // prettier-ignore
  const rich = g.close && scales && h > 0.8; // scales and pleats of a small one are finer than one sees
  if (!g.fine) return g.plate([[-0.13, 0], [0.13, 0], [0.4, 0.5], [0.36, 0.72], [0, 1], [-0.36, 0.72], [-0.4, 0.5]].map(([a, b]) => [a * h, b * h]), 0, h * 0.16); // prettier-ignore
  const back = (v) => -0.05 - 0.16 * sin(min(1, v * 1.1) * PI) * 0.6;
  // front: five necks that part from one, ribbed by scales; the leaf of the hood behind them, pleated like a fan
  const N = (heads - 1) / 2, mid = (i, v) => i * 0.165 * max(0, v - 0.16) ** 0.72 * 1.5, neck = (x, v) => { let k = 0; for (let i = -N; i <= N; i++) if (v < 0.7 - abs(i) * 0.135) k = max(k, 1 - ((x - mid(i, v)) / 0.082) ** 2); return sqrt(max(0, k)); }; // prettier-ignore
  g.sheet((u, v) => { const w = W(v), x = (u * 2 - 1) * w, k = neck(x, v), r = rich ? (k > 0.1 ? 0.007 * abs(sin(v * 60)) : 0.008 * abs(sin(atan2(x, v - 0.1) * 26))) : 0; return [x * h, v * h, h * (0.12 * k + 0.045 * sqrt(max(0, 1 - (u * 2 - 1) ** 2)) + back(v) + r)]; }, rich ? 30 : g.close ? 14 : 11, rich ? 34 : g.close ? 14 : 12, { ao: (u, v) => 0.5 + 0.5 * neck((u * 2 - 1) * W(v), v) }); // prettier-ignore
  g.sheet((u, v) => [(1 - u * 2) * W(v) * h, v * h, h * (back(v) - 0.06 * sqrt(max(0, 1 - (u * 2 - 1) ** 2)))], 5, 9);
  for (let i = -N; i <= N; i++) {
    const v = 0.7 - abs(i) * 0.135, x = mid(i, v), z = h * (back(v) + 0.09); // prettier-ignore
    g.at(x * h, v * h, z, i * 20, h * (i ? 1.05 : 1.35), (g) => {
      // brow and snout, an open mouth, eyes, a crest
      g.tube(
        [
          [0, 0.02, -0.02, 0.07],
          [0, 0.035, 0.05, 0.072],
          [0, 0.012, 0.12, 0.055],
          [0, 0.02, 0.165, 0.04],
          [0, 0.045, 0.18, 0.015],
        ],
        7,
        { flat: 0.75, up: [0, 1, 0] },
      );
      g.tube(
        [
          [0, -0.05, 0, 0.055],
          [0, -0.075, 0.08, 0.04],
          [0, -0.06, 0.145, 0.018],
        ],
        6,
        { flat: 0.55, up: [0, 1, 0] },
      );
      if (!i)
        g.tube(
          [
            [0, 0.06, 0.03, 0.06],
            [0, 0.13, 0, 0.035],
            [0, 0.2, -0.02, 0.004],
          ],
          6,
        );
      if (g.close) (g.both((g) => g.ball(0.042, 0.055, 0.085, 0.021)), g.both((g) => g.tube([[0.05, 0.06, 0.02, 0.028], [0.075, 0.11, -0.01, 0.014], [0.05, 0.15, -0.02, 0]], 5))); // prettier-ignore
    });
  }
  return g;
}
/** a rail of serpent's bodies along points [x, y, z] on short blocks: h high */
export function nagaRail(g, s, line, h = 0.62) {
  skin(g, s, 'low');
  const r = h * 0.3;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[2] - a[2]), turn = (atan2(-(b[2] - a[2]), b[0] - a[0]) * 180) / PI, n = max(2, round(l / 1.25) + 1); // prettier-ignore
    g.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, turn, 1, (g) => {
      g.push().turn(90).tilt(90).loft([[1, -l / 2 - r * 0.6], [1, l / 2 + r * 0.6]], polygon(r, g.fine ? 10 : 6, 90).map(([x, z]) => [x, z - h + r]), { lid: true }).pop(); // prettier-ignore
      if (g.fine)
        for (let k = 0; k < n; k++) g.box((k / (n - 1) - 0.5) * (l - 0.4), 0, 0, 0.42, h - r * 1.6, r * 1.7, { no: 'Y', top: [0.7, 0.8] }); // prettier-ignore
      else g.box(0, 0, 0, l, h * 0.4, r);
    });
  }
  return g;
}

// ---- pediments and portals ----
const EDGE = [[0.5, 0], [0.505, 0.13], [0.47, 0.27], [0.45, 0.4], [0.385, 0.53], [0.33, 0.66], [0.235, 0.79], [0.13, 0.9], [0, 1]]; // prettier-ignore
const ARCH = [[0.35, 0], [0.37, 0.14], [0.345, 0.3], [0.27, 0.42], [0.262, 0.52], [0.18, 0.62], [0.115, 0.66], [0, 0.78]]; // prettier-ignore
const across = (P, y) => { for (let i = 0; i + 1 < P.length; i++) if (y <= P[i + 1][1]) return P[i][0] + ((P[i + 1][0] - P[i][0]) * (y - P[i][1])) / (P[i + 1][1] - P[i][1]); return 0; }; // prettier-ignore
/** A pediment w by h standing on 0, its back at z = 0, d thick. scene: 'yogi' 'dance' 'riders' 'foliage' 'battle' 'blank'; heads: serpents at its ends; ruin: 0..1 how much of its leaves are lost */
export function pediment(g, s, w, h, { scene = 'foliage', d = 0.5, heads = true, ruin = 0, seed = 1 } = {}) {
  const full = [...EDGE.map(([x, y]) => [x * w * 0.94, y * h * 0.93]), ...EDGE.slice(0, -1).reverse().map(([x, y]) => [-x * w * 0.94, y * h * 0.93])]; // prettier-ignore
  skin(g, s, g.fine ? 'tier' : 'top');
  g.plate(full, d * 0.42, d * 0.84);
  if (!g.fine) return g;
  // flames of stone along the edge
  skin(g, s, 'top');
  const n = 6;
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = 0.17 + 0.8 * t ** 0.9, x = across(EDGE, min(0.999, y)), L = h * (0.13 + 0.05 * (1 - abs(t - 0.6))); // prettier-ignore
    for (const q of i === n ? [1] : [1, -1]) {
      if (((i * 7 + (q > 0 ? 3 : 0) + seed * 5) % 10) / 10 < ruin) continue;
      g.push().move(i === n ? 0 : q * x * w * 0.93, y * h * 0.9, d * 0.3).roll(i === n ? 0 : -q * (62 - 50 * t)); // prettier-ignore
      antefix(g, s, L * 0.72, L * (i === n ? 1.25 : 1), { t: d * 0.7 }).pop();
    }
  }
  // the serpent that frames the picture, in two strands
  const A = [...ARCH, ...ARCH.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; // prettier-ignore
  skin(g, s, 'carve');
  for (const [k, r] of g.close ? [[1, 0.03], [1.13, 0.028], [1.22, 0.012]] : [[1.08, 0.045]]) g.tube(A.map(([x, y]) => [x * w * k, y * h * (0.92 + 0.08 * k), d * 0.84, r * w]), 5, { smooth: 2, up: [0, 0, 1], caps: false }); // prettier-ignore
  if (heads) g.both((g) => g.at(w * 0.455, -h * 0.03, d * 0.98, 40, 1, (g) => nagaHood(g, s, h * 0.4, { mat: 'block', heads: g.close ? 5 : 3, scales: false }))); // prettier-ignore
  // the picture
  skin(g, s, 'block', { age: 0.45 });
  const W = w * 0.76, C = new Carve(g, W, h * 0.8, [0.085, 0.03]), k = 0.09 * min(1, h / 2.4); // prettier-ignore
  if (scene !== 'blank') C.fill(-W / 2, h * 0.04, W / 2, h * 0.76, h * 0.085, k * 0.4);
  const inside = (x, y) => abs(x) < across(ARCH, min(0.779, y / h)) * w * 1.02 && y < h * 0.79;
  if (scene === 'blank') C.within(-W, 0, W, h, 0.03, (x, y) => (sin(x * 9 + seed) * sin(y * 7 + seed * 2) > 0.1 ? 0.6 : 0.2));
  const leaves = (from) => { C.lift = 0; for (let y = from; y < 0.6; y += 0.13) for (const q of [-1, 1]) for (let i = 1; i < 4; i++) { const X = q * i * 0.105 * w; if (inside(X * 1.15, (y + 0.05) * h)) (C.curl(X, y * h, 0.052 * h, q * (i & 1 ? 1 : -1), PI / 2, 0.011 * h, k * 0.7), C.leaf(X + q * 0.05 * w, y * h, PI / 2 - q * 0.4, 0.12 * h, 0.018 * h, k * 0.6)); } }; // prettier-ignore
  if (scene === 'foliage') {
    leaves(0.09);
    for (let i = 0; i < 5; i++) C.leaf(0, (0.03 + i * 0.13) * h, PI / 2, 0.2 * h, (0.06 - 0.007 * i) * h, k * (0.9 + 0.08 * i));
  }
  if (scene === 'yogi') {
    leaves(0.4);
    C.slab(-0.26 * w, 0, 0.26 * w, 0.07 * h, k * 0.9).beads(-0.25 * w, 0.25 * w, 0.035 * h, 0.016 * h, k * 1.2);
    C.dot(0, 0.3 * h, 0.13 * w, 0.25 * h, k * 0.6).figure(0, 0.075 * h, 0.5 * h, 'sit', k * 2);
    for (const q of [-1, 1])
      (C.figure(q * 0.19 * w, 0.075 * h, 0.24 * h, 'pray', k * 1.3), C.figure(q * 0.29 * w, 0.03 * h, 0.2 * h, 'pray', k * 1.2));
  }
  if (scene === 'dance') {
    C.slab(-0.16 * w, 0, 0.16 * w, 0.06 * h, k).beads(-0.15 * w, 0.15 * w, 0.03 * h, 0.014 * h, k * 1.3);
    C.figure(0, 0.065 * h, 0.6 * h, 'dance', k * 2, 5);
    for (const q of [-1, 1])
      (C.figure(q * 0.22 * w, 0.01 * h, 0.28 * h, 'sit', k * 1.4), C.figure(q * 0.31 * w, 0.01 * h, 0.2 * h, 'pray', k * 1.2));
    leaves(0.45);
  }
  if (scene === 'riders' || scene === 'battle') {
    // two rows of figures; above them the one they follow
    for (let j = 0; j < 2; j++) for (let i = -3; i <= 3; i++) { const X = i * 0.092 * w; if (inside(X, (0.05 + j * 0.22) * h)) C.figure(X, (0.02 + j * 0.21) * h, 0.2 * h, scene === 'battle' ? ((i + j) & 1 ? 'dance' : 'stand') : 'stand', k * 1.2); } // prettier-ignore
    C.line(
      [
        [-0.24 * w, 0.225 * h, 0.012 * h],
        [0.24 * w, 0.225 * h, 0.012 * h],
      ],
      k,
    );
    if (scene === 'riders')
      C.line(
        [
          [-0.15 * w, 0.5 * h, 0.05 * h],
          [0.1 * w, 0.5 * h, 0.055 * h],
          [0.17 * w, 0.57 * h, 0.03 * h],
        ],
        k * 1.3,
      ).figure(0, 0.52 * h, 0.22 * h, 'sit', k * 1.5); // the bull and its rider
    else C.figure(0, 0.44 * h, 0.3 * h, 'dance', k * 1.6, 2);
  }
  g.at(0, 0, d * 0.845, 0, 1, () => C.draw(inside));
  return g;
}
/** a pier with foot and corbelled capital, w wide, h high, d deep, its back at z = 0 */
export function pilaster(g, s, w, h, d = 0.3, face = 'carve') {
  skin(g, s, face).box(0, 0, d / 2, w, h, d, { no: 'zY' });
  if (!g.fine) return g;
  skin(g, s, 'wall');
  g.push().move(0, 0, d / 2).courses(square(w, d), [[0.12, 0], [0.12, 0.12], [0.05, 0.2], [0.09, 0.26], [0.09, 0.32], [0.02, 0.4], [0, 0.4]].map(([a, b]) => [a * w * 1.2, b * w * 1.4]), { lid: false }); // prettier-ignore
  g.courses(square(w, d), [[0, h - w * 0.75], [w * 0.05, h - w * 0.72], [w * 0.05, h - w * 0.6], [w * 0.02, h - w * 0.56], [w * 0.12, h - w * 0.36], [w * 0.12, h - w * 0.28], [w * 0.2, h - w * 0.18], [w * 0.2, h]]).pop(); // prettier-ignore
  return g;
}
/** The dress of a door whose opening is w by h, on a wall face at z = 0 (the opening is the wall's): jambs, colonettes, lintel, piers, pediment. -> height of its foot of the pediment. crown: height of the pediment (0: none) */
export function portal(
  g,
  s,
  w,
  h,
  {
    scene = 'foliage',
    over = 'deva',
    crown = w * 2.7,
    pier = w * 0.42,
    lh = w * 0.62,
    blind = false,
    ruin = 0,
    seed = 1,
    heads = true,
    wide = 1.12,
    d = 0.5,
  } = {},
) {
  const f = 0.22, r = max(0.1, w * 0.095), cx = w / 2 + f + r * 1.15, px = cx + r * 1.4 + pier / 2, H = h + f, W = 2 * px + pier; // prettier-ignore
  g.push();
  if (blind) falseDoor(g, s, w, h);
  else if (!g.fine) g.ink('room').quad([-w / 2, 0, 0.03], [w / 2, 0, 0.03], [w / 2, h, 0.03], [-w / 2, h, 0.03]);
  jambs(g, s, w, h, f, false);
  g.both((g) => (g.at(cx, 0, r * 1.5, 0, 1, (g) => colonette(g, s, r, H)), g.at(px, 0, 0, 0, 1, (g) => pilaster(g, s, pier, H + lh, 0.36)))); // prettier-ignore
  g.at(0, H, 0, 0, 1, (g) => lintel(g, s, 2 * (px - pier / 2), lh, { scene: over, d: r * 2.4 }));
  if (crown) {
    skin(g, s, 'carve');
    g.at(0, H + lh, 0, 0, 1, (g) => band(g, W * 1.06, CORNICE(crown * 0.09, 0.5)));
    g.at(0, H + lh + crown * 0.09, 0.02, 0, 1, (g) => pediment(g, s, W * wide, crown * 0.94, { scene, ruin, seed, heads, d }));
  }
  g.pop();
  return H + lh;
}
/** a door of stone that never opens: two leaves, a band of bosses between them */
export function falseDoor(g, s, w, h) {
  skin(g, s, 'wall');
  g.quad([-w / 2, 0, -0.18], [w / 2, 0, -0.18], [w / 2, h, -0.18], [-w / 2, h, -0.18]);
  if (!g.fine) return g;
  g.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, 0, -0.18], [-w / 2, 0, -0.18]);
  skin(g, s, 'block');
  g.both((g) =>
    g.box(w * 0.27, h * 0.04, -0.15, w * 0.36, h * 0.92, 0.06).box(w * 0.27, h * 0.09, -0.11, w * 0.22, h * 0.82, 0.05),
  );
  skin(g, s, 'carve').box(0, 0, -0.1, w * 0.16, h, 0.16);
  for (let i = 0; i < 5; i++) g.push().move(0, h * (0.12 + i * 0.19), -0.02).tilt(90).round([[w * 0.07, 0], [w * 0.05, 0.03], [0, 0.05]], 8).pop(); // prettier-ignore
  return g;
}
/** a window w by h with its foot at 0 in a wall at z = 0, t thick: with balusters, or blind (walled up behind) */
export function windowOf(g, s, w, h, { n = 5, blind = false, t = 0.6 } = {}) {
  jambs(g, s, w, h, 0.2);
  if (blind) skin(g, s, 'wall').quad([-w / 2, 0, -0.1], [w / 2, 0, -0.1], [w / 2, h, -0.1], [-w / 2, h, -0.1]);
  if (n && g.fine) g.at(0, 0, blind ? 0.04 : -t * 0.3, 0, 1, (g) => balusters(g, s, w, h, n));
  return g;
}

// ---- naves ----
const SHELL = [[1.06, 0], [1.0, 0.14], [0.93, 0.33], [0.8, 0.54], [0.61, 0.73], [0.37, 0.88], [0.1, 1]]; // prettier-ignore
/** a vault of corbelled stone cut like a roof of tiles: w wide from eave to eave, from z0 to z1, springing at y, h high; ridge: height of its finials */
export function vault(g, s, w, z0, z1, y, h, { ridge = 0.5, soffit = true, side = 0 } = {}) {
  // from afar closed at the ridge, where near by its stones lie, or cover.js would let the sky in
  const Q = g.fine ? SHELL : [...SHELL.filter((_, i) => i % 3 === 0), [0, 1.01]], l = z1 - z0; // prettier-ignore
  for (const q of side ? [side] : [1, -1])
    g.at(0, 0, (z0 + z1) / 2, q > 0 ? 90 : -90, 1, (g) => {
      skin(g, s, 'roof');
      let v = 0;
      for (let i = 0; i + 1 < Q.length; i++) {
        const [a, b] = Q[i], [c, d] = Q[i + 1], e = hypot((a - c) * w * 0.5, (b - d) * h), k = (p, r) => { const x = p[0] - r[0], u = p[1] - r[1], L = hypot(x * w * 0.5, u * h); return [0, (-x * w * 0.5) / L, (u * h) / L]; }, m = (j) => { const p = Q[max(0, j - 1)], r = Q[min(Q.length - 1, j + 1)], n = k(r, p); return [0, abs(n[1]), abs(n[2])]; }; // prettier-ignore
        g.quad([-l / 2, y + b * h, a * w * 0.5], [l / 2, y + b * h, a * w * 0.5], [l / 2, y + d * h, c * w * 0.5], [-l / 2, y + d * h, c * w * 0.5], { N: [m(i), m(i), m(i + 1), m(i + 1)], U: [[-l / 2, v], [l / 2, v], [l / 2, v + e], [-l / 2, v + e]] }); // prettier-ignore
        v += e;
      }
      // small leaves along the eave
      if (g.close) { skin(g, s, 'top'); const n = round(l / 0.3); for (let i = 0; i < n; i++) g.at(-l / 2 + ((i + 0.5) * l) / n, y - 0.04, w * 0.53, 0, 1, (g) => antefix(g, s, 0.22, 0.2, { t: 0.09 })); } // prettier-ignore
    });
  if (g.fine && soffit) {
    // from within: stones that step inwards to the ridge
    skin(g, s, 'wall', { age: 0.5 });
    const a = w / 2 - 0.55, n = 5; // prettier-ignore
    for (let i = 0; i < n; i++) for (const q of side ? [side] : [1, -1]) { const x0 = a * (1 - i / n), x1 = a * (1 - (i + 1) / n), Y = y + (h * 0.8 * i) / n, Z = y + (h * 0.8 * (i + 1)) / n, o = { ao: 0.32 }; q > 0 ? g.quad([x0, Y, z0], [x0, Y, z1], [x0, Z, z1], [x0, Z, z0], o).quad([x1, Z, z1], [x1, Z, z0], [x0, Z, z0], [x0, Z, z1], o) : g.quad([-x0, Y, z1], [-x0, Y, z0], [-x0, Z, z0], [-x0, Z, z1], o).quad([-x0, Z, z1], [-x0, Z, z0], [-x1, Z, z0], [-x1, Z, z1], o); } // prettier-ignore
  }
  if (ridge && !side) crest(g, s, z0, z1, y + h, ridge);
  return g;
}
/** the slab of stone that closes a vault, taller than the roof, with flames at its edge; facing +z, its middle at z = 0 */
export function gable(g, s, w, h, t = 0.34) {
  const P = SHELL.map(([a, b]) => [a * w * 0.53, b * h * 1.05]), O = [[w * 0.56, -0.12], ...P, [0, h * 1.2], ...P.map(([x, y]) => [-x, y]).reverse(), [-w * 0.56, -0.12]]; // prettier-ignore
  skin(g, s, 'tier').plate(O, 0, t);
  if (!g.fine) return g;
  skin(g, s, 'top');
  const leaf = (k) => (g) => (
    antefix(g, s, w * 0.13, h * k, { t: t * 0.6 }),
    g.turn(180),
    antefix(g, s, w * 0.13, h * k, { t: t * 0.6 })
  );
  for (const q of [1, -1]) for (let i = 1; i < 6; i++) leaf(0.2)(g.push().move(q * SHELL[i][0] * w * 0.52, SHELL[i][1] * h * 1.04, 0).roll(-q * (70 - i * 11))).pop(); // prettier-ignore
  g.at(0, h * 1.1, 0, 0, 1, leaf(0.34));
  return g;
}
/** A long room w wide (outside) from z0 to z1 along the z axis, its floor at y, walls H high and t thick under a vault h high.
 *  right, left: openings [{ z, kind: 'window' | 'blind' | 'door' | 'false', w, h, y, n, ... for portal() }], or null for no wall; caps: gable slabs at [z0, z1]; roof: false leaves it open to the sky; foot: height of the plinth under it */
export function nave(
  g,
  s,
  {
    w,
    z0,
    z1,
    y = 0,
    H = 3,
    t = 0.6,
    h = w * 0.55,
    right = [],
    left = [],
    caps = [0, 1],
    roof = true,
    foot = y,
    ridge = 0.5,
    out = 0.3,
    floor = 'slabs',
    corn = 0.55,
  },
) {
  const l = z1 - z0, zm = (z0 + z1) / 2; // prettier-ignore
  for (const [q, L] of [
    [1, right],
    [-1, left],
  ]) {
    if (!L) continue;
    g.at((q * w) / 2, 0, zm, q * 90, 1, (g) => {
      const O = L.map((o) => ({
        kind: 'window',
        w: 0.9,
        h: 1.25,
        y: o.kind === 'door' || o.kind === 'false' ? 0 : 0.95,
        n: o.y === 0 ? 0 : 5,
        ...o,
        x: -q * (o.z - zm),
      }));
      const [mat, colour, o] = s.wall;
      g.at(0, y, 0, 0, 1, (g) => {
        wall(g, l, H, t, O.filter((q) => q.kind !== 'blind' && q.kind !== 'false'), { mat, colour, o: { glow: 0.8, ...o }, inside: [mat, colour, { ...o, glow: 0.1 }] }); // prettier-ignore
        for (const e of O) g.at(e.x, e.y, 0, 0, 1, (g) => (e.kind === 'door' || e.kind === 'false' ? portal(g, s, e.w, e.h, { ...e, blind: e.kind === 'false' }) : windowOf(g, s, e.w, e.h, { n: e.n, blind: e.kind === 'blind', t }))); // prettier-ignore
        skin(g, s, 'wall');
        const D = O.filter((e) => e.y < 0.05).sort((a, b) => a.x - b.x), S = []; // prettier-ignore
        let a = -l / 2;
        for (const e of D) (S.push([a, e.x - e.w * 1.15]), (a = e.x + e.w * 1.15));
        S.push([a, l / 2]);
        if (g.fine)
          for (const [a, b] of S) if (b - a > 0.2) g.at((a + b) / 2, 0, 0, 0, 1, (g) => band(g, b - a, FOOT(0.5, 0.16)));
        skin(g, s, 'carve');
        band(g, l, CORNICE(corn, out * 1.1), H - corn * 0.75);
      });
      if (foot > 0.05) (skin(g, s, 'low'), band(g, l + out * 1.2, FOOT(foot, out * 1.6).map(([a, b]) => [a + out * 0.6, b]), y - foot)); // prettier-ignore
      if (foot > 0.05) g.quad([-l / 2, y, out * 0.6], [l / 2, y, out * 0.6], [l / 2, y, 0], [-l / 2, y, 0]);
    });
  }
  if (floor && g.fine) g.ink(floor, s.low[1], { age: 0.4 }).flat([[-w / 2, z0], [w / 2, z0], [w / 2, z1], [-w / 2, z1]], y); // prettier-ignore
  if (roof) {
    vault(g, s, w + out * 0.8, z0, z1, y + H + corn * 0.25, h, { ridge });
    if (caps[0]) g.at(0, y + H + corn * 0.25, z0, 0, 1, (g) => gable(g, s, w + out, h));
    if (caps[1]) g.at(0, y + H + corn * 0.25, z1, 0, 1, (g) => gable(g, s, w + out, h));
  } else if (g.fine) {
    skin(g, s, 'low');
    g.both((g) => g.box(w / 2 - t / 2, y + H + corn * 0.25, zm, t + 0.1, 0.02, l, { no: 'xXzZ' }));
  }
  return g;
}
/** a moulded plinth under everything between x0, x1 and z0, z1, h high from y, standing out by o */
export function plinth(g, s, x0, x1, z0, z1, h, o = 0.5, y = 0, n = 1) {
  skin(g, s, 'low');
  const plan = square(x1 - x0, z1 - z0);
  g.push().move((x0 + x1) / 2, y, (z0 + z1) / 2);
  for (let i = 0; i < n; i++) g.at(0, (h * i) / n, 0, 0, 1, (g) => g.courses(plan, FOOT(h / n, o * 0.45).slice(0, -1).map(([d, e]) => [d + o * (1 - 0.45) * (1 - i / n), e]))); // prettier-ignore
  return g.pop();
}
/** steps of whole stones down from y = h to 0, their top edge at z = 0: w wide, wider below, n of them */
export function stoneSteps(g, s, w, h, n = Math.ceil(h / 0.225), tread = 0.36, flare = 0.12) {
  // two steps together must stay under what a body steps over (0.46 m), or it is held at the third
  const m = Math.max(n, Math.ceil(h / 0.225));
  tread *= n / m;
  flare *= n / m;
  n = m;
  skin(g, s, 'low');
  if (!g.fine) return g.quad([-w / 2, 0, n * tread], [w / 2, 0, n * tread], [w / 2, h, 0], [-w / 2, h, 0]);
  for (let i = 0; i < n; i++) { const y = h - (h * (i + 1)) / n, k = h / n, b = w / 2 + i * flare, z = (i + 1) * tread; g.box(0, y, z / 2, b * 2, k, z, { no: 'z' }); } // prettier-ignore
  return g;
}
/** an open lotus of eight petals carved in a slab d wide */
export function lotusDisc(g, s, d) {
  skin(g, s, 'block');
  const C = new Carve(g, d, d, [0.08, 0.03]), r = d / 2; // prettier-ignore
  C.dot(0, r, r * 0.2, r * 0.2, 0.05);
  for (let i = 0; i < 16; i++) { const a = (i * PI) / 8, o = i & 1; C.leaf(cos(a) * r * 0.22, r + sin(a) * r * 0.22, a, r * (o ? 0.72 : 0.68), r * (o ? 0.1 : 0.17), o ? 0.02 : 0.035); } // prettier-ignore
  C.within(-r, 0, r, d, 0.02, (x, y) => (abs(hypot(x, y - r) - r * 0.95) < r * 0.03 ? 1 : 0));
  return C.draw((x, y) => hypot(x, y - r) < r * 0.99);
}
/** A bridge of the serpents: a cross of stone h high on short pillars; its deck reaches from z = -l to l, w either side of the middle, its arms a either side and b to front and back. steps: ends that have them, of 'fblr'; big: height of the hoods */
export function nagaBridge(
  g,
  s,
  { l = 10, w = 4.1, a = 10, b = 4, h = 1.5, big = 1.7, steps = 'f', hoods = 'fblr', flower = true, rail = 0.62, reach = 9 },
) {
  const P = [[w, l], [w, b], [a, b], [a, -b], [w, -b], [w, -l], [-w, -l], [-w, -b], [-a, -b], [-a, b], [-w, b], [-w, l]], k = h * 0.34; // prettier-ignore
  skin(g, s, 'low');
  g.push().move(0, h - k, 0).courses(P, [[-0.25, 0], [0, 0.04], [0, k * 0.3], [-0.1, k * 0.36], [-0.1, k * 0.52], [0.06, k * 0.62], [0.06, k]], { lid: false }).pop(); // prettier-ignore
  g.ink('slabs', s.low[1], { age: 0.45 }).flat(P.map(([x, z]) => [x * 1.001 + 0.06 * Math.sign(x), z * 1.001 + 0.06 * Math.sign(z)]), h); // prettier-ignore
  // the dark core, and the pillars in front of it
  skin(g, s, 'wall', { age: 0.85 }).push().courses(P.map(([x, z]) => [x - 0.8 * Math.sign(x), z - 0.8 * Math.sign(z)]), [[0, 0, 0.35], [0, h - k, 0.2]], { lid: false }).pop(); // prettier-ignore
  if (g.fine)
    for (let i = 0; i < P.length; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length], e = hypot(x1 - x0, z1 - z0), n = max(1, round(e / 1.9)); // prettier-ignore
      for (let j = 0; j < n; j++) { const t = j / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; skin(g, s, 'low').at(x - 0.32 * Math.sign(x), 0, z - 0.32 * Math.sign(z), 0, 1, (g) => g.courses(square(0.36), [[0.12, 0], [0.12, 0.14], [0.03, 0.22], [0, 0.28], [0, h - k - 0.22], [0.12, h - k - 0.08], [0.12, h - k]], { lid: false })); } // prettier-ignore
    }
  for (const [c, x, z, turn, e] of [['f', 0, l, 0, w], ['b', 0, -l, 180, w], ['r', a, 0, 90, b], ['l', -a, 0, -90, b]]) if (steps.includes(c)) g.at(x, 0, z + 0, turn, 1, (g) => stoneSteps(g, s, e * 1.35, h)); // prettier-ignore
  // rails round the four corners, a hood at each end
  for (const p of [1, -1]) for (const q of [1, -1]) {
    const e = 0.38;
    nagaRail(g, s, [[p * (w - e), h, q * (l - 0.7)], [p * (w - e), h, q * (b - e)], [p * (a - 0.7), h, q * (b - e)]], rail);
    if (hoods.includes(q > 0 ? 'f' : 'b')) g.at(p * (w - e), h, q * (l - 0.45), q > 0 ? 0 : 180, 1, (g) => g.nook((g) => nagaHood(g, s, q > 0 ? big : big * 0.72), reach));
    if (hoods.includes(p > 0 ? 'r' : 'l')) g.at(p * (a - 0.45), h, q * (b - e), p * 90, 1, (g) => g.nook((g) => nagaHood(g, s, big * 0.92), reach));
  } // prettier-ignore
  if (flower && g.close) lotusDisc(g.push().move(0, h + 0.004, 0).tilt(-90).move(0, -0.95, 0), s, 1.9).pop(); // prettier-ignore
  return g;
}
/** the broken top of a wall from x = -l/2 to l/2 at height y, its middle line at z = 0, t thick: loose courses up to h high, always the same for a seed */
export function broken(g, s, l, t, y, h = 0.8, seed = 1) {
  if (!g.fine) return g;
  let r = seed * 7919 + 13;
  const q = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let x = -l / 2, e = 0.4; x < l / 2 - 0.3;) {
    const b = min(l / 2 - x, 0.8 + q() * 0.9);
    e = max(0, min(1, e + (q() - 0.5) * 0.9));
    const k = floor((h * e) / 0.34) * 0.34;
    skin(g, s, q() < 0.3 ? 'low' : 'wall');
    if (k > 0.1) g.box(x + b / 2, y - 0.02, (q() - 0.5) * 0.14, b, k, t * (0.8 + q() * 0.25), { top: k > 0.5 ? 0.9 : 1 });
    x += b + 0.01;
  }
  return g;
}
/** a lion that sits upright and looks at +z, h high with its square base */
export function lion(g, s, h) {
  const u = h / 1.86;
  skin(g, s, 'block', { glow: 0.6 }).push().grow(u);
  g.box(0, 0, 0, 0.66, 0.16, 1.0);
  g.tube([[0, 0.4, -0.28, 0.25], [0, 0.72, -0.13, 0.27], [0, 1.0, 0.06, 0.29], [0, 1.2, 0.12, 0.25]], 12); // prettier-ignore
  // the mane: a collar like a shield round the face, with a rim of locks
  g.ball(0, 1.4, 0.1, 0.36, 0.42, 0.17, 14).ball(0, 1.16, 0.24, 0.27, 0.24, 0.12, 12);
  if (g.fine) for (let i = -5; i <= 5; i++) { const a = (i / 5) * 2.2; g.push().move(sin(a) * 0.33, 1.4 + cos(a) * 0.39, 0.12).roll((-a * 180) / PI).ball(0, 0, 0, 0.075, 0.12, 0.06, 6).pop(); } // prettier-ignore
  // the face: a broad brow, round eyes, a short muzzle with the jaws apart
  g.ball(0, 1.44, 0.22, 0.27, 0.26, 0.2, 12).ball(0, 1.42, 0.4, 0.2, 0.09, 0.13, 10).ball(0, 1.23, 0.36, 0.16, 0.055, 0.13, 9).ball(0, 1.49, 0.5, 0.075, 0.05, 0.05, 7); // prettier-ignore
  g.both((g) => {
    g.ball(0.115, 1.56, 0.38, 0.062, 0.058, 0.05, 8);
    g.tube(
      [
        [0.02, 1.6, 0.41, 0.02],
        [0.12, 1.65, 0.4, 0.04],
        [0.23, 1.6, 0.32, 0.015],
      ],
      5,
    );
    g.ball(0.22, 0.38, -0.12, 0.14, 0.27, 0.3, 9);
    g.tube(
      [
        [0.22, 0.2, 0.02, 0.08],
        [0.23, 0.2, 0.22, 0.09],
        [0.23, 0.19, 0.34, 0.06],
      ],
      7,
    );
    g.tube([[0.2, 1.0, 0.16, 0.12], [0.21, 0.7, 0.3, 0.09], [0.21, 0.3, 0.32, 0.08], [0.21, 0.21, 0.36, 0.095], [0.21, 0.19, 0.48, 0.06]], 8); // prettier-ignore
    if (g.close) for (const x of [0.05, 0.13]) g.box(x, 1.29, 0.46 - x * 0.4, 0.05, 0.06, 0.03);
  });
  if (g.fine) g.tube([[0, 0.3, -0.5, 0.06], [0, 0.8, -0.44, 0.05], [0, 1.15, -0.22, 0.05], [0, 1.4, -0.12, 0.03]], 6); // prettier-ignore
  return g.pop();
}
/** a wall across a nave at z = 0, w wide and H high with its floor at 0; door: { w, h } or null; dress: what portal() takes, or null for plain jambs. up: height of the wall closed above (to a pediment) */
export function front(g, s, w, H, door, dress, t = 0.6) {
  const [mat, colour, o] = s.wall;
  wall(g, w, H, t, door ? [{ x: 0, y: 0, w: door.w, h: door.h }] : [], { mat, colour, o: { glow: 0.8, ...o }, inside: [mat, colour, { ...o, glow: 0.1 }] }); // prettier-ignore
  if (dress) portal(g, s, door.w, door.h, dress);
  else if (door) jambs(g, s, door.w, door.h, 0.2, false);
  return g;
}

// ---- towers ----
/** plan of a tower of half width 1: a bay that stands out in the middle of each side, corners taken back in three steps */
export const REDENT = (() => {
  const C = [[0.36, 1.08], [0.36, 1], [0.66, 1], [0.66, 0.89], [0.78, 0.89], [0.78, 0.78]], D = C.slice(0, -1).map(([x, z]) => [z, x]).reverse(), Q = [...C, ...D]; // prettier-ignore
  const R = [];
  for (const [a, b, c, d] of [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]]) for (const [x, z] of Q) R.push([x * a + z * b, x * c + z * d]); // prettier-ignore
  return R;
})();
/** the shaft of a tower between y0 and y1, half width a, with a moulded foot and a capital under the first cornice */
export function shaft(g, s, a, y0, y1, { foot = 1.2, cap = 1.6, out = 0.32, hollow = 0 } = {}) {
  const P = [...FOOT(foot, out).map(([d, h]) => [d, y0 + h]), [0, y1 - cap], ...CORNICE(cap, out * 1.7).slice(1, -1).map(([d, h]) => [d, y1 - cap + h])]; // prettier-ignore
  skin(g, s, 'wall');
  const plan = REDENT.map(([x, z]) => [x * a, z * a]);
  if (hollow) return P;
  return g.courses(plan, P);
}
/** The tiers over a cell: from y, h high to the tip, a: half width of the lowest cornice; n: tiers; shape(t): half width at the share t of the height (1 at 0); bud: share of the height the lotus at the top takes; figures: carved guardians in the antefixes */
export function* tiers(
  g,
  s,
  a,
  y,
  h,
  { n = 5, shape = (t) => (1 - t ** 1.35) ** 0.8, bud = 0.16, ratio = 0.84, ruin = 0, figures = true, bulbs = 3, leafy = 1 } = {},
) {
  const H = h * (1 - bud), q = (1 - ratio) / (1 - ratio ** n); // prettier-ignore
  let Y = y, t = 0; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const th = H * q * ratio ** i, b = a * shape(t), u = t + (th / H) * 0.92, c = a * shape(min(0.97, u)), low = max(c * 0.9, b * 0.8); // prettier-ignore
    skin(g, s, 'tier');
    g.push().move(0, Y, 0);
    g.loft(
      [
        [b * 0.99, 0, 0.8],
        [low, 0.02, 0.7],
        [low, th * 0.42, 0.7],
      ],
      REDENT,
    );
    skin(g, s, 'top');
    g.loft([[low, th * 0.42, 0.7], [low * 1.03, th * 0.46], [low * 1.03, th * 0.52], [low * 1.0, th * 0.55, 0.7], [(low + c) * 0.52, th * 0.66], [c * 0.98, th * 0.72], [c * 0.98, th * 0.77], [c * 1.04, th * 0.8], [c * 1.04, th * 0.9], [c * 1.0, th * 0.93], [c * 1.0, th]], REDENT, { lid: i === n - 1 }); // prettier-ignore
    // what stands on the ledge: a shrine front in the middle, guardians beside it, leaves on the corners
    const e = b * 0.95, k = th * 0.86 * leafy; // prettier-ignore
    let m = i * 5 + 1;
    for (let r = 0; r < 4; r++)
      g.at(0, 0, 0, r * 90, 1, (g) => {
        const gone = () => (m = (m * 16807) % 2147483647) / 2147483647 < ruin;
        if (g.fine) {
          if (!gone()) {
            skin(g, s, 'carve', { age: 0.6 });
            g.box(0, 0, e * 1.0, e * 0.5, th * 0.4, e * 0.12);
            g.at(
              0,
              th * 0.34,
              e * 1.06,
              0,
              1,
              (g) => (skin(g, s, 'top'), antefix(g, s, e * 0.62, th * 0.8, { t: e * 0.14, figure: false })),
            );
            if (figures && i < 2)
              g.at(0, 0, e * 1.07, 0, 1, (g) => antefix(g, s, e * 0.24, th * 0.38, { t: e * 0.07, figure: true }));
          }
          skin(g, s, 'top');
          for (const [x, z, f, w] of [[0.5, 0.95, 1, 0], [-0.5, 0.95, 1, 0], [0.72, 0.86, 0.9, 14], [-0.72, 0.86, 0.9, -14], [0.81, 0.81, 1.08, 45]]) if (!gone()) g.at(x * e, 0, z * e * 1.02, w, 1, (g) => (skin(g, s, 'top'), antefix(g, s, min(k * f * 0.6, e * 0.3), k * f, { figure: figures && i < 2, t: k * 0.2 }))); // prettier-ignore
        } else skin(g, s, 'top').at(0, 0, e, 0, 1, (g) => antefix(g, s, e * 0.62, th * 0.95, { t: e * 0.12 }));
      });
    g.pop();
    Y += th;
    t += th / H;
    yield;
  }
  // the lotus: petals that open, bulbs one on another, a bud
  const r = a * shape(0.9) * 0.92, B = y + h - Y; // prettier-ignore
  skin(g, s, 'top');
  const P = [[r * 1.0, 0], [r * 1.12, B * 0.07], [r * 0.9, B * 0.12], [r * 0.62, B * 0.14]]; // prettier-ignore
  for (let i = 0; i < bulbs; i++) { const b = B * (0.14 + (0.74 * i) / bulbs), z = (B * 0.74) / bulbs, w = r * (0.98 - (i * 0.62) / bulbs); P.push([w * 0.62, b], [w * 0.95, b + z * 0.22], [w * 1.0, b + z * 0.45], [w * 0.86, b + z * 0.7], [w * 0.55, b + z * 0.86], [w * 0.5, b + z]); } // prettier-ignore
  P.push([r * 0.24, B * 0.89], [r * 0.2, B * 0.94], [0, B]);
  g.push().move(0, Y, 0).round(P, 16);
  if (g.fine)
    g.ring(12, (g) =>
      antefix(
        g
          .push()
          .move(0, -B * 0.02, r * 0.9)
          .tilt(24),
        s,
        r * 0.5,
        B * 0.2,
        { t: r * 0.12 },
      ).pop(),
    );
  return g.pop();
}
