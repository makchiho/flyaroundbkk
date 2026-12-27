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
