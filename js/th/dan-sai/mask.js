// The masks of the ghosts of Dan Sai, and the rags they wear: a hat of a basket for steaming rice, bent open, a long face of the foot of a palm leaf, a nose
// of soft wood, horns, a cloth behind. The build is that of the real ones; what is painted on them here is made up and follows no known mask.
// Plain shapes in metres for whoever holds the pen: the crowd (js/th/folk/shapes.js) or the kit. 0, 0, 0 is the crown of the head, z the way the face looks.
//   pen.sheet(colour, f(u, v) -> [x, y, z], nu, nv)  u to the right as you look at it, v up     pen.tube(colour, [[x, y, z, r], ...], n)
const { sin, cos, abs, PI, max, min, hypot } = Math,
  mix = (a, b, k) => a + (b - a) * k;
const row = (T, k) => { let i = 0; while (i < T.length - 2 && k > T[i + 1][0]) i++; const [a, b] = T[i], [c, d] = T[i + 1], q = max(0, min(1, (k - a) / (c - a))); return mix(b, d, q * q * (3 - 2 * q)); }; // prettier-ignore
// half the width of the face, by metres under the crown
const WIDE = [[-0.05, 0.118], [0.08, 0.13], [0.2, 0.134], [0.32, 0.112], [0.42, 0.066], [0.5, 0.012]]; // prettier-ignore
const at = (x, y, lift = 0) => {
  const w = row(WIDE, -y), t = x / w; // prettier-ignore
  return [x, y, 0.15 - 0.055 * y + lift - 0.1 * (w / 0.134) * t * t];
};
// base, line, second line, mouth, hat, hat 2, horns, nose, cloth; turn: how the nose goes; grin, teeth
export const GHOSTS = [
  { base: 0xf1ead8, line: 0xb8862c, second: 0xb3221a, mouth: 0xb3180f, hat: 0xa8201a, hat2: 0x8c1713, horn: 0x2a1c14, nose: 0xb8862c, cloth: 0xc02a20, nosed: 0, teeth: 9, grin: 1 },
  { base: 0x1b2f63, line: 0xe9b53a, second: 0xf2efe2, mouth: 0xd23a1c, hat: 0xe0a02a, hat2: 0xc98718, horn: 0xe9b53a, nose: 0xd23a1c, cloth: 0x2a7a56, nosed: 1, teeth: 7, grin: 0.75 },
  { base: 0x2f8a52, line: 0xf4d23c, second: 0x14361f, mouth: 0x7c130c, hat: 0x23262c, hat2: 0x33373f, horn: 0xe8dfc8, nose: 0xf4d23c, cloth: 0x7a2a72, nosed: 2, teeth: 11, grin: 1.15 },
  { base: 0xd8481f, line: 0x1a1412, second: 0xf6e3b4, mouth: 0x2a0c0a, hat: 0xb58a4a, hat2: 0x9c7238, horn: 0x5a1a12, nose: 0xf6e3b4, cloth: 0x1d3f7a, nosed: 0, teeth: 8, grin: 0.9 },
]; // prettier-ignore
const NOSE = [
  [[0, -0.1, 0, 0.012], [0, -0.17, 0.035, 0.018], [0, -0.26, 0.052, 0.017], [0, -0.36, 0.05, 0.012], [0, -0.45, 0.062, 0.003]],
  [[0, -0.12, 0, 0.012], [0, -0.17, 0.05, 0.019], [0, -0.2, 0.11, 0.018], [0, -0.18, 0.17, 0.013], [0, -0.12, 0.2, 0.004]],
  [[0, -0.09, 0, 0.012], [0, -0.16, 0.05, 0.02], [0, -0.24, 0.09, 0.019], [0, -0.31, 0.08, 0.013], [0, -0.35, 0.035, 0.004]],
]; // prettier-ignore
/** fine: 0..1, how much is drawn of it */
export function mask(pen, s, fine = 1) {
  const few = (n, least = 2) => max(least, Math.round(n * (0.4 + 0.6 * fine)));
  // a leaf of paint from x, y on, `turn` radians from upright, bent by `bend`
  const leaf = (colour, x, y, turn, long, wide, bend = 0, lift = 0.002) =>
    pen.sheet(colour, (u, v) => {
      const a = turn + bend * v, l = long * v, h = wide * sin(PI * v ** 0.65) * (u - 0.5); // prettier-ignore
      return at(x + sin(a) * l + cos(a) * h, y + cos(a) * l - sin(a) * h, lift);
    }, 1, few(6, 3)); // prettier-ignore
  const flame = (x, y, turn, long, wide, bend) => {
    leaf(s.second, x, y - 0.003, turn, long * 1.1, wide * 1.45, bend, 0.0015);
    leaf(s.line, x, y, turn, long, wide, bend, 0.003);
  };
  // the face, its edge and what of it stands behind the brow
  pen.sheet(s.base, (u, v) => { const y = -0.5 + 0.55 * v; return at((2 * u - 1) * row(WIDE, -y), y); }, few(10, 6), few(16, 8)); // prettier-ignore
  for (const m of [-1, 1]) {
    pen.tube(s.line, Array.from({ length: 11 }, (_, i) => { const y = 0.04 - 0.053 * i, p = at(m * row(WIDE, -y), y); return [...p, 0.006]; }), few(5, 3)); // prettier-ignore
    // eyes: a rim of paint and the hole one looks through
    leaf(s.line, m * 0.018, -0.155, m * 1.2, 0.098, 0.062, -m * 0.35, 0.0025);
    leaf(0x080706, m * 0.026, -0.152, m * 1.2, 0.078, 0.036, -m * 0.35, 0.0045);
    // flames over the eyes and on the cheeks
    for (let i = 0; i < 5; i++) flame(m * (0.022 + i * 0.019), -0.118 + 0.007 * i, m * (0.05 + 0.13 * i), 0.075 - 0.02 * abs(i - 1.6), 0.02, m * (i % 2 ? 0.7 : -0.5)); // prettier-ignore
    for (let i = 0; i < 3; i++) flame(m * (0.112 - i * 0.012), -0.215 - i * 0.012, m * (-0.15 - 0.25 * i), 0.05 - 0.008 * i, 0.017, -m * 0.6); // prettier-ignore
    // under the mouth they run together to the chin
    for (let i = 0; i < 4; i++) flame(m * (0.014 + 0.019 * i), -0.402 + 0.02 * i, PI - m * (0.12 + 0.12 * i), 0.052 - 0.007 * i, 0.017, m * 0.55); // prettier-ignore
  }
  // the grin: lips, throat, and teeth from above and below
  const mid = (t) => -0.338 + 0.095 * s.grin * t * t, half = (t) => 0.036 * (1 - t ** 4) * (0.8 + 0.2 * s.grin), X = 0.108; // prettier-ignore
  const mouth = (colour, more, lift) => pen.sheet(colour, (u, v) => { const t = 2 * u - 1; return at(t * (X + more * 0.5), mid(t) + (2 * v - 1) * (half(t) + more), lift); }, few(16, 8), 2); // prettier-ignore
  mouth(s.line, 0.009, 0.0035);
  mouth(s.mouth, 0, 0.005);
  const n = s.teeth;
  for (const up of [1, -1])
    for (let i = 0; i < n; i++) {
      const c = ((i + 0.5) / n) * 2 - 1, fang = abs(abs(c) - 0.45) < 1.05 / n ? 1.75 : 0.95, w = 0.92 / n; // prettier-ignore
      pen.sheet(0xf6f1e2, (u, v) => {
        const k = up > 0 ? 1 - v : v, t = max(-0.97, min(0.97, c * 0.95 + (2 * u - 1) * w * (1 - k ** 1.5) * (up > 0 ? 1 : 1))); // prettier-ignore
        return at(t * X, mid(t) + up * half(t) * (1 - k * fang), 0.007 + 0.004 * k);
      }, 1, few(3)); // prettier-ignore
    }
  // a jewel of leaves on the brow
  for (const m of [-1, 0, 1]) flame(m * 0.012, -0.07, m * 0.75, 0.05 - 0.012 * abs(m), 0.02, m * 0.5); // prettier-ignore
  const z = at(0, -0.1)[2];
  pen.tube(s.nose, NOSE[s.nosed].map(([x, y, f, r]) => [x, y, z + f, r]), few(9, 5)); // prettier-ignore
  // ---- the hat: wound of split bamboo, bent open to the sides ----
  const brim = (a, h, more = 0) => {
    const k = h ** 0.85;
    return [
      sin(a) * (mix(0.128, 0.255, k) + more),
      -0.005 + 0.3 * h + 0.03 * h * sin(a) ** 2,
      cos(a) * (mix(0.142, 0.118, k) + more) + 0.012,
    ];
  };
  const rings = few(9, 4);
  for (let i = 0; i < rings; i++) pen.sheet(i % 2 ? s.hat : s.hat2, (u, v) => brim((u - 0.5) * 2 * PI, (i + v) / rings, (i % 2) * 0.0025), few(24, 12), 1); // prettier-ignore
  pen.sheet(0x2a1d12, (u, v) => brim((0.5 - u) * 2 * PI, 0.25 + 0.75 * v, -0.008), few(20, 10), 1);
  pen.sheet(0x2a1d12, (u, v) => { const [x, y, q] = brim((u - 0.5) * 2 * PI, 0.25, -0.01); return [x * (1 - v), y, q * (1 - v)]; }, few(12, 8), 1); // prettier-ignore
  for (const [h, r, c] of [[1, 0.008, s.line], [0.02, 0.009, s.second]]) pen.tube(c, Array.from({ length: 21 }, (_, i) => [...brim((i * PI) / 10, h, 0.003), r]), few(5, 3)); // prettier-ignore
  // leaves of paint on its front, standing in a row and one great one between
  const on = (colour, a0, h0, turn, long, wide, lift) =>
    pen.sheet(colour, (u, v) => {
      const l = long * v, q = wide * sin(PI * v ** 0.6) * (u - 0.5), b = turn * (1 + 0.6 * v); // prettier-ignore
      return brim(a0 + (sin(b) * l + cos(b) * q) * 1.15, h0 + cos(b) * l - sin(b) * q, lift);
    }, 2, few(6, 3)); // prettier-ignore
  for (let i = -3; i <= 3; i++) {
    const big = 1 - 0.13 * abs(i);
    on(s.second, i * 0.27, 0.1, i * 0.16, 0.72 * big, 0.3, 0.004);
    on(s.line, i * 0.27, 0.14, i * 0.16, 0.6 * big, 0.19, 0.0055);
    on(s.base, i * 0.27, 0.2, i * 0.16, 0.36 * big, 0.09, 0.007);
  }
  // horns of buffalo, or what looks like them
  for (const m of [-1, 1]) pen.tube(s.horn, [[0.225, 0.2, 0.02, 0.018], [0.3, 0.27, 0.01, 0.019], [0.345, 0.37, 0, 0.015], [0.34, 0.47, -0.01, 0.01], [0.3, 0.55, -0.01, 0.002]].map(([x, y, q, r]) => [m * x, y, q, r]), few(9, 5)); // prettier-ignore
  // the cloth over the back of the head, down to the shoulders
  pen.sheet(s.cloth, (u, v) => {
    const a = mix(4.75, 1.53, u), d = 1 - v, w = 0.127 + 0.05 * d + 0.01 * d * sin(a * 9); // prettier-ignore
    return [sin(a) * w, 0.02 - 0.42 * d, cos(a) * w * (a > 1.9 && a < 4.4 ? 1.02 : 1) - 0.01];
  }, few(22, 10), few(5)); // prettier-ignore
}
/** top and trousers of the eight dancers */
export const CLOTH = [[0xc62a22, 0x2456a0], [0xe9b32c, 0x7c2f86], [0x2a8a56, 0xc62a22], [0xe2701e, 0x1f4a86], [0xd85a8a, 0x2a8a56], [0x2456a0, 0xe9b32c], [0xf0e8d6, 0xc62a22], [0x7c2f86, 0xe2701e]]; // prettier-ignore
const RAG = [0xc62a22, 0xe9b32c, 0x2456a0, 0xf0e8d6, 0x2a8a56, 0xe2701e, 0x7c2f86, 0x1d1b22, 0xd85a8a];
/** a smock of rags from under the arms to the knee, with strips along its hem and three bells behind. Measured from the ground a body of 1.7 m stands on */
export function rags(pen, seed = 0, fine = 1) {
  const C = fine > 0.5 ? 14 : 8, R = 6, Y0 = 1.27, Y1 = 0.66; // prettier-ignore
  const on = (c, r, more = 0) => {
    const a = (c / C) * 2 * PI, k = r / R, f = 1 + 0.05 * sin(a * 5 + seed) * k; // prettier-ignore
    return [
      sin(a) * (mix(0.195, 0.3, k ** 1.3) * f + more),
      mix(Y0, Y1, k),
      cos(a) * (mix(0.15, 0.27, k ** 1.2) * f + more) + 0.01,
    ];
  };
  for (let c = 0; c < C; c++) {
    for (let r = 0; r < R; r++) pen.sheet(RAG[(c * 5 + r * 7 + ((c * r + seed) % 3) + seed * 2) % 9], (u, v) => on(c + u, r + 1 - v, (c + r) % 2 ? 0.004 : 0), 2, 1); // prettier-ignore
    // strips
    const colour = RAG[(c * 4 + seed) % 9];
    pen.sheet(colour, (u, v) => { const [x, y, z] = on(c + 0.5 + (u - 0.5) * (0.75 * v + 0.1), R, 0.004 + 0.03 * (1 - v)); return [x, y + 0.02 - (1 - v) * (0.1 + 0.05 * ((c * 3 + seed) % 3)), z]; }, 1, 2); // prettier-ignore
  }
  pen.tube(
    0x8a6a3a,
    Array.from({ length: 19 }, (_, i) => [...on((i / 18) * C, 2.6, 0.012), 0.008]),
    4,
  );
  for (const i of [-1, 0, 1]) {
    const [x, y, z] = on(C / 2 + i * 0.9, 2.6, 0.05);
    pen.tube(0x9a7a34, [[x, y, z, 0.006], [x, y - 0.03, z, 0.028], [x, y - 0.1, z - 0.004, 0.042], [x, y - 0.104, z - 0.004, 0.034]], 8); // prettier-ignore
  }
}
// ---- the pen of the crowd: numbers for js/th/folk/things.js ----
const lin = (c) => [16, 8, 0].map((b) => Math.round(255 * (((c >> b) & 255) / 255) ** 2.2));
/** map: from the body to the frame in which the thing is held */
export function thing(draw, map = (p) => p) {
  const o = { pos: [], nrm: [], col: [], index: [] };
  const sheet = (colour, f, nu, nv) => {
    const k = o.pos.length / 3, c = lin(colour), P = []; // prettier-ignore
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(map(f(i / nu, j / nv)));
    const W = nu + 1, cl = (v, n) => max(0, min(n, v)); // prettier-ignore
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const a = P[j * W + cl(i + 1, nu)], b = P[j * W + cl(i - 1, nu)], d = P[cl(j + 1, nv) * W + i], e = P[cl(j - 1, nv) * W + i]; // prettier-ignore
        const u = a.map((v, q) => v - b[q]), w = d.map((v, q) => v - e[q]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n) || 1; // prettier-ignore
        o.pos.push(...P[j * W + i]);
        o.nrm.push(n[0] / l, n[1] / l, n[2] / l);
        o.col.push(...c, 0);
        if (i < nu && j < nv) { const q = k + j * W + i; o.index.push(q, q + 1, q + W, q + 1, q + W + 1, q + W); } // prettier-ignore
      }
  };
  const tube = (colour, pts, n) => {
    const ring = pts.map((p, i) => {
      const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], d = [0, 1, 2].map((q) => b[q] - a[q]), l = hypot(...d) || 1, t = d.map((v) => v / l); // prettier-ignore
      const h = abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [h[1] * t[2] - h[2] * t[1], h[2] * t[0] - h[0] * t[2], h[0] * t[1] - h[1] * t[0]], m = hypot(...x), e = x.map((v) => v / m); // prettier-ignore
      return [p, e, [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]]];
    });
    sheet(colour, (u, v) => {
      const [p, e, f] = ring[Math.round(v * (pts.length - 1))], a = -u * 2 * PI; // prettier-ignore
      return [0, 1, 2].map((q) => p[q] + (e[q] * cos(a) + f[q] * sin(a)) * p[3]);
    }, n, pts.length - 1); // prettier-ignore
  };
  draw({ sheet, tube });
  return o;
}
// what is hung before the belly lies in a slanting frame (held() of js/th/folk/hold.js); this puts it upright again
const upright = ([x, y, z]) => { const a = y - 1.08, b = z - 0.2; return [x - 0.05, 0.5 * a + 0.866 * b, -0.866 * a + 0.5 * b]; }; // prettier-ignore
export const THINGS = Object.fromEntries([
  ...GHOSTS.map((s, i) => ['ghost ' + i, () => thing((p) => mask(p, s, 0.6))]),
  ...[0, 1].map((i) => ['rags ' + i, () => thing((p) => rags(p, i * 4 + 1), upright)]),
]);
