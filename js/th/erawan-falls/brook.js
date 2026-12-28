// The brook between the levels: lime dams it, so that it goes down in pans, one brimming over into the next (rimstone), closer together the
// steeper its bed is. From afar the plain ribbon of stream() in rock.js stands in for it.
import { curve } from '../kit/mesh.js';
import { GREY, LIME, RIM, boulder, ease, grid, noise } from './rock.js';
const { max, min, hypot, round } = Math;
const LIFT = 0.14; // water over its bed at the least
/** the pans along `line`, from above to below: [{ from, to, y }], top: the level it comes from, low: that of the water it runs into, places in metres along Q, the line in steps of a metre. Pure sums */
export function pans(ground, line, top = 1e9, head = [], low = -1e9) {
  const L = [...head, ...curve(line, 4)], Q = [L[0]]; // prettier-ignore
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]))); // prettier-ignore
    for (let k = 1; k <= n; k++) Q.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const N = Q.map((_, i) => {
    const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; // prettier-ignore
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const bed = Q.map((p, i) => max(...[-0.9, 0, 0.9].map((s) => ground(p[0] + N[i][0] * s, p[1] + N[i][1] * s))));
  // (the land is drawn in triangles wider than a metre: on a slope it lies higher than where it was asked)
  const Y = bed.map((y, i) => max(y, bed[i - 1] ?? y, bed[i - 2] ?? y, bed[i - 3] ?? y, bed[i + 1] ?? y) + LIFT);
  for (let i = Y.length - 2; i >= 0; i--) Y[i] = max(Y[i], Y[i + 1]); // nowhere uphill
  if (top < 1e9) Y.forEach((y, i) => (Y[i] = i < 6 ? top : min(y, top)));
  // the last three metres lie level with the water it runs into: else it would end in the air over it
  const last = low > -1e9 ? Q.length - 4 : 1e9;
  for (let i = last; i < Q.length; i++) Y[i] = low;
  const pans = [{ from: 0, y: Y[0] }];
  for (let i = 1, step = 0.4; i < Q.length - 1; i++) {
    const p = pans.at(-1);
    if (i === last ? p.y - low < 0.02 : p.y - Y[i] < step) continue;
    p.to = i - 0.35;
    pans.push({ from: i - 0.1, y: Y[i] });
    step = 0.26 + 0.42 * noise(i * 0.37, Q[0][0]);
  }
  pans.at(-1).to = Q.length - 1;
  return { Q, N, pans };
}
/** top: how high the pool lies out of which it comes; `head` are the points from there to the line, joined straight: a
 *  curve through points so close would swing out before the long way that follows. banks: only the banks, a part for themselves, for they stop
 *  whoever comes from outside, and the falls between them do not */
export function cascade(P, g, line, top, head, low, banks = false) {
  const { Q, N, pans: all } = pans(P.ground, line, top, head, low), seed = Q[0][0] * 0.13; // prettier-ignore
  // f metres along, s to the side (right is negative as one looks down it); the dams bow downstream
  // (each side for itself: here it lies broad and still, there it squeezes through)
  const wide = (f, side = 1) => 1 + 1.35 * ease(0.25, 0.75, noise(f * 0.1, seed + side * 7)) + 0.5 * (noise(f * 0.47, seed - side * 5) - 0.3) + (top === undefined ? 0 : 1.2 * ease(3.5, 0.5, f)); // prettier-ignore
  const at = (f, s, y) => {
    const i = max(0, min(Q.length - 2, Math.floor(f))), t = f - i, m = (k) => N[i][k] + (N[i + 1][k] - N[i][k]) * t, nx = m(0), nz = m(1), bow = 0.5 * max(0, 1 - (s / wide(f, Math.sign(s) || 1)) ** 2) * min(1, f / 3); // prettier-ignore
    return [
      Q[i][0] + (Q[i + 1][0] - Q[i][0]) * t + nx * s - nz * bow,
      y,
      Q[i][1] + (Q[i + 1][1] - Q[i][1]) * t + nz * s + nx * bow,
    ];
  };
  // no dam is straight: it stands out in lobes
  const lobe = (i, s) => 0.7 * (noise(s * 0.95 + i * 5.1, seed) - 0.5) + 0.3 * (noise(s * 2.6 + i * 3.3, seed + 4) - 0.5);
  const rows = []; // [metres along, height of the water, metres since the last fall, how high that was]
  all.forEach((p, i) => {
    const drop = i ? all[i - 1].y - p.y : 0, F = [p.from]; // prettier-ignore
    for (let f = Math.ceil(p.from + 0.3); f < p.to - 0.3; f++) F.push(f);
    F.push(p.to);
    p.rows = F.map((f, k) => [f, p.y, f - p.from, drop, k ? (k === F.length - 1 && i < all.length - 1 ? i + 1 : 0) : i]);
    rows.push(...p.rows);
  });
  if (banks) return bank();
  // ---- the water ----
  g.ink('water', 0x4fa598, { q: 1 });
  const S = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1];
  for (const p of all)
    grid(g, p.rows.length - 1, 6, (k, j) => {
      const [f, y, since, drop, dam] = p.rows[k], s = S[j] * (wide(f, Math.sign(S[j]) || 1) + 0.12), q = at(f + (dam ? lobe(dam, s) : 0), s, y); // prettier-ignore
      return [
        q,
        [0, 1, 0],
        s,
        f,
        0,
        [0.04 + 0.3 * (1 - S[j] ** 2), 4 * ease(1 + 3 * drop, 0, since) * min(1, drop * 1.8), 0.72, 1],
      ];
    });
  // ---- over the dams ----
  for (let i = 0; i + 1 < all.length; i++) {
    const a = all[i], b = all[i + 1], drop = a.y - b.y, W1 = wide(a.to, -1), W2 = wide(a.to, 1), W = (W1 + W2) / 2, mid = (W2 - W1) / 2, k0 = i + 1; // prettier-ignore
    const chance = (k) => noise(i * 1.7 + k * 3.1, seed + k), split = mid + (chance(1) - 0.5) * W * 0.9; // prettier-ignore
    // one veil or two, with green lime between them
    const veils = chance(2) > 0.42 ? [[mid - W * (0.6 + 0.4 * chance(3)), split - 0.12 - 0.3 * chance(4)], [split + 0.12 + 0.3 * chance(5), mid + W * (0.6 + 0.4 * chance(6))]] : [[mid - W * (0.55 + 0.45 * chance(3)), mid + W * (0.55 + 0.45 * chance(6))]]; // prettier-ignore
    const over = (s) => max(...veils.map(([p, q]) => ease(p - 0.15, p + 0.1, s) * ease(q + 0.15, q - 0.1, s)));
    veils.forEach(([p0, p1], v) => {
      if (p1 - p0 < 0.35) return;
      const n = max(3, round((p1 - p0) * 2.6));
      g.ink('marble', 0xe6f1ee, { q: 0, seed: (i * 0.37 + v * 0.21) % 1 });
      grid(g, n, 3, (k, j) => {
        const s = p0 - 0.22 + ((p1 - p0 + 0.44) * k) / n, t = 1 - j / 3, y = a.y + 0.015 - (drop + 0.05) * t ** 1.5; // prettier-ignore
        const p = at(a.to + lobe(k0, s) + 0.02 + (b.from - a.to + 0.08) * t, s, y), [nx, nz] = N[min(N.length - 1, round(a.to))]; // prettier-ignore
        return [p, [-nz, 0.4, nx], s, y, 0.8, [t * drop * 0.1 + 0.02, min(s - p0, p1 - s), 0.15 + 0.4 * t * t, drop]];
      });
    });
    g.ink('rock', RIM, { q: 0.12, age: 0.35 });
    g.sheet(
      (u, v) => {
        const s = mid + (u * 2 - 1) * (W + 0.3), top = a.y - 0.02 + 0.13 * (1 - over(s)), y = b.y - 0.3 + (top - b.y + 0.3) * v; // prettier-ignore
        return at(a.to + lobe(k0, s) - 0.05 + 0.2 * (1 - v) + 0.12 * (noise(s * 2.1 + i, v * 2) - 0.5), s, y);
      },
      10,
      2,
      { p: () => 0.9 },
    );
    const hard = g.i; // from here on it carries. Not the falling water: steep as a slide, it would stand in the way like a rail
    // its crest, a hand under the water, on which one can stand; and inside the fall as many ledges as it takes to step up there
    const top = (s) => a.y - 0.03 + 0.13 * (1 - over(s)), foot = at(a.to + 0.7, mid, 0), high = max(drop + 0.16, a.y - P.ground(foot[0], foot[2])), ledges = Math.ceil(high / 0.36) - 1; // prettier-ignore
    for (let k = 0; k <= ledges; k++) {
      const h = (high * k) / (ledges + 1),
        t = h / drop,
        far = k ? (t < 1 ? 0.35 * t ** (2 / 3) - 0.02 : 0.33 + 0.24 * (t - 1)) : 0.1; // behind the veil, and under the water below it
      g.sheet(
        (u, v) => {
          const s = mid + (u * 2 - 1) * (W + 0.3); // prettier-ignore
          return at(a.to + lobe(k0, s) + far - (k ? 0.24 : 0.42) * v, s, top(s) - h - (k ? 0 : 0.05 * v));
        },
        10,
        1,
        { p: () => 0.9 },
      );
    }
    // a stone or two at its ends, where it holds on
    for (const side of [-1, 1]) {
      const c = chance(side + 9);
      if (c < 0.45) continue;
      const r = 0.2 + 0.45 * (c - 0.45), p = at(a.to + 0.3 * c, mid + side * (W + 0.1 + 0.4 * chance(side + 12)), a.y - 0.05 - r * 0.3); // prettier-ignore
      g.at(p[0], p[1], p[2], 0, 1, (g) => boulder(g, 0, 0, 0, r, i + side, c > 0.6 ? GREY : LIME, 8));
    }
    g.tread.push([hard, g.i]);
  }
  // ---- the banks it has built, above its water by a hand and down into the ground outside ----
  function bank() {
    g.ink('rock', LIME, { q: 0.35, age: 0.5 });
    const R = rows.filter(([f]) => f > 2),
      n = R.length - 1; // the outlet of the pool has its own
    // (from the edge of the water outwards, over the water; the last row lies in the ground, wherever that is)
    const OUT = [[-0.12, -0.3], [0.04, 0.03], [0.4, 0.1], [0.95, -9]]; // prettier-ignore
    for (const side of n > 0 ? [-1, 1] : [])
      g.sheet(
        (u, v) => {
          const k = round(u * n), [f, y, , , dam] = R[k], row = side > 0 ? round(v * 3) : 3 - round(v * 3), [o, h] = OUT[row], w = noise(f * 0.8, side * 9 + seed); // prettier-ignore
          const s = side * (wide(f, side) + o * (0.5 + w) + (row > 1 ? 0.5 * (noise(f * 2.3, row + side * 4) - 0.5) : 0)), p = at(f + (dam ? lobe(dam, side * wide(f, side)) : 0), s, y + h + (h > 0 ? 0.12 * w : 0)); // prettier-ignore
          if (h < -1) p[1] = min(P.ground(p[0], p[2]) - 0.12, y + 0.1);
          return p;
        },
        n,
        3,
        { p: (_, v) => (side > 0 ? 1 - v : v) * 0.8 },
      );
  }
}
