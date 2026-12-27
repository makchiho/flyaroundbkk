// Points: where a line leaves the rails of another. The rails need nothing, for the curves of the two lines part as slowly as they do in the country; what
// belongs to it is: long sleepers under all of them, the frog where one rail crosses another, check rails beside it, and the lever that turns the blades.
// Pure sums, runs in Node.
//   partings(line) -> [[from, to, other line, metres further on it]]       near(line, s): the one s lies in, or null
//   offsets(line, z, s) -> { s: on the other, own: [...], its: [...], top }  tracks there, in metres to the left of the other line
import { K } from './kinds.js';
const REACH = 190; // metres after which nothing touches any more
export const GAP = 1.07; // from rail to rail
const { abs, min, max, sign, round } = Math;
export function partings(line) {
  if (line.parts) return line.parts;
  const L = [];
  for (const [a, b, o, d] of line.on || []) {
    if (a > 1) L.push([a - REACH, a, o, d]);
    if (b < line.len - 1) L.push([b, b + REACH, o, d]);
  }
  return (line.parts = L);
}
export const near = (line, s) => partings(line).find((z) => s >= z[0] && s <= z[1]) ?? null;
const P = [0, 0, 0, 0, 0],
  Q = [0, 0, 0, 0, 0];
export function offsets(line, z, s) {
  const o = z[2];
  if (!o.course) return null;
  line.course.at(s, Q);
  let t = s + z[3];
  for (let k = 0; k < 6; k++) {
    o.course.at(max(0, min(o.len, t)), P);
    t += (Q[0] - P[0]) * P[2] + (Q[1] - P[1]) * P[3];
  }
  const left = (Q[1] - P[1]) * P[2] - (Q[0] - P[0]) * P[3],
    d = line.apart(s),
    e = o.apart(t);
  return { s: t, left, own: d > 0.02 ? [left + d, left - d] : [left], its: e > 0.02 ? [e, -e] : [0], P };
}
/** the groups of tracks that share a sleeper: [[lowest, highest, mixed], ...] */
export function groups({ own, its }) {
  const L = [...own.map((x) => [x, 1]), ...its.map((x) => [x, 0])].sort((a, b) => a[0] - b[0]),
    G = [];
  for (const [x, mine] of L) {
    const g = G[G.length - 1];
    if (g && x - g[1] < 2.32) ((g[1] = x), (g[2] |= 1 << mine));
    else G.push([x, x, 1 << mine]);
  }
  return G.map(([a, b, m]) => [a, b, m === 3]);
}
/** what stands and lies there between a and b of the line, built into S; at(s, left, up) as in way.js */
export function furnish(S, line, a, b, at) {
  const put = (s, left, f) => {
    const p = at(s, left, 0),
      q = at(s + 1, left, 0);
    S.put(p[0], p[1], p[2], Math.atan2(-(q[2] - p[2]), q[0] - p[0]), f);
  };
  for (const z of partings(line)) {
    if (z[1] < a || z[0] > b) continue;
    // walked away from where they are one, whichever way that is
    const out = z[1] - z[0] > 0 && line.same(z[0] - 1) ? 1 : -1,
      from = out > 0 ? z[0] : z[1],
      seen = new Map();
    // it may have begun before the stretch ends that counts as the same rails
    for (let k = -80; k < REACH; k += 0.5) {
      const s = from + out * k,
        o = offsets(line, z, s);
      if (!o) break;
      o.own.forEach((x, i) =>
        o.its.forEach((y, j) => {
          const g = x - y,
            was = seen.get(i * 2 + j);
          seen.set(i * 2 + j, g);
          if (was === undefined || s < a || s >= b) return;
          const mid = -(o.left - y); // that track of the other line, seen from this one
          const passes = (v) => (abs(was) - v) * (abs(g) - v) <= 0 && abs(was) !== abs(g);
          if (passes(0.09) && abs(g) > abs(was)) lever(S, put, s, mid - sign(g) * 2.1, sign(g), out, i + j);
          if (passes(GAP)) frog(S, put, s, mid + (sign(g) * GAP) / 2, mid - (sign(g) * GAP) / 2, mid + sign(g) * GAP * 1.5);
        }),
      );
    }
  }
}
// the point where two rails cross, cast in one piece, and a check rail inside each outer rail, bent away at its ends
function frog(S, put, s, x, r1, r2) {
  put(s, x, () => {
    S.ink(K.rail, 0x6b665e, { more: 1 }).box(-1.5, -0.165, -0.13, 1.6, -0.03, 0.13, 'y');
    S.ink(K.rail, 0xa8a49c, { more: 1 });
    S.face([[-0.2, 0.002, 0.012], [1.5, 0.002, 0.075], [1.5, 0.002, -0.075], [-0.2, 0.002, -0.012]]); // prettier-ignore
  });
  const into = sign(r2 - r1);
  for (const [r, k] of [
    [r1, into],
    [r2, -into],
  ])
    // prettier-ignore
    put(s, r, () => {
      S.ink(K.rail, 0x5d4a3a);
      const z = -k * 0.095;
      S.box(-1.4, -0.16, z - 0.03, 1.4, 0.004, z + 0.03, 'y');
    });
}
// a lever with its weight on a box beside the track, the rods to the blades, and a round disc that tells which way they lie
function lever(S, put, s, x, side, out, seed) {
  put(s, x, () => {
    // z to the right; the track lies towards -side of it in metres to the left, that is
    const t = side > 0 ? -1 : 1;
    S.ink(K.concrete, 0x9d978b).box(-0.42, -0.62, -0.3, 0.42, -0.14, 0.3, 'y');
    S.ink(K.paint, 0x3a3d3c).box(-0.2, -0.14, -0.16, 0.2, 0.06, 0.16, 'y');
    S.ink(K.paint, 0x2b2c2b).rod([0, 0.0, 0], [0.34 * out, 0.62, 0], 0.018, { n: 6 });
    S.ink(K.paint, seed & 1 ? 0xe8e4d8 : 0xb8322a).rod([0.2 * out, 0.36, 0], [0.31 * out, 0.565, 0], 0.075, { n: 10, cap: true });
    S.ink(K.rail, 0x4d3527).box(-0.05, -0.12, min(0, t * 2.5), -0.02, -0.09, max(0, t * 2.5));
    S.box(0.5, -0.12, t * 1.45 < t * 2.5 ? min(t * 1.5, t * 2.5) : t * 2.5, 0.53, -0.09, max(t * 1.5, t * 2.5));
    S.ink(K.paint, 0x2b2c2b).rod([-0.13, 0, 0], [-0.13, 1.05, 0], 0.022, { n: 6 });
    S.ink(K.paint, 0xe4b52c).box(-0.145, 0.95, -0.17, -0.115, 1.29, 0.17);
    S.ink(K.paint, 0x1d1d1d).box(-0.15, 1.09, -0.12, -0.11, 1.15, 0.12);
  });
}
/** long sleepers of a stretch: E, N, how many metres above that of the line itself, heading, length */
export function timbers(line, a, b, step, put) {
  for (const z of partings(line)) {
    if (z[1] < a || z[0] > b) continue;
    const o = z[2];
    if (!o.course) continue;
    for (let s = max(a, z[0]); s < min(b, z[1]); s += step) {
      const q = offsets(line, z, s),
        // where the other line has its own, so that ours cover them
        t = round(q.s / step) * step,
        p = [0, 0, 0, 0, 0];
      o.course.at(t, p);
      for (const [lo, hi, mixed] of groups(q)) if (mixed && hi - lo > 0.1) put(p, (lo + hi) / 2, 1 + (hi - lo) / 2, s);
    }
  }
}
/** does one of our own tracks, k * d to the left of the line, share its sleepers with the other line there? */
export function shared(line, s, k) {
  const z = near(line, s),
    q = z && offsets(line, z, s);
  if (!q) return false;
  const x = q.left + k;
  return groups(q).some(([lo, hi, mixed]) => mixed && x >= lo - 0.01 && x <= hi + 0.01);
}
