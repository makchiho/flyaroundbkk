// What the places on the Andaman coast have in common: sand that runs out under the water, foam round the rocks, boats that rock at their
// ropes, ways on piles and rows of stalls. Heights are metres above the sea (`level: 0` in place.js).
import { fishes } from './andaman-wall.js';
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
/** the sand of a beach as a part of the place. -> its height as a function of x, z. land: the ground of the country is the beach itself (a pad with
 *  soil 8 in place.js): it knows waves, wet sand and footprints; nothing is drawn here */
export function sand(P, name, poly, o = {}) {
  if (o.land && !P.flat) return P.ground;
  const at = beachAt(poly, o),
    s = o.soft ?? 24,
    X = poly.map((p) => p[0]), Z = poly.map((p) => p[1]), x0 = min(...X) - s, x1 = max(...X) + s, z0 = min(...Z) - s, z1 = max(...Z) + s; // prettier-ignore
  P.part(name, { near: o.near ?? 200, close: 0 }, (g) => {
    const c = (o.cell ?? 2.5) * [4, 1, 1][g.level],
      nx = ceil((x1 - x0) / c),
      nz = ceil((z1 - z0) / c),
      id = new Int32Array((nx + 1) * (nz + 1)).fill(-1),
      low = o.to ?? (P.flat ? -2.58 : -0.22); // further out the land lies as deep, and knows how it looks through water
    g.push()
      .ink('sand', o.colour ?? 0xe9dcc0, { age: 0 })
      .base(0);
    const v = (i, j) => {
      const k = j * (nx + 1) + i;
      if (id[k] < 0) {
        let x = x0 + i * c, z = z0 + j * c, a, b; // prettier-ignore
        // the outermost corners move in to the line where the sheet ends, so that its edge is no staircase
        for (let t = 0; t < 3; t++) {
          a = at(x + 0.5, z) - at(x - 0.5, z);
          b = at(x, z + 0.5) - at(x, z - 0.5);
          const lack = low - at(x, z), l = a * a + b * b; // prettier-ignore
          if (lack <= 0 || l < 1e-6) break;
          const m = min(lack / l, c / Math.sqrt(l));
          x += a * m;
          z += b * m;
        }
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
/** white water along the line where a body (js/th/karst-field.js) or a beach meets the sea: f(x, z) > 0 is land. box: [x0, z0, x1, z1];
 *  sand(x, z): height of the beach, where the waves of the land run up and no strip is wanted */
export function foam(P, name, f, [x0, z0, x1, z1], { cell = 1.5, wide = 1.5, y = 0.2, near = 260, sand = null } = {}) {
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
        if (cut.length < 2 || sand?.(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell) > -0.6) continue;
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
export function speedboat(g, l = 10, band = COPY) {
  const w = l * 0.27, n = g.sides(12, 6), up = 1.05; // prettier-ignore
  const half = (t) => (w / 2) * (t < 0.55 ? 1 : 1 - ((t - 0.55) / 0.45) ** 2.2), sheer = (t) => up + 0.35 * t * t, keel = (t) => -0.35 + 1.1 * max(0, (t - 0.7) / 0.3) ** 2; // prettier-ignore
  // the section: from the keel out to the chine, from there up to the rail; blue against weed a hand over the water, white above
  const chine = (t) => keel(t) + 0.32 * min(1, (1 - t) * 3 + 0.25), wet = (t) => max(0.03, (0.13 - chine(t)) / (sheer(t) - chine(t))); // prettier-ignore
  const bottom = (s) => (u, q) => { const t = s > 0 ? 1 - u : u; return [s * half(t) * 0.84 * q, keel(t) + (chine(t) - keel(t)) * q ** 1.15, (t - 0.5) * l]; }; // prettier-ignore
  const side = (s, up) => (u, q) => {
    const t = s > 0 ? 1 - u : u, v = up ? wet(t) + (1 - wet(t)) * q : wet(t) * q, y = chine(t) + (sheer(t) - chine(t)) * v; // prettier-ignore
    return [s * half(t) * (0.84 + 0.16 * min(1, v * 1.6)), y, (t - 0.5) * l];
  };
  g.push().ink('glaze', 0x24506e, { age: 0.3 });
  for (const s of [1, -1]) g.sheet(bottom(s), n, 2).sheet(side(s, false), n, 1);
  g.tri([w * 0.42, chine(0), -l / 2], [0, keel(0), -l / 2], [-w * 0.42, chine(0), -l / 2]);
  if (g.fine) {
    // keel and lift strakes, legs and screws of the engines: what one sees who dives below
    const along = (x, a, b, r) => g.tube(Array.from({ length: 9 }, (_, i) => { const t = a + ((b - a) * i) / 8, q = x / 0.84; return [half(t) * x, keel(t) + (chine(t) - keel(t)) * abs(q) ** 1.15 - 0.01, (t - 0.5) * l, r]; }), 4); // prettier-ignore
    along(0, 0.02, 0.97, 0.035);
    for (const m of [-1, 1]) (along(m * 0.36, 0.03, 0.86, 0.022), along(m * 0.62, 0.03, 0.82, 0.022));
    for (const x of [-0.5, 0.5]) {
      const z = -l / 2 - 0.34;
      g.ink('metal', 0x20262c).box(x, -0.62, z, 0.09, 1.0, 0.26, { top: 1.3 }).box(x, -0.2, z - 0.06, 0.26, 0.025, 0.46, { under: true }); // prettier-ignore
      g.tube([[x, -0.52, z + 0.22, 0.02], [x, -0.52, z + 0.08, 0.075], [x, -0.52, z - 0.16, 0.06], [x, -0.52, z - 0.3, 0.02]], 8); // prettier-ignore
      for (let k = 0; k < 3; k++) { const a = (k * 2 * PI) / 3 + x, c = cos(a), d = sin(a); for (const f of [1, -1]) g.ink('steel', 0xa8acac).quad(...[[0.05, -0.05, 0.02], [0.2, -0.08, 0.05], [0.2, 0.08, -0.05], [0.05, 0.05, -0.02]][f > 0 ? 'slice' : 'reverse']().map(([r, h, e]) => [x + r * c - h * d, -0.52 + r * d + h * c, z - 0.24 + e])); } // prettier-ignore
    }
  }
  g.ink('glaze', 0xf4f4f0).sheet(side(1, true), n, 2).sheet(side(-1, true), n, 2);
  g.quad([-w / 2, sheer(0), -l / 2], [w / 2, sheer(0), -l / 2], [w * 0.42, chine(0), -l / 2], [-w * 0.42, chine(0), -l / 2]);
  g.ink('plain', 0xd8d4c8).flat([...Array.from({ length: n + 1 }, (_, i) => [half(i / n) * 0.96, (i / n - 0.5) * l]), ...Array.from({ length: n + 1 }, (_, i) => [-half(1 - i / n) * 0.96, (0.5 - i / n) * l])], 0.75); // prettier-ignore
  g.ink('glaze', band).both((g) => g.tube(Array.from({ length: n + 1 }, (_, i) => [half(i / n) * 1.0, sheer(i / n) - 0.14, (i / n - 0.5) * l, 0.07]), 5)); // prettier-ignore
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
    set = P.copies(name, { near, far, close: 0, rock: 140 }, MODEL[kind], put);
  // one cannot walk or steer through them
  const [w, l, top = 1] = { longtail: [0.75, 5], speedboat: [1.3, 4.8], tourboat: [2, 8, 1.13], ferry: [3.4, 15] }[kind];
  P.bump({ boxes: put.map(([x, , z, a, s]) => [x, z, (a * PI) / 180, w * s, l * s, -1, top]) });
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
  P.copies(name, { near: 30, close: 7, far: 420 }, (g) => g.ink('plain', COPY).ball(0, 0.06, 0, 0.2, 0.17, 0.2, g.fine ? 22 : g.level ? 12 : 6), rows);
  // the rope hangs a little under the water from float to float
  P.part(name + ' rope', { near: 50, close: 0, solid: false }, (g) => {
    if (!g.level) return;
    const end = line.at(-1);
    g.ink('plain', 0xd8c890, { age: 0.5 }).tube([...rows, [end[0], 0, end[1]]].flatMap(([x, , z], i, A) => { const b = A[i + 1]; return b ? [[x, -0.05, z, 0.013], [(x + b[0]) / 2, -0.24, (z + b[2]) / 2, 0.013]] : [[x, -0.05, z, 0.013]]; }), 3, { caps: false }); // prettier-ignore
  });
}
// ---- ways and stalls ----
/** A way on piles along points [x, y, z], its floor at y. o: w, mat, rail: 'steel' | 'rope' | 0, sides: [-1, 1] which have one, down(x, z): what the piles stand on, piles: metres between;
 *  only(x, z): draw but the stretches whose middle lies there, so that a long way can be cut into parts and looks the same */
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
    only,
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
    if (only && !only((Q[i][0] + Q[i + 1][0]) / 2, (Q[i][2] + Q[i + 1][2]) / 2)) continue;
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
        if (p[1] > d) g.tube([[p[0], d, p[2], pile / 2], [p[0], p[1], p[2], pile / 2]], 6, { caps: false }); // prettier-ignore
      }
    }
  }
  // the stretches of rail that are to be drawn: from which point to which
  const runs = only ? [] : [[0, Q.length - 1]];
  if (only)
    for (let i = 0; i + 1 < Q.length; i++) {
      if (!only((Q[i][0] + Q[i + 1][0]) / 2, (Q[i][2] + Q[i + 1][2]) / 2)) continue;
      if (runs.at(-1)?.[1] === i) runs.at(-1)[1] = i + 1;
      else runs.push([i, i + 1]);
    }
  if (rail && g.shows(0.05))
    for (const s of sides) {
      const o = s * (w / 2 - 0.06);
      g.ink(rail === 'rope' ? 'teak' : 'metal', rail === 'rope' ? 0x7a5a3a : 0xd8d8d2, { age: 0.45 });
      for (let i = 0; i < Q.length; i++) if (g.fine && (!only || only(Q[i][0], Q[i][2]))) g.tube([[...at(i, o), 0.03], [...at(i, o, 1.05), 0.03]], 5); // prettier-ignore
      g.ink(rail === 'rope' ? 'rope' : 'metal', rail === 'rope' ? undefined : 0xd8d8d2, { age: 0.45 });
      for (const y of rail === 'rope' ? [1.02, 0.6] : [1.05, 0.55])
        for (const [i0, i1] of runs) g.tube(Q.slice(i0, i1 + 1).map((_, i) => [...at(i0 + i, o, y - (rail === 'rope' ? 0.05 : 0)), rail === 'rope' ? 0.022 : 0.028]), 5); // prettier-ignore
    }
  return g.pop();
}
const WARES = [0xf3e6d0, 0xe8a94a, 0xd06a5a, 0x3fa0a8, 0xf0c8c0, 0x7a5aa0, 0x2f6fae, 0xf4f0e6];
/** who sells, cooks and eats in the shops that lane() gave back; every: only in each so-manieth, kitchens always */
export function keepers(P, shops, { y = P.ground, day = [9, 23.5], evening = [16.5, 23.5], every = 1 } = {}) {
  for (const [i, q] of shops.entries()) {
    const t = q[2], kind = q[3], w = q[4]; // prettier-ignore
    if (i % every && kind !== 'food') continue; // nobody lays a table for no one
    const one = (a, b, h, hours) => { const [x, yy, z] = inShop(q, a, b, h, y); P.crowd(x, z, 1, 0.05, { y: yy, turn: t, hours }); }; // prettier-ignore
    if (kind === 'food') {
      one(w * 0.32, -0.25, 0.25, evening);
      // at the tables that shack() puts there: stools 0.85 m to either side
      P.seat([[-w * 0.27, -1.1], [w * 0.2, -1.2], [-w * 0.05, -2.8]].flatMap(([a, b], k) => [-1, 1].filter((_, j) => (i + k + j) % 4).map((s) => inShop(q, a + s * 0.85, b, 0.75, y, -90 * s))), { hours: evening }); // prettier-ignore
    } else if (kind === 'rest') one(w * 0.3, -0.7, 0.25, day);
    else one(0, -1.9, 0.25, day);
  }
}
/** a spot of such a shop, a metres across and b out of its front, as [x, y, z, turn] */
export const inShop = ([X, Z, t], a, b, h, y, more = 0) => ((r) => [X + a * cos(r) + b * sin(r), y(X, Z) + h, Z - a * sin(r) + b * cos(r), t + more])((t * PI) / 180); // prettier-ignore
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
// ---- a lane of small shops ----
const NAMES = {
  food: [['ครัวริมเล', 'RIM LAY KITCHEN'], ['อาหารตามสั่ง', 'THAI FOOD'], ['โรตีบังหมาน', 'BANG MAN ROTI'], ['ซีฟู้ดเจ๊หนู', 'SEAFOOD'], ['ก๋วยเตี๋ยวเรือ', 'BOAT NOODLES'], ['ส้มตำไก่ย่าง', 'SOM TAM & CHICKEN'], ['ข้าวแกงป้าน้อย', 'CURRY & RICE'], ['ปูม้านึ่ง', 'STEAMED CRAB'], ['ผัดไทยกุ้งสด', 'PAD THAI'], ['ครัวสองพี่น้อง', 'TWO SISTERS']],
  bar: [['บาร์กะลา', 'COCONUT SHELL BAR'], ['น้ำผลไม้ปั่น', 'FRUIT SHAKES'], ['กาแฟปากอ่าว', 'PAK AO COFFEE'], ['ไอศกรีมกะทิ', 'COCONUT ICE CREAM'], ['บาร์ลมทะเล', 'SEA BREEZE BAR'], ['ชาชัก', 'PULLED TEA'], ['บาร์ไม้ไผ่', 'BAMBOO BAR'], ['เร้กเก้บาร์', 'REGGAE BAR']],
  shop: [['ร้านชำป้าสม', 'MINIMART'], ['เสื้อผ้าชายหาด', 'BEACH WEAR'], ['ของฝาก', 'SOUVENIRS'], ['ร้านยา', 'PHARMACY'], ['ผ้าบาติก', 'BATIK'], ['เครื่องเงิน', 'SILVER'], ['แว่นกันแดด', 'SUNGLASSES'], ['รองเท้าแตะ', 'SANDALS'], ['สบู่มะพร้าว', 'COCONUT SOAP']],
  trip: [['ตั๋วเรือ', 'BOAT TICKETS'], ['ดำน้ำตื้น', 'SNORKEL TRIPS'], ['เรียนปีนผา', 'CLIMBING SCHOOL'], ['ซักอบรีด', 'LAUNDRY'], ['เช่าเรือคายัค', 'KAYAK RENTAL'], ['ดำน้ำลึก', 'DIVE CENTRE'], ['แลกเงิน', 'EXCHANGE'], ['ทัวร์ดำน้ำ', 'ISLAND TOURS']],
  rest: [['นวดแผนไทย', 'THAI MASSAGE'], ['นวดเท้า', 'FOOT MASSAGE'], ['นวดน้ำมัน', 'OIL MASSAGE'], ['ร้านทำเล็บ', 'NAILS'], ['สปาริมหาด', 'BEACH SPA']],
}; // prettier-ignore
// white tubes hang in these, warm bulbs in all others
const COOL = new Set([
  'MINIMART',
  'PHARMACY',
  'COCONUT ICE CREAM',
  'EXCHANGE',
  'LAUNDRY',
  'SEAFOOD',
  'STEAMED CRAB',
  'BOAT NOODLES',
  'NAILS',
]);
const KINDS = ['food', 'bar', 'shop', 'trip', 'rest', 'shop', 'bar', 'food', 'trip'];
// a printed view of the islands, 0.85 by 1 m: sky, sea, sand, two rocks and a long-tail; its foot at 0, 0
function poster(g, dice) {
  const evening = dice() < 0.4, [top, low, sea, near] = evening ? [0x4a5a8a, 0xe8a070, 0x4a6a86, 0xb07a5a] : [0x4a94c8, 0xb8dcea, 0x2a9aa4, 0x6cc4b4]; // prettier-ignore
  g.ink('plain', 0xf0ece0).box(0, 0, 0, 0.89, 1.04, 0.02);
  const band = (c, a, b, z = 0.013) => g.ink('plain', c).quad([-0.42, a, z], [0.42, a, z], [0.42, b, z], [-0.42, b, z]);
  band(top, 0.75, 1.01);
  band(low, 0.5, 0.75);
  band(sea, 0.3, 0.5);
  band(near, 0.14, 0.3);
  band(0xe8d8b4, 0.03, 0.14);
  for (const [r, dark] of [
    [0.13 + 0.08 * dice(), 0x54604c],
    [0.09 + 0.05 * dice(), 0x3e5a3e],
  ]) {
    // prettier-ignore
    const x = -0.26 + 0.5 * dice(), h = r * (1.2 + 1.4 * dice()); // prettier-ignore
    const L = [[-r, 0], [r * 0.95, 0], [r, h * 0.6], [r * 0.5, h], [-r * 0.3, h * 0.93], [-r * 1.05, h * 0.5]].map(([a, b]) => [x + a, 0.49 + b, 0.016]); // prettier-ignore
    g.ink('plain', dark);
    for (let i = 1; i < 5; i++) g.tri(L[0], L[i], L[i + 1]);
  }
  const x = -0.15 + 0.3 * dice();
  g.ink('plain', 0x6a3a24).quad(
    [x - 0.1, 0.24, 0.017],
    [x + 0.09, 0.24, 0.017],
    [x + 0.17, 0.31, 0.017],
    [x - 0.14, 0.27, 0.017],
  );
}
/** One small shop of wood under a roof of palm or iron, w wide, d deep, its open front at z = 0 looking to +z */
export function shack(P, g, kind, { w = 6, d = 5, sign, seed = 1, roof } = {}) {
  let s = seed * 7919 + 13;
  const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647,
    h = 2.75,
    palm = roof ?? dice() < 0.55,
    plain = [0x8a6a48, 0x6f523a, 0x9a8058, 0x4f7f86, 0xb9a888][floor(dice() * 5)], // prettier-ignore
    // three in five are painted, as everybody does who wants to be seen in such a row
    wall = seed % 5 < 3 ? [0x2f9a98, 0xe0a63a, 0xd4684c, 0x3a78b0, 0x86bfa0, 0xe6dfce][seed % 6] : plain,
    sea = sign && /DIVE|SNORKEL|KAYAK/.test(sign[1]);
  g.ink('teak', 0x8a7254, { q: 1, age: 0.6 }).box(0, -0.6, -d / 2, w, 0.85, d, { no: 'y' });
  g.ink('teak', wall, { age: 0.55 });
  g.box(0, 0.25, -d + 0.05, w, h - 0.25, 0.1).both((g) => g.box(w / 2 - 0.05, 0.25, -d * 0.62, 0.1, h - 0.25, d * 0.76));
  g.ink('teak', 0x6a4c30, { age: 0.5 });
  if (g.fine)
    g.both((g) => g.box(w / 2 - 0.08, 0.25, -0.12, 0.14, h - 0.25, 0.14)).box(0, h - 0.14, -0.12, w, 0.14, 0.14, { under: true });
  // the roof: hipped, of palm leaves, or a lean-to of iron
  if (palm) {
    const a = w / 2 + 0.7, f = 1.3, b = -d - 0.6, r = h + 0.42 * d, m = -d / 2, k = max(0.3, a - d * 0.55), e = h - 0.35; // prettier-ignore
    g.ink('thatch', undefined, { age: 0.4 });
    g.quad([-a, e, f], [a, e, f], [k, r, m], [-k, r, m]).quad([a, e, b], [-a, e, b], [-k, r, m], [k, r, m]);
    g.tri([a, e, f], [a, e, b], [k, r, m]).tri([-a, e, b], [-a, e, f], [-k, r, m]);
  } else
    g.ink('iron', [0x8c4a34, 0x3f6f58, 0x9aa0a0, 0x3a6688][floor(dice() * 4)], { p: 1, age: 0.6 }).quad([-w / 2 - 0.4, h + 0.02, 1.4], [w / 2 + 0.4, h + 0.02, 1.4], [w / 2 + 0.4, h + 0.75, -d - 0.4], [-w / 2 - 0.4, h + 0.75, -d - 0.4]); // prettier-ignore
  if (sign && g.fine) {
    // before the edge of the roof, not under the leaves
    g.push().move(0, palm ? h - 0.28 : h - 0.02, palm ? 1.18 : 1.44);
    const c = floor(dice() * 4);
    P.sign(g, sign, min(w * 0.46, 2.7), 0.44, { back: [0x1f4a52, 0x6a2a20, 0xb9ab8c, 0x2a2a28][c], ink: c === 2 ? 0x3a2216 : 0xf6e2b0, night: c === 2 ? 0.25 : 0.8 }); // prettier-ignore
    g.pop();
  }
  if (!g.fine) return;
  g.solid(false);
  if (sign && COOL.has(sign[1])) for (const x of [-0.24, 0.24]) g.ink('lamp', 0xe4f0ff, { glow: 1 }).box(x * w, h - 0.2, -d * 0.4, 0.05, 0.05, 1.2, { under: true }); // prettier-ignore
  if (kind === 'shop') {
    for (let j = 0; j < 4; j++) {
      g.ink('teak', 0x8a6a48).box(0, 0.5 + j * 0.52, -d + 0.38, w - 0.5, 0.04, 0.5, { under: true });
      if (!g.close) {
        for (let k = 0, n = floor((w - 0.6) / 0.8); k < n; k++) g.ink('plain', WARES[(k * 3 + j * 5 + seed) % WARES.length]).box(-w / 2 + 0.72 + k * 0.8, 0.54 + j * 0.52, -d + 0.44, 0.7, 0.24, 0.2); // prettier-ignore
        continue;
      }
      // bottles, folded cloths, tins and boxes, a few of a kind side by side
      for (let k = 0, n = floor((w - 0.6) / 0.2), what = 0, c = 0; k < n; k++) {
        if (k % 4 === 0) ((what = floor(dice() * 4)), (c = WARES[floor(dice() * WARES.length)]));
        const X = -w / 2 + 0.42 + k * 0.2, Y = 0.54 + j * 0.52, Z = -d + 0.44; // prettier-ignore
        if (dice() < 0.1) continue;
        if (what === 0) g.ink('glaze', c).push().move(X, Y, Z).round([[0.05, 0], [0.055, 0.2], [0.02, 0.27], [0.02, 0.32], [0, 0.32]], 6).pop(); // prettier-ignore
        else if (what === 1) for (let e = 0; e < 3; e++) g.ink('cloth', WARES[(k + e * 3) % WARES.length]).box(X, Y + e * 0.07, Z, 0.18, 0.065, 0.28);
        else if (what === 2) g.ink('plain', c).push().move(X, Y, Z).round([[0.07, 0], [0.07, 0.16], [0, 0.16]], 7).ink('plain', 0xf0ece0).round([[0.072, 0.04], [0.072, 0.11]], 7).pop(); // prettier-ignore
        else g.ink('plain', c).box(X, Y, Z, 0.15, 0.24, 0.2).ink('plain', 0xf0ece0).box(X, Y + 0.08, Z + 0.101, 0.1, 0.09, 0.004); // prettier-ignore
      }
    }
    g.ink('teak', 0x5a3e26).box(w * 0.28, 1.2, -1.2, 1.52, 0.05, 0.7, { under: true });
    g.ink('teak', 0x7a5a3a).box(w * 0.28, 0.25, -1.2, 1.4, 0.95, 0.6);
  } else if (kind === 'food') {
    for (const [x, z] of [
      [-w * 0.27, -1.1],
      [w * 0.2, -1.2],
      [-w * 0.05, -2.8],
    ]) {
      g.ink('teak', 0x9a7a52).box(x, 0.95, z, 1.1, 0.05, 0.75, { under: true }).box(x, 0.25, z, 0.1, 0.7, 0.1);
      for (const q of [-1, 1]) g.ink('plain', 0xc8402e).box(x + q * 0.85, 0.7, z, 0.36, 0.05, 0.36, { under: true }).box(x + q * 0.85, 0.25, z, 0.28, 0.45, 0.28); // prettier-ignore
    }
    g.ink('steel').box(w * 0.22, 0.25, -d + 0.65, w * 0.46, 0.85, 0.7);
  } else if (kind === 'bar') {
    g.ink('bamboo')
      .box(0, 0.25, -1.9, w * 0.72, 1.05, 0.5)
      .ink('teak', 0x5a3c24)
      .box(0, 1.3, -1.85, w * 0.78, 0.06, 0.66, { under: true });
    for (let k = 0; k < 4; k++) g.ink('teak', 0x6a4a30).ball(-w * 0.28 + k * w * 0.19, 0.95, -1.05, 0.18, 0.05, 0.18, 8).box(-w * 0.28 + k * w * 0.19, 0.25, -1.05, 0.06, 0.68, 0.06); // prettier-ignore
    for (let k = 0; k < 14; k++)
      g.ink('glass', [0x3a6a3a, 0x8a5a2a, 0xb0c8c0][k % 3]).box(-w * 0.32 + k * w * 0.046, 1.5, -d + 0.3, 0.08, 0.28, 0.08);
    g.ink('teak', 0x6a4a30).box(0, 1.46, -d + 0.3, w * 0.72, 0.04, 0.3, { under: true });
    for (let k = 0; k < 7; k++) g.ink('lamp', [0xffc070, 0xff9060, 0xffe0a0][k % 3]).ball(-w * 0.45 + k * w * 0.15, h - 0.35 - 0.12 * (k % 2), 0.1, 0.07, 0.09, 0.07, 6); // prettier-ignore
  } else if (kind === 'rest') {
    for (let k = 0, n = floor(w / 1.5); k < n; k++) {
      const x = -w / 2 + 1 + k * 1.5; // prettier-ignore
      g.ink('cloth', [0xd8a040, 0x9a3a4a, 0x3a7a78][k % 3]).box(x, 0.25, -d * 0.55, 0.9, 0.22, 2.0).ink('cloth', 0xf0ece0).box(x, 0.47, -d * 0.55 - 0.75, 0.5, 0.12, 0.34); // prettier-ignore
    }
  } else {
    if (sea) {
      // the wall behind is the sea itself, and a kayak hangs over the heads
      const k = min((w - 0.4) / 5.6, 0.82);
      g.at(0, 0.27, -d + 0.13, 0, k, (g) => fishes(g, 5.6, 2.95));
      g.at(0, h - 0.62, -0.75, 90, 0.92, (g) => kayakIn(g, seed % 2 ? 0xe8842a : 0xd8c030));
      g.ink('rope', 0xd8d0b8).both((g) => g.box(1, h - 0.45, -0.75, 0.02, 0.45, 0.02));
    }
    g.ink('teak', 0x7a5a3a)
      .box(0, 0.25, -1.1, w * 0.6, 0.95, 0.6)
      .ink('teak', 0x5a3e26)
      .box(0, 1.2, -1.1, w * 0.64, 0.05, 0.7, { under: true });
    // pictures of islands and prices on the wall
    for (let k = 0, n = sea ? 0 : floor(w / 1.1) - 1; k < n; k++) g.at(-w / 2 + 1 + k * 1.1, 1.3, -d + 0.14, 0, 1, (g) => poster(g, dice)); // prettier-ignore
  }
  g.solid(true);
}
/** Shops on both sides of a way along points [x, z], in parts of about 45 m. off: metres from the middle of the way to their fronts. y(x, z): their ground.
 *  skip: [[from, to], ...] metres along it without any; sides: [-1, 1]. -> [[x, z, turn, kind], ...] */
export function lane(
  P,
  name,
  line,
  {
    off = 3,
    sides = [-1, 1],
    seed = 1,
    skip = [],
    y = P.ground,
    w: [w0, w1] = [5, 7.5],
    d = 5,
    gap = 0.9,
    fill = 0.86,
    night = 0.08,
    piece = 45, // metres of the lane in one part
    open = [], // other ways [[x, z], ...] whose mouths stay free
  } = {},
) {
  let s = seed * 6151 + 3, run = 0; // prettier-ignore
  const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647,
    groups = new Map(), all = []; // prettier-ignore
  const free = { [-1]: 0, 1: 0 };
  // does another way run through a shack whose front stands at x, z and whose body goes d back along n?
  const shut = (x, z, nx, nz, w) =>
    open.some((L) =>
      L.some((a, i) => {
        const b = L[i + 1] ?? a, k = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 0.6) || 1; // prettier-ignore
        for (let j = 0; j <= k; j++) {
          const u = a[0] + ((b[0] - a[0]) * j) / k - x, v = a[1] + ((b[1] - a[1]) * j) / k - z, back = u * nx + v * nz; // prettier-ignore
          if (back > -1 && back < d + 1 && abs(u * nz - v * nx) < w / 2 + 1.2) return true;
        }
        return false;
      }),
    );
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; // prettier-ignore
    for (const side of sides) {
      let t = max(1, free[side] - run);
      while (t < l - 3) {
        const w = w0 + (w1 - w0) * dice(), m = t + w / 2, empty = dice() > fill, k = floor(dice() * KINDS.length); // prettier-ignore
        if (t + w > l + 1.5) break;
        t += w + gap * (0.5 + dice());
        if (empty || skip.some(([p, q]) => run + m + w / 2 > p && run + m - w / 2 < q)) continue;
        // left of the way (side -1) is [uz, -ux]
        const nx = side < 0 ? uz : -uz, nz = side < 0 ? -ux : ux, x = a[0] + ux * m + nx * off, z = a[1] + uz * m + nz * off, kind = KINDS[k], names = NAMES[kind], turn = (atan2(-nx, -nz) * 180) / PI; // prettier-ignore
        if (open.length && shut(x, z, nx, nz, w)) continue;
        // no name twice within sight: the first from here on that hangs nowhere near, else the one that hangs furthest off
        const first = floor(dice() * names.length), far = (n) => all.reduce((m, q) => (q[5] === n ? min(m, hypot(q[0] - x, q[1] - z)) : m), 1e3); // prettier-ignore
        const turned = names.map((_, i) => names[(first + i) % names.length]), sign = turned.find((n) => far(n) > 70) ?? turned.reduce((a, b) => (far(b) > far(a) ? b : a)); // prettier-ignore
        const o = [x, z, turn, kind, w, sign, floor(dice() * 1e4)],
          key = floor((run + m) / piece);
        (groups.get(key) || groups.set(key, []).get(key)).push(o);
        all.push(o);
        if (night)
          P.lamp(
            x - nx * 0.6,
            y(x, z) + 2.4,
            z - nz * 0.6,
            COOL.has(sign[1]) ? night * 0.55 : night,
            COOL.has(sign[1]) ? 0xdcecff : 0xffd2a0,
            { r: 7 },
          );
      }
      free[side] = run + t;
    }
    run += l;
  }
  for (const [k, rows] of groups)
    P.part(`${name} ${k}`, { near: 180, close: 30 }, (g) => {
      for (const [x, z, turn, kind, w, sign, seed] of rows)
        g.at(x, y(x, z), z, turn, 1, (g) => shack(P, g, kind, { w, d, sign, seed }));
    });
  return all;
}
/** palms along a line [x, z], every so many metres, a little out of line */
export function palms(P, line, every = 9, { y, seed = 1, h = [8, 14], kind = 'coconut', off = 2.5 } = {}) {
  let s = seed * 3571 + 11, left = 0; // prettier-ignore
  const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
    let t = left;
    for (; t < l; t += every * (0.6 + 0.8 * dice())) {
      const x = a[0] + ((b[0] - a[0]) * t) / l + (dice() - 0.5) * 2 * off, z = a[1] + ((b[1] - a[1]) * t) / l + (dice() - 0.5) * 2 * off; // prettier-ignore
      P.tree(kind, x, z, h[0] + (h[1] - h[0]) * dice(), { y: y?.(x, z), lamp: 0, roots: true });
    }
    left = t - l;
  }
}
/** kayak, 3.6 m, along z */
export const kayakIn = (g, colour) => {
  const n = g.sides(10, 5), w = (t) => 0.38 * Math.sqrt(max(0, 1 - (2 * t - 1) ** 2)) + 0.02; // prettier-ignore
  const R = (v) => (u) => [
    (u * 2 - 1) * w(v),
    0.3 - 0.28 * (1 - (u * 2 - 1) ** 2) * Math.sqrt(w(v) / 0.4) + 0.12 * (2 * v - 1) ** 2,
    (v - 0.5) * 3.6,
  ];
  g.ink('glaze', colour).sheet((u, v) => R(1 - v)(u), 5, n).sheet((u, v) => { const p = R(v)(u); return [p[0], 0.3 + 0.12 * (2 * v - 1) ** 2 - (abs(v - 0.5) < 0.22 && abs(u - 0.5) < 0.35 ? 0.12 : 0), p[2]]; }, 5, n); // prettier-ignore
};
export const kayak = (g) => kayakIn(g, COPY);
/** the ferry to the mainland, two decks, bow to +z; ink COPY: its stripe */
export function ferry(g, l = 30) {
  const w = 7, n = g.sides(16, 7), half = (t) => (w / 2) * (t < 0.6 ? 1 : 1 - ((t - 0.6) / 0.4) ** 2.4), sheer = (t) => 2.1 + 1.1 * t ** 3, foot = (t) => -0.8 + 1.8 * max(0, (t - 0.85) / 0.15) ** 2; // prettier-ignore
  const side =
    (s, a, b, k = 1) =>
    (u, v) => {
      const t = s > 0 ? 1 - u : u, lo = foot(t), hi = sheer(t), y = lo + (hi - lo) * (a + (b - a) * v); // prettier-ignore
      return [s * half(t) * (0.55 + 0.45 * min(1, (a + (b - a) * v) * 1.6)) * k, y, (t - 0.5) * l];
    };
  g.push().ink('glaze', 0xf2f2ee, { age: 0.3 });
  g.sheet(side(1, 0, 1), n, 3).sheet(side(-1, 0, 1), n, 3);
  g.ink('glaze', COPY)
    .sheet(side(1, 0.62, 0.8, 1.012), n, 1)
    .sheet(side(-1, 0.62, 0.8, 1.012), n, 1);
  g.ink('glaze', 0xf2f2ee).quad(
    [-w / 2, sheer(0), -l / 2],
    [w / 2, sheer(0), -l / 2],
    [w * 0.28, foot(0), -l / 2],
    [-w * 0.28, foot(0), -l / 2],
  );
  g.ink('plain', 0x9aa8a4).flat([...Array.from({ length: n + 1 }, (_, i) => [half(i / n) * 0.98, (i / n - 0.5) * l]), ...Array.from({ length: n + 1 }, (_, i) => [-half(1 - i / n) * 0.98, (0.5 - i / n) * l])], 1.95); // prettier-ignore
  // cabin with its row of windows, and an open deck under an awning
  const c = l * 0.6;
  g.ink('glaze', 0xf4f4f0, { age: 0.25 }).box(0, 1.95, -l * 0.1, w * 0.86, 2.5, c, { no: 'y' });
  g.box(0, 4.45, -l * 0.1, w * 0.94, 0.14, c + 1.6, { under: true });
  if (g.shows(0.6)) g.ink('glass', 0x24343c, { p: 0.6 }).both((g) => { for (let i = 0, k = floor(c / 1.7); i < k; i++) g.box(w * 0.43 + 0.01, 3, -l * 0.1 - c / 2 + 1 + i * 1.7, 0.04, 0.85, 1.25); }); // prettier-ignore
  g.ink('glaze', 0xf4f4f0).box(0, 4.6, l * 0.12, w * 0.6, 2.1, 3.6, { top: 1 });
  g.ink('glass', 0x24343c)
    .box(0, 5.4, l * 0.12 + 1.8, w * 0.54, 0.9, 0.05)
    .both((g) => g.box(w * 0.3, 5.4, l * 0.12 + 0.3, 0.05, 0.9, 2.4));
  g.ink('steel').both((g) => {
    if (g.fine) for (let i = 0; i <= 7; i++) g.box(w * 0.44, 4.5, -l * 0.1 - c / 2 + (i * (c - 5.5)) / 7, 0.06, 2.3, 0.06);
    if (g.fine) g.box(w * 0.44, 5.5, -l * 0.1 - 2.6, 0.05, 0.05, c - 5);
  });
  g.ink('cloth', COPY).box(0, 6.8, -l * 0.1 - 2.6, w * 0.96, 0.08, c - 4.6, { under: true });
  if (g.fine)
    for (let i = 0; i < 6; i++)
      g.ink('plain', 0x2f6f9c).both((g) => g.box(w * 0.2, 4.6, -l * 0.1 - c / 2 + 1.4 + i * 1.7, 2, 0.8, 0.5));
  return g.pop();
}
MODEL.ferry = ferry;
/** parasol of the beach with two chairs under it; ink COPY: its cloth */
export const parasol = (g) => {
  g.ink('teak', 0x8a6a48).tube([[0, 0, 0, 0.03], [0, 2.3, 0, 0.025]], 5); // prettier-ignore
  for (let i = 0; i < 8; i++) g.ink('cloth', COPY).at(0, 2.35, 0, i * 45, 1, (g) => g.tri([-0.56, -0.4, 1.35], [0.56, -0.4, 1.35], [0, 0, 0], { p: [0.03, 0.03, 0] })); // prettier-ignore
  if (g.fine) g.ink('teak', 0xa88a60, { q: 1 }).both((g) => g.box(0.75, 0.22, 0.3, 0.6, 0.06, 1.3, { under: true }).beam([0.75, 0.26, -0.3], [0.75, 0.85, -0.85], 0.6, 0.05).box(0.75, 0, 0.75, 0.5, 0.22, 0.06).box(0.75, 0, -0.25, 0.5, 0.22, 0.06)); // prettier-ignore
};
/** strings of bulbs over ways [[x, z], ...] for the evening, and the light under them. y: height of the ground there, a number or f(x, z);
 *  zig: metres to the left and right of the way where the posts stand in turn; every: metres from post to post */
export function bulbs(P, name, ways, { y = P.ground, h = 3, zig = 0, every = 6, light = 0.22, near = 260 } = {}) {
  const g0 = typeof y === 'number' ? () => y : y,
    spans = [];
  for (const L of ways) {
    let side = 1;
    for (let i = 0; i + 1 < L.length; i++) {
      const [a, b] = [L[i], L[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / every)), u = [((b[1] - a[1]) / l) * zig, ((a[0] - b[0]) / l) * zig]; // prettier-ignore
      const post = (k, s) =>
        ((x, z) => [x, g0(x, z), z])(a[0] + ((b[0] - a[0]) * k) / n + u[0] * s, a[1] + ((b[1] - a[1]) * k) / n + u[1] * s);
      for (let k = 0; k < n; k++, side = -side) spans.push([post(k, side), post(k + 1, -side), k]);
    }
  }
  const at = ([p, q], t) => [mixed(p[0], q[0], t), mixed(p[1], q[1], t) + h - 2.2 * t * (1 - t), mixed(p[2], q[2], t)];
  // in parts of some 60 m, so that a long way does not come at once
  const groups = new Map();
  for (const s of spans)
    ((k) => (groups.get(k) ?? groups.set(k, []).get(k)).push(s))(`${round(s[0][0] / 60)} ${round(s[0][2] / 60)}`);
  for (const [k, l] of groups)
    P.part(`${name} ${k}`, { near, solid: false, cast: false }, (g) => {
      const m = g.fine ? 9 : 5;
      for (const s of l) {
        if (g.fine) g.ink('metal', 0x3a3a38).box(s[0][0], s[0][1], s[0][2], 0.07, h, 0.07).ink('rope', 0x222222).tube(Array.from({ length: 7 }, (_, i) => [...at(s, i / 6), 0.012]), 3); // prettier-ignore
        g.ink('lamp', 0xffc070, { glow: 1 });
        for (let i = 0; i < m; i++) { const p = at(s, (i + 0.5) / m); g.ball(p[0], p[1] - 0.09, p[2], g.fine ? 0.07 : 0.12, g.fine ? 0.09 : 0.14, g.fine ? 0.07 : 0.12, 6); } // prettier-ignore
      }
    });
  for (const s of spans) if (s[2] % 2 === 0) P.lamp(...at(s, 0.5), light, 0xffb868, { r: 11 });
}
const mixed = (a, b, t) => a + (b - a) * t;
