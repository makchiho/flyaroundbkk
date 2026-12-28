// Parts that many models share.
import { M, TINT, rnd } from '../form.js';
import { rect, pick } from '../blocks.js';
export { M, TINT, rnd, rect, pick };
const TAU = Math.PI * 2;
export const STEEL = 0xa9adb0,
  WHITE = 0xe9e8e2,
  BLACK = 0x17191b;
// a picture of any outline, middle x, y, z, looking to +x or +z; pts in -1..1; the picture lies over the square round it
export function shape(f, x, y, z, r, pts, to = 2) {
  const at = ([u, v]) => (to === 2 ? [x + u * r, y + v * r, z] : to === 3 ? [x - u * r, y + v * r, z] : to === 0 ? [x, y + v * r, z - u * r] : [x, y + v * r, z + u * r]),
    uv = ([u, v]) => [0.5 + u / 2, 0.5 + v / 2]; // prettier-ignore
  for (let i = 1; i + 1 < pts.length; i++) {
    const t = [pts[0], pts[i], pts[i + 1]];
    f.tri(...t.map(at), null, t.map(uv));
  }
  return f;
}
export const round = (n = 20) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU), Math.sin((i / n) * TAU)]);
export const DIAMOND = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // prettier-ignore
export const OCTA = [[-0.41, -1], [0.41, -1], [1, -0.41], [1, 0.41], [0.41, 1], [-0.41, 1], [-1, 0.41], [-1, -0.41]]; // prettier-ignore
export const GIVE = [[0, -0.75], [1, 0.95], [-1, 0.95]]; // prettier-ignore
export const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; // prettier-ignore
// tyre lying about an axle along z, with its rim
export function wheel(f, x, y, z, r, w, spokes = 5, rimmed = true) {
  const n = 36;
  f.ink(0x15161a, M.rubber)
    .push()
    .move(x, y, z)
    .tilt(Math.PI / 2);
  f.lathe([[r * 0.7, -w / 2], [r * 0.93, -w / 2], [r, -w * 0.28], [r, w * 0.28], [r * 0.93, w / 2], [r * 0.7, w / 2]], n); // prettier-ignore
  f.pop();
  if (!rimmed) return f;
  for (const s of [-1, 1]) {
    const q = z + s * w * 0.42;
    f.ink(0xb9bec0, M.steel).disc(x, y, q, r * 0.74, r * 0.62, 30);
    f.disc(x, y, q + s * 0.012, r * 0.2, 0, 10);
    if (f.q < 2)
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * TAU + 0.3,
          c = Math.cos(a) * r,
          d = Math.sin(a) * r;
        f.rod([x + c * 0.16, y + d * 0.16, q], [x + c * 0.68, y + d * 0.68, q], spokes > 6 ? 0.005 : 0.018, undefined, 4);
      }
  }
  return f;
}
// plastic stool: a square seat with a hole, four splayed legs, a skirt
export function stool(f, x, z, col, h = 0.44) {
  f.ink(col, M.plastic);
  f.box(x, h - 0.022, z, 0.3, 0.022, 0.3, { r: 0.012 }).box(x, h - 0.085, z, 0.285, 0.065, 0.285, { top: 1.02 });
  for (const u of [-1, 1])
    for (const v of [-1, 1]) f.rod([x + u * 0.16, 0, z + v * 0.16], [x + u * 0.118, h - 0.05, z + v * 0.118], 0.02, 0.028, 5);
  if (f.q === 0) f.ink(0x0c0c0e, M.dark).disc(x, h + 0.0015, z, 0.028, 0, 10, 'y');
  return f;
}
// folding table with a steel or plastic top; what: [sauces, tissue]
export function table(f, x, z, l = 0.95, w = 0.62, h = 0.73, set = true, top = 0xc3c8ca) {
  f.ink(top, M.steel).box(x, h - 0.03, z, l, 0.03, w, { r: 0.008 });
  f.ink(0x8f9598, M.steel);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) f.rod([x + s * l * 0.44, 0, z + t * w * 0.42], [x - s * l * 0.4, h - 0.03, z + t * w * 0.42], 0.012, undefined, 5);
  if (!set) return f;
  f.ink(0xb9b4a4, M.plastic).box(x + 0.14, h, z - 0.14, 0.24, 0.035, 0.15, { r: 0.01 });
  [0xb3170f, 0xd9a01c, 0x3b1a10, 0xe9e6da].forEach((c, i) => jar(f, x + 0.06 + (i % 2) * 0.13, h + 0.03, z - 0.175 + (i >> 1) * 0.08, 0.03, 0.075, c));
  f.ink(0xe05a9a, M.plastic).box(x - 0.27, h, z + 0.05, 0.12, 0.13, 0.12, { r: 0.02 }).ink(0xf4f4f0, M.card).box(x - 0.27, h + 0.13, z + 0.05, 0.06, 0.05, 0.015);
  return f;
} // prettier-ignore
// a glass jar with something in it and a lid
export function jar(f, x, y, z, r, h, col, lid = 0xb9bec0) {
  f.ink(col, M.liquid).lathe([[r * 0.94, 0], [r, h * 0.1], [r, h * 0.8], [r * 0.8, h * 0.92], [r * 0.8, h]], 10, x, y, z); // prettier-ignore
  return lid ? f.ink(lid, M.steel).lathe([[r * 0.88, h], [r * 0.88, h * 1.12], [0, h * 1.13]], 9, x, y, z) : f; // prettier-ignore
}
// bottle with label and cap
export function bottle(f, x, y, z, r, h, col, cap = 0xc0281c, label = 0) {
  f.ink(col, M.liquid).lathe([[r * 0.9, 0], [r, h * 0.05], [r, h * 0.5], [r * 0.86, h * 0.62], [r * 0.36, h * 0.8], [r * 0.32, h * 0.95]], 9, x, y, z); // prettier-ignore
  if (label && f.q === 0) f.ink(label, M.card).lathe([[r * 1.02, h * 0.18], [r * 1.02, h * 0.42]], 9, x, y, z); // prettier-ignore
  return f.ink(cap, M.plastic).lathe([[r * 0.4, h * 0.94], [r * 0.4, h], [0, h]], 7, x, y, z); // prettier-ignore
}
export const bowl = (f, x, y, z, r = 0.085, col = 0xf0eee6, fill = 0) => {
  f.ink(col, M.sheen).lathe([[r * 0.42, 0], [r * 0.5, 0.012], [r * 0.86, r * 0.42], [r, r * 0.78], [r * 0.95, r * 0.78], [r * 0.8, r * 0.5]], 12, x, y, z); // prettier-ignore
  if (fill) f.ink(fill, M.crisp).lathe([[r * 0.9, r * 0.6], [r * 0.45, r * 0.72], [0, r * 0.75]], 10, x, y, z); // prettier-ignore
  return f;
};
// steel pot or tray
export const pot = (f, x, y, z, r, h, fill = 0, mat = M.crisp) => {
  f.ink(0xc6cbcd, M.chrome).lathe([[r * 0.94, 0], [r, 0.02], [r, h], [r * 1.05, h + 0.012], [r * 0.97, h + 0.012], [r * 0.95, h * 0.6]], 16, x, y, z); // prettier-ignore
  if (fill) f.ink(fill, mat).lathe([[r * 0.96, h * 0.8], [r * 0.5, h * 0.86], [0, h * 0.88]], 12, x, y, z); // prettier-ignore
  return f;
};
export function tray(f, x, y, z, l, w, fill, mat = M.crisp, rim = 0xc6cbcd) {
  f.ink(rim, M.steel).box(x, y, z, l, 0.03, w, { topZ: 1.06, top: 1.04 });
  return f.ink(fill, mat).box(x, y + 0.03, z, l * 0.94, 0.012, w * 0.92);
}
// bamboo basket or plastic tub with its load rounded over the rim
export function basket(f, x, y, z, r, h, col = 0xb58a4a, mat = M.weave) {
  return f.ink(col, mat).lathe([[r * 0.72, 0], [r * 0.98, h * 0.85], [r * 1.04, h * 0.86], [r * 1.04, h], [r * 0.94, h], [r * 0.86, h * 0.6]], 14, x, y, z); // prettier-ignore
}
// fruit or whatever is round, heaped: a pyramid of rows on a bed of l x w. r: radius; cols: picked at random; grow: [flat, long]
export function heap(f, x, y, z, l, w, r, cols, { rows = 3, mat = M.fruit, seed = 1, sy = 1, sx = 1, n = 8, jig = 0.14 } = {}) {
  const R = rnd(seed + x * 3.1 + z * 7.7);
  if (r < 0.036) n = Math.min(n, 6);
  if (f.q > 1 || (f.q === 1 && r < 0.028)) {
    // from afar: one rounded mound in the mean colour
    const h = r * 2 * sy * (0.6 + rows * 0.75);
    f.ink(cols[0], mat).box(x, y, z, l, h * 0.55, w, { top: 0.86 });
    return f.box(x, y + h * 0.55, z, l * 0.84, h * 0.4, w * 0.84, { top: 0.6 });
  }
  const dx = r * 2 * sx * 0.97,
    dz = r * 2 * 0.95;
  for (let k = 0; k < rows; k++) {
    const nx = Math.max(1, Math.floor(l / dx) - k),
      nz = Math.max(1, Math.floor(w / dz) - k);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        // what lies inside the heap is never seen
        const rim = i === 0 || j === 0 || i === nx - 1 || j === nz - 1;
        if (!rim && k < rows - 1) continue;
        f.ink(cols[Math.floor(R() * cols.length)], mat);
        const s = R.in(0.9, 1.08);
        f.ball(
          x + (i - (nx - 1) / 2) * dx + R.in(-jig, jig) * r,
          y + r * sy * (1 + k * 1.55),
          z + (j - (nz - 1) / 2) * dz + R.in(-jig, jig) * r,
          r * sx * s, r * sy * s, r * s, n,
        ); // prettier-ignore
      }
  }
  // the bed under them
  return f.ink(cols[0], M.dark).box(x, y, z, l * 0.86, r * sy * rows, w * 0.86, { top: 0.6 });
}
// the big sun umbrella of the stalls, in two colours by turns, on an iron foot; its cloth hangs a little between the ribs
export function umbrella(f, x, z, h, r, a, b, { n = 8, foot = true, seed = 1, lean = 0 } = {}) {
  f.push().move(x, 0, z).tilt(lean, lean * 0.6);
  f.ink(0xd8d8d4, M.steel).rod([0, 0, 0], [0, h + 0.14, 0], 0.022, 0.016, 7);
  if (foot) f.ink(0x9a958a, M.concrete).lathe([[0.24, 0], [0.24, 0.07], [0.05, 0.11]], 12); // prettier-ignore
  const drop = (q) => 0.3 * q ** 1.7 * r * 0.95,
    P = (t, q, y = 0) => {
      // between the ribs the edge comes in and sags
      const k = Math.abs((((t * n) % 1) + 1) % 1 - 0.5) * 2, // 1 on a rib
        s = q * r * (0.955 + 0.045 * k);
      return [Math.cos(t * TAU) * s, h - drop(q) - (1 - k) * 0.035 * q * r + y, Math.sin(t * TAU) * s];
    };
  const Q = f.q < 1 ? [0, 0.3, 0.62, 1] : f.q < 2 ? [0, 0.55, 1] : [0, 1],
    parts = f.q < 1 ? 4 : f.q < 2 ? 2 : 1,
    N = (t, q) => {
      const c = Math.cos(t * TAU),
        s = Math.sin(t * TAU),
        e = 0.5 * q ** 0.7 * 0.95,
        l = Math.hypot(1, e);
      return [(c * e) / l, 1 / l, (s * e) / l];
    };
  const edge = h - drop(1) - 0.035 * r,
    flap = (px, py, pz) => (py < edge - 0.07 ? 1 : Math.hypot(px, pz) > r * 0.86 ? 0.36 : 0);
  for (let i = 0; i < n; i++) {
    f.ink(i % 2 ? b : a, M.cloth);
    for (let j = 0; j < parts; j++) {
      f.hang(flap, () => {
      const t0 = (i + j / parts) / n,
        t1 = (i + (j + 1) / parts) / n;
      for (let k = 0; k + 1 < Q.length; k++) {
        const [q0, q1] = [Q[k], Q[k + 1]],
          uv = (t, q) => [t * r * 6, q * r];
        if (!q0) f.tri(P(t0, 0), P(t1, q1), P(t0, q1), [N(t0, 0.02), N(t1, q1), N(t0, q1)], [uv(t0, 0), uv(t1, q1), uv(t0, q1)]);
        else f.quad(P(t0, q0), P(t1, q0), P(t1, q1), P(t0, q1), [N(t0, q0), N(t1, q0), N(t1, q1), N(t0, q1)], [uv(t0, q0), uv(t1, q0), uv(t1, q1), uv(t0, q1)]); // prettier-ignore
      }
      // the hanging hem with its scallops
      if (f.q < 2) {
        const m = (t0 + t1) / 2,
          c = [Math.cos(m * TAU), 0, Math.sin(m * TAU)];
        f.quad(P(t0, 1), P(t1, 1), P(t1, 1, -0.1), P(t0, 1, -0.1), [c, c, c, c]).tri(P(t0, 1, -0.1), P(t1, 1, -0.1), P(m, 1, -0.145), [c, c, c]);
      }
      });
    }
    // ribs and stretchers under the cloth
    if (f.q === 0) {
      f.ink(0xb9bec0, M.steel);
      f.tube([P(i / n, 0.02, -0.03), P(i / n, 0.5, -0.02), P(i / n, 0.98, -0.015)], 0.006, 4);
      f.rod([0, h - 0.62, 0], P(i / n, 0.52, -0.03), 0.005, undefined, 4);
    }
  }
  f.ink(a, M.plastic).ball(0, h + 0.1, 0, 0.03, 0.045, 0.03, 6);
  return f.pop();
} // prettier-ignore
// naked bulbs on a wire from a to b, hanging in a bow; each lights the model. s = 0: they are off
export function bulbs(f, a, b, n, sag = 0.12, s = 0.5, col = 0xffc070) {
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  f.ink(0x15171a, M.plastic).tube(
    Array.from({ length: 7 }, (_, i) => at(i / 6)),
    0.006,
    4,
  );
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n);
    f.ink(0x15171a, M.plastic).rod([x, y, z], [x, y - 0.05, z], 0.016, 0.02, 6);
    f.ink(s ? col : 0xa39a86, s ? M.bulb : M.plastic).ball(x, y - 0.095, z, 0.034, 0.045, 0.034, 8);
    if (s) f.lamp(x, y - 0.1, z, s);
  }
  return f;
}
export function tube(f, x, y, z, l, s = 0.8) {
  f.ink(0xd9dad6, M.paint).box(x, y, z, l + 0.06, 0.035, 0.06);
  f.ink(0xf4fff8, M.lamp).rod([x - l / 2, y - 0.02, z], [x + l / 2, y - 0.02, z], 0.014, undefined, 6);
  return f.lamp(x - l * 0.25, y - 0.05, z, s * 0.5).lamp(x + l * 0.25, y - 0.05, z, s * 0.5);
}
export function gas(f, x, z, col = 0x3f8a46) {
  f.ink(col, M.paint).lathe([[0.15, 0.03], [0.185, 0.07], [0.185, 0.5], [0.15, 0.58], [0.06, 0.62]], 14, x, 0, z); // prettier-ignore
  f.lathe([[0.15, 0], [0.15, 0.06]], 12, x, 0, z).lathe([[0.1, 0.58], [0.105, 0.72]], 10, x, 0, z, { from: 0.1, to: 0.9 }); // prettier-ignore
  return f.ink(0xb08a3a, M.steel).rod([x, 0.6, z], [x, 0.69, z], 0.02, undefined, 6);
}
export function crate(f, x, y, z, col, a = 0) {
  f.push().move(x, y, z).turn(a);
  f.ink(col, M.plastic);
  if (f.q > 1) return f.box(0, 0, 0, 0.52, 0.3, 0.36).pop();
  f.box(0, 0.0, 0, 0.5, 0.03, 0.34).box(0, 0.27, 0.17, 0.52, 0.035, 0.02).box(0, 0.27, -0.17, 0.52, 0.035, 0.02).box(0.25, 0.27, 0, 0.02, 0.035, 0.34).box(-0.25, 0.27, 0, 0.02, 0.035, 0.34); // prettier-ignore
  for (const z of [-0.165, 0.165]) {
    for (let i = 0; i < 7; i++) f.box(-0.235 + i * 0.0783, 0.02, z, 0.03, 0.26, 0.016);
    f.box(0, 0.13, z, 0.49, 0.025, 0.018);
  }
  for (const x of [-0.245, 0.245]) {
    for (let i = 0; i < 5; i++) f.box(x, 0.02, -0.14 + i * 0.07, 0.016, 0.26, 0.03);
    f.box(x, 0.13, 0, 0.018, 0.025, 0.33);
  }
  return f.pop();
}
// cool box with ice
export function icebox(f, x, z, col = 0xc8321e, open = false, l = 0.62, h = 0.42, w = 0.42) {
  f.ink(col, M.plastic).box(x, 0, z, l, h, w, { r: 0.03, top: 1.04 });
  f.ink(0xeceae2, M.plastic).box(x, h, z, l * 1.06, 0.02, w * 1.06);
  if (!open) return f.box(x, h + 0.02, z, l * 1.06, 0.06, w * 1.06, { r: 0.02, top: 0.97 });
  f.ink(0xdfeef4, M.ice);
  const R = rnd(3);
  for (let i = 0; i < 26; i++) f.push().move(x + R.in(-0.42, 0.42) * l, h - 0.01, z + R.in(-0.4, 0.4) * w).turn(R() * 6).tilt(R() * 3, R()).box(0, 0, 0, 0.045, 0.045, 0.045, { r: 0.006 }).pop(); // prettier-ignore
  return f;
}
// marigolds and jasmine on a thread: a loop hung from a point, with its tassel
export function garland(f, x, y, z, w, h, { col = 0xf0a412, r = 0.022, axis = 'x', tassel = true } = {}) {
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * TAU - Math.PI / 2 + Math.PI,
      v = -h / 2 + (Math.sin(a) * h) / 2,
      u = ((Math.cos(a) * w) / 2) * (0.35 + 0.65 * Math.min(1, (-v / h) * 1.5)); // it falls from its nail, widest near the foot
    pts.push(axis === 'x' ? [x + u, y + v, z] : [x, y + v, z + u]);
  }
  if (f.q > 1) f.ink(col, M.flower).tube(pts, r, 7);
  else
    f.hang(
      (px, py, pz) => ((y - py) / h) * 0.7,
      () => f.ink(col, M.flower).tube(pts, r, 7),
    );
  if (!tassel) return f;
  f.hang(
    () => 0.7,
    () => {
      f.ink(0xf4f1e4, M.flower).tube([[x, y - h, z], [x, y - h - 0.07, z]], [r * 0.8, r * 0.7], 6); // prettier-ignore
      f.ink(0xb3203a, M.flower).ball(x, y - h - 0.1, z, r * 1.5, r * 1.4, r * 1.5, 7);
    },
  );
  return f;
}
// what has been spilt or trodden in under a thing: an uneven dark patch l x w
export const stain = (f, x, z, l, w, col = 0x1c1814, water = false) =>
  f.q > 2 ? f : f.ink(col, water ? M.water : M.stain).flat(x, water ? 0.014 : 0.01, z, l, w, [-1, -1, 1, 1]);
// weeds and grass in a crack: n blades round x, z
export function tuft(f, x, z, r, n, h = 0.16, cols = [0x5f7a34, 0x7a8a40, 0x4a6428, 0x9a8f52], seed = 1) {
  if (f.q > 1) return f;
  const R = rnd(seed + x * 5.1 + z * 3.3);
  return f.hang((_, y) => y / h, () => {
    for (let i = 0; i < (f.q ? n >> 1 : n); i++) {
      const a = R() * TAU,
        d = R() * r,
        X = x + Math.cos(a) * d,
        Z = z + Math.sin(a) * d,
        b = R() * TAU,
        t = h * R.in(0.45, 1.15),
        o = R.in(0.15, 0.6) * t,
        w = R.in(0.005, 0.011) * (f.q ? 1.7 : 1),
        c = Math.cos(b),
        s = Math.sin(b);
      f.ink(R.pick(cols), M.leaf);
      const N = [-s * 0.4, 0.8, c * 0.4];
      f.tri([X - s * w, 0, Z + c * w], [X + s * w, 0, Z - c * w], [X + c * o, t, Z + s * o], [N, N, N], [[0, 0], [1, 0], [0.5, 1]]);
    }
  });
} // prettier-ignore
// a board on two sides of something: block of the sheet picked by the copy
export const sign = (f, x, y, z, w, h, to, block = 'stall') => f.ink(0xffffff, pick(block)).face(x, y, z, w, h, to);
export const print = (f, x, y, z, w, h, to, block, i) => f.ink(0xffffff, M.print).face(x, y, z, w, h, to, rect(block, i));
// bright awning cloth between two rails, sagging a little; stripes: colours by turns
export function awning(f, x0, x1, z0, y0, z1, y1, cols, { sag = 0.06, wave = 0.02, n = 6, hem = 0.16 } = {}) {
  const k = Math.max(cols.length > 1 ? 2 : 1, Math.round((x1 - x0) / (cols.length > 1 ? 0.3 : 1.2)));
  for (let i = 0; i < k; i++) {
    const a = x0 + ((x1 - x0) * i) / k,
      b = x0 + ((x1 - x0) * (i + 1)) / k,
      dip = (u, v) => [0, -sag * 4 * v * (1 - v) - wave * Math.sin(((i + u) / k) * 20) * v, 0];
    f.ink(cols[i % cols.length], M.cloth);
    // the belly of the cloth breathes, its hem flaps
    f.hang((_, py, pz) => (((pz - z0) / (z1 - z0)) % 1 > 0.2 && Math.abs((pz - z0) / (z1 - z0) - 0.5) < 0.3 ? 0.36 : 0), () =>
      f.sheet([a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1], cols.length > 1 ? 1 : 3, n, dip),
    );
    if (hem) f.hang((_, py) => (py < y1 - hem * 0.75 ? 1 : 0), () => f.sheet([a, y1 - hem, z1], [b, y1 - hem, z1], [b, y1, z1], [a, y1, z1], cols.length > 1 ? 1 : 3, 1, (u) => [0, -wave * Math.sin(((i + u) / k) * 20), 0]));
  }
  return f;
} // prettier-ignore
