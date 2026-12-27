// Takes triangles away where nobody misses them. thin(A, goal): A from make(); corners that lie in what is nearly a plane are pulled into a
// neighbour, the cheapest first, until no more than `goal` triangles are left or the next one would show.
//   A coarser net shows at once at collars and ears; this leaves every edge, seam, fold and joint as it was and thins the flat parts between.
// What is left keeps its place, its normal, its folds and its bones to the last bit: no corner is moved or made up.
const { abs, hypot, max, min } = Math;
const MOST = 0.0011; // metres: farther no surface may leave its place, weighed as below
// how dear a millimetre is: by slot, see SLOT in build.js. The face is looked at from near
const HAIR = 13; // see STUFF in build.js
const DEAR = { 1: 1.5, 2: 2.6, 3: 1.6 };

/** a heap of numbers with their price, the cheapest first; one whose price has changed is put in again and the old entry recognised by `at` */
class Heap {
  k = [];
  v = [];
  a = [];
  put(k, v, a) {
    let i = this.k.length;
    const { k: K, v: V, a: A } = this;
    while (i) {
      const p = (i - 1) >> 1;
      if (K[p] <= k) break;
      ((K[i] = K[p]), (V[i] = V[p]), (A[i] = A[p]));
      i = p;
    }
    ((K[i] = k), (V[i] = v), (A[i] = a));
  }
  pop() {
    const { k: K, v: V, a: A } = this,
      out = [K[0], V[0], A[0]],
      k = K.pop(),
      v = V.pop(),
      a = A.pop(),
      n = K.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && K[c + 1] < K[c]) c++;
        if (K[c] >= k) break;
        ((K[i] = K[c]), (V[i] = V[c]), (A[i] = A[c]));
        i = c;
      }
      ((K[i] = k), (V[i] = v), (A[i] = a));
    }
    return out;
  }
}

export function thin(A, goal, most = MOST) {
  const { pos, nrm, bones, shares, info, foldA, foldB, turnA, index: I } = A,
    n = pos.length / 3;
  let left = I.length / 3;
  if (left <= goal) return A;
  // the surface as it stands, with the arms up and in the lap: flat in one is not flat in the others
  const falls = [pos, new Float32Array(n * 3), new Float32Array(n * 3)];
  for (let i = 0; i < n; i++)
    for (let e = 0; e < 3; e++) {
      falls[1][i * 3 + e] = pos[i * 3 + e] + foldA[i * 4 + e] * 1e-5;
      falls[2][i * 3 + e] = pos[i * 3 + e] + foldB[i * 4 + e] * 1e-5;
    }
  const round = Array.from({ length: n }, () => []); // the triangles round each corner
  for (let t = 0; t < left; t++) for (let e = 0; e < 3; e++) round[I[t * 3 + e]].push(t);
  // an edge with one triangle is a border: of a sheet, of a chart, of a colour. Its corners stay
  const fixed = new Uint8Array(n),
    near = (i) => {
      const s = new Map();
      for (const t of round[i])
        for (let e = 0; e < 3; e++) {
          const j = I[t * 3 + e];
          if (j !== i) s.set(j, (s.get(j) || 0) + 1);
        }
      return s;
    };
  for (let i = 0; i < n; i++) for (const c of near(i).values()) if (c !== 2) fixed[i] = 1;
  // how far a point is from all the planes that once met here, by area: ten numbers a corner and a fall
  const Q = falls.map(() => new Float64Array(n * 10)),
    u = [0, 0, 0],
    plane = (P, a, b, c) => {
      const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2],
        bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2]; // prettier-ignore
      u[0] = ay * bz - az * by;
      u[1] = az * bx - ax * bz;
      u[2] = ax * by - ay * bx;
      const l = hypot(u[0], u[1], u[2]);
      if (l) ((u[0] /= l), (u[1] /= l), (u[2] /= l));
      return l / 2;
    };
  falls.forEach((P, f) => {
    for (let t = 0; t < I.length; t += 3) {
      const w = plane(P, I[t], I[t + 1], I[t + 2]),
        [x, y, z] = u,
        d = -(x * P[I[t] * 3] + y * P[I[t] * 3 + 1] + z * P[I[t] * 3 + 2]),
        q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, 1];
      for (let e = 0; e < 3; e++) for (let k = 0; k < 10; k++) Q[f][I[t + e] * 10 + k] += q[k] * w;
    }
  });
  const D = falls.map(() => new Float64Array(n)); // the squares of the planes' own distances: the tenth place above holds the area
  falls.forEach((P, f) => {
    for (let t = 0; t < I.length; t += 3) {
      const w = plane(P, I[t], I[t + 1], I[t + 2]),
        d = u[0] * P[I[t] * 3] + u[1] * P[I[t] * 3 + 1] + u[2] * P[I[t] * 3 + 2];
      for (let e = 0; e < 3; e++) D[f][I[t + e]] += d * d * w;
    }
  });
  /** the mean distance, squared, of corner j from the planes of i and its own */
  const off = (f, i, j) => {
    const q = Q[f],
      a = i * 10,
      b = j * 10,
      P = falls[f],
      x = P[j * 3],
      y = P[j * 3 + 1],
      z = P[j * 3 + 2],
      g = (k) => q[a + k] + q[b + k],
      sum = g(0) * x * x + g(4) * y * y + g(7) * z * z + 2 * (g(1) * x * y + g(2) * x * z + g(5) * y * z + g(3) * x + g(6) * y + g(8) * z); // prettier-ignore
    return max(0, sum + D[f][i] + D[f][j]) / (g(9) + 1e-12);
  };
  /** how much the bones of two corners differ, 0..1 */
  const apart = (i, j) => {
    let same = 0;
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 4; b++)
        if (shares[i * 4 + a] && bones[i * 4 + a] === bones[j * 4 + b]) same += min(shares[i * 4 + a], shares[j * 4 + b]);
    return 1 - min(1, same / 255);
  };
  const price = (i, j) => {
    const a = i * 4,
      b = j * 4;
    if (info[a] !== info[b] || info[a + 1] !== info[b + 1]) return 9;
    const turn = (nrm[a] * nrm[b] + nrm[a + 1] * nrm[b + 1] + nrm[a + 2] * nrm[b + 2]) / 16129;
    if (turn < 0.82) return 9;
    // hair to the left and to the right of a parting: between them the strands would cancel out, a black spot
    if (info[a] === HAIR && turnA[a] * turnA[b] + turnA[a + 1] * turnA[b + 1] + turnA[a + 2] * turnA[b + 2] < 8000) return 9;
    const l = hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]);
    if (l > 0.045) return 9;
    let s = 0;
    for (let f = 0; f < 3; f++) s = max(s, off(f, i, j));
    // light, bones and shade run straight across the larger triangles
    const bend = (1 - turn) * l * 0.09,
      limb = apart(i, j) * l * 0.075,
      open = (abs(nrm[a + 3] - nrm[b + 3]) / 127) * 0.0022;
    return hypot(Math.sqrt(s), bend, limb, open) * (DEAR[info[a + 1]] ?? 1);
  };
  const heap = new Heap(),
    at = new Uint32Array(n),
    to = new Int32Array(n).fill(-1),
    ask = (i) => {
      at[i]++;
      if (fixed[i] || !round[i].length) return;
      let best = most,
        who = -1;
      for (const j of near(i).keys()) {
        const p = price(i, j);
        if (p < best) ((best = p), (who = j));
      }
      to[i] = who;
      if (who >= 0) heap.put(best, i, at[i]);
    },
    v0 = [0, 0, 0];
  /** whether the triangles round i stay the right way up and no needles, if i goes to j */
  const fits = (i, j) => {
    const a = near(i),
      b = near(j);
    let both = 0;
    for (const k of a.keys()) if (b.has(k)) both++;
    if (both !== 2) return false; // else two sheets would be glued together
    for (const t of round[i]) {
      const c = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]];
      if (c.includes(j)) continue;
      const d = c.map((k) => (k === i ? j : k));
      for (const P of falls) {
        plane(P, ...c);
        ((v0[0] = u[0]), (v0[1] = u[1]), (v0[2] = u[2]));
        const area = plane(P, ...d);
        if (v0[0] * u[0] + v0[1] * u[1] + v0[2] * u[2] < 0.75) return false;
        let long = 0;
        for (let e = 0; e < 3; e++) {
          const p = d[e] * 3,
            q = d[(e + 1) % 3] * 3;
          long = max(long, hypot(P[p] - P[q], P[p + 1] - P[q + 1], P[p + 2] - P[q + 2]));
        }
        if (area < long * long * 0.07) return false;
      }
    }
    return true;
  };
  for (let i = 0; i < n; i++) ask(i);
  const gone = new Uint8Array(left),
    no = new Set();
  while (left > goal && heap.k.length) {
    const [, i, a] = heap.pop();
    if (a !== at[i]) continue;
    const j = to[i];
    if (!fits(i, j)) {
      // the next best neighbour, once; else this one stays until something changes round it
      if (no.has(i)) continue;
      no.add(i);
      let best = most,
        who = -1;
      for (const k of near(i).keys()) {
        const p = k === j ? 9 : price(i, k);
        if (p < best) ((best = p), (who = k));
      }
      if (who >= 0) ((to[i] = who), heap.put(best, i, ++at[i]));
      continue;
    }
    const touched = near(i);
    for (const t of round[i]) {
      const o = t * 3;
      if (I[o] === j || I[o + 1] === j || I[o + 2] === j) {
        gone[t] = 1;
        left--;
        for (let e = 0; e < 3; e++) if (I[o + e] !== i) round[I[o + e]] = round[I[o + e]].filter((q) => q !== t);
      } else {
        for (let e = 0; e < 3; e++) if (I[o + e] === i) I[o + e] = j;
        round[j].push(t);
      }
    }
    round[i] = [];
    at[i]++;
    for (let f = 0; f < 3; f++) {
      for (let k = 0; k < 10; k++) Q[f][j * 10 + k] += Q[f][i * 10 + k];
      D[f][j] += D[f][i];
    }
    for (const k of touched.keys()) (no.delete(k), ask(k));
  }
  return pack(A, gone, left);
}

/** without the corners and triangles that are no longer used */
function pack(A, gone, left) {
  const { index } = A,
    n = A.pos.length / 3,
    here = new Int32Array(n).fill(-1),
    I = new Uint32Array(left * 3),
    groups = [];
  let q = 0,
    m = 0;
  for (const g of A.groups) {
    const start = q;
    for (let o = g.start; o < g.start + g.count; o += 3)
      if (!gone[o / 3])
        for (let e = 0; e < 3; e++) {
          const i = index[o + e];
          if (here[i] < 0) here[i] = m++;
          I[q++] = here[i];
        }
    groups.push({ kind: g.kind, start, count: q - start });
  }
  const out = { ...A, index: I, groups };
  for (const k in A) {
    const a = A[k];
    if (k === 'index' || !a?.buffer || a.length % n) continue;
    const w = a.length / n,
      b = new a.constructor(m * w);
    for (let i = 0; i < n; i++) if (here[i] >= 0) for (let e = 0; e < w; e++) b[here[i] * w + e] = a[i * w + e];
    out[k] = b;
  }
  return out;
}
