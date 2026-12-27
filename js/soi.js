// Small streets between real houses. The map knows where a lane runs to within a metre or two and never how wide it is: 5.4 m is a guess, and in
// the old quarters the houses stand closer. So each lane is laid through the middle of the room there really is, and made as wide as that room.
// Everything else follows from the line: the picture, what cars drive on, what one walks on, the lamps and what stands beside it.
// Pure, for the worker and for Node.
const SQ = 12, // squares by which houses are found
  EACH = 4, // metres between the points looked at
  FINE = 0.25, // and sideways
  FAR = 16, // so many of those to each side
  N = FAR * 2 + 1,
  SLIM = 2.8; // the narrowest lane a car still gets through

/** all houses of a tile, by square: box(x, y, angle, length, width) and ring([[x, y], ...]), metres, y north */
export class Houses {
  constructor() {
    this.at = new Map();
    this.n = 0;
  }
  put(x0, y0, x1, y1, house) {
    this.n++;
    for (let i = Math.floor(x0 / SQ); i <= Math.floor(x1 / SQ); i++)
      for (let j = Math.floor(y0 / SQ); j <= Math.floor(y1 / SQ); j++) {
        const k = i * 1e5 + j,
          q = this.at.get(k);
        q ? q.push(house) : this.at.set(k, [house]);
      }
  }
  box(x, y, angle, length, width) {
    const c = Math.cos(angle),
      s = Math.sin(angle),
      l = length / 2,
      w = width / 2,
      a = Math.abs(c) * l + Math.abs(s) * w,
      b = Math.abs(s) * l + Math.abs(c) * w;
    this.put(x - a, y - b, x + a, y + b, { x, y, c, s, l, w, seen: 0 });
  }
  ring(P) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of P) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    this.put(x0, y0, x1, y1, { P, seen: 0 });
  }
  /** marks in dent where the line x + nx * o, y + ny * o runs through a house, o from -FAR to FAR steps */
  across(x, y, nx, ny) {
    const r = FAR * FINE,
      now = ++stamp,
      ax = Math.floor((x - Math.abs(nx) * r) / SQ),
      bx = Math.floor((x + Math.abs(nx) * r) / SQ),
      ay = Math.floor((y - Math.abs(ny) * r) / SQ),
      by = Math.floor((y + Math.abs(ny) * r) / SQ);
    let any = false;
    dent.fill(0);
    for (let i = ax; i <= bx; i++)
      for (let j = ay; j <= by; j++) {
        const q = this.at.get(i * 1e5 + j);
        if (!q) continue;
        for (const h of q) {
          if (h.seen === now) continue;
          h.seen = now;
          if (h.P ? through(h.P, x, y, nx, ny) : over(h, x, y, nx, ny)) any = true;
        }
      }
    return any;
  }
}
let stamp = 0;
const dent = new Uint8Array(N);
function fill(lo, hi) {
  const a = Math.max(0, Math.ceil(lo / FINE) + FAR),
    b = Math.min(N - 1, Math.floor(hi / FINE) + FAR);
  for (let k = a; k <= b; k++) dent[k] = 1;
  return b >= a;
}
function over(h, x, y, nx, ny) {
  const dx = x - h.x,
    dy = y - h.y;
  let lo = -9,
    hi = 9;
  for (const [at, by, r] of [
    [dx * h.c + dy * h.s, nx * h.c + ny * h.s, h.l],
    [dy * h.c - dx * h.s, ny * h.c - nx * h.s, h.w],
  ]) {
    if (Math.abs(by) < 1e-6) {
      if (Math.abs(at) >= r) return false;
      continue;
    }
    const p = (-r - at) / by,
      q = (r - at) / by;
    lo = Math.max(lo, Math.min(p, q));
    hi = Math.min(hi, Math.max(p, q));
  }
  return lo < hi && fill(lo, hi);
}
function through(P, x, y, nx, ny) {
  const cuts = [];
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = (P[j][0] - x) * ny - (P[j][1] - y) * nx, // beside the line
      b = (P[i][0] - x) * ny - (P[i][1] - y) * nx;
    if (a > 0 === b > 0) continue;
    const t = a / (a - b);
    cuts.push((P[j][0] + (P[i][0] - P[j][0]) * t - x) * nx + (P[j][1] + (P[i][1] - P[j][1]) * t - y) * ny);
  }
  cuts.sort((p, q) => p - q);
  let any = false;
  for (let i = 0; i + 1 < cuts.length; i += 2) if (fill(cuts[i], cuts[i + 1])) any = true;
  return any;
}
/** L: { x, y, w } on the ground -> the same line where there is room enough, else a new one. ox, oy: where its 0, 0 lies among the houses */
export function between(L, houses, ox = 0, oy = 0) {
  // points at even distances; the ends stay, for other streets meet there
  const X = [],
    Y = [],
    n = L.x.length;
  for (let i = 0; i + 1 < n; i++) {
    const m = Math.max(1, Math.round(Math.hypot(L.x[i + 1] - L.x[i], L.y[i + 1] - L.y[i]) / EACH));
    for (let k = 0; k < m; k++) {
      X.push(L.x[i] + ((L.x[i + 1] - L.x[i]) * k) / m);
      Y.push(L.y[i] + ((L.y[i + 1] - L.y[i]) * k) / m);
    }
  }
  X.push(L.x[n - 1]);
  Y.push(L.y[n - 1]);
  const m = X.length,
    half = L.w / 2;
  if (m < 3) return L;
  const nx = new Float32Array(m),
    ny = new Float32Array(m),
    room = new Float32Array(m * N); // from a point beside the line to the next wall, 0 inside a house
  let tight = false;
  for (let i = 0; i < m; i++) {
    const a = Math.max(0, i - 1),
      b = Math.min(m - 1, i + 1),
      l = Math.hypot(X[b] - X[a], Y[b] - Y[a]) || 1;
    nx[i] = -(Y[b] - Y[a]) / l;
    ny[i] = (X[b] - X[a]) / l;
    if (!houses.across(X[i] + ox, Y[i] + oy, nx[i], ny[i])) {
      room.fill(half, i * N, i * N + N); // nothing stands here
      continue;
    }
    let d = half;
    for (let k = 0; k < N; k++) room[i * N + k] = d = dent[k] ? 0 : Math.min(half, d + FINE);
    d = half;
    for (let k = N - 1; k >= 0; k--) {
      d = dent[k] ? 0 : Math.min(half, d + FINE);
      room[i * N + k] = Math.min(room[i * N + k], d);
    }
    if (room[i * N + FAR] < half - FINE) tight = true;
  }
  if (!tight) return L;
  // the best way through: much room, little beside the line of the map, no sharp turns
  const cost = new Float32Array(N).fill(1e6),
    next = new Float32Array(N),
    from = new Int8Array(m * N);
  cost[FAR] = 0;
  for (let i = 1; i < m; i++) {
    for (let k = 0; k < N; k++) {
      let best = 1e9,
        way = 0;
      for (let q = k < 3 ? 0 : k - 3, z = k > N - 4 ? N - 1 : k + 3; q <= z; q++) {
        const c = cost[q] + (q - k) * (q - k) * 0.12;
        if (c < best) ((best = c), (way = q - k));
      }
      const r = room[i * N + k],
        o = (k - FAR) * FINE;
      from[i * N + k] = way;
      next[k] = best + (half - r) * (half - r) + (r < 1 ? 12 : 0) + o * o * 0.06;
    }
    cost.set(next);
  }
  const x = Float32Array.from(X),
    y = Float32Array.from(Y),
    way = new Float32Array(m),
    free = [];
  for (let i = m - 1, k = FAR; i > 0; i--) {
    way[i] = (k - FAR) * FINE;
    free.push(room[i * N + k]);
    k += from[i * N + k];
  }
  for (let i = 1; i + 1 < m; i++) {
    const o = way[i - 1] * 0.25 + way[i] * 0.5 + way[i + 1] * 0.25;
    x[i] += nx[i] * o;
    y[i] += ny[i] * o;
  }
  // as wide as there is room along most of it
  const open = free.filter((r) => r > 0.9).sort((p, q) => p - q),
    w = open.length ? Math.max(SLIM, Math.min(L.w, open[Math.floor(open.length * 0.2)] * 2)) : L.w;
  return { ...L, x, y, w: Math.round(w * 10) / 10 };
}
/**
 * The free room beside a street: null if no house reaches into it, else [lo, hi, lo, hi, ...] at even distances from one end to the other, metres
 * to the left of its line (lo below hi). lo = hi where a house stands right across it. For the lanes, see js/traffic/net.js
 */
const APART = 3;
export function room(L, houses, ox = 0, oy = 0) {
  const n = L.x.length,
    D = [0];
  for (let i = 1; i < n; i++) D.push(D[i - 1] + Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]));
  const len = D[n - 1],
    m = Math.max(2, Math.round(len / APART) + 1),
    side = Math.min(FAR, Math.ceil((L.w / 2 + 1.3) / FINE)), // so far off its line a lane may be moved
    out = new Float32Array(m * 2);
  if (len < 1) return null;
  let any = false;
  for (let i = 0, j = 1; i < m; i++) {
    const s = (len * i) / (m - 1);
    while (j < n - 1 && D[j] < s) j++;
    const l = D[j] - D[j - 1] || 1,
      ux = (L.x[j] - L.x[j - 1]) / l,
      uy = (L.y[j] - L.y[j - 1]) / l,
      t = s - D[j - 1];
    let lo = -side,
      hi = side;
    if (houses.across(L.x[j - 1] + ux * t + ox, L.y[j - 1] + uy * t + oy, -uy, ux)) {
      // the gap nearest to the line, not one behind the next house
      let k = 0;
      while (k <= side && dent[FAR + k] && dent[FAR - k]) k++;
      if (k > side) lo = hi = 0;
      else {
        const at = dent[FAR + k] ? -k : k;
        lo = hi = at;
        while (lo > -side && !dent[FAR + lo - 1]) lo--;
        while (hi < side && !dent[FAR + hi + 1]) hi++;
      }
      if (lo * FINE > -L.w / 2 || hi * FINE < L.w / 2) any = true;
    }
    out[i * 2] = lo * FINE;
    out[i * 2 + 1] = hi * FINE;
  }
  return any ? out : null;
}
