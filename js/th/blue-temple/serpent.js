// A great serpent of the north as a balustrade: the body comes down a stair, lies in one bend on the ground and rears up, jaws apart, with a mane
// of carved flames from the brow to the tail. An own model after the common type, not after any one work.
//   snake(g, [[z, y, k], ...], r, { from, jaw, mane, look, big, skin, gilt, horn })   the same along any line in the plane x = 0, k times r thick, from the
//   tail to the nape; from: the point at which the plates of the belly begin; jaw: how far it gapes, in degrees; mane: how long its flames are;
//   big: the head, in r; look: how far it looks down; horn: null for none; fin: the ink of its cheeks and of every other flame, gold if not said
//   serpent(g, { rise, run, h, r, skin, gilt, horn })   its foot at 0, 0, 0, it looks to +z; the stair climbs `rise` over `run` metres to -z;
//   h: height of the brow; r: radius of the body; skin, gilt, horn: (g) => g with the ink chosen
import { curve } from '../kit/mesh.js';
import { flame } from '../white-temple/flame.js';
const { sin, cos, PI, hypot, max, min, atan2 } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
// a flame whose foot stands at (y, z) and that points along (dy, dz) in the plane of the serpent, its tip bending backwards
const lick = (g, x, y, z, dy, dz, high, wide, thick, splay = 0) => {
  g.push().move(x, y, z).roll(-splay).turn(90).roll((atan2(dz, dy) * 180) / PI).size(wide, high, thick); // prettier-ignore
  flame(g);
  g.pop();
};
// half a tube from u = 0 to 1 whose section is given by rows [z, half width, y of the edge, height over it]
function shell(g, rows, across, along, down = false) {
  const at = (u) => {
    const q = min(0.99999, u) * (rows.length - 1), i = q | 0, t = q - i, n = rows.length - 1; // prettier-ignore
    const p = (k) => rows[max(0, min(n, k))];
    return p(i).map((_, k) => {
      const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]];
      return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    });
  };
  g.sheet((u, v) => {
    const [z, w, y, h] = at(u), a = (down ? 1 - v : v) * PI; // prettier-ignore
    return [cos(a) * w * (1 + 0.12 * sin(a) ** 2), y + sin(a) ** 0.85 * h * (down ? -1 : 1), z];
  }, along, across); // prettier-ignore
  // palate
  if (g.fine) {
    g.ink('plain', 0x8a1c1c, { glow: 0.5 });
    g.sheet((u, v) => { const [z, w, y] = at(u * 0.97); return [mix(-w, w, down ? v : 1 - v) * 0.98, y + (down ? -0.02 : 0.05) * sin(v * PI), z]; }, along, 4); // prettier-ignore
  }
}
function head(g, { skin, gilt, horn, fin = gilt, jaw = 24, mane = 1 }) {
  const f = g.fine, c = g.close; // prettier-ignore
  // it is drawn 1 long from the nape to the lip; the upper jaw
  const top = [[-0.1, 0.2, 0.02, 0.24], [0.1, 0.27, 0.0, 0.33], [0.32, 0.25, 0.02, 0.34], [0.5, 0.18, 0.05, 0.22], [0.72, 0.155, 0.08, 0.15], [0.92, 0.15, 0.1, 0.17], [1.04, 0.09, 0.15, 0.15], [1.08, 0.01, 0.2, 0.06]]; // prettier-ignore
  skin(g);
  shell(g, top, c ? 14 : f ? 9 : 4, c ? 20 : f ? 12 : 5);
  g.push().move(0, -0.03, 0.06).tilt(jaw);
  skin(g);
  shell(g, [[-0.12, 0.2, 0, 0.2], [0.1, 0.23, 0.0, 0.2], [0.36, 0.17, 0.0, 0.13], [0.62, 0.13, 0.0, 0.1], [0.82, 0.1, 0.03, 0.09], [0.9, 0.01, 0.06, 0.02]], c ? 10 : f ? 7 : 3, c ? 14 : f ? 9 : 4, true); // prettier-ignore
  if (f) {
    const n = c ? 7 : 4;
    g.ink('plain', 0xf6f0de, { glow: 0.6 }).both((g) => {
      g.tube([[0.09, 0.0, 0.76, 0.026], [0.1, 0.1, 0.8, 0.02], [0.095, 0.19, 0.78, 0]], 6, { smooth: 2 }); // prettier-ignore
      for (let i = 0; i < n; i++) { const t = i / n, z = mix(0.22, 0.68, t), x = mix(0.19, 0.115, t); g.tube([[x, -0.005, z, 0.017], [x, 0.055, z + 0.006, 0]], 4); } // prettier-ignore
    });
    g.ink('lacquer', 0xb01c20, { glow: 0.7 }).tube([[0, 0.02, 0.1, 0.05], [0, 0.07, 0.4, 0.055], [0, 0.1, 0.68, 0.04], [0, 0.05, 0.86, 0.03], [0, 0.07, 0.98, 0]], 7, { smooth: 3, flat: 0.45 }); // prettier-ignore
    gilt(g).both((g) => g.tube([[0.24, 0.0, 0.0, 0.018], [0.225, 0.005, 0.2, 0.022], [0.15, 0.005, 0.5, 0.02], [0.125, 0.012, 0.7, 0.018], [0.05, 0.045, 0.87, 0.012]], 5, { smooth: 2 })); // prettier-ignore
  }
  // the beard
  gilt(g);
  for (const [z, y, l] of [[0.62, -0.08, 0.3], [0.4, -0.11, 0.36], [0.16, -0.17, 0.42]]) lick(g, 0, y, z, -1, -0.35, l, l * 0.8, 0.1); // prettier-ignore
  g.pop();
  if (f) {
    const n = c ? 8 : 5;
    g.ink('plain', 0xf6f0de, { glow: 0.6 }).both((g) => {
      g.tube([[0.12, 0.12, 0.9, 0.032], [0.128, 0.0, 0.945, 0.026], [0.115, -0.13, 0.92, 0]], 7, { smooth: 2 }); // prettier-ignore
      for (let i = 0; i < n; i++) { const t = i / n, z = mix(0.26, 0.82, t), x = mix(0.225, 0.145, t), y = mix(0.03, 0.09, t); g.tube([[x, y, z, 0.018], [x, y - 0.06, z + 0.008, 0]], 4); } // prettier-ignore
    });
    // lips of gold, nostrils, the brow, the eye under it
    gilt(g).both((g) => {
      g.tube([[0.25, 0.01, -0.02, 0.018], [0.275, 0.01, 0.12, 0.024], [0.25, 0.025, 0.34, 0.024], [0.175, 0.055, 0.54, 0.022], [0.155, 0.085, 0.76, 0.022], [0.14, 0.105, 0.94, 0.02], [0.03, 0.17, 1.07, 0.014]], 6, { smooth: 2 }); // prettier-ignore
      g.tube([[0.05, 0.24, 0.62, 0.02], [0.13, 0.27, 0.5, 0.036], [0.235, 0.32, 0.34, 0.044], [0.29, 0.36, 0.16, 0.034], [0.31, 0.46, 0.0, 0.018], [0.28, 0.54, -0.06, 0]], 7, { smooth: 3 }); // prettier-ignore
      g.ball(0.075, 0.25, 0.94, 0.045, 0.04, 0.055, 9);
    });
    g.both((g) => {
      g.ink('plain', 0xf2c23a, { glow: 1.2 }).ball(0.205, 0.225, 0.36, 0.062, 0.066, 0.078, 12);
      g.ink('glaze', 0x0c0806).ball(0.238, 0.218, 0.392, 0.036, 0.04, 0.044, 9);
      // a heavy lid that slants down to the snout
      gilt(g).tube([[0.15, 0.225, 0.47, 0.02], [0.225, 0.268, 0.42, 0.036], [0.272, 0.3, 0.34, 0.044], [0.27, 0.315, 0.25, 0.034], [0.25, 0.3, 0.17, 0.01]], 7, { smooth: 2 }); // prettier-ignore
      g.ink('plain', 0x14060a).ball(0.08, 0.262, 0.985, 0.02, 0.018, 0.018, 6);
    });
  }
  // the curled snout, the crest of the brow, ears and cheeks of flame
  gilt(g);
  lick(g, 0, 0.27, 0.96, 1, 0.25, 0.34, 0.3, 0.12);
  lick(g, 0, 0.2, 0.62, 1, -0.05, 0.36, 0.34, 0.12);
  for (const [z, y, l, a] of [[0.4, 0.32, 0.62, 0.12], [0.18, 0.32, 0.98, -0.2], [-0.04, 0.22, 0.86, -0.75]]) lick(g, 0, y, z, 1, a, l * mix(0.6, 1, mane), l * 0.62, 0.16); // prettier-ignore
  fin(g).both((g) => {
    for (const [z, y, a, l, s] of [[0.04, 0.16, 0.3, 0.66, 38], [0.0, 0.02, -0.4, 0.54, 52], [0.06, -0.12, -1.4, 0.44, 48]]) if (f || l > 0.6) lick(g, 0.22, y, z, max(0.15, 1 + a), -0.9, l, l * 0.6, 0.1, s); // prettier-ignore
  });
  if (horn && g.shows(0.05)) horn(g).both((g) => g.tube([[0.15, 0.3, 0.1, 0.06], [0.27, 0.46, 0.0, 0.055], [0.36, 0.66, -0.16, 0.044], [0.34, 0.88, -0.24, 0.03], [0.26, 1.06, -0.16, 0]], 8, { smooth: 3 })); // prettier-ignore
}
export function snake(g, S, r, { from = 5, jaw = 24, mane = 1, look = -2, big = 4.3, skin, gilt, horn, fin = gilt }) {
  const Q = curve(
    S.map(([z, y, k]) => [0, y, z, k * r]),
    g.close ? 7 : g.fine ? 4 : 2,
  );
  skin(g).tube(Q, g.close ? 11 : 10, { up: [1, 0, 0] });
  // which way it goes at each point, and what is its back there
  const n = Q.length, way = (i) => { const a = Q[max(0, i - 1)], b = Q[min(n - 1, i + 1)], l = hypot(b[1] - a[1], b[2] - a[2]) || 1; return [(b[1] - a[1]) / l, (b[2] - a[2]) / l]; }; // prettier-ignore
  let s = 0, last = -1, odd = 0; // prettier-ignore
  for (let i = 1; i < n; i++) {
    const p = Q[i], [ty, tz] = way(i), R = p[3], by = tz, bz = -ty; // prettier-ignore
    s += hypot(p[1] - Q[i - 1][1], p[2] - Q[i - 1][2]);
    // the mane: larger flames towards the head
    const k = ease(i / n), step = mix(0.62, 0.5, k) * (r / 0.42) * (g.fine ? 1 : 1.7); // prettier-ignore
    if (s - last > step && R > r * 0.3 && i < n - 1) {
      last = s;
      const l = mix(0.42, 1.3, k ** 1.3) * (r / 0.42) * mane;
      (odd++ % 2 ? fin : gilt)(g);
      lick(g, 0, p[1] + by * R * 0.86, p[2] + bz * R * 0.86, by + 0.55 * k, bz - 0.1, l, l * 0.8, 0.16);
    }
  }
  // plates of the belly from the ground to the chin, each over the next below
  if (g.fine) {
    g.ink('gold', undefined, { age: 0.1, glow: 1 });
    const B = curve(S.slice(from).map(([z, y, k]) => [0, y, z, k * r]), 24), m = g.close ? 8 : 5, long = (g.close ? 0.48 : 0.72) * r; // prettier-ignore
    let a = 0, run = 0; // prettier-ignore
    for (let i = 1; i < B.length; i++) {
      run += hypot(B[i][1] - B[i - 1][1], B[i][2] - B[i - 1][2]);
      if (run < long) continue;
      const p = B[a], q = B[i], l = hypot(q[1] - p[1], q[2] - p[2]), ty = (q[1] - p[1]) / l, tz = (q[2] - p[2]) / l; // prettier-ignore
      const at = (c, out, j) => { const b = (j / m - 0.5) * 2, w = c[3] * out; return [sin(b) * w, c[1] - tz * cos(b) * w, c[2] + ty * cos(b) * w]; }; // prettier-ignore
      for (let j = 0; j < m; j++) {
        g.quad(at(p, 1.13, j), at(p, 1.13, j + 1), at(q, 1.02, j + 1), at(q, 1.02, j), { E: false });
        if (g.close) g.quad(at(p, 1.0, j), at(p, 1.0, j + 1), at(p, 1.13, j + 1), at(p, 1.13, j), { E: false });
      } // prettier-ignore
      a = i;
      run = 0;
    }
  }
  const e = Q[n - 1];
  g.push().move(0, e[1] - r * 0.24, e[2] + 0.02).tilt(look).size(r * big); // prettier-ignore
  head(g, { skin, gilt, horn, fin, jaw, mane });
  return g.pop();
}
export function serpent(g, { rise = 2, run = 6.6, h = 5, r = 0.42, wall = 0.55, ...o }) {
  const y0 = wall + r * 0.7;
  // [z, y, radius] from the tail at the head of the stair to the nape
  const S = [
    [-run - 0.9, rise + y0 + 0.5, 0.05], [-run - 0.3, rise + y0 + 0.02, 0.55], [-run + 0.5, rise * 0.93 + y0, 0.86], [-run * 0.66, rise * 0.66 + y0, 1], [-run * 0.33, rise * 0.33 + y0, 1], [-0.1, y0 + 0.02, 1.02],
    [r * 2.4, r * 1.5, 1.08], [r * 4.6, r * 2.2, 1.16], [r * 5.4, h * 0.34, 1.2], [r * 4.3, h * 0.5, 1.14], [r * 2.7, h * 0.64, 0.98], [r * 2.3, h * 0.77, 0.86], [r * 3.4, h * 0.86, 0.8],
  ]; // prettier-ignore
  return snake(g, S, r, { from: 6, ...o });
}
