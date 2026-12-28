// Two boats round the old capital. The first from Wat Chaiwatthanaram down the river past Wat Phutthaisawan to Wat Phanan Choeng and up the Pa Sak to the market
// pier. No ferry line of the open map runs there, so its way is the middle of the river itself, found in th/land.
//   node pipeline/country/transit_tour.mjs [try]      after transit_water.py and transit_piers.mjs; try: only say what it would write
// The second, a long-tail, goes once round the whole island: the same river the other way, past Chaiwatthanaram into the old arm in the north, only some 18 m wide, and
// down the Pa Sak to the fort at the tip, over the water from where it began. With two boats half a round apart they meet in the west, where there is room.
// Writes both routes into js/th/transit/data/water.json, in the form of the others.
import { readFile, writeFile } from 'node:fs/promises';
import { tile, shore, setRoot, TILE, WEST, SOUTH } from '../../js/land/files.js';
const top = new URL('../../', import.meta.url), file = new URL('js/th/transit/data/water.json', top); // prettier-ignore
setRoot(new URL('th/land/', top).href);
globalThis.fetch = async (u) => {
  const b = await readFile(new URL(u)).catch(() => null);
  return new Response(b, { status: b ? 200 : 404 });
};
const E0 = 400, N0 = 65000, SIZE = 5000, STEP = 4, n = SIZE / STEP + 1; // prettier-ignore
// a spot on the land beside each pier: the boat comes in at the bank nearest to it
const STOPS = [
  [985, 66030, 'วัดไชยวัฒนาราม', 'Wat Chaiwatthanaram'],
  [2611, 65885, 'วัดพุทไธศวรรย์', 'Wat Phutthaisawan'],
  [4757, 66420, 'วัดพนัญเชิง', 'Wat Phanan Choeng'],
  [4925, 67905, 'ตลาดเจ้าพรหม', 'Chao Phrom Market', 12], // the street ends high over the water: a longer gangway
];
// The ferry and the long-tail boats of js/th/chaiwatthanaram go by a beat of 250 s. A boat every three beats finds them at the same places each time,
// and with this phase well away from itself (tools/dev/ayutthaya/tour.mjs measures it)
const ROUTES = [
  { id: 'ayutthaya', th: 'เรือชมเกาะเมืองอยุธยา', en: 'Ayutthaya Island Boat', kind: 'tour', deep: 8, stops: STOPS, more: { stay: 84, round: 3000, boats: 4, phase: 0 } },
  {
    id: 'ayutthaya-round', th: 'เรือหางยาวรอบเกาะเมือง', en: 'Long-tail Round the Island', kind: 'tail', deep: 1.5,
    // without a name: only a place it passes
    stops: [
      [4830, 66440, 'วัดพนัญเชิง', 'Wat Phanan Choeng'],
      [2700, 65895, 'วัดพุทไธศวรรย์', 'Wat Phutthaisawan'],
      [1040, 65950, 'วัดไชยวัฒนาราม', 'Wat Chaiwatthanaram'],
      [1400, 67640], [2300, 68200], [3000, 68160], [3600, 68480], [4090, 69000],
      [4300, 68830, 'หัวรอ', 'Hua Ro'],
      [4560, 66590, 'ป้อมเพชร', 'Phet Fort'],
    ],
    more: { stay: 100, round: 3750, boats: 2, phase: 550, trade: { right: 2, turn: 45, top: 9.5, dwell: 45 } },
  },
]; // prettier-ignore
const A = Math.floor((E0 - WEST) / TILE), B = Math.floor((N0 - SOUTH) / TILE); // prettier-ignore
const D = shore(await tile(A, B), { n, x: E0 - WEST - A * TILE, y: N0 - SOUTH - B * TILE, size: SIZE, nodes: true });
const deep = (E, N) => {
  const x = (E - E0) / STEP, y = (N - N0) / STEP, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = j * n + i; // prettier-ignore
  return (D[k] * (1 - u) * (1 - v) + D[k + 1] * u * (1 - v) + D[k + n] * (1 - u) * v + D[k + n + 1] * u * v) / 10;
};
// the spot in the river from which the way begins, passes or ends: the middle of the water nearest to the pier
const cell = (E, N) => Math.round((N - N0) / STEP) * n + Math.round((E - E0) / STEP);
const mid = ([E, N, name]) => {
  let best = 0, least = 1e9; // prettier-ignore
  for (let k = 0; k < n * n; k++) {
    const d = Math.hypot((k % n) * STEP + E0 - E, Math.floor(k / n) * STEP + N0 - N);
    if (d < 200 && D[k] > (name ? 180 : 60) && d - D[k] / 20 < least) [least, best] = [d - D[k] / 20, k];
  }
  return best;
};
// cheapest way over the water, dear near the banks
function way(a, b, least) {
  const cost = new Float64Array(n * n).fill(Infinity), from = new Int32Array(n * n).fill(-1), Q = Array.from({ length: 4096 }, () => []); // prettier-ignore
  cost[a] = 0;
  Q[0].push(a);
  // buckets of whole metres
  for (let m = 0, empty = 0; empty < Q.length; m++) {
    const q = Q[m % Q.length];
    if (!q.length && ++empty) continue;
    empty = 0;
    for (const k of q) {
      if (Math.floor(cost[k]) !== m) continue;
      if (k === b) m = Infinity;
      for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) { // prettier-ignore
          const o = k + dy * n + dx, d = D[o] / 10; // prettier-ignore
          if (o === k || !(d > least)) continue;
          const c = cost[k] + STEP * Math.hypot(dx, dy) * (1 + (30 / d) ** 3);
          if (c < cost[o] - 1e-6) ((cost[o] = c), (from[o] = k), Q[Math.floor(c) % Q.length].push(o));
        }
    }
    q.length = 0;
    if (m === Infinity) break;
  }
  const L = [];
  for (let k = b; k >= 0; k = from[k]) L.unshift([(k % n) * STEP + E0, Math.floor(k / n) * STEP + N0]);
  return L;
}
// evenly spaced and smooth
const even = (L, step) => {
  const out = [L[0]];
  let left = step;
  for (let i = 1; i < L.length; i++) {
    let [x, y] = L[i - 1];
    for (let d = Math.hypot(L[i][0] - x, L[i][1] - y); d >= left; d = Math.hypot(L[i][0] - x, L[i][1] - y)) {
      ((x += ((L[i][0] - x) * left) / d), (y += ((L[i][1] - y) * left) / d));
      out.push([x, y]);
      left = step;
    }
    left -= Math.hypot(L[i][0] - x, L[i][1] - y);
  }
  return out;
};
function make(R) {
  const M = R.stops.map(mid);
  let P = M.slice(1).flatMap((b, i) => way(M[i], b, R.deep).slice(i ? 1 : 0));
  P = even(P, 20);
  // where the water is narrow no corner is cut
    for (let t = 0; t < 14; t++) P = P.map((p, i) => {
      if (!i || i === P.length - 1) return p;
      const q = [0, 1].map((k) => p[k] / 2 + (P[i - 1][k] + P[i + 1][k]) / 4);
      return R.deep < 8 && deep(...q) < Math.min(5, deep(...p)) ? p : q;
    });
  const along = [0];
  for (let i = 1; i < P.length; i++) along.push(along[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const width = P.map((p) => 2 * deep(...p));
  console.log(`${(along.at(-1) / 1000).toFixed(2)} km, the water at its middle ${Math.min(...width).toFixed(0)} to ${Math.max(...width).toFixed(0)} m wide, below 40 m: ${width.filter((w) => w < 40).length} of ${width.length} points`); // prettier-ignore
  const stops = R.stops.filter((q) => q[2]).map(([E, N, th, en, long = 9]) => {
    let at = 0;
    P.forEach((p, i) => Math.hypot(p[0] - E, p[1] - N) < Math.hypot(P[at][0] - E, P[at][1] - N) && (at = i));
    // from the middle of the river towards that spot until there is land
    const d = Math.hypot(E - P[at][0], N - P[at][1]), u = [(E - P[at][0]) / d, (N - P[at][1]) / d]; // prettier-ignore
    let m = 0;
    while (m < d + 60 && deep(P[at][0] + u[0] * m, P[at][1] + u[1] * m) > 0) m += 0.5;
    const e = P[at][0] + u[0] * m, o = P[at][1] + u[1] * m; // prettier-ignore
    let gx = 0, gy = 0; // prettier-ignore
    for (let q = 0; q < 16; q++) {
      const a = (q / 8) * Math.PI, w = deep(e + Math.cos(a) * 24, o + Math.sin(a) * 24); // prettier-ignore
      ((gx += w * Math.cos(a)), (gy += w * Math.sin(a)));
    }
    const out = Math.atan2(gy, gx);
    console.log(en.padEnd(22), `${along[at].toFixed(0)} m, shore ${e.toFixed(0)}, ${o.toFixed(0)}, water towards ${((out * 180) / Math.PI).toFixed(0)}°, ${m.toFixed(0)} m to the middle, 30 m out ${deep(e + Math.cos(out) * 30, o + Math.sin(out) * 30).toFixed(0)} m from land`); // prettier-ignore
    return [Math.round(along[at]), th, en, Math.round(e * 10) / 10, Math.round(o * 10) / 10, Math.round(out * 1000) / 1000, long, 1];
  });
  const pick = P.filter((_, i) => i % 2 === 0 || i === P.length - 1).map((p) => p.map((v) => Math.round(v * 10)));
  const row = (k) => pick.map((p, i) => (i ? p[k] - pick[i - 1][k] : p[k]));
  return { id: R.id, th: R.th, en: R.en, kind: R.kind, x: row(0), y: row(1), stops, ...R.more };
}
const made = ROUTES.map(make);
if (process.argv[2] !== 'try') {
  const W = JSON.parse(await readFile(file, 'utf8'));
  for (const route of made) {
    const i = W.routes.findIndex((r) => r.id === route.id);
    if (i < 0) W.routes.push(route);
    else W.routes[i] = route;
  }
  await writeFile(file, JSON.stringify(W));
}
