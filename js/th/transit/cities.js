// Where the long-distance coaches go. in: where a long stretch of trunk road outside begins, on which one leaves and wakes up again, country metres
// (found by tools/dev/transit/entries.mjs); at: where the coaches stop in the town, lon and lat. No coach has a timetable: it leaves when somebody gets on. No drawing here, runs in Node.
export const CITIES = [
  { id: 'bangkok', en: 'Bangkok', th: 'กรุงเทพฯ', at: [100.5475, 13.8135], in: [2900, 10672] },
  { id: 'chiangmai', en: 'Chiang Mai', th: 'เชียงใหม่', at: [99.0177, 18.8006], in: [-162323, 554175] },
  { id: 'chiangrai', en: 'Chiang Rai', th: 'เชียงราย', at: [99.834, 19.9052], in: [-83324, 676377] },
  { id: 'sukhothai', en: 'Sukhothai', th: 'สุโขทัย', at: [99.822, 17.024], in: [-85852, 366447] },
  { id: 'ayutthaya', en: 'Ayutthaya', th: 'อยุธยา', at: [100.564, 14.351], in: [1260, 69641] },
  { id: 'kanchanaburi', en: 'Kanchanaburi', th: 'กาญจนบุรี', at: [99.5385, 14.0178], in: [-99013, 31474] },
  { id: 'huahin', en: 'Hua Hin', th: 'หัวหิน', at: [99.956, 12.571], in: [-62270, -125172] },
  { id: 'pattaya', en: 'Pattaya', th: 'พัทยา', at: [100.8985, 12.95], in: [46324, -87469] },
  { id: 'korat', en: 'Nakhon Ratchasima', th: 'นครราชสีมา', at: [102.098, 14.988], in: [159971, 138299] },
  { id: 'phuket', en: 'Phuket', th: 'ภูเก็ต', at: [98.3965, 7.8838], in: [-232201, -642274] },
  { id: 'krabi', en: 'Krabi', th: 'กระบี่', at: [98.918, 8.104], in: [-171830, -623879] },
  { id: 'hatyai', en: 'Hat Yai', th: 'หาดใหญ่', at: [100.474, 7.008], in: [549, -749612] },
];
/** gives each its places in country metres: metres(lon, lat) -> [E, N] */
export function lay(metres) {
  for (const c of CITIES) if (!c.E) [[c.E, c.N], [c.E1, c.N1]] = [metres(...c.at), c.in];
  return CITIES;
}
/** the town one is in or near, or null */
export const townAt = (E, N) =>
  CITIES.map((c) => ({ c, d: Math.min(Math.hypot(c.E - E, c.N - N), Math.hypot(c.E1 - E, c.N1 - N)) })).sort((a, b) => a.d - b.d).find((q) => q.d < 14000)?.c ?? null; // prettier-ignore
/** where the coach with that number (0 .. 1) goes from there: every other one to or from the capital */
export function bound(from, sd) {
  const L = CITIES.filter((c) => c !== from),
    k = Math.floor(((sd * 97.31) % 1) * L.length * 2);
  if (k >= L.length) return from?.id === 'bangkok' ? CITIES[1] : CITIES[0];
  return L[k];
}
/** the edge of the nearest street at which one can stand, [x, y, direction of the street], or null: edges as in ways() */
export function kerb(edges, x, y, most = 400) {
  let best = null;
  for (const list of edges.values())
    for (const e of list) {
      if (!e.on || e.c < 1.5 || e.len < 25) continue; // not beside a trunk road
      for (let i = 1; i < e.X.length; i++) {
        const dx = e.X[i] - e.X[i - 1],
          dy = e.Y[i] - e.Y[i - 1],
          l = Math.hypot(dx, dy);
        if (l < 1) continue;
        const t = Math.max(0.1, Math.min(0.9, ((x - e.X[i - 1]) * dx + (y - e.Y[i - 1]) * dy) / l / l)),
          px = e.X[i - 1] + dx * t,
          py = e.Y[i - 1] + dy * t,
          d = Math.hypot(px - x, py - y);
        if (d > (best?.d ?? most)) continue;
        // on the side where one wanted to be
        const o = ((x - px) * -dy + (y - py) * dx < 0 ? -1 : 1) * ((e.w ?? 6) / 2 + 0.9);
        best = { d, at: [px - (dy / l) * o, py + (dx / l) * o, Math.atan2(dy, dx)] };
      }
    }
  return best?.at ?? null;
}
/** the roads a coach may begin on, best first: ways of js/traffic/net.js that lead towards `to` and are long and wide */
export function ways(edges, x, y, tx, ty) {
  const L = [];
  for (const list of edges.values())
    for (const e of list) {
      if (!e.on || e.c > 3.5 || e.len < 45) continue;
      const m = e.X.length >> 1,
        d = Math.hypot(e.X[m] - x, e.Y[m] - y);
      for (const w of e.ways) {
        if (!w.cars) continue;
        const a = w.a0,
          far = Math.hypot(tx - e.X[m], ty - e.Y[m]) || 1,
          to = (Math.cos(a) * (tx - e.X[m]) + Math.sin(a) * (ty - e.Y[m])) / far;
        L.push({ w, cost: d * 0.5 + Math.max(0, e.c - 0.6) * 130 - Math.min(e.len, 400) * 0.4 - to * 220 });
      }
    }
  return L.sort((a, b) => a.cost - b.cost).map((q) => q.w);
}
