// The skin of a limestone wall as one square that repeats, WALL metres to a side: brows that hang over with teeth of dripstone below them, slabs
// broken off along joints, flutes of the rain, pits. Worked out once, without a page (karst-worker.js). Up in the picture is up on the wall.
//   r, g   how the wall leans out to the right and upwards: slope = (value - .502) * 5
//   b      height of the relief, about 2 m from 0 to 1
//   a      how much sky the point sees: black under a brow
export const WALL = 40;
const { floor, min, max, abs, sqrt, hypot } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  ss = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x)),
  hash = (a, b = 0, c = 0) => {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1013904223);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
// a sheet of smooth noise, 0..1, p by q hills in the square, read with u, v in squares
function sheet(p, q, s) {
  const T = new Float32Array(p * q);
  for (let i = 0; i < p * q; i++) T[i] = hash(i, s, 7);
  return (u, v) => {
    u = (u - floor(u)) * p;
    v = (v - floor(v)) * q;
    const i = floor(u) % p, j = floor(v) % q, f = u - floor(u), g = v - floor(v), a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), I = (i + 1) % p, J = (j + 1) % q; // prettier-ignore
    return (T[j * p + i] * (1 - a) + T[j * p + I] * a) * (1 - b) + (T[J * p + i] * (1 - a) + T[J * p + I] * a) * b;
  };
}
// slabs: points in p by q cells; each slab lies a little deeper and leans its own way. -> height, and how near the joint is
function slabs(p, q, s, step, tilt) {
  const X = [], Y = [], H = [], A = [], B = []; // prettier-ignore
  for (let j = 0; j < q; j++)
    for (let i = 0; i < p; i++) {
      X.push(i + 0.12 + 0.76 * hash(i, j, s));
      Y.push(j + 0.12 + 0.76 * hash(i, j, s + 1));
      H.push(step * (hash(i, j, s + 2) - 0.5));
      A.push(tilt * (hash(i, j, s + 3) - 0.5));
      B.push(tilt * (hash(i, j, s + 4) - 0.32));
    }
  const w = WALL / p, t = WALL / q, out = [0, 0]; // prettier-ignore
  return (u, v) => {
    u = (u - floor(u)) * p;
    v = (v - floor(v)) * q;
    const i = floor(u), j = floor(v); // prettier-ignore
    let d1 = 1e9, d2 = 1e9, h = 0; // prettier-ignore
    for (let b = -1; b < 2; b++)
      for (let a = -1; a < 2; a++) {
        const I = (i + a + p) % p, J = (j + b + q) % q, k = J * p + I, x = u - (X[k] + i + a - I), y = v - (Y[k] + j + b - J), d = x * x * w * w + y * y * t * t; // prettier-ignore
        if (d < d1) ((d2 = d1), (d1 = d), (h = H[k] + A[k] * x * w + B[k] * y * t));
        else if (d < d2) d2 = d;
      }
    out[0] = h;
    out[1] = sqrt(d2) - sqrt(d1);
    return out;
  };
}
/** n dots to a side -> Uint8Array of n * n * 4, the lowest row first */
export function karstMap(n = 1024) {
  const H = new Float32Array(n * n),
    m = WALL / n;
  // the brows: a line across the wall, what lies below it has fallen away
  const brows = [];
  for (let i = 0; i < 40; i++) {
    const big = i < 9;
    brows.push({
      x: hash(i, 1, 3) * WALL,
      y: ((i * 0.618) % 1) * WALL,
      w: big ? 5 + 6 * hash(i, 2, 3) : 1.4 + 3.4 * hash(i, 2, 3),
      a: big ? 0.8 + 0.7 * hash(i, 3, 3) : 0.22 + 0.4 * hash(i, 3, 3),
      d: big ? 2.6 + 4 * hash(i, 4, 3) : 0.7 + 1.6 * hash(i, 4, 3),
      s: i * 0.137,
      drip: hash(i, 5, 3) < 0.75 ? 1 : 0.2,
    });
  }
  const warp = sheet(7, 5, 11), warp2 = sheet(23, 17, 12), low = sheet(3, 2, 13), patch = sheet(5, 4, 14), line = sheet(31, 7, 15), line2 = sheet(97, 11, 16),
    rib = sheet(26, 4, 17), rib2 = sheet(64, 7, 18), rough = sheet(80, 90, 19), grit = sheet(210, 230, 20), tooth = sheet(110, 9, 21), tooth2 = sheet(230, 9, 22),
    pit = sheet(46, 52, 23), S1 = slabs(9, 4, 31, 0.8, 0.3), S2 = slabs(31, 11, 41, 0.24, 0.42), joint = sheet(17, 13, 24); // prettier-ignore
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, v = (j + 0.5) / n, x = u * WALL, y = v * WALL,
        a = warp(u, v) - 0.5, b = warp2(u, v) - 0.5, U = u + a * 0.05 + b * 0.022 + (rough(u, v * 0.5) - 0.5) * 0.004, V = v + (warp(v + 0.3, u) - 0.5) * 0.06 + b * 0.05; // prettier-ignore
      const [s1, e1] = S1(U, V),
        open_ = ss(0.45, 0.8, joint(u, v)),
        c1 = 0.3 * open_ * (1 - ss(0, 0.2, e1)),
        [s2, e2] = S2(U + b * 0.01, V),
        c2 = 0.1 * open_ * (1 - ss(0, 0.08, e2));
      const p = patch(u, v);
      let h = 1.1 * (low(U, V) - 0.5) + s1 - c1 + (s2 - c2) * (0.35 + p);
      // flutes: sharp ribs, round channels
      const f = 0.25 + 0.75 * ss(0.3, 0.6, p),
        g = rib(U, V + 0.2),
        q = rib2(U + b * 0.006, V);
      h += f * (0.5 * (1 - min(1, 3.2 * abs(g - 0.5))) + 0.2 * (1 - min(1, 3.4 * abs(q - 0.5))));
      // brows, the deepest counts
      let cut = 0, fill = 0; // prettier-ignore
      for (const o of brows) {
        const X = ((x - o.x + WALL * 1.5) % WALL) - WALL / 2;
        if (abs(X) > o.w) continue;
        const wob = (line(u, o.s) - 0.5) * 1.5 * min(1, o.w * 0.25) + (line2(u, o.s) - 0.5) * 0.35,
          Y = ((o.y + wob - y + WALL * 2.5) % WALL) - WALL / 2, // metres below the lip
          end = 1 - (X / o.w) * (X / o.w);
        if (Y < -1.2 || Y > o.d * 1.6) continue;
        const A = o.a * sqrt(end);
        if (Y < 0) {
          h += A * 0.3 * ss(-1.2, 0, Y) * end;
          continue;
        }
        const k = A * ss(0, 0.05, Y) * (1 - ss(o.d * 0.25, o.d * (1 + 0.6 * b), Y));
        if (k > cut) {
          cut = k;
          // teeth: they start at the lip and thin out downwards
          const t1 = tooth(u, o.s), t2 = tooth2(u, o.s), l1 = o.drip * A * 1.9 * ss(0.5, 0.95, t1), l2 = o.drip * A * 1.0 * ss(0.55, 0.95, t2); // prettier-ignore
          fill = k * 0.92 * max(l1 > 0.05 ? 1 - ss(l1 * 0.45, l1, Y) : 0, l2 > 0.05 ? 1 - ss(l2 * 0.4, l2, Y) : 0);
        }
      }
      h += fill - cut;
      // pits and grain
      const r = rough(u + a * 0.02, v);
      h += 0.1 * (r - 0.5) - 0.13 * ss(0.7, 0.92, pit(U, V)) + 0.035 * (grit(u, v) - 0.5) + 0.05 * (1 - 2 * abs(2 * r - 1)) * p;
      H[j * n + i] = h;
    }
  const at = (i, j) => H[((j + n) % n) * n + ((i + n) % n)];
  // soft copies tell what lies deeper than its surroundings
  const soft = (src, r) => {
    let A = src;
    for (const [s, o] of [
      [1, n],
      [n, 1],
    ]) {
      const B = new Float32Array(n * n);
      for (let k = 0; k < n; k++) {
        let t = 0;
        for (let i = -r; i <= r; i++) t += A[k * o + ((i + n) % n) * s];
        for (let i = 0; i < n; i++) {
          B[k * o + i * s] = t / (2 * r + 1);
          t += A[k * o + ((i + r + 1) % n) * s] - A[k * o + ((i - r + n) % n) * s];
        }
      }
      A = B;
    }
    return A;
  };
  const R = n / 1024, near = soft(H, max(1, floor(5 * R))), wide = soft(H, floor(26 * R)), out = new Uint8Array(n * n * 4), steps = [2, 3, 5, 7, 10, 14, 19, 26, 35, 47, 62, 80].map((s) => max(1, floor(s * R))), byte = (x) => max(0, min(255, x * 255 + 0.5)) | 0; // prettier-ignore
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        h = H[k],
        gx = (at(i + 1, j) - at(i - 1, j)) / (2 * m),
        gy = (at(i, j + 1) - at(i, j - 1)) / (2 * m);
      let up = 0;
      for (const s of steps) up = max(up, (at(i, j + s) - h - 0.02) / (s * m));
      const roof = up / hypot(1, up),
        hollow = clamp((near[k] - h) * 2.2) * 0.5 + clamp((wide[k] - h) * 0.9) * 0.6;
      out[k * 4] = byte(0.502 + clamp(gx, -2.4, 2.4) / 5);
      out[k * 4 + 1] = byte(0.502 + clamp(gy, -2.4, 2.4) / 5);
      out[k * 4 + 2] = byte(0.55 + h / 2.6);
      out[k * 4 + 3] = byte(clamp((1 - 0.82 * roof) * (1 - 0.75 * clamp(hollow))));
    }
  return out;
}
