// Plans and mouldings that Thai building is made of. Plans are closed lists of [x, z] in metres; mouldings are lists of [out, height] to
// be drawn round a plan with g.courses(), out being how far the course stands out from the plan.
const { cos, sin, PI, max } = Math;
export const square = (w, l = w) => [[w / 2, l / 2], [w / 2, -l / 2], [-w / 2, -l / 2], [-w / 2, l / 2]]; // prettier-ignore
export const polygon = (r, n, turn = 0) =>
  Array.from({ length: n }, (_, i) => ((a) => [cos(a) * r, sin(a) * r])(-(i / n) * 2 * PI + (turn * PI) / 180));
export const octagon = (across) => polygon(across / 2 / cos(PI / 8), 8, 22.5);
/** a square with its corners taken back n times (12 corners: n = 1, 20: n = 2, 28: n = 3), d: depth of a step as a share of the half width */
export function indented(w, n = 2, d = 0.09, l = w) {
  const a = w / 2, b = l / 2, s = (d * w) / 2, C = []; // prettier-ignore
  // one corner, from the side x = a towards the side z = b, stepping in and out
  for (let i = 0; i <= n; i++) {
    C.push([a - i * s, b - (n - i) * s]);
    if (i < n) C.push([a - (i + 1) * s, b - (n - i) * s]);
  }
  // round clockwise as seen from above, as square() goes
  const Q = [...C].reverse(), M = (f) => (sx, sz) => f.map(([x, z]) => [x * sx, z * sz]); // prettier-ignore
  return [...M(Q)(1, 1), ...M(C)(1, -1), ...M(Q)(-1, -1), ...M(C)(-1, 1)];
}
/** a square with a porch in the middle of each side: half width of the body, half width of the porch, how far it stands out */
export const cross = (a, p, out) => [[a, a], [a, p], [a + out, p], [a + out, -p], [a, -p], [a, -a], [p, -a], [p, -a - out], [-p, -a - out], [-p, -a], [-a, -a], [-a, -p], [-a - out, -p], [-a - out, p], [-a, p], [-a, a], [-p, a], [-p, a + out], [p, a + out], [p, a]]; // prettier-ignore
export const scaled = (P, k) => P.map(([x, z]) => [x * k, z * k]);
// ---- mouldings ----
/** the lotus base: a foot, petals that open upwards, a waist with a rounded band, petals that open downwards, a lip. out: how far foot and lip stand out from the waist */
export const lotus = (h, out, { band = 1, foot = 0.14, lip = 0.12 } = {}) => {
  const P = [[out, 0], [out, foot * h], [out * 0.86, foot * h], [out * 0.8, (foot + 0.03) * h], [out * 0.62, (foot + 0.1) * h], [out * 0.22, (foot + 0.18) * h], [out * 0.1, (foot + 0.2) * h], [out * 0.1, (foot + 0.23) * h], [0, (foot + 0.23) * h, 0.7]]; // prettier-ignore
  const a = foot + 0.23, b = 1 - lip - 0.23, m = (a + b) / 2; // prettier-ignore
  if (band) for (const c of band > 1 ? [a + (b - a) * 0.3, a + (b - a) * 0.7] : [m]) P.push([0, (c - 0.035) * h, 0.7], [out * 0.2, (c - 0.025) * h], [out * 0.28, c * h], [out * 0.2, (c + 0.025) * h], [0, (c + 0.035) * h, 0.7]); // prettier-ignore
  P.push([0, b * h, 0.6], [out * 0.1, b * h, 0.6], [out * 0.1, (b + 0.03) * h], [out * 0.22, (b + 0.05) * h], [out * 0.62, (b + 0.13) * h], [out * 0.8, (b + 0.2) * h], [out * 0.86, (1 - lip) * h], [out, (1 - lip) * h], [out, h]); // prettier-ignore
  return P;
};
/** the lion base: a foot with claws that splay, a hollow, a lip */
export const lion = (h, out) => [[out * 1.05, 0], [out * 1.05, 0.1 * h], [out * 0.95, 0.1 * h], [out * 0.92, 0.2 * h], [out * 0.55, 0.42 * h, 0.8], [out * 0.5, 0.52 * h, 0.8], [out * 0.62, 0.56 * h], [out * 0.62, 0.64 * h], [0, 0.66 * h, 0.7], [0, 0.78 * h, 0.7], [out * 0.35, 0.86 * h], [out * 0.7, 0.92 * h], [out * 0.7, h]]; // prettier-ignore
export const step = (h, out) => [[out, 0], [out, h], [0, h]]; // prettier-ignore
/** courses set one on another: each [profile, how far its plan has moved in]; -> one profile */
export function stack(...L) {
  const o = [];
  let y = 0;
  for (const [P, inward = 0] of L) {
    for (const [d, h, s] of P) o.push(s === undefined ? [d - inward, h + y] : [d - inward, h + y, s]);
    y += max(...P.map((p) => p[1]));
  }
  return o;
}
export const top = (P) => max(...P.map((p) => p[1]));
