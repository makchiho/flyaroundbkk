// What the places on the Andaman coast have in common: sand that runs out under the water, foam round the rocks, boats that rock at their
// ropes, ways on piles and rows of stalls. Heights are metres above the sea (`level: 0` in place.js).
import { boat } from './kit/town.js';
import { COPY } from './kit/mats.js';
import { within } from './karst-field.js';
const { sin, cos, max, min, hypot, atan2, PI, ceil, round, abs, floor } = Math;
const smooth = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hum = (x, z) => sin(x * 0.31 + 1.7 * sin(z * 0.13)) * sin(z * 0.27 + 1.3 * sin(x * 0.17));
/** height of a beach: level with y inside the outline, running out to `to` metres over `soft` metres beyond it */
export const beachAt =
  (poly, { y = 1.9, soft = 24, to = -2.6, dunes = 0.12 } = {}) =>
  (x, z) => {
    const d = within(poly, x, z);
    return (d >= 0 ? y + min(0.5, d * 0.03) : y + (to - y) * smooth(-2, soft, -d)) + dunes * hum(x, z) * smooth(-soft, 0, d);
  };
/** the sand of a beach as a part of the place. -> its height as a function of x, z */
export function sand(P, name, poly, o = {}) {
  const at = beachAt(poly, o),
    s = o.soft ?? 24,
    X = poly.map((p) => p[0]), Z = poly.map((p) => p[1]), x0 = min(...X) - s, x1 = max(...X) + s, z0 = min(...Z) - s, z1 = max(...Z) + s; // prettier-ignore
  P.part(name, { near: o.near ?? 200, close: 0 }, (g) => {
    const c = (o.cell ?? 2.5) * [3, 1, 1][g.level],
      nx = ceil((x1 - x0) / c),
      nz = ceil((z1 - z0) / c),
      id = new Int32Array((nx + 1) * (nz + 1)).fill(-1),
      low = (o.to ?? -2.6) + 0.02;
    g.push()
      .ink('sand', o.colour ?? 0xe9dcc0, { age: 0 })
      .base(0);
    const v = (i, j) => {
      const k = j * (nx + 1) + i;
      if (id[k] < 0) {
        const x = x0 + i * c, z = z0 + j * c, a = at(x + 0.5, z) - at(x - 0.5, z), b = at(x, z + 0.5) - at(x, z - 0.5); // prettier-ignore
        id[k] = g.v([x, at(x, z), z], [-a, 1, -b], x, -z);
      }
      return id[k];
    };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        if (at(x0 + (i + 0.5) * c, z0 + (j + 0.5) * c) < low) continue;
        const a = v(i, j), b = v(i, j + 1), d = v(i + 1, j + 1), e = v(i + 1, j); // prettier-ignore
        g.face(a, b, d);
        g.face(a, d, e);
      }
    g.pop();
  });
  return at;
}
/** white water along the line where a body (js/th/karst-field.js) or a beach meets the sea: f(x, z) > 0 is land. box: [x0, z0, x1, z1] */
export function foam(P, name, f, [x0, z0, x1, z1], { cell = 1.5, wide = 0.9, y = 0.04, near = 260 } = {}) {
  P.part(name, { near, close: 0, solid: false }, (g) => {
    if (!g.level) return;
    const nx = ceil((x1 - x0) / cell), nz = ceil((z1 - z0) / cell), V = new Float32Array((nx + 1) * (nz + 1)); // prettier-ignore
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) V[j * (nx + 1) + i] = f(x0 + i * cell, z0 + j * cell);
    g.push().ink('sand', 0xffffff, { p: 1, age: 0 }).base(y);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * (nx + 1) + i, q = [V[k], V[k + 1], V[k + nx + 2], V[k + nx + 1]], C = [[0, 0], [1, 0], [1, 1], [0, 1]], cut = []; // prettier-ignore
        for (let e = 0; e < 4; e++) {
          const a = q[e], b = q[(e + 1) & 3]; // prettier-ignore
          if (a > 0 === b > 0) continue;
          const t = a / (a - b), A = C[e], B = C[(e + 1) & 3]; // prettier-ignore
          cut.push([x0 + (i + A[0] + (B[0] - A[0]) * t) * cell, z0 + (j + A[1] + (B[1] - A[1]) * t) * cell]);
        }
        if (cut.length < 2) continue;
        const gx = q[1] + q[2] - q[0] - q[3], gz = q[2] + q[3] - q[0] - q[1], l = hypot(gx, gz) || 1; // prettier-ignore
        let [a, b] = cut;
        const ox = -gx / l,
          oz = -gz / l; // out to the sea
        if ((b[0] - a[0]) * oz - (b[1] - a[1]) * ox > 0) [a, b] = [b, a];
        const P_ = (p, d) => [p[0] + ox * d, y, p[1] + oz * d];
        g.quad(P_(a, -0.5), P_(b, -0.5), P_(b, wide), P_(a, wide), { U: [[a[0], a[1]], [b[0], b[1]], P_(b, wide).filter((_, m) => m !== 1), P_(a, wide).filter((_, m) => m !== 1)], N: [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], E: [[0, 0, 0, 9], [0, 0, 0, 9], [0, 0, 1, 9], [0, 0, 1, 9]] }); // prettier-ignore
      }
    g.pop();
  });
}
// ---- boats ----
const GAY = [0x2f7fb8, 0xd8452f, 0x2f9a62, 0xe8b02c, 0xf2f0e8, 0x7a3f9a, 0x1f9aa6, 0xe0708a];
/** long-tail boat of the south, 11 m, bow to +z; ink COPY: its colour */
export const longtail = (g) => boat(g, 11, { kind: 'longtail', colour: COPY, wood: 0x8a5a34 });
/** white speedboat with an awning, bow to +z */
export function speedboat(g, l = 10) {
  const w = l * 0.27, n = g.sides(12, 6), up = 1.05; // prettier-ignore
  const half = (t) => (w / 2) * (t < 0.55 ? 1 : 1 - ((t - 0.55) / 0.45) ** 2.2), sheer = (t) => up + 0.35 * t * t, keel = (t) => -0.35 + 1.1 * max(0, (t - 0.7) / 0.3) ** 2; // prettier-ignore
  const side = (s) => (u, v) => {
    const t = s > 0 ? 1 - u : u, y = keel(t) + (sheer(t) - keel(t)) * v; // prettier-ignore
    return [s * half(t) * (0.35 + 0.65 * min(1, v * 1.7)), y, (t - 0.5) * l];
  };
  g.push().ink('glaze', 0xf4f4f0);
  g.sheet(side(1), n, 3).sheet(side(-1), n, 3);
  g.quad([-w / 2, sheer(0), -l / 2], [w / 2, sheer(0), -l / 2], [w * 0.18, -0.35, -l / 2], [-w * 0.18, -0.35, -l / 2]);
  g.ink('plain', 0xd8d4c8).flat([...Array.from({ length: n + 1 }, (_, i) => [half(i / n) * 0.96, (i / n - 0.5) * l]), ...Array.from({ length: n + 1 }, (_, i) => [-half(1 - i / n) * 0.96, (0.5 - i / n) * l])], 0.75); // prettier-ignore
  g.ink('glaze', COPY).both((g) => g.tube(Array.from({ length: n + 1 }, (_, i) => [half(i / n) * 1.0, sheer(i / n) - 0.14, (i / n - 0.5) * l, 0.07]), 5)); // prettier-ignore
  if (g.fine) for (const s of [-1, 1]) g.ink('plain', 0xe8e4d8).box(s * w * 0.32, 0.75, -l * 0.08, 0.45, 0.45, l * 0.5); // prettier-ignore
  g.ink('steel').both((g) => { for (const z of [-l * 0.36, -l * 0.1, l * 0.14]) g.tube([[w * 0.44, 0.9, z, 0.025], [w * 0.42, 2.55, z, 0.025]], 5); }); // prettier-ignore
  g.ink('glaze', 0xf4f4f0).box(0, 2.55, -l * 0.11, w * 0.94, 0.09, l * 0.56, { under: true });
  g.ink('glass').quad(
    [-w * 0.42, 1.2, l * 0.2],
    [w * 0.42, 1.2, l * 0.2],
    [w * 0.36, 1.85, l * 0.12],
    [-w * 0.36, 1.85, l * 0.12],
  );
  for (const x of [-0.5, 0.5]) g.ink('metal', 0x20262c).box(x, 0.35, -l / 2 - 0.3, 0.42, 1.0, 0.5, { under: true, top: 0.8 });
  return g.pop();
}
/** a tour boat with an upper deck, 17 m */
export function tourboat(g, l = 17) {
  const w = l * 0.24;
  g.push();
  speedboat(g.push().size(1.15, 1.5, 1), l);
  g.pop();
  g.ink('plain', 0xf0eee6).box(0, 1.1, -l * 0.1, w * 0.9, 0.12, l * 0.66, { under: true });
  g.ink('steel').both((g) => { for (let i = 0; i < 6; i++) g.tube([[w * 0.44, 1.2, l * (-0.4 + i * 0.12), 0.03], [w * 0.44, 5.9, l * (-0.4 + i * 0.12), 0.03]], 5); }); // prettier-ignore
  g.ink('glaze', COPY).box(0, 5.9, -l * 0.1, w * 0.98, 0.1, l * 0.66, { under: true });
  return g.pop();
}
const MODEL = { longtail, speedboat, tourboat };
/** Boats that lie at anchor and rock: rows [x, z, turn, colour?, size?]. aground: metres they have been run up the beach */
export function fleet(P, name, kind, rows, { near = 90, far = 1600, draught = 0 } = {}) {
  const put = rows.map(([x, z, a, c, s], i) => [x, draught, z, a, s ?? 1, c ?? GAY[(i * 5 + round(abs(x))) % GAY.length]]),
    set = P.copies(name, { near, far, close: 0 }, MODEL[kind], put);
  P.tick?.((dt, eye, time) => {
    put.forEach((p, i) => {
      if (hypot(p[0] - eye.x, p[2] - eye.z) > 140) return;
      const t = time * 0.9 + i * 1.7;
      set.set?.(i, [p[0] + 0.12 * sin(t * 0.31), p[1] + 0.055 * sin(t) + 0.03 * sin(t * 1.9 + 1), p[2] + 0.12 * cos(t * 0.27), p[3] + 2.2 * sin(t * 0.37 + i), p[4], p[5]]); // prettier-ignore
    });
  });
  // one cannot walk or steer through them
  P.bump({ boxes: put.map(([x, , z, a, s]) => [x, z, a, (kind === 'tourboat' ? 2 : kind === 'speedboat' ? 1.3 : 0.75) * s, ({ longtail: 5, speedboat: 4.8, tourboat: 8 })[kind] * s, -1, 1]) }); // prettier-ignore
  return set;
}
/** floats on a rope round something one must not come near: line of [x, z] */
export function buoys(P, name, line, every = 3, colour = 0xe8641e) {
  const rows = [];
  line.forEach((a, i) => {
    const b = line[i + 1];
    if (!b) return;
    const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / every)); // prettier-ignore
    for (let k = 0; k < n; k++) rows.push([a[0] + ((b[0] - a[0]) * k) / n, 0, a[1] + ((b[1] - a[1]) * k) / n, 0, 1, colour]);
  });
  P.copies(name, { near: 60, far: 420 }, (g) => g.ink('plain', COPY).ball(0, 0.06, 0, 0.2, 0.17, 0.2, 9), rows);
}
// ---- ways and stalls ----
/** A way on piles along points [x, y, z], its floor at y. o: w, mat, rail: 'steel' | 'rope' | 0, sides: [-1, 1] which have one, down(x, z): what the piles stand on, piles: metres between */
export function walkway(
  g,
  line,
  {
    w = 1.8,
    mat = 'concrete',
    colour,
    rail = 'steel',
    sides = [-1, 1],
    down = () => -3,
    piles = 3.2,
    thick = 0.22,
    age = 0.5,
    pile = 0.24,
  } = {},
) {
  const Q = [];
  line.forEach((a, i) => {
    const b = line[i + 1];
    if (!b) return void Q.push(a);
    const l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = max(1, round(l / piles)); // prettier-ignore
    for (let k = 0; k < n; k++) Q.push([0, 1, 2].map((e) => a[e] + ((b[e] - a[e]) * k) / n));
  });
  const N = Q.map((_, i) => {
    const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]) || 1; // prettier-ignore
    return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l];
  });
  const at = (i, s, y = 0) => [Q[i][0] + N[i][0] * s, Q[i][1] + y, Q[i][2] + N[i][1] * s];
  g.push();
  for (let i = 0; i + 1 < Q.length; i++) {
    const A = Q[i], B = Q[i + 1], run = hypot(B[0] - A[0], B[2] - A[2]), rise = B[1] - A[1], n = g.fine && abs(rise) / run > 0.28 ? max(1, round(abs(rise) / 0.18)) : 1; // prettier-ignore
    g.ink(mat, colour, { age, q: mat === 'teak' ? 1 : 0 });
    const L = (s, t, y) => { const a = at(i, s), b = at(i + 1, s); return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]; }; // prettier-ignore
    for (let k = 0; k < n; k++) {
      // steps where it is steep, else one slab
      const t0 = k / n, t1 = (k + 1) / n, y0 = n > 1 ? A[1] + (rise * (k + (rise > 0 ? 1 : 0))) / n : A[1], y1 = n > 1 ? y0 : B[1], h = w / 2; // prettier-ignore
      g.quad(L(h, t0, y0), L(h, t1, y1), L(-h, t1, y1), L(-h, t0, y0));
      if (!g.fine) continue;
      const u0 = y0 - thick, u1 = y1 - thick; // prettier-ignore
      g.quad(L(h, t0, u0), L(h, t1, u1), L(h, t1, y1), L(h, t0, y0)).quad(
        L(-h, t1, u1),
        L(-h, t0, u0),
        L(-h, t0, y0),
        L(-h, t1, y1),
      );
      if (n > 1) g.quad(...(rise > 0 ? [L(h, t0, u0), L(-h, t0, u0), L(-h, t0, y0), L(h, t0, y0)] : [L(-h, t1, u0), L(h, t1, u0), L(h, t1, y0), L(-h, t1, y0)])); // prettier-ignore
    }
    if (pile && g.fine) {
      g.ink(mat === 'teak' ? 'bark' : 'concrete', mat === 'teak' ? 0x6a5a48 : undefined, { age: 0.8 });
      for (const s of [-1, 1]) {
        const p = at(i, s * (w / 2 - 0.15), -thick), d = down(p[0], p[2]); // prettier-ignore
        if (p[1] > d) g.tube([[p[0], d, p[2], pile / 2], [p[0], p[1], p[2], pile / 2]], 6); // prettier-ignore
      }
    }
  }
  if (rail && g.shows(0.05))
    for (const s of sides) {
      const o = s * (w / 2 - 0.06);
      g.ink(rail === 'rope' ? 'teak' : 'metal', rail === 'rope' ? 0x7a5a3a : 0xd8d8d2, { age: 0.45 });
      for (let i = 0; i < Q.length; i++) if (g.fine) g.tube([[...at(i, o), 0.03], [...at(i, o, 1.05), 0.03]], 5); // prettier-ignore
      g.ink(rail === 'rope' ? 'rope' : 'metal', rail === 'rope' ? undefined : 0xd8d8d2, { age: 0.45 });
      for (const y of rail === 'rope' ? [1.02, 0.6] : [1.05, 0.55]) g.tube(Q.map((_, i) => [...at(i, o, y - (rail === 'rope' ? 0.05 : 0)), rail === 'rope' ? 0.022 : 0.028]), 5); // prettier-ignore
    }
  return g.pop();
}
const WARES = [0xf3e6d0, 0xe8a94a, 0xd06a5a, 0x3fa0a8, 0xf0c8c0, 0x7a5aa0, 0x2f6fae, 0xf4f0e6];
/** Stalls with souvenirs under one roof along points [x, z]: tables of shells, sarongs and hats behind. face: 1 they sell to the right of the way, -1 to the left */
export function stalls(g, line, y, { depth = 2.6, h = 2.5, colour = 0x3a7a9a, face = 1, seed = 1, mat = 'iron' } = {}) {
  let s = seed * 97 + 5;
  const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), turn = (atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI; // prettier-ignore
    g.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, turn + (face < 0 ? 180 : 0), 1, (g) => {
      const d = depth / 2, n = max(1, round(l / 2.4)); // prettier-ignore
      g.ink('metal', 0x7a7c78, { age: 0.6 });
      if (g.fine) for (let k = 0; k <= n; k++) g.box(-l / 2 + (l * k) / n, 0, d - 0.1, 0.06, h - 0.25, 0.06).box(-l / 2 + (l * k) / n, 0, -d + 0.1, 0.06, h + 0.2, 0.06); // prettier-ignore
      g.ink(mat, colour, { p: 1, age: 0.45 }).quad([-l / 2 - 0.1, h - 0.25, d + 0.5], [l / 2 + 0.1, h - 0.25, d + 0.5], [l / 2 + 0.1, h + 0.25, -d - 0.2], [-l / 2 - 0.1, h + 0.25, -d - 0.2]); // prettier-ignore
      g.ink('cloth', 0x2f5a78).quad([l / 2, 0.1, -d], [-l / 2, 0.1, -d], [-l / 2, h + 0.1, -d], [l / 2, h + 0.1, -d]);
      g.ink('cloth', [0xe8e2d0, 0xc86a4a, 0x4a8aa0][floor(dice() * 3)]).box(0, 0, d - 0.55, l - 0.2, 0.78, 0.9, { top: 1 });
      if (!g.fine) return;
      g.solid(false);
      const m = floor(l / 0.42);
      for (let k = 0; k < m; k++) {
        const x = -l / 2 + 0.3 + ((l - 0.6) * k) / max(1, m - 1); // prettier-ignore
        for (const z of [d - 0.75, d - 0.35]) {
          const c = WARES[floor(dice() * WARES.length)], q = dice(); // prettier-ignore
          if (q < 0.4) g.ink('plain', c).ball(x, 0.84, z, 0.09 + 0.05 * q, 0.07, 0.1, 6);
          else g.ink('plain', c).box(x, 0.78, z, 0.26, 0.05 + 0.12 * q, 0.24);
        }
      }
      // sarongs and shirts on a line
      for (let k = 0; k < floor(l / 0.62); k++) g.ink('cloth', WARES[floor(dice() * WARES.length)], { p: 0.1 }).plate([[-0.25, 0], [0.25, 0], [0.25, 0.95], [-0.25, 0.95]].map(([X, Y]) => [X - l / 2 + 0.4 + k * 0.62, Y + h - 1.15]), -d + 0.25, 0); // prettier-ignore
      g.solid(true);
    });
  }
}
