// Things that lie on the land as it is: paving, lawns, paths, pools, stairs that find their own number of steps, and plants strewn about.
import { area, curve, fill } from './mesh.js';
const { hypot, max, min, ceil, floor, round, abs } = Math;
export const inside = (P, x, z) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; // prettier-ignore
  return c;
};
// a polygon cut along a line: keep the side where f(p) >= 0
const cut = (P, f) => {
  const o = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], p = f(a), q = f(b); // prettier-ignore
    if (p >= 0) o.push(a);
    if (p >= 0 !== q >= 0) o.push([a[0] + ((b[0] - a[0]) * p) / (p - q), a[1] + ((b[1] - a[1]) * p) / (p - q)]);
  }
  return o;
};
// what lies a hand over the land has to say so to whoever walks on it, or soles sink in; also where its part has `solid: false`
const trodden = (g, from, mat) => mat !== 'water' && g.i > from && g.tread.push([from, g.i]);
/** A floor that follows the land. plan: [[x, z], ...] (convex, or any shape if the land is level there). o: mat, colour, ink: options of ink();
 *  lift: metres over the land, kerb: height and width of a kerb round it, cell: metres between the points where it bends */
export function paving(
  P,
  g,
  plan,
  { mat = 'slabs', colour, ink = {}, lift = 0.05, kerb = 0, kerbMat = 'granite', cell = 6, holes, y } = {},
) {
  const at = (x, z) => (y ?? P.ground(x, z)) + lift,
    xs = plan.map((p) => p[0]), zs = plan.map((p) => p[1]), x0 = min(...xs), x1 = max(...xs), z0 = min(...zs), z1 = max(...zs); // prettier-ignore
  const from = g.i;
  g.push().ink(mat, colour, ink);
  const level = y !== undefined || plan.every((p) => abs(P.ground(...p) - P.ground(...plan[0])) < 0.02);
  if (level || holes) g.flat(plan, at, { holes });
  else {
    const s = cell * [2, 1, 1][g.level], nx = ceil((x1 - x0) / s), nz = ceil((z1 - z0) / s), up = (x, z) => { const d = 0.6, a = at(x + d, z) - at(x - d, z), b = at(x, z + d) - at(x, z - d), l = hypot(a, 2 * d, b); return [-a / l, (2 * d) / l, -b / l]; }; // prettier-ignore
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = x0 + i * s, b = a + s, c = z0 + j * s, d = c + s; // prettier-ignore
        let Q = cut(
          cut(
            cut(
              cut(plan, (p) => p[0] - a),
              (p) => b - p[0],
            ),
            (p) => p[1] - c,
          ),
          (p) => d - p[1],
        );
        if (Q.length < 3) continue;
        const { points, tris } = fill(Q),
          k = points.map((p) => g.v([p[0], at(...p), p[1]], up(...p), p[0], -p[1]));
        for (const t of tris) g.face(k[t[0]], k[t[1]], k[t[2]]);
      }
  }
  trodden(g, from, mat);
  if (kerb) {
    g.ink(kerbMat, undefined, { age: 0.4 });
    const ring = area(plan) > 0 ? plan : [...plan].reverse(),
      line = ring.map(([x, z]) => [x, at(x, z), z]);
    g.sweep([[0, -0.4], [0, kerb], [-0.18, kerb], [-0.18, 0]].map(([a, b]) => [-a, b]).reverse(), line, { closed: true }); // prettier-ignore
  }
  return g.pop();
}
/** a way along points [x, z], width metres wide */
export function path(P, g, line, width, { mat = 'slabs', colour, ink = {}, lift = 0.05, step = 4, smooth = 0, edge = 0 } = {}) {
  let L = smooth ? curve(line, smooth) : line;
  const Q = [L[0]];
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step / [0.5, 1, 1][g.level])); // prettier-ignore
    for (let k = 1; k <= n; k++) Q.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const N = Q.map((p, i) => {
    const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; // prettier-ignore
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const from = g.i;
  g.push().ink(mat, colour, ink);
  let run = 0;
  const side = (i, s) => {
    const x = Q[i][0] + N[i][0] * s, z = Q[i][1] + N[i][1] * s; // prettier-ignore
    return [x, P.ground(x, z) + lift, z];
  };
  for (let i = 0; i + 1 < Q.length; i++) {
    const w = width / 2, l = hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]); // prettier-ignore
    // the other way round it would look down, which the eye does not see and feet do: solids() takes what looks up
    g.quad(side(i, w), side(i, -w), side(i + 1, -w), side(i + 1, w), { U: [[w, run], [-w, run], [-w, run + l], [w, run + l]] }); // prettier-ignore
    run += l;
  }
  trodden(g, from, mat);
  if (edge)
    for (const s of [-1, 1]) {
      g.ink('granite', undefined, { age: 0.4 });
      const pts = Q.map((_, i) => side(i, (s * width) / 2));
      g.sweep([[0, -0.3], [0.14, -0.3], [0.14, edge], [0, edge], [0, -0.3]], s > 0 ? pts : [...pts].reverse()); // prettier-ignore
    }
  return g.pop();
}
/** A pool: water at height y in a plan, with a rim. o: rim: width, high: height of the rim over the water, deep, mat, colour of the water */
export function basin(
  P,
  g,
  plan,
  y,
  { rim = 0.5, high = 0.35, deep = 1, mat = 'granite', ink, colour = 0x24423a, calm = 0 } = {},
) {
  const ring = area(plan) > 0 ? plan : [...plan].reverse();
  g.push().solid(false).ink('water', colour, { p: calm }).flat(ring, y).pop();
  if (rim) {
    g.push().ink(mat, ink);
    const L = ring.map(([x, z]) => [x, y, z]);
    // right of the way is outside when the ring runs so
    g.sweep(
      [
        [0, high],
        [0, -deep],
      ].map(([a, b]) => [a, b]),
      L,
      { closed: true },
    );
    g.sweep(
      [
        [rim, -deep],
        [rim, high],
        [0, high],
      ],
      L,
      { closed: true },
    );
    g.pop();
  }
  return g;
}
/** One step w wide that rises from y to y + rise at the depth z and runs `tread` back towards -z. Near by its nose stands out over the riser and is worn
 *  round, most where everybody walks. The ink is set before; worn: 0 for a flight so long that nobody could count the corners */
export function stair(g, w, y, rise, z, tread, worn = 1) {
  const a = w / 2, t = y + rise, F = { E: false }; // prettier-ignore
  if (g.level < 1 || !worn) {
    g.quad([-a, y, z], [a, y, z], [a, t, z], [-a, t, z], { ao: [0.6, 0.6, 1, 1] });
    return g.quad([-a, t, z], [a, t, z], [a, t, z - tread], [-a, t, z - tread], { ao: [1, 1, 0.7, 0.7] });
  }
  const m = g.close ? max(4, min(12, round(w / 0.4))) : 1, e = 0.022, b = min(0.05, rise * 0.3); // prettier-ignore
  g.quad([-a, y, z], [a, y, z], [a, t - b, z], [-a, t - b, z], { ao: [0.55, 0.55, 0.42, 0.42] });
  const dip = (x) => (m > 1 ? 0.013 * Math.exp(-((x / (w * 0.27)) ** 2)) + 0.004 * (0.5 + 0.5 * Math.sin(x * 9.1 + y * 37)) : 0);
  for (let i = 0; i < m; i++) {
    const p = -a + (w * i) / m, q = -a + (w * (i + 1)) / m, c = dip(p), d = dip(q), r = 0.016; // prettier-ignore
    const U = (h0, h1) => [[p, h0], [q, h0], [q, h1], [p, h1]]; // prettier-ignore
    g.quad([p, t - b, z + e], [q, t - b, z + e], [q, t - d - r, z + e], [p, t - c - r, z + e], F);
    g.quad([p, t - c - r, z + e], [q, t - d - r, z + e], [q, t - d, z + e - r - d], [p, t - c, z + e - r - c], { ...F, U: U(0, 0.02), N: [[0, 0.2, 1], [0, 0.2, 1], [0, 1, 0.2], [0, 1, 0.2]] }); // prettier-ignore
    // the tread is laid the other way round than the riser
    g.quad([p, t - c, z + e - r - c], [q, t - d, z + e - r - d], [q, t, z - tread], [p, t, z - tread], { ...F, U: [[0, p], [0, q], [tread + e, q], [tread + e, p]], ao: [1, 1, 0.7, 0.7] }); // prettier-ignore
  }
  return g;
}
/** A flight of steps down from y to the land: its top edge has its middle at 0, y, 0 of the frame in use and it comes down towards +z.
 *  o: x, z, turn, w: width, y: top, rise, tread, mat, cheeks: width of the low walls at its sides (0: none). -> the length it took */
export function steps(
  P,
  g,
  {
    x = 0,
    z = 0,
    turn = 0,
    w = 3,
    y,
    rise = 0.17,
    tread = 0.3,
    mat = 'granite',
    colour,
    ink = {},
    cheeks = 0.35,
    cheekMat = 'wash',
  } = {},
) {
  const a = (turn * Math.PI) / 180, at = (d) => P.ground(x + Math.sin(a) * d, z + Math.cos(a) * d); // prettier-ignore
  let n = 1;
  while (n < 400 && y - n * rise > at(n * tread) + 0.02) n++;
  const h = (y - at(n * tread)) / n;
  g.push().move(x, 0, z).turn(turn).ink(mat, colour, ink);
  if (g.level === 0 && n > 4) {
    g.quad([-w / 2, y - n * h, n * tread], [w / 2, y - n * h, n * tread], [w / 2, y, 0], [-w / 2, y, 0]);
  } else
    for (let i = 0; i < n; i++) {
      const t = y - (i + 1) * h, d = (i + 1) * tread; // prettier-ignore
      stair(g, w, t, h, d - tread, i ? tread : 0.02, n < 60);
    }
  if (cheeks)
    for (const s of [-1, 1]) {
      const c = s * (w / 2 + cheeks / 2), b = y - n * h, L = n * tread; // prettier-ignore
      g.ink(cheekMat);
      const o = [[-0.1, b - 0.5], [L + 0.25, b - 0.5], [L + 0.25, b + 0.35], [L - 0.05, b + 0.4], [0.1, y + 0.32], [-0.1, y + 0.32]]; // prettier-ignore
      g.push().move(c, 0, 0).turn(-90).plate(o.map(([p, q]) => [p, q]), 0, cheeks).pop(); // prettier-ignore
    }
  g.pop();
  return n * tread;
}
/** calls f(x, z, random) at points strewn over a plan, about every so many metres. o: seed, keep(x, z) -> false to leave one out */
export function scatter(P, plan, every, f, { seed = 1, keep, jitter = 0.8 } = {}) {
  let s = seed * 7919 + 13;
  const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296),
    xs = plan.map((p) => p[0]), zs = plan.map((p) => p[1]); // prettier-ignore
  let n = 0;
  for (let z = floor(min(...zs) / every) * every; z <= max(...zs); z += every)
    for (let x = floor(min(...xs) / every) * every; x <= max(...xs); x += every) {
      const X = x + (r() - 0.5) * every * jitter, Z = z + (r() - 0.5) * every * jitter, q = r(); // prettier-ignore
      if (inside(plan, X, Z) && (!keep || keep(X, Z))) (f(X, Z, q, r), n++);
    }
  return n;
}
