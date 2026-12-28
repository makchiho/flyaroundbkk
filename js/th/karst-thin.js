// Fewer triangles for the same rock: corners that lie in a nearly flat stretch are drawn into a neighbour, those at brows and ribs stay (after the
// error quadrics of Garland and Heckbert). Corners at the rim of the mesh do not move, so that parts side by side still meet. Pure sums.
//   thin({ n, P, N, I }, off) -> the same, with only the corners still in use. off: metres the skin may move at most, about
const { sqrt, hypot, max } = Math;
// The numbers of the entries, cheapest first, equal ones as they stand. Sorted without a function that compares two of them: each call would leave a number behind
function cheapest(cost) {
  const n = cost.length,
    sorted = cost.slice().sort(),
    used = new Uint32Array(n),
    order = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let lo = 0,
      hi = n;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (sorted[m] < cost[i]) lo = m + 1;
      else hi = m;
    }
    order[lo + used[lo]++] = i;
  }
  return order;
}
export function thin(m, off) {
  const { n, P, N } = m;
  let I = Uint32Array.from(m.I), T = I.length / 3; // prettier-ignore
  const Q = new Float64Array(n * 10),
    A = new Float64Array(n), // area gathered at a corner: makes the error one in metres
    lock = new Uint8Array(n);
  // ---- how far a point is from the planes that meet at a corner ----
  for (let t = 0; t < T; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; // prettier-ignore
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; // prettier-ignore
    const l = hypot(x, y, z);
    if (l < 1e-9) continue;
    ((x /= l), (y /= l), (z /= l));
    const d = -(x * P[a] + y * P[a + 1] + z * P[a + 2]);
    for (let e = 0; e < 3; e++) {
      const v = I[t * 3 + e],
        q = v * 10;
      Q[q] += l * x * x;
      Q[q + 1] += l * x * y;
      Q[q + 2] += l * x * z;
      Q[q + 3] += l * x * d;
      Q[q + 4] += l * y * y;
      Q[q + 5] += l * y * z;
      Q[q + 6] += l * y * d;
      Q[q + 7] += l * z * z;
      Q[q + 8] += l * z * d;
      Q[q + 9] += l * d * d;
      A[v] += l;
    }
  }
  const far = (q, x, y, z) => Q[q] * x * x + 2 * (Q[q + 1] * x * y + Q[q + 2] * x * z + Q[q + 3] * x) + Q[q + 4] * y * y + 2 * (Q[q + 5] * y * z + Q[q + 6] * y) + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9]; // prettier-ignore
  // corner of a pair of corners as one number
  const to = new Int32Array(n), busy = new Uint8Array(n), limit = off * off; // prettier-ignore
  // tables for all the passes: the first has the most triangles. (No lists in here: two thirds of all the rubbish of a rock came from this file)
  const edges = new Float64Array(T * 3),
    from = new Uint32Array(T * 3),
    into = new Uint32Array(T * 3),
    price = new Float64Array(T * 3),
    start = new Uint32Array(n + 1),
    at = new Uint32Array(n + 1),
    round_ = new Uint32Array(T * 3);
  for (let pass = 0; pass < 14; pass++) {
    // every edge once, and those that only one triangle has
    const E = edges.subarray(0, T * 3);
    let many = 0;
    for (let t = 0, k = 0; t < T; t++)
      for (let e = 0; e < 3; e++) {
        const a = I[t * 3 + e], b = I[t * 3 + ((e + 1) % 3)]; // prettier-ignore
        E[k++] = a < b ? a * n + b : b * n + a;
      }
    E.sort();
    if (!pass)
      for (let k = 0; k < E.length;) {
        let j = k + 1;
        while (j < E.length && E[j] === E[k]) j++;
        if (j - k !== 2) {
          const a = Math.floor(E[k] / n);
          lock[a] = lock[E[k] - a * n] = 1;
        }
        k = j;
      }
    for (let k = 0; k < E.length; k++) {
      if (k && E[k] === E[k - 1]) continue;
      const a = Math.floor(E[k] / n), b = E[k] - a * n; // prettier-ignore
      if (lock[a] && lock[b]) continue;
      let best = Infinity, u = a, v = b; // prettier-ignore
      for (let way = 0; way < 2; way++) {
        const s = way ? b : a,
          d = way ? a : b;
        if (lock[s]) continue;
        const x = P[d * 3], y = P[d * 3 + 1], z = P[d * 3 + 2], w = A[s] + A[d]; // prettier-ignore
        // a corner that leans much differently from its neighbour is worth keeping
        const turn = 1 - (N[s * 3] * N[d * 3] + N[s * 3 + 1] * N[d * 3 + 1] + N[s * 3 + 2] * N[d * 3 + 2]),
          c = max(0, far(s * 10, x, y, z) + far(d * 10, x, y, z)) / w + limit * turn * 1.1;
        if (c < best) ((best = c), (u = s), (v = d));
      }
      if (best < limit) {
        from[many] = u;
        into[many] = v;
        price[many++] = best;
      }
    }
    if (!many) break;
    // triangles round each corner
    start.fill(0);
    for (let k = 0; k < T * 3; k++) start[I[k] + 1]++;
    for (let i = 0; i < n; i++) start[i + 1] += start[i];
    at.set(start);
    for (let k = 0; k < T * 3; k++) round_[at[I[k]]++] = (k / 3) | 0;
    const order = cheapest(price.subarray(0, many));
    for (let i = 0; i < n; i++) to[i] = i;
    busy.fill(0);
    let done = 0;
    next: for (let q = 0; q < many; q++) {
      const o = order[q],
        u = from[o], v = into[o]; // prettier-ignore
      if (busy[u] || busy[v]) continue;
      const vx = P[v * 3], vy = P[v * 3 + 1], vz = P[v * 3 + 2]; // prettier-ignore
      let shared = 0;
      for (let k = start[u]; k < start[u + 1]; k++) {
        const t = round_[k] * 3;
        let a = I[t], b = I[t + 1], c = I[t + 2]; // prettier-ignore
        if (a === v || b === v || c === v) {
          shared++;
          continue;
        }
        if (b === u) {
          b = c;
          c = a;
        } else if (c === u) {
          c = b;
          b = a;
        }
        // no triangle may turn over
        const bx = P[b * 3], by = P[b * 3 + 1], bz = P[b * 3 + 2], ex = P[c * 3] - bx, ey = P[c * 3 + 1] - by, ez = P[c * 3 + 2] - bz, px = P[u * 3] - bx, py = P[u * 3 + 1] - by, pz = P[u * 3 + 2] - bz, qx = vx - bx, qy = vy - by, qz = vz - bz; // prettier-ignore
        const ax = ey * pz - ez * py, ay = ez * px - ex * pz, az = ex * py - ey * px, gx = ey * qz - ez * qy, gy = ez * qx - ex * qz, gz = ex * qy - ey * qx; // prettier-ignore
        if (ax * gx + ay * gy + az * gz <= 0.25 * sqrt((ax * ax + ay * ay + az * az) * (gx * gx + gy * gy + gz * gz)))
          continue next;
      }
      // two sheets that touch in one edge would grow together
      if (shared > 2) continue;
      to[u] = v;
      for (let k = 0; k < 10; k++) Q[v * 10 + k] += Q[u * 10 + k];
      A[v] += A[u];
      for (let k = start[u]; k < start[u + 1]; k++) for (let e = 0; e < 3; e++) busy[I[round_[k] * 3 + e]] = 1;
      busy[u] = busy[v] = 1;
      done++;
    }
    let k = 0;
    for (let t = 0; t < T; t++) {
      const a = to[I[t * 3]], b = to[I[t * 3 + 1]], c = to[I[t * 3 + 2]]; // prettier-ignore
      if (a === b || b === c || a === c) continue;
      I[k++] = a;
      I[k++] = b;
      I[k++] = c;
    }
    T = k / 3;
    I = I.subarray(0, k);
    if (done < n * 0.004) break;
  }
  // only the corners still in use
  const id = new Int32Array(n).fill(-1),
    out = { n: 0, P: [], N: [], I: new Array(I.length), K: [] }; // K: which corner of the old mesh it was
  for (let k = 0; k < I.length; k++) {
    const i = I[k];
    if (id[i] < 0) {
      id[i] = out.n++;
      out.K.push(i);
      out.P.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      out.N.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
    }
    out.I[k] = id[i];
  }
  return out;
}
