// The pick-up half the country drives, parked: the very body that drives by (js/traffic/cars.js), in the materials of the roadside. What the
// traffic's shader draws on that body from measurements is laid on it here in thin patches that follow its skin: lamps, grille, doors, handles.
import { M, print, wheel } from './parts.js';
import { Kit } from '../../../traffic/kit.js';
import { K } from '../../../traffic/kinds.js';
import { CARS, car, shape } from '../../../traffic/cars.js';
const C = CARS.pickup,
  BED = C.bed[2],
  made = [];
// The skin of the traffic's cars runs over the wheels, and their shader leaves it out there: here the openings are cut, a triangle at the edge first
// into pieces no longer than fine
const half = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t);
function arch(out, kind, p, n, fine) {
  const R = shape(C).Ra - 0.004,
    ax = C.ax[+(p[0][0] < 0)],
    d = p.map(([x, y]) => Math.hypot(x - ax, y - C.r) - R),
    long = [0, 1, 2].map((i) => Math.hypot(p[i][0] - p[(i + 1) % 3][0], p[i][1] - p[(i + 1) % 3][1])),
    most = Math.max(...long);
  if (Math.min(...d) > most) return void out.push([kind, p, n]);
  if (Math.max(...d) <= 0) return;
  if (most > fine) {
    const i = long.indexOf(most),
      [j, k] = [(i + 1) % 3, (i + 2) % 3],
      [q, m] = [half(p[i], p[j]), half(n[i], n[j])];
    arch(out, kind, [p[i], q, p[k]], [n[i], m, n[k]], fine);
    return arch(out, kind, [q, p[j], p[k]], [m, n[j], n[k]], fine);
  }
  const P = [],
    N = [];
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    if (d[i] > 0) (P.push(p[i]), N.push(n[i]));
    if (d[i] > 0 !== d[j] > 0) (P.push(half(p[i], p[j], d[i] / (d[i] - d[j]))), N.push(half(n[i], n[j], d[i] / (d[i] - d[j]))));
  }
  for (let i = 2; i < P.length; i++) out.push([kind, [P[0], P[i - 1], P[i]], [N[0], N[i - 1], N[i]]]);
}
// the body once for each level of the traffic's: runs of [colour, material, corners]
function body(lod) {
  if (made[lod]) return made[lod];
  const b = new Kit([700, 4000, 16000][lod]);
  car(b, C, lod);
  const out = [],
    seen = new Set();
  for (let t = 0; t < b.ni; t += 3) {
    const q = [0, 1, 2].map((k) => b.i[t + k] * 12),
      kind = b.v[q[0] + 9] % 32;
    // wheels and number plates are the roadside's own
    if (kind === K.tyre || kind === K.rim || kind === K.disc || kind === K.plate) continue;
    if (kind === K.mirror) {
      // the glass is a square, which their shader rounds off: eight corners inside it
      const [a, , c] = q.map((o) => [...b.v.subarray(o, o + 3)]);
      if (seen.has(a.join())) continue;
      seen.add(a.join());
      const [m, u, v] = [half(a, c), [0, 0, (c[2] - a[2]) / 2], [0, (c[1] - a[1]) / 2, 0]],
        at = (k) => m.map((x, i) => x + (u[i] * Math.cos(k * 0.7854) + v[i] * Math.sin(k * 0.7854)) * 0.9);
      for (let k = 0; k < 8; k++) out.push([kind, [m, at(k), at(k + 1)], Array(3).fill([-1, 0, 0])]);
      continue;
    }
    const p = q.map((o) => [...b.v.subarray(o, o + 3)]),
      n = q.map((o) => [...b.v.subarray(o + 3, o + 6)]);
    if (kind === K.paint && lod && Math.min(...p.map((v) => Math.abs(v[2]))) > 0.5) arch(out, kind, p, n, lod > 1 ? 0.14 : 0.3);
    else out.push([kind, p, n]);
  }
  return (made[lod] = out);
}
// draws it, and gives the height of the floor of its bed, which lies 35 cm below the rails
export function pickup(f, col) {
  const o = shape(C),
    LOOK = {
      [K.paint]: [col, M.sheen],
      [K.flat]: [col, M.sheen],
      [K.glass]: [0x141b1e, M.glass],
      [K.chrome]: [0xb9bfc1, M.chrome],
      [K.mirror]: [0x9fb0b8, M.chrome],
    };
  for (const [kind, p, n] of body([2, 1, 1, 0][f.q])) {
    f.ink(...(LOOK[kind] || [0x17191b, M.plastic]));
    f.tri(...p, n, p.map(([x, y, z]) => [x + z * 0.5, y])); // prettier-ignore
  }
  for (const x of C.ax)
    for (const s of [-1, 1])
      if (f.q > 1) f.ink(0x15161a, M.dark).disc(x, C.r, s * 0.915, C.r, 0, 16).ink(0x8d9294, M.steel).disc(x, C.r, s * 0.922, C.r * 0.6, 0, 10);
      else {
        f.ink(0x0c0d0e, M.dark).disc(x, C.r, s * 0.79, C.r * 0.75, 0, 20);
        wheel(f, x, C.r, s * 0.81, C.r, 0.24, 6);
      }
  // ---- on the skin: s metres round the body from the middle of its nose (or, back, of its tail), y up, d off it ----
  const on = (s, y, d, back, side) => {
      const q = o.sample(back ? o.len - Math.abs(s) : Math.abs(s)),
        p = o.at(q, (y - o.low(q.x)) / (o.top(q.x) - o.low(q.x)));
      return [p[0] + q.nx * d, y, (p[2] + q.nz * d) * side];
    },
    // a patch with these corners [s, y, ...], in a net fine enough to follow the skin
    patch = (P, d, back, side, step = [0.05, 0.1, 0.3, 9][f.q]) => {
      const S = P.filter((_, i) => i % 2 === 0),
        Y = P.filter((_, i) => i % 2),
        [a, b] = [Math.min(...S), Math.max(...S)],
        n = Math.max(1, Math.round((b - a) / step)),
        m = Math.max(1, Math.round((Math.max(...Y) - Math.min(...Y)) / (step * 0.7))),
        span = (s) => {
          let [lo, hi] = [9, -9];
          for (let i = 0, j = S.length - 1; i < S.length; j = i++) {
            if (s < Math.min(S[i], S[j]) - 1e-6 || s > Math.max(S[i], S[j]) + 1e-6) continue;
            for (const y of Math.abs(S[i] - S[j]) < 1e-6 ? [Y[i], Y[j]] : [Y[i] + ((Y[j] - Y[i]) * (s - S[i])) / (S[j] - S[i])])
              ((lo = Math.min(lo, y)), (hi = Math.max(hi, y)));
          }
          return [lo, hi];
        };
      for (let i = 0; i < n; i++) {
        const [s0, s1] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n],
          [l0, h0] = span(s0),
          [l1, h1] = span(s1),
          p0 = (k) => on(s0, l0 + ((h0 - l0) * k) / m, d, back, side),
          p1 = (k) => on(s1, l1 + ((h1 - l1) * k) / m, d, back, side);
        for (let k = 0; k < m; k++) {
          const c = [p0(k), p1(k), p1(k + 1), p0(k + 1)];
          f.quad(...((side > 0) === !back ? c.reverse() : c));
        }
      }
    },
    round = (s, y, r, d, side) => patch(Array.from({ length: 10 }, (_, i) => [s + r * Math.cos(i * 0.6283), y + r * Math.sin(i * 0.6283)]).flat(), d, false, side, r / 5); // prettier-ignore
  for (const side of [-1, 1]) {
    f.ink(0x15181a, M.plastic).always(() => patch([0, 0.69, 0.45, 0.69, 0.46, 0.91, 0, 0.91], 0.005, false, side));
    f.ink(0x3c4448, M.glass);
    patch(C.head, 0.006, false, side);
    f.ink(0x8a0f0a, M.reflex);
    patch(C.tailp, 0.006, true, side);
    if (f.q > 1) continue;
    // bars of chrome in the grille and round it; two lamps behind each glass, the amber one outside
    f.ink(0xb9bfc1, M.chrome);
    for (const y of f.q ? [0.8] : [0.745, 0.8, 0.855]) patch([0, y - 0.008, 0.455, y - 0.008, 0.455, y + 0.008, 0, y + 0.008], 0.014, false, side);
    patch([0, 0.905, 0.47, 0.905, 0.47, 0.922, 0, 0.922], 0.012, false, side);
    f.ink(0xe4ecee, M.chrome);
    round(0.66, 0.85, 0.052, 0.012, side);
    round(0.82, 0.865, 0.045, 0.012, side);
    f.ink(0xe88a1c, M.reflex);
    patch([1.02, 0.872, 1.11, 0.885, 1.11, 0.912, 1.02, 0.905], 0.011, false, side);
    f.ink(0xe8e6e0, M.reflex);
    patch([0.75, 0.86, 0.84, 0.86, 0.84, 0.92, 0.75, 0.92], 0.012, true, side);
    f.ink(0x15181a, M.plastic);
    patch([0, 0.46, 0.6, 0.46, 0.55, 0.59, 0, 0.59], 0.005, false, side);
    f.ink(0xdfe6e4, M.chrome);
    round(0.92, 0.54, 0.042, 0.008, side);
    // the gaps of the doors, of the bed behind the cabin and of the flap for the tank
    const down = (x, y0, y1) => {
      for (let i = 0, n = f.q ? 5 : 14; i < n; i++) {
        const y = (k) => y0 + ((y1 - y0) * k) / n,
          p = (dx, k) => [x + dx, y(k), side * (o.wall(x, y(k)) + 0.004)];
        f.quad(p(-0.004, i), p(0.004, i), p(0.004, i + 1), p(-0.004, i + 1));
      }
    };
    f.ink(0x0b0c0d, M.dark);
    for (const x of [C.door[0], C.door[1]]) down(x, 0.42, 1.07);
    down(C.door[2], 0.78, 1.07);
    down(-0.9, 0.42, 1.08);
    if (side < 0 && !f.q) f.box(-1.1, 0.88, side * (o.wall(-1.1, 0.94) + 0.001), 0.15, 0.004, 0.004).box(-1.1, 1.02, side * (o.wall(-1.1, 1.02) + 0.001), 0.15, 0.004, 0.004);
    // a step under the doors
    f.ink(0x17191b, M.plastic).rod([-0.8, 0.36, side * 0.89], [0.98, 0.36, side * 0.89], 0.035, undefined, 6, true);
  }
  if (f.q < 2) {
    // the rear bumper, the handle of the flap
    f.ink(0xb9bfc1, M.chrome).box(-2.7, 0.5, 0, 0.13, 0.12, 1.66, { r: 0.03 });
    f.ink(0x17191b, M.plastic).box(-2.625, 0.97, 0, 0.03, 0.05, 0.2, { r: 0.01 });
  }
  const nose = on(0, C.plate[0], 0.02, false, 1)[0];
  print(f, nose, C.plate[0] - 0.02, 0, 0.36, 0.14, 0, 'tag', 12);
  print(f, -2.772, 0.56, 0, 0.36, 0.14, 1, 'tag', 13);
  return BED + 0.005;
} // prettier-ignore
