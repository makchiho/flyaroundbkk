// Draws the map: one square of it at a time, on any 2D canvas, from lines and shapes in country metres. Knows colours and widths, not files.
// k is metres to a pixel of the screen (1/2, 1, 2, 4 ... 4096). Runs in a worker (ink-worker.js) and, where that has no canvas, on the page.
export const INK = {
  land: '#2a3037',
  water: '#10263a',
  park: '#2b4237',
  house: '#363d45',
  tall: '#414a54',
  edge: '#1a1f25', // beside the larger roads
  rail: '#8c86a8',
  border: ['rgba(226, 214, 255, 0.2)', 'rgba(236, 226, 255, 0.55)'], // district, province
  // motorway, trunk, primary, secondary, tertiary, street, service, track
  road: ['#ffc476', '#f6dcab', '#e4dcc9', '#b9bdbd', '#99a0a4', '#727a82', '#525a62', '#525a62'],
  way: '#ff4f9d',
};
const LEAST = [2.6, 2.3, 2, 1.7, 1.4, 1, 0.8, 0.8], // never thinner than this on the screen
  LAST = [1e9, 1e9, 512, 96, 48, 9, 3, 6]; // metres to a pixel beyond which a class is left out
export const shown = (c, k) => k <= LAST[c];
/** What a road is wide on the map, in pixels */
export const wide = (c, w, k) => Math.max(LEAST[c] * (k > 24 ? 0.72 : k > 6 ? 0.85 : 1), Math.min((w * 1.05) / k, 60));

const trace = (g, x, y, a, b, X, Y, fine) => {
  // points closer together than a pixel say nothing
  let px = X(x[a]),
    py = Y(y[a]);
  g.moveTo(px, py);
  for (let i = a + 1; i < b; i++) {
    const qx = X(x[i]),
      qy = Y(y[i]);
    if (i < b - 1 && Math.abs(qx - px) + Math.abs(qy - py) < fine) continue;
    g.lineTo((px = qx), (py = qy));
  }
};
// Is a line in the picture at all, give or take `m` metres? A file holds the streets of 5 km, a square may show 300 m of them
const inside = (r, E, N, side, m) => {
  if (!r.box) {
    let [a, b, c, d] = [1e12, 1e12, -1e12, -1e12];
    for (let i = 0; i < r.x.length; i++) {
      if (r.x[i] < a) a = r.x[i];
      if (r.x[i] > c) c = r.x[i];
      if (r.y[i] < b) b = r.y[i];
      if (r.y[i] > d) d = r.y[i];
    }
    r.box = [a, b, c, d];
  }
  const [a, b, c, d] = r.box;
  return c > E - m && a < E + side + m && b < N + m && d > N - side - m;
};
// where one district ends and the next begins; under the roads, so that those stay whole
function limits(g, borders, X, Y, k, s) {
  g.lineJoin = 'round';
  g.lineCap = 'butt';
  borders.forEach((list, i) => {
    g.strokeStyle = INK.border[i];
    g.lineWidth = (i ? 1.1 : 0.8) * s;
    g.setLineDash(i && k < 900 ? [5 * s, 2.5 * s, 1 * s, 2.5 * s] : i ? [] : [2 * s, 3 * s]);
    g.beginPath();
    for (const { rings } of list)
      for (const L of rings) {
        let px = X(L[0]),
          py = Y(L[1]);
        g.moveTo(px, py);
        for (let j = 2; j < L.length; j += 2) {
          const x = X(L[j]),
            y = Y(L[j + 1]);
          if (Math.abs(x - px) + Math.abs(y - py) < 1.6) continue;
          g.lineTo((px = x), (py = y));
        }
        g.lineTo(X(L[0]), Y(L[1]));
      }
    g.stroke();
  });
  g.setLineDash([]);
}
/**
 * One square. at = { E west edge, N north edge, k, size: pixels of the screen it is wide, s: pixels of the canvas to each }
 * D = { base(g, at) or null, water: [{ x, y, rings: [start, ...] }], parks: [[E, N, radius], ...], houses: [{ x, y, l, w, a, h }], roads: [{ x, y, c, w, f }], borders: [districts, provinces] }
 */
// no closePath(): a fill closes its shapes by itself, and with thousands of them in one path that call takes longer each time (twelve
// seconds for four squares of Bangkok, now a quarter of one)
export function paint(g, at, D) {
  const { E, N, k, size, s } = at,
    f = s / k,
    X = (e) => (e - E) * f,
    Y = (n) => (N - n) * f;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  if (D.base) D.base(g, at);
  else {
    g.fillStyle = INK.land;
    g.fillRect(0, 0, size * s, size * s);
  }
  g.fillStyle = INK.park;
  for (const [x, y, r] of D.parks || []) {
    g.beginPath();
    g.arc(X(x), Y(y), r * f, 0, 7);
    g.fill();
  }
  // the outlines of one file belong together, those of its neighbour overlap them: one after the other
  for (const W of [D.water || [], ...(D.wet || []).map((w) => [w])]) {
    if (!W.length) continue;
    g.fillStyle = INK.water;
    g.beginPath();
    // (no closePath() where something is only filled: it is not needed, and browsers go over the whole path at each)
    for (const w of W) for (let i = 0; i + 1 < w.rings.length; i++) trace(g, w.x, w.y, w.rings[i], w.rings[i + 1], X, Y, 0.8);
    g.fill('evenodd');
  }
  if (D.houses?.length)
    for (const tall of [false, true]) {
      g.fillStyle = tall ? INK.tall : INK.house;
      g.beginPath();
      for (const H of D.houses)
        for (let i = 0; i < H.x.length; i++) {
          if (H.h[i] > 24 !== tall) continue;
          const x = X(H.x[i]),
            y = Y(H.y[i]),
            c = Math.cos(H.a[i]),
            q = Math.sin(H.a[i]),
            l = (H.l[i] / 2) * f,
            w = (H.w[i] / 2) * f;
          if (x < -l - w || y < -l - w || x > size * s + l + w || y > size * s + l + w) continue;
          g.moveTo(x + c * l - q * w, y - q * l - c * w);
          g.lineTo(x + c * l + q * w, y - q * l + c * w);
          g.lineTo(x - c * l + q * w, y + q * l + c * w);
          g.lineTo(x - c * l - q * w, y + q * l - c * w);
        }
      g.fill();
    }
  if (D.borders) limits(g, D.borders, X, Y, k, s);
  if (!D.roads?.length) return;
  // small ones first; the edge of a class lies under the whole of it, so that crossings stay open
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const by = Array.from({ length: 11 }, () => new Map());
  for (const r of D.roads) {
    if (r.c < 8 && !shown(r.c, k)) continue;
    if (r.f & 1 && k > 24) continue; // ramps
    const w = r.c < 8 ? Math.round(wide(r.c, r.w, k) * 2) / 2 : 1;
    if (!inside(r, E, N, size * k, (w + 6) * k)) continue;
    (by[r.c].get(w) ?? by[r.c].set(w, []).get(w)).push(r);
  }
  const stroke = (list, width, colour) => {
    g.lineWidth = width * s;
    g.strokeStyle = colour;
    g.beginPath();
    for (const r of list) trace(g, r.x, r.y, 0, r.x.length, X, Y, k > 6 ? 1.5 : 0.4);
    g.stroke();
  };
  for (const c of [7, 6, 5, 4, 3, 2, 1, 0]) {
    if (c < 5 && k < 24) for (const [w, L] of by[c]) stroke(L, w + (k < 3 ? 2 : 1.4), INK.edge);
    for (const [w, L] of by[c]) stroke(L, w, INK.road[c]);
  }
  if (k <= 64)
    for (const c of [8, 9, 10])
      for (const [, L] of by[c]) {
        stroke(L, k < 6 ? 2.4 : 1.4, INK.rail);
        if (k < 6 && c === 8) {
          g.setLineDash([5 * s, 5 * s]);
          stroke(L, 1.2, INK.land);
          g.setLineDash([]);
        }
      }
}
