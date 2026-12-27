// A way of flagstones as they lie before old temples: laid across in courses, no two alike, worn dark and smooth where everybody walks, broken at the edges.
import { dice } from '../kit/ruins.js';
const { abs, hypot, max, min, round } = Math;
const shade = (c, k) => [16, 8, 0].reduce((s, b) => s | (max(0, min(255, round(((c >> b) & 255) * k))) << b), 0);
/** lines: [[[x, z], ...], ...], stretches with corners; where one crosses another, the first one keeps its stones. They carry whoever walks there */
export function flags(P, name, lines, width, { seed = 1, lift = 0.09, colour = 0xa2968a, near = 90, close = 16 } = {}) {
  const S = lines.flatMap((l, k) => l.slice(1).map((b, i) => {
    const a = l[i], L = hypot(b[0] - a[0], b[1] - a[1]);
    return { a, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], from: 0, to: L + (i + 2 < l.length ? width / 2 : 0), k };
  })); // prettier-ignore
  const taken = (x, z, n) => S.slice(0, n).some(({ a, u, from, to }) => { const p = x - a[0], q = z - a[1], s = p * u[0] + q * u[1]; return s > from && s < to && abs(p * u[1] - q * u[0]) < width / 2; }); // prettier-ignore
  P.part(name, { near, close, far: 420, solid: false }, (g) => {
    if (!g.level) return lines.forEach((l) => P.path(g, l, width, { mat: 'granite', colour: shade(colour, 0.92), ink: { age: 0.5 }, lift, step: 8 }));
    for (const l of lines) P.path(g, l, width - 0.08, { mat: 'gravel', colour: 0x5e574c, ink: { age: 0.7 }, lift: lift - 0.034, step: 4 });
    S.forEach(({ a, u, to }, n) => {
      const q = dice(seed * 101 + n), at = (s, w, h) => { const x = a[0] + u[0] * s + u[1] * w, z = a[1] + u[1] * s - u[0] * w; return [x, P.ground(x, z) + lift + h, z]; }; // prettier-ignore
      for (let s = 0; s < to - 0.2; ) {
        const d = min(0.52 + 0.36 * q(), to - s), c = q() < 0.45 ? 3 : 4, W = [-width / 2 + (q() - 0.5) * 0.12]; // prettier-ignore
        for (let i = 1; i < c; i++) W.push(-width / 2 + (width * (i + (q() - 0.5) * 0.5)) / c);
        W.push(width / 2 + (q() - 0.5) * 0.12);
        for (let i = 0; i < c; i++) {
          const m = (W[i] + W[i + 1]) / 2, out = abs(m) / (width / 2), edge = i === 0 ? -1 : i === c - 1 ? 1 : 0, r = q(), tone = 1.08 - 0.24 * (1 - out) + (q() - 0.5) * 0.15, h = (q() - 0.5) * 0.01, cut = 0.1 + 0.22 * q(), first = q() < 0.5; // prettier-ignore
          if (taken(...((p) => [p[0], p[2]])(at(s + d / 2, m, 0)), n) || (edge && r < 0.07)) continue;
          const j = 0.011, x0 = W[i] + j, x1 = W[i + 1] - j, s0 = s + j, s1 = s + d - j;
          // corners of the stone; at the edge now and then one has broken off
          const Q = [[s0, x0], [s0, x1], [s1, x1], [s1, x0]]; // prettier-ignore
          if (edge && r < 0.32) Q[edge > 0 ? (first ? 1 : 2) : first ? 0 : 3][1] -= edge * cut;
          const V = Q.map(([s, w]) => at(s, w, h)), from = g.i;
          g.ink('granite', shade(r > 0.9 ? 0x9a7f6c : colour, tone), { age: 0.25 + 0.45 * out }).quad(...V, { U: Q.map(([s, w]) => [w + n * 3.1, s]) });
          g.tread.push([from, g.i]);
          if (g.close) for (let k = 0; k < 4; k++) { const A = V[k], B = V[(k + 1) % 4]; g.quad([A[0], A[1] - 0.04, A[2]], [B[0], B[1] - 0.04, B[2]], B, A, { ao: 0.6 }); } // prettier-ignore
        }
        s += d;
      }
    });
  }); // prettier-ignore
}
