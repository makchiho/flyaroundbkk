// Old masonry for the ruined temples of Ayutthaya and Lopburi: bodies of brick whose edges are worn, whose courses are missing and whose
// tops have fallen, each from a seed so that no two are alike. Everything big is a generator (yield* worn(...)), because a tower of old
// brick is a lot of corners: the loader draws it in slices between two pictures.
import { area, swell } from "../kit/mesh.js";
import { dice } from "../kit/ruins.js";
import { indented, polygon, square } from "../kit/outline.js";
const { max, min, round, floor, ceil, sin, cos, PI, hypot, abs, atan2 } = Math;
export { dice };
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  bump = (a, b, x) => ((t) => t * t * (3 - 2 * t))(clamp((x - a) / (b - a)));
// ---- chance that hangs on the spot, not on the order things are drawn in, so that all levels of a model agree ----
const hash = (x, y, z, s) => {
  let n =
    Math.imul(x, 374761393) ^
    Math.imul(y, 668265263) ^
    Math.imul(z, 1440662683) ^
    Math.imul(s + 11, 974634777);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** smooth noise 0..1, one lump to a metre */
export function noise(x, y, z, s = 0) {
  const i = floor(x), j = floor(y), k = floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w); // prettier-ignore
  const f = (q, r) =>
    lerp(hash(i, j + q, k + r, s), hash(i + 1, j + q, k + r, s), a);
  return lerp(lerp(f(0, 0), f(1, 0), b), lerp(f(0, 1), f(1, 1), b), c);
}
/** the broken edge of a tower: height by direction, between lo and hi, in steps of a few courses. lobes: how often it goes up and down */
export const broken =
  (seed, lo, hi, { lobes = 1.2, step = 0.4, side, tilt = 0 } = {}) =>
  (x, z) => {
    const a = atan2(z, x),
    // tilt: more of it stands on one side (side: degrees, 0 is towards +x, 90 towards +z)
    t = noise(cos(a) * lobes + 7, sin(a) * lobes + 3, seed * 1.7, seed) * 1.25 - 0.12 + tilt * cos(a - ((side ?? seed * 77) * PI) / 180); // prettier-ignore
    return max(
      lo * 0.9,
      round(
        (lerp(lo, hi, clamp(t)) +
          (hash(round(x * 1.6), 2, round(z * 1.6), seed) - 0.6) * step * 2.4) /
          step,
      ) * step,
    );
  };
// a profile without the points that make less than e of difference
function thin(P, e) {
  const keep = new Set([0, P.length - 1]),
    go = (a, b) => {
      let best = 0, k = -1; // prettier-ignore
      const d = [P[b][0] - P[a][0], P[b][1] - P[a][1]], l = hypot(...d) || 1; // prettier-ignore
      for (let i = a + 1; i < b; i++) {
        const h =
          abs((P[i][0] - P[a][0]) * d[1] - (P[i][1] - P[a][1]) * d[0]) / l;
        if (h > best) [best, k] = [h, i];
      }
      if (best > e) (keep.add(k), go(a, k), go(k, b));
    };
  go(0, P.length - 1);
  return P.filter((_, i) => keep.has(i));
}
// the corners of a row that are needed for its line to stay within e of itself, and its shade and plaster as good as the same (a phone's model for 7 m and more)
function sparse(row, shade, own, e) {
  const keep = [0, row.length - 1],
    coat = own && row.map((p) => own(p[0], p[1], p[2])),
    go = (a, b) => {
      // prettier-ignore
      if (b - a < 2) return;
      const p = row[a], q = row[b], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; // prettier-ignore
      let best = e, k = 0; // prettier-ignore
      for (let i = a + 1; i < b; i++) {
        const w = row[i], x = w[0] - p[0], y = w[1] - p[1], z = w[2] - p[2], t = l > 1e-8 ? clamp((x * d[0] + y * d[1] + z * d[2]) / l) : 0; // prettier-ignore
        const far = hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) + e * 4 * abs(shade[i] - lerp(shade[a], shade[b], t)) + (coat ? e * 3 * abs(coat[i] - lerp(coat[a], coat[b], t)) : 0); // prettier-ignore
        if (far > best) [best, k] = [far, i];
      }
      if (k) (keep.push(k), go(a, k), go(k, b));
    };
  go(0, row.length - 1);
  return keep.sort((a, b) => a - b);
}
// the same for whole rows: those between a and b go if none of their corners leaves the straight way from the one to the other by more than e. K, the rim, stays
function spareRows(G, A, K, e) {
  const keep = [0, G.length - 1],
    C = G[0].length,
    go = (a, b) => {
      // prettier-ignore
      if (b - a < 2) return;
      let best = e, k = 0; // prettier-ignore
      for (let c = 0; c < C; c++) {
        const p = G[a][c], q = G[b][c], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; // prettier-ignore
        for (let i = a + 1; i < b; i++) {
          const w = G[i][c], x = w[0] - p[0], y = w[1] - p[1], z = w[2] - p[2], t = l > 1e-8 ? clamp((x * d[0] + y * d[1] + z * d[2]) / l) : 0; // prettier-ignore
          const far =
            hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) +
            e * 2 * abs(A[i][c] - lerp(A[a][c], A[b][c], t));
          if (far > best) [best, k] = [far, i];
        }
      }
      if (k) (keep.push(k), go(a, k), go(k, b));
    };
  if (K > 0 && K < G.length - 1) (keep.push(K), go(0, K), go(K, G.length - 1));
  else go(0, G.length - 1);
  return keep.sort((a, b) => a - b);
}
/** A body of old masonry over a closed plan [[x, z], ...] with a profile [[out, height, open sky], ...] as g.courses() takes it.
 *  size: true: the first number of the profile is a size the plan is multiplied with instead (bells, spires)
 *  wear: metres the weather has taken off faces, twice that off edges; band: how far single courses lie in or out
 *  holes: share of the face from which the outer bricks have gone, bite: how deep
 *  top: height at which it broke off: a number or (x, z) => height; heart: height of the middle of the broken top, a number or (x, z) => height, core: (x, z) => the point the
 *  broken top runs up to (the middle; for a wall its centre line); lid: false leaves it open, 'kerb': open, but its rim slopes
 *  down inwards to a floor that is laid a few centimetres below it: else whoever stands on that floor sees the unlit back of the rim as a dark line
 *  even: the top keeps the height of its rim (walls), small: too narrow for rubble in the middle (columns)
 *  spare: how far, in metres, a phone's model may leave the full one to save corners; cell: metres between corners at 20 m; plaster: 0..1 or (x, y, z) => 0..1 for the share of stucco left */
export function* worn(g, plan, prof, o = {}) {
  const { seed = 1, wear = 0.12, band = 0.06, holes = 0.2, bite = 0.3, chips = 0.5, cell = 0.8, top, core, size = false, lid = true, plaster, crease = 0.72, even = false, small = false, spare = 0.06 } = o; // prettier-ignore
  if (area(plan) > 0) plan = [...plan].reverse(); // from left to right as seen from outside
  const lv = g.level, n = plan.length, step = cell * [4.5, 1, 0.8][lv], big = size ? max(...prof.map((p) => p[0])) : 1; // prettier-ignore
  // ---- columns of corners round the plan ----
  const wide = size ? plan.map(([x, z]) => [x * big, z * big]) : plan;
  let cols = [],
    run = 0;
  for (let i = 0; i < n; i++) {
    const a = wide[i], b = wide[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), k = max(1, round(l / step)), N = [-(b[1] - a[1]) / (l || 1), (b[0] - a[0]) / (l || 1)]; // prettier-ignore
    for (let j = 0; j < k; j++) cols.push({ i, t: j / k, u: run + (l * j) / k, n: N, x: lerp(a[0], b[0], j / k), z: lerp(a[1], b[1], j / k) }); // prettier-ignore
    run += l;
  }
  cols.push({ ...cols[0], u: run });
  // at a corner the way out is between that of its two sides
  for (const c of cols)
    if (c.t === 0) {
      const p = cols.find((q) => q.i === (c.i + n - 1) % n).n, q = [p[0] + c.n[0], p[1] + c.n[1]], l = hypot(...q); // prettier-ignore
      c.sharp = 1 - clamp((p[0] * c.n[0] + p[1] * c.n[1]) * 1.02);
      c.out = l > 0.3 ? [q[0] / l, q[1] / l] : c.n;
    } else c.out = c.n;
  // ---- rows of corners from below upwards, up to where it broke off ----
  let R = prof.map((p) => [p[0], p[1], p[2] ?? 1]);
  const kerb = lid === "kerb" && lv ? 1 : 0,
    rim = R[R.length - 1];
  if (kerb) R.push([rim[0] - 0.34, rim[1] - 0.1, 1]);
  if (lv < 2)
    R = thin(
      R,
      (lv ? (g.thrift ? 0.045 : 0.03) : 0.42) /
        g.scale /
        (size ? big * 0.25 + 0.75 : 1),
    );
  let cut = null;
  if (top !== undefined) {
    // the height goes with the stretch between two corners, so that the break has upright steps like brickwork: the corner is there twice
    const H = cols.slice(0, -1).map((c, i) => (typeof top === 'number' ? top : top((c.x + cols[i + 1].x) / 2, (c.z + cols[i + 1].z) / 2))), D = []; // prettier-ignore
    cut = [];
    cols.forEach((c, i) => {
      const a = H[(i + H.length - 1) % H.length], b = H[i % H.length]; // prettier-ignore
      if (i && abs(a - b) > 0.02 && i < H.length)
        (D.push(c), cut.push(a), D.push({ ...c, twin: 1 }), cut.push(b));
      else (D.push(c), cut.push(i === H.length ? a : b));
    });
    cols = D;
  }
  if (cut) {
    const hi = max(...cut), lo = min(...cut), at = (h) => { for (let k = 0; k + 1 < R.length; k++) if (R[k + 1][1] >= h && R[k + 1][1] > R[k][1]) { const t = (h - R[k][1]) / (R[k + 1][1] - R[k][1]); return [k, [0, 1, 2].map((e) => lerp(R[k][e], R[k + 1][e], t))]; } return null; }; // prettier-ignore
    const e = at(hi);
    if (e) R = [...R.slice(0, e[0] + 1), e[1]];
    const f = hi - lo > 0.3 && at(lo);
    if (f) R.splice(f[0] + 1, 0, f[1]);
  }
  const rows = [];
  R.forEach((r, k) => {
    const q = R[k - 1];
    if (q) {
      const l = hypot((r[0] - q[0]) * (size ? 1 : 1), r[1] - q[1]), m = max(1, round(l / step / (lv ? 1.15 : 1.6))); // prettier-ignore
      for (let j = 1; j < m; j++)
        rows.push([
          lerp(q[0], r[0], j / m),
          lerp(q[1], r[1], j / m),
          lerp(q[2], r[2], j / m),
          0,
        ]);
    }
    const s = R[k + 1], lip = (q && q[0] < r[0] - 0.02) || (s && s[0] < r[0] - 0.02 && !(kerb && k >= R.length - 2)); // prettier-ignore
    rows.push([...r, lip && k ? 1 : 0]);
  });
  const K = rows.length - 1; // the last row that is a face; above it the broken top
  const mid = core || (() => [0, 0]),
    capRows =
      lid &&
      lid !== "kerb" &&
      (cut || rows[K][0] * (size ? 1 : 0) + (size ? 0 : 1) > 1e-3)
        ? cut && lv && !even && !small
          ? 4
          : 1
        : 0,
    C = cols.length,
    G = [],
    A = [],
    L = [0];
  for (let r = 1; r <= K; r++)
    L.push(
      L[r - 1] +
        hypot(rows[r][0] - rows[r - 1][0], rows[r][1] - rows[r - 1][1]),
    );
  // how far in the wall lies behind each moulding: where the moulding has broken off, that is what one sees
  const behind = rows.map(([d, h], r) => {
    let q = d;
    for (let i = r - 1; i >= 0 && h - rows[i][1] < 0.7 && r - i < 7; i--)
      q = min(q, rows[i][0]);
    let w = d;
    for (let i = r + 1; i <= K - kerb && rows[i][1] - h < 0.7 && i - r < 7; i++)
      w = min(w, rows[i][0]);
    return max(q, w);
  });
  const heart =
    o.heart ?? (cut ? cut.reduce((a, b) => a + b, 0) / C : rows[K][1]);
  for (let r = 0; r <= K; r++) {
    const [d, h, ao, lip] = rows[r], Q = size ? plan.map(([x, z]) => [x * d, z * d]) : swell(plan, d), row = [], sky = []; // prettier-ignore
    const course = band * (hash(floor(h / 0.36), 3, 5, seed) - 0.4);
    for (let c = 0; c < C; c++) {
      const q = cols[c], a = Q[q.i], b = Q[(q.i + 1) % n]; // prettier-ignore
      let x = lerp(a[0], b[0], q.t), z = lerp(a[1], b[1], q.t), y = h, e = 0, shade = ao; // prettier-ignore
      if (wear) {
        const n1 = noise(x * 0.9, h * 1.1, z * 0.9, seed);
        e = wear * n1 * 1.3 + course;
        if (q.t === 0) e += wear * q.sharp * (1.6 * noise(x * 0.7, h * 1.5, z * 0.7, seed + 9) + 3 * bump(0.55, 0.7, noise(x * 0.3, h * 0.5, z * 0.3, seed + 12))); // prettier-ignore
        if (lip) {
          const l = noise(x * 1.1, h * 3, z * 1.1, seed + 4);
          e += wear * 1.9 * l * l;
          y -= wear * 1.3 * l * noise(x * 2, h, z * 2, seed + 2);
        }
        if (chips && r && d > behind[r] + 0.01) {
          // mouldings fall off in lengths of a metre or two
          const l = bump(
            0.62 - chips * 0.3,
            0.72 - chips * 0.3,
            noise(x * 0.45, h * 0.35, z * 0.45, seed + 7),
          );
          e += (d - behind[r]) * l;
        }
        if (holes && r) {
          const m = noise(x * 0.24, h * 0.3, z * 0.24, seed + 5) * 0.6 + noise(x * 0.8, h * 0.95, z * 0.8, seed + 6) * 0.4, k = m - (0.78 - holes); // prettier-ignore
          if (k > 0) {
            const w = min(1, ceil(k * 22) / 3);
            e += bite * w;
            shade *= 1 - 0.22 * w;
          }
        }
      }
      if (cut && h > cut[c] - 1e-6) {
        const over = h - cut[c];
        y =
          cut[c] +
          (noise(x * 1.7, 1, z * 1.7, seed + 3) - 0.6) *
            (even ? 0.07 : min(0.3, wear * 3));
        e += min(over * 0.4, 0.8) * (0.4 + noise(x, h, z, seed + 1));
        shade = 1;
      }
      const m = size ? min(e, d * 0.45) : e;
      row.push([x - q.out[0] * m, y, z - q.out[1] * m]);
      sky.push(shade);
    }
    G.push(row);
    A.push(sky);
    if (r % 6 === 5) yield;
  }
  // the broken top: a wall as thick as an arm is long keeps the height of its rim, behind it the brick has fallen in; there it no longer follows every tooth of the rim
  const deep = cut && cols.map((_, i) => { let q = 1e9; for (let j = -3; j <= 3; j++) q = min(q, G[K][(i + j + 2 * C) % C][1]); return q; }), calm = cut && cols.map((_, i) => { let q = 0; for (let j = -5; j <= 5; j++) q += deep[(i + j + 2 * C) % C]; return q / 11 - 0.15; }), high = (a, b) => (typeof heart === 'function' ? heart(a, b) : heart); // prettier-ignore
  for (let k = 1; k <= capRows; k++) {
    G.push(
      G[K].map(([x, y, z], c) => {
        const [a, b] = mid(cols[c].x, cols[c].z), l = hypot(a - x, b - z) || 1, rim = min(0.4, (0.35 + 0.6 * noise(x * 0.5, 4, z * 0.5, seed)) / l), t = capRows === 1 ? 1 : [0, rim, rim + min(0.08, 0.25 / l), 0.62, 1][k], X = lerp(x, a, t), Z = lerp(z, b, t); // prettier-ignore
        if (!cut) return [X, lerp(y, high(a, b), t), Z];
        if (even || (capRows > 1 && k === 1)) return [X, y - 0.03, Z];
        const Y =
          lerp(calm[c], high(a, b), bump(0, 0.8, t)) +
          (t < 1
            ? (noise(X * 0.55, 2, Z * 0.55, seed + 8) - 0.6) *
              min(0.7, wear * 6)
            : 0);
        return [X, Y, Z];
      }),
    );
    A.push(cols.map(() => (cut && k > 1 ? 0.8 : 1)));
  }
  // ---- faces, shaded round where they bend a little and sharp where they break ----
  const rowsAll = G.length,
    F = [];
  for (let r = 0; r + 1 < rowsAll; r++) {
    const f = [];
    for (let c = 0; c + 1 < C; c++) {
      const a = G[r][c], b = G[r][c + 1], d = G[r + 1][c + 1], e = G[r + 1][c], ux = d[0] - a[0], uy = d[1] - a[1], uz = d[2] - a[2], vx = e[0] - b[0], vy = e[1] - b[1], vz = e[2] - b[2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx, l = hypot(X, Y, Z); // prettier-ignore
      f.push(l < 1e-5 ? null : [X / l, Y / l, Z / l]);
    }
    F.push(f);
  }
  yield;
  const W = C - 1,
    own = plaster === undefined ? null : typeof plaster === 'function' ? plaster : () => plaster, // prettier-ignore
    before = cols.map((c, i) => (i + W - (c.twin ? 2 : 1)) % W), // the stretch before a corner and the one after it, past the nought between twins
    after = cols.map((c, i) =>
      cols[i + 1]?.twin && cols[i + 1].u === c.u ? i + 1 : i % W,
    ),
    N = [0, 0, 0];
  let below = new Array(C),
    above = new Array(C); // corners already made for the lower and the upper row: [x, y, z of the normal, index, ...]
  // where the wall is broken off lower than its row the courses stay level and are cut, instead of bending down with the edge; on the ledge they go on inwards
  const course = (q, c) => {
    const r = min(q, K);
    let k = r;
    if (cut) while (k && rows[k][1] > cut[c] - 1e-6) k--;
    let v = L[k];
    for (; k < r; k++)
      v += hypot(...[0, 1, 2].map((e) => G[k + 1][c][e] - G[k][c][e]));
    return v;
  };
  const corner = (made, q, c, fx, fy, fz, flat, end) => {
    let x = 0, y = 0, z = 0; // prettier-ignore
    for (let i = q - 1; i <= q; i++) {
      const E = F[i];
      if (!E) continue;
      for (let j = 0; j < 2; j++) {
        const m = E[j ? after[c] : before[c]];
        if (m && m[0] * fx + m[1] * fy + m[2] * fz > crease)
          ((x += m[0]), (y += m[1]), (z += m[2]));
      }
    }
    // the upright end of a step in the broken top has no neighbour that looks its way: it keeps its own
    if (x * x + y * y + z * z < 1e-6) ((x = fx), (y = fy), (z = fz));
    const l = 1 / Math.sqrt(x * x + y * y + z * z), S = (made[c] ??= []); // prettier-ignore
    ((x *= l), (y *= l), (z *= l));
    for (let i = 0; i < S.length; i += 4)
      if (S[i] * x + S[i + 1] * y + S[i + 2] * z > 0.998) return S[i + 3];
    const p = G[q][c];
    ((N[0] = x), (N[1] = y), (N[2] = z));
    const k = g.v(p, N, end ? p[0] * fz - p[2] * fx : flat ? p[0] : cols[c].u, end ? p[1] : flat ? p[2] : course(q, c), undefined, A[q][c], own ? clamp(own(p[0], p[1], p[2])) : undefined); // prettier-ignore
    S.push(x, y, z, k);
    return k;
  };
  const apart = (p, q) =>
    abs(p[0] - q[0]) + abs(p[1] - q[1]) + abs(p[2] - q[2]) > 1e-4;
  const slack = g.thrift && lv === 1 ? spare / g.scale : 0,
    kept = slack && G.map((row, r) => sparse(row, A[r], own, slack));
  // whole rows go as well where the wall runs on evenly past them
  const levels = kept ? spareRows(G, A, K, slack) : G.map((_, r) => r);
  for (let n = 0; n + 1 < levels.length; n++) {
    const r = levels[n], up = levels[n + 1], flat = r >= K; // prettier-ignore
    if (r === K) below = new Array(C); // the top is laid out from above: corners of its own
    if (kept) {
      // the corners left in both rows are sewn together, always on from the row that lies further back: no gap, however different they are
      const lo = kept[r], hi = kept[up]; // prettier-ignore
      for (let a = 0, b = 0; a + 1 < lo.length || b + 1 < hi.length;) {
        const low = b + 1 >= hi.length || (a + 1 < lo.length && lo[a + 1] <= hi[b + 1]), i = lo[a], l = hi[b], j = low ? lo[++a] : hi[++b], p = G[r][i], q = low ? G[r][j] : G[up][j], t = G[up][l]; // prettier-ignore
        const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = t[0] - p[0], vy = t[1] - p[1], vz = t[2] - p[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, m = hypot(x, y, z); // prettier-ignore
        if (m < 1e-6) continue;
        const end = abs(y / m) < 0.5 && cols[low ? i : l].u === cols[j].u, f = [x / m, y / m, z / m, flat, end]; // prettier-ignore
        g.face(
          corner(below, r, i, ...f),
          low ? corner(below, r, j, ...f) : corner(above, up, j, ...f),
          corner(above, up, l, ...f),
        );
      }
    } else
      for (let c = 0; c < W; c++) {
        const f = F[r][c];
        if (!f) continue;
        const end = !!cols[c + 1].twin && Math.abs(f[1]) < 0.5, [x, y, z] = f, i = corner(below, r, c, x, y, z, flat, end), j = corner(below, r, c + 1, x, y, z, flat, end), k = corner(above, r + 1, c + 1, x, y, z, flat, end), l = corner(above, r + 1, c, x, y, z, flat, end); // prettier-ignore
        if (apart(G[r][c], G[r][c + 1])) g.face(i, j, k);
        if (apart(G[r + 1][c], G[r + 1][c + 1])) g.face(i, k, l);
      }
    below = above;
    above = new Array(C);
    if (n % 3 === 2) yield;
  }
  return heart;
}
/** draws a generator to its end at once, for small things inside at() */
export const whole = (it) => {
  let r;
  do r = it.next();
  while (!r.done);
  return r.value;
};
/** what the brick of a ruin is made of: plaster and grass 0..1 */
export const old = (g, plaster = 0.2, grass = 0.4, age = 0.75, mat = 'brick', colour) => g.ink(mat, colour, { p: plaster, q: grass, age, glow: 0.07 }); // prettier-ignore
/** A wall l long along x, t thick, h high, its top broken: low 0..1 how far down. holes in it: gaps: [[from, to, height left standing], ...] along x */
export function* wornWall(
  g,
  l,
  h,
  t = 0.8,
  {
    seed = 1,
    low = 0.3,
    lumps = 0.22,
    gaps = [],
    wear = 0.06,
    step = 0.26,
    cell = 0.7,
    foot = 0.12,
    plaster,
    end = 0,
    ...o
  } = {},
) {
  const f = (x) => {
      let y = h * lerp(low, 1.08, clamp(noise(x * lumps + 5, seed, 0.5, seed) * 1.5 - 0.22)) - h * 0.12 * hash(floor(x / 0.55), 1, 1, seed); // prettier-ignore
      if (end) y *= lerp(1, bump(0, 3, l / 2 - abs(x)), end); // comes down towards its ends
      for (const [a, b, k = 0.12] of gaps) if (x > a && x < b) y = min(y, k);
      return max(0.1, min(h, round(y / step) * step));
    },
    e = l / 2 - t * 0.45;
  yield* worn(g, [[l / 2, t / 2], [l / 2, -t / 2], [-l / 2, -t / 2], [-l / 2, t / 2]], [[foot, 0], [foot * 0.8, min(0.35, h * 0.3)], [0, min(0.42, h * 0.34)], [0, h]], { seed, wear, cell, bite: min(0.18, t * 0.25), holes: 0.1, plaster, ...o, top: (x) => f(x), core: (x) => [clamp(x, -e, e), 0], even: true }); // prettier-ignore
}
/** walls along a line of points [[x, z], ...], in pieces no longer than about 12 m, so that the seams fall where bricks are missing anyway.
 *  gaps: as in wornWall(), counted from the middle of each side */
export function* wallLine(
  g,
  pts,
  h,
  t,
  { seed = 1, close = false, skip = [], gaps = [], piece = 12, ...o } = {},
) {
  const L = close ? [...pts, pts[0]] : pts;
  let k = 0;
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], len = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(len / piece)), turn = (atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI; // prettier-ignore
    for (let j = 0; j < n; j++, k++) {
      if (skip.includes(k)) continue;
      const m = (j + 0.5) / n;
      g.push()
        .move(lerp(a[0], b[0], m), 0, lerp(a[1], b[1], m))
        .turn(turn);
      const tall = typeof h === "function" ? h(k) : h;
      if (!g.level && tall < 2.6) {
        // from afar a low wall is a plain block, two blocks of two heights
        for (const e of [-1, 1]) g.box((e * len) / n / 4, 0, 0, len / n / 2, tall * lerp(o.low ?? 0.3, 1, 0.35 + 0.5 * noise(k * 3.1, e * 2.3, seed, 5)), t); // prettier-ignore
        g.pop();
        continue;
      }
      yield* wornWall(g, len / n + t * (j === 0 || j === n - 1 ? 0.5 : 0.02), tall, t, { seed: seed * 31 + k, gaps: gaps.map(([p, q, y]) => [p - (m - 0.5) * len, q - (m - 0.5) * len, y]), ...o }); // prettier-ignore
      g.pop();
    }
  }
}
/** what is left of a column: r wide, h high. sides: 4, 8 or more */
export function* wornColumn(
  g,
  r,
  h,
  { seed = 1, sides = 8, cell, plaster, wear = 0.035, top = 0.5, ...o } = {},
) {
  const P = sides === 4 ? square(r * 1.8) : polygon(r, lvSides(g, sides), 22.5);
  yield* worn(g, P, [[r * 0.22, 0], [r * 0.22, r * 0.5], [0, r * 0.7], [0, h]], { seed, wear, bite: r * 0.3, holes: 0.1, cell: cell ?? max(0.45, r * 1.2), plaster, small: true, ...o, top: broken(seed, max(0.15, h - top), h, { step: 0.16 }) }); // prettier-ignore
}
const lvSides = (g, n) => (g.fine ? n : min(n, 6));
/** a steep stair of old bricks: w wide, from the height h down to y0 at its foot; it comes down towards +z from the top edge at z = 0. run: how far it reaches; ramp: its steps are not solid */
export function wornStair(
  g,
  w,
  h,
  run,
  { seed = 1, y0 = 0, rise = 0.24, cheeks = 0, wear = 0.05, ramp = false } = {},
) {
  const r = dice(seed), n = max(2, round((h - y0) / rise)), t = run / n, H = (h - y0) / n; // prettier-ignore
  if (ramp) g.push().solid(false); // too steep for the knees: the place lays a slope under the feet with P.bump()
  if (!g.fine)
    g.quad([-w / 2, y0, run], [w / 2, y0, run], [w / 2, h, 0], [-w / 2, h, 0]);
  else
    for (let i = 0; i < n; i++) {
      // each tread in a few pieces, none quite at the height of its neighbour
      const k = max(1, round(w / 1.3)), y = h - i * H, z = (i + 1) * t; // prettier-ignore
      for (let j = 0; j < k; j++) {
        const a = -w / 2 + (w * j) / k, b = a + w / k, d = r() * wear, e = r() * r() * wear * 2.2; // prettier-ignore
        g.quad(
          [a, y - H - 0.1, z - e],
          [b, y - H - 0.1, z - e],
          [b, y - d, z - e],
          [a, y - d, z - e],
        );
        g.quad(
          [a, y - d, z - e],
          [b, y - d, z - e],
          [b, y - d, z - t - 0.12],
          [a, y - d, z - t - 0.12],
        );
      }
    }
  if (ramp) g.pop();
  // its sides, down to the ground
  g.both((g) =>
    g.quad(
      [w / 2, y0, run],
      [w / 2, y0, 0],
      [w / 2, h, 0],
      [w / 2, y0 + H * 0.6, run],
      { E: false },
    ),
  );
  if (cheeks && g.level) g.both((g) => { const c = w / 2 + cheeks / 2; g.quad([c - cheeks / 2, y0 + H + 0.2, run + 0.1], [c + cheeks / 2, y0 + H + 0.2, run + 0.1], [c + cheeks / 2, h + 0.22, -0.1], [c - cheeks / 2, h + 0.22, -0.1]).quad([c + cheeks / 2, y0, run + 0.1], [c + cheeks / 2, y0, -0.1], [c + cheeks / 2, h + 0.22, -0.1], [c + cheeks / 2, y0 + H + 0.2, run + 0.1]).quad([c - cheeks / 2, y0, -0.1], [c - cheeks / 2, y0, run + 0.1], [c - cheeks / 2, y0 + H + 0.2, run + 0.1], [c - cheeks / 2, h + 0.22, -0.1]).quad([c - cheeks / 2, y0, run + 0.1], [c + cheeks / 2, y0, run + 0.1], [c + cheeks / 2, y0 + H + 0.2, run + 0.1], [c - cheeks / 2, y0 + H + 0.2, run + 0.1]); }); // prettier-ignore
  return g;
}
