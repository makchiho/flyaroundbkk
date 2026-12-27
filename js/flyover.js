// Bridges over streets. The map says only that a road runs above another one, and its heights (T.rh, quarters of a metre) begin at nothing where the
// bridge begins, so that what crosses near its ends would pass under a deck of two metres. Here the ramps are built up as steeply as such roads are
// built, until a lorry fits beneath. Works on a tile of js/land/mapfiles.js in its place; no three.js.
const BRIDGE = 4,
  TUNNEL = 32,
  G = 50, // side of the squares in which streets are looked up
  HIGH = 5.5, // from street to street: 4.5 m of room and the deck
  LOW = 4.2, // enough over a small lane
  steep = (c) => (c < 4.5 ? 0.085 : c < 5.5 ? 0.12 : 0.3);
/** every place where a bridge crosses a street on the ground: f(bridge, metres from its start, street) with { x, y, h, s, c } */
export function crossings(T, f) {
  const roads = [],
    grid = new Map();
  let r = 0,
    v = 0,
    q = 0,
    any = false;
  for (let k = 0; k < 16; k++) {
    const X = ((k % 4) + 0.5) * 1250,
      Y = ((k >> 2) + 0.5) * 1250;
    for (let i = 0; i < T.c[k][5]; i++, r++) {
      const n = T.rn[r],
        up = !!(T.rf[r] & BRIDGE),
        L = { c: T.rc[r], from: up ? q : -1, x: [], y: [], s: [0], up };
      for (let j = 0; j < n; j++, v++) {
        L.x.push(X + T.rx[v] / 10);
        L.y.push(Y + T.ry[v] / 10);
        if (j) L.s.push(L.s[j - 1] + Math.hypot(L.x[j] - L.x[j - 1], L.y[j] - L.y[j - 1]));
      }
      if (up) q += n;
      if (n < 2 || L.c > 6.5 || T.rf[r] & TUNNEL) continue;
      any ||= up;
      roads.push(L);
    }
  }
  if (!any) return;
  const squares = (L, j, g) => {
    const x1 = Math.max(L.x[j - 1], L.x[j]) / G,
      y1 = Math.max(L.y[j - 1], L.y[j]) / G;
    for (let x = Math.floor(Math.min(L.x[j - 1], L.x[j]) / G); x <= x1; x++)
      for (let y = Math.floor(Math.min(L.y[j - 1], L.y[j]) / G); y <= y1; y++) g(x * 4096 + y);
  };
  // the squares with a bridge in them, then the streets that run through those
  for (const L of roads) if (L.up) for (let j = 1; j < L.x.length; j++) squares(L, j, (k) => grid.has(k) || grid.set(k, []));
  for (const L of roads) if (!L.up) for (let j = 1; j < L.x.length; j++) squares(L, j, (k) => grid.get(k)?.push(L, j));
  for (const L of roads) {
    if (!L.up) continue;
    for (let j = 1; j < L.x.length; j++) {
      const ax = L.x[j - 1],
        ay = L.y[j - 1],
        dx = L.x[j] - ax,
        dy = L.y[j] - ay,
        seen = new Set();
      squares(L, j, (k) => {
        const here = grid.get(k);
        for (let m = 0; m < here.length; m += 2) {
          const S = here[m],
            i = here[m + 1],
            id = S.s[S.s.length - 1] * 1e3 + i;
          const ex = S.x[i] - S.x[i - 1],
            ey = S.y[i] - S.y[i - 1],
            det = dx * ey - dy * ex;
          if (Math.abs(det) < 1e-6) continue;
          const ox = S.x[i - 1] - ax,
            oy = S.y[i - 1] - ay,
            t = (ox * ey - oy * ex) / det,
            u = (ox * dy - oy * dx) / det;
          if (t < 0 || t > 1 || u < 0 || u > 1 || seen.has(id)) continue;
          seen.add(id);
          // a street that ends at the bridge joins it
          const at = S.s[i - 1] + u * (S.s[i] - S.s[i - 1]);
          if (at < 4 || at > S.s[S.s.length - 1] - 4) continue;
          f(L, L.s[j - 1] + t * (L.s[j] - L.s[j - 1]), S, j);
        }
      });
    }
  }
}
/** raises the bridges of a tile over the streets beneath them; -> how many */
export function raise(T) {
  const done = new Set();
  crossings(T, (L, at, S, j) => {
    const all = L.s[L.s.length - 1],
      g = steep(L.c),
      h = (i) => T.rh[L.from + i] / 4,
      left = L.s[j - 1],
      right = all - L.s[j],
      want = S.c < 4.5 ? HIGH : LOW,
      now = h(j - 1) + ((h(j) - h(j - 1)) * (at - left)) / (L.s[j] - left || 1);
    if (now >= want - 0.2) return;
    // no steeper than it takes to be up at the points on either side of the crossing
    const h0 = h(0),
      h1 = h(L.x.length - 1),
      slope = Math.min(g, want / Math.max(1, Math.min(left, right)));
    for (let i = 1; i < L.x.length - 1; i++) {
      const up = Math.min(want, h0 + L.s[i] * slope, h1 + (all - L.s[i]) * slope);
      if (up > h(i)) T.rh[L.from + i] = Math.min(255, Math.round(up * 4));
    }
    done.add(L);
  });
  return done.size;
}
/** In the old tiles of the city some slip roads drop by a storey within a few metres. Their fall is spread along the line, as gently as it goes
 *  without taking the room above or below another road; both ends stay where they are. -> how many */
export function gentle(T) {
  const roads = [];
  for (let k = 0, r = 0, v = 0, q = 0; k < 16; k++)
    for (let i = 0; i < T.c[k][5]; i++, r++) {
      const n = T.rn[r],
        up = !!(T.rf[r] & BRIDGE),
        L = { from: up ? q : -1, x: [], y: [], h: [], s: [0], w: T.rw[r] / 10 };
      for (let j = 0; j < n; j++, v++) {
        L.x.push(((k % 4) + 0.5) * 1250 + T.rx[v] / 10);
        L.y.push(((k >> 2) + 0.5) * 1250 + T.ry[v] / 10);
        L.h.push(up ? T.rh[q + j] / 4 : 0);
        if (j) L.s.push(L.s[j - 1] + Math.hypot(L.x[j] - L.x[j - 1], L.y[j] - L.y[j - 1]));
      }
      if (up) q += n;
      if (n > 1 && T.rc[r] < 6.5 && !(T.rf[r] & TUNNEL)) roads.push(Object.assign(L, { road: T.rc[r] < 4.5 }));
    }
  const wall = (L, h) =>
    h.some((v, i) => i && Math.abs(v - h[i - 1]) > 0.5 && Math.abs(v - h[i - 1]) > 0.12 * (L.s[i] - L.s[i - 1]));
  // the least room above or below another road at each point of a line with heights h; where it is held it joins some
  const room = (L, h, M, held) => {
    const [A, B] = [Math.min(...L.x) - 15, Math.max(...L.x) + 15],
      [C, D] = [Math.min(...L.y) - 15, Math.max(...L.y) + 15],
      all = L.s[L.s.length - 1];
    if (M === L || Math.max(...M.x) < A || Math.min(...M.x) > B || Math.max(...M.y) < C || Math.min(...M.y) > D) return [];
    const out = [];
    for (let i = 1; i < L.x.length; i++)
      for (let k = 0, n = Math.ceil((L.s[i] - L.s[i - 1]) / 4); k < n; k++) {
        const t = k / n,
          x = L.x[i - 1] + (L.x[i] - L.x[i - 1]) * t,
          y = L.y[i - 1] + (L.y[i] - L.y[i - 1]) * t,
          s = L.s[i - 1] + (L.s[i] - L.s[i - 1]) * t,
          own = h[i - 1] + (h[i] - h[i - 1]) * t,
          reach = held.some((i) => Math.abs(L.s[i] - s) < 60) ? 2 : (L.w + M.w) / 2 - 0.5;
        for (let j = 1; j < M.x.length; j++) {
          const dx = M.x[j] - M.x[j - 1],
            dy = M.y[j] - M.y[j - 1],
            u = Math.max(0, Math.min(1, ((x - M.x[j - 1]) * dx + (y - M.y[j - 1]) * dy) / (dx * dx + dy * dy || 1)));
          if (Math.hypot(M.x[j - 1] + dx * u - x, M.y[j - 1] + dy * u - y) < reach && Math.min(s, all - s) > 12)
            out.push(Math.abs(M.h[j - 1] + (M.h[j] - M.h[j - 1]) * u - own));
        }
      }
    return out;
  };
  const level = (L, i, M) => {
    for (let j = 1; j < M.x.length; j++) {
      const dx = M.x[j] - M.x[j - 1],
        dy = M.y[j] - M.y[j - 1],
        u = Math.max(0, Math.min(1, ((L.x[i] - M.x[j - 1]) * dx + (L.y[i] - M.y[j - 1]) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.abs(M.h[j - 1] + (M.h[j] - M.h[j - 1]) * u - L.h[i]) > 0.6) continue;
      if (Math.hypot(M.x[j - 1] + dx * u - L.x[i], M.y[j - 1] + dy * u - L.y[i]) < (L.w + M.w) / 2) return true;
    }
    return false;
  };
  let done = 0;
  for (const L of roads) {
    if (L.from < 0 || !L.road || !wall(L, L.h)) continue;
    const n = L.x.length;

    const [A, B] = [Math.min(...L.x) - 12, Math.max(...L.x) + 12],
      [C, D] = [Math.min(...L.y) - 12, Math.max(...L.y) + 12],
      beside = roads.filter(
        (M) => M !== L && Math.max(...M.x) > A && Math.min(...M.x) < B && Math.max(...M.y) > C && Math.min(...M.y) < D,
      );
    // where it lies beside another road of the same height one changes from one to the other: it stays level with it there
    const held = L.h.map((_, i) => i).filter((i) => !i || i === n - 1 || beside.some((M) => level(L, i, M)));
    const near = roads.map((M) => [M, room(L, L.h, M, held)]).filter(([, r]) => r.length);
    for (const g of [0.07, 0.085, 0.1, 0.12, 0.15, 0.2, 0.25]) {
      if (held.some((i, k) => k && Math.abs(L.h[i] - L.h[held[k - 1]]) > g * (L.s[i] - L.s[held[k - 1]]) + 0.3)) continue;
      // the middle between the lowest and the highest line of that slope, held at both ends
      const h = L.h.map((_, i) => {
        let [lo, hi] = [-1e9, 1e9];
        for (let j = 0; j < n; j++) {
          const d = g * Math.abs(L.s[i] - L.s[j]);
          lo = Math.max(lo, L.h[j] - d);
          hi = Math.min(hi, L.h[j] + d);
        }
        const a = Math.max(...held.map((k) => L.h[k] - g * Math.abs(L.s[i] - L.s[k]))),
          b = Math.min(...held.map((k) => L.h[k] + g * Math.abs(L.s[i] - L.s[k])));
        return Math.max(a, Math.min(b, (lo + hi) / 2));
      });
      const lost = near.some(([M, was]) => room(L, h, M, held).some((r, i) => r < 4.6 && r < was[i] - 0.3 && was[i] > 3.4));
      if (lost) continue;
      if (!done++) T.rh = Float32Array.from(T.rh);
      h.forEach((v, i) => (T.rh[L.from + i] = v * 4));
      L.h = h;
      break;
    }
  }
  return done;
}
