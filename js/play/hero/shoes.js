// What people wear on their feet, in foot space: x across (the big toe at minus), y up from the ground, z forward from the ankle.
import { abs, clamp, curve, max, mix, ss } from './maths.js';
import { ball, bar, blade, both, melt } from './shapes.js';
import { slope } from './mesh.js';

// outline of a sole: z, middle, half the breadth
const SOLE = curve([[-0.076, 0.001, 0.004], [-0.071, 0.001, 0.0195], [-0.058, 0.001, 0.0292], [-0.03, 0.002, 0.0325], [0.01, 0.005, 0.0315], [0.05, 0.004, 0.0365], [0.1, -0.001, 0.0445], [0.135, -0.002, 0.0445], [0.165, -0.006, 0.0385], [0.188, -0.01, 0.0265], [0.199, -0.012, 0.0125], [0.203, -0.013, 0.003]], 200); // prettier-ignore
const outline = (x, z, grow = 0) => {
  const k = clamp(z, -0.075, 0.202),
    d = abs(x - SOLE(k, 0)) - SOLE(k, 1) - grow;
  return max(d * 0.86, z - 0.203 - grow, -0.076 - grow - z);
};
const spring = (z) => 0.011 * ss(0.12, 0.21, z) ** 1.5 + 0.004 * ss(-0.05, -0.08, z); // the toe is lifted a little

/** rings round the outline of a foot: wall gives [out, share of the height] for each */
function rim(n, wall, high, lift) {
  const P = [],
    I = [],
    uvs = [],
    edge = [];
  for (let i = 0; i < n; i++) {
    // from the heel along the outside to the toe and back along the inside, closer together at the ends
    const a = (i / n) * 2 * Math.PI,
      z = 0.0635 - 0.1395 * Math.cos(a) * (1 - 0.06 * Math.sin(a) ** 2),
      side = Math.sin(a) >= 0 ? 1 : -1;
    edge.push([SOLE(z, 0) + side * SOLE(z, 1), z]);
  }
  const N = edge.map((_, i) => {
    const [a, b] = [edge[(i + n - 1) % n], edge[(i + 1) % n]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  wall.forEach(([o, h], r) => {
    edge.forEach(([x, z], i) => {
      const inn = o < -0.02 ? 0.12 : 1; // the innermost ring closes over the middle
      const px = inn < 1 ? SOLE(z, 0) + (x - SOLE(z, 0)) * inn : x + N[i][0] * o,
        pz = inn < 1 ? mix(0.0635, z, 0.9) : z + N[i][1] * o;
      P.push(px, h * high(z) + lift(z), pz);
      uvs.push([z + 0.5, h * 0.03]);
      if (!r) return;
      const a = (r - 1) * n + i,
        b = (r - 1) * n + ((i + 1) % n);
      I.push(a, b, a + n, b, b + n, a + n);
    });
  });
  return { P: Float32Array.from(P), I, uvs };
}

/** trainers: { upper: a sheet with a hem round the ankle, sole, laces: ribbons } */
export function trainers({ high = 0 } = {}) {
  const upper = (x, y, z) => {
    y -= spring(z) * 0.8;
    let s = ball(x, y, z, 0.002, 0.045, -0.034, 0.0345, 0.052, 0.0395);
    s = melt(s, bar(x, y, z, 0.002, 0.098 + high * 0.05, -0.012, 0.001, 0.058, 0.0, 0.041, 0.038), 0.025);
    s = melt(s, bar(x, y, z, 0.0, 0.072, 0.012, -0.002, 0.045, 0.075, 0.0345, 0.0305), 0.03);
    s = melt(s, blade(x, y, z, 0.004, 0.03, 0.04, -0.003, 0.0285, 0.128, 0.036, 0.0425, 0, 1, 0, 0.7), 0.03);
    s = melt(s, ball(x, y, z, -0.007, 0.0285, 0.148, 0.0385, 0.0265, 0.0475), 0.02);
    s = melt(s, blade(x, y, z, -0.001, 0.1, 0.03, -0.002, 0.066, 0.072, 0.0135, 0.0145, 0, 0.55, 0.83, 0.45), 0.008); // tongue
    s = both(s, outline(x, z, 0.0012), 0.012);
    return both(s, 0.012 - y, 0.004);
  };
  const collar = (x, y, z) =>
    mix(0.088, 0.066, ss(-0.045, 0.0, z)) + high * 0.05 + 0.046 * ss(0.012, 0.03, z) + 0.3 * max(0, z - 0.05) - y;
  const laces = [];
  for (let i = 0; i < 6; i++) {
    const z = 0.036 + i * 0.0145;
    laces.push([[-0.0195, z + 0.003], [-0.0095, z], [0, z - 0.001], [0.0095, z], [0.0195, z + 0.003]]); // prettier-ignore
  }
  // the sole's outside from top to ground: how far out, how high
  const wall = [[-0.012, 1.04], [0.0012, 1.02], [0.0036, 0.86], [0.0028, 0.66], [0.0024, 0.6], [0.0042, 0.54], [0.0052, 0.3], [0.0042, 0.1], [0.0008, 0], [-0.006, 0], [-0.03, 0]]; // prettier-ignore
  return {
    upper,
    collar,
    laces,
    sole: (n) => rim(n, wall, (z) => mix(0.0305, 0.0225, ss(-0.03, 0.1, z)) + 0.0045 * ss(0.165, 0.2, z), spring),
  };
}
/** highest point of a solid at x, z, with its normal */
export function surface(f, x, z, y = 0.14) {
  for (let i = 0; i < 40; i++) {
    const d = f(x, y, z);
    if (d < 1e-5) break;
    y -= max(d * 0.9, 1e-5);
  }
  const g = [0, 1, 0, 1];
  slope(f, x, y, z, g);
  return { p: [x, y, z], n: [g[0], g[1], g[2]] };
}
/** flip-flops and strapped sandals */
export function sandals({ strap = 'thong', thick = 0.016 } = {}) {
  const wall = [[-0.03, 0.98], [-0.004, 0.98], [0.0022, 1.0], [0.0044, 0.9], [0.0046, 0.62], [0.0036, 0.56], [0.0038, 0.2], [0.0022, 0.04], [-0.004, 0], [-0.03, 0]], // prettier-ignore
    sole = (n) =>
      rim(
        n,
        wall,
        (z) => thick + 0.004 * ss(0.03, -0.05, z),
        (z) => 0.5 * spring(z),
      );
  const paths =
    strap === 'thong'
      ? [
          [[-0.0145, 0.158], [-0.015, 0.142], [-0.0215, 0.118], [-0.031, 0.09], [-0.037, 0.066], [-0.0375, 0.048]],
          [[-0.0145, 0.158], [-0.0125, 0.142], [0.001, 0.12], [0.02, 0.094], [0.034, 0.07], [0.0405, 0.05]],
        ]
      : [
          [[-0.0435, 0.1], [-0.03, 0.112], [-0.008, 0.115], [0.016, 0.11], [0.036, 0.096], [0.0465, 0.082]],
          [[-0.036, 0.03], [-0.026, 0.044], [-0.006, 0.05], [0.014, 0.046], [0.03, 0.034], [0.0385, 0.018]],
        ]; // prettier-ignore
  return { sole, paths, thick };
}
