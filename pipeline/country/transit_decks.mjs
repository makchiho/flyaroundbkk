// Where the city trains of Bangkok really run: node pipeline/country/transit_decks.mjs   -> js/th/transit/data/decks.json
// Every 10 m along each line of rail.json: how far to the left of its course the two tracks of the city's own tiles lie, and how high above the street.
// Round Siam the viaduct is made by hand (js/rail): there its own four tracks count, two of them above the other two.
// { line: { step, l, r: offsets of the left and the right track in cm, h: height of the rails in cm, hr: that of the right one where it differs } };
// under the ground h is -1. And stops.json: { line: [metres along it of the middle of each platform, or null where the line's own point will do] }.
import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../../', import.meta.url);
globalThis.fetch = async (u) => new Response(await readFile(new URL(String(u))));
const { table } = await import(root + 'js/data.js'),
  { Course } = await import(root + 'js/th/transit/course.js'),
  DATA = new URL('js/th/transit/data/', root),
  S = 1250,
  GX = -25500,
  GY = -30000,
  STEP = 10,
  EASE = 90,
  BEAM = 2, // from the middle of a monorail to each of its two beams, as js/th/transit/halls.js leaves room for
  RAIL = 0.35, // the rails above the deck of the map
  { tracks, STATIONS } = await import(root + 'js/rail/line.js'),
  OWN = { sukhumvit: ['B', 'A'], silom: ['C', 'D'] }, // the track on the left of the line, and on the right
  tiles = new Map();
const tile = (i, j) => {
  const k = i + '_' + j;
  if (!tiles.has(k)) tiles.set(k, table(new URL('data/t' + k + '.png', root).href).then((T) => rails(T, i, j), () => [])); // prettier-ignore
  return tiles.get(k);
};
// the raised tracks of a tile, as pieces [x0, y0, h0, x1, y1, h1]
function rails(T, tx, ty) {
  const out = [];
  let r = 0,
    v = 0,
    h = 0;
  for (let k = 0; k < 16; k++) {
    const x0 = GX + (tx * 4 + (k % 4)) * S + S / 2,
      y0 = GY + (ty * 4 + (k >> 2)) * S + S / 2;
    for (let i = 0; i < T.c[k][5]; i++, r++) {
      const up = T.rf[r] & 4,
        P = [];
      for (let j = 0; j < T.rn[r]; j++, v++) P.push([x0 + T.rx[v] / 10, y0 + T.ry[v] / 10, up ? T.rh[h++] / 4 : 0]);
      // below 8 m it is the old railway beside it
      if (up && T.rc[r] >= 8)
        for (let j = 1; j < P.length; j++) if (P[j][2] > 8 && P[j - 1][2] > 8) out.push([...P[j - 1], ...P[j]]);
    }
  }
  return out;
}
// where a track made by hand crosses the plane square to the line there: [offset, height]
const cut = (t, [E, N, ux, uy]) => {
  let best = null;
  for (let i = 1; i < t.n; i++) {
    if (Math.abs(t.x[i] - E) > 40 || Math.abs(t.y[i] - N) > 40) continue;
    const a = (t.x[i - 1] - E) * ux + (t.y[i - 1] - N) * uy,
      b = (t.x[i] - E) * ux + (t.y[i] - N) * uy;
    if (a > 0 === b > 0) continue;
    const m = a / (a - b),
      off = -(t.x[i - 1] + (t.x[i] - t.x[i - 1]) * m - E) * uy + (t.y[i - 1] + (t.y[i] - t.y[i - 1]) * m - N) * ux;
    if (!best || Math.abs(off) < Math.abs(best[0])) best = [off, t.h[i - 1] + (t.h[i] - t.h[i - 1]) * m];
  }
  return best && Math.abs(best[0]) < 30 ? best : null;
};
const halls = JSON.parse(await readFile(new URL('halls.json', DATA))),
  stops = {},
  T = tracks();
const { lines } = JSON.parse(await readFile(new URL('rail.json', DATA))),
  out = {},
  Q = [0, 0, 0, 0, 0],
  median = (A) => A.slice().sort((a, b) => a - b)[A.length >> 1];
for (const l of lines) {
  if (['srt', 'local'].includes(l.kind)) continue;
  const f = await readFile(new URL(`rail-${l.id}.bin`, DATA)),
    c = Course.fromFile(l.at, l.n, f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength)),
    n = Math.floor(l.len / STEP) + 1,
    L = new Array(n).fill(null),
    R = new Array(n).fill(null),
    H = new Array(n).fill(null),
    HR = new Array(n).fill(null),
    pin = [new Set(), new Set()],
    low = l.kind === 'arl' ? 20 : 8,
    wide = l.kind === 'mono' ? 4 : l.kind === 'arl' ? 6 : 16;
  for (let i = 0; i < n; i++) {
    c.at(i * STEP, Q);
    const own = (OWN[l.id] || []).map((k) => cut(T[k], Q));
    own.forEach((q, k) => {
      if (!q) return;
      pin[k].add(i);
      [L, R][k][i] = q[0];
      [H, HR][k][i] = q[1];
    });
    if (own[0] && own[1]) continue;
    const [E, N, ux, uy] = Q,
      near = (await Promise.all([[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]].map(([a, b]) => tile(Math.floor((E + a - GX) / 5000), Math.floor((N + b - GY) / 5000))))).filter((t, k, A) => A.indexOf(t) === k), // prettier-ignore
      hit = [];
    for (const T of near)
      for (const p of T) {
        if (Math.abs(p[0] - E) > 400 || Math.abs(p[1] - N) > 400) continue;
        const a = (p[0] - E) * ux + (p[1] - N) * uy,
          b = (p[3] - E) * ux + (p[4] - N) * uy;
        if (a > 0 === b > 0) continue;
        const m = a / (a - b),
          off = -(p[0] + (p[3] - p[0]) * m - E) * uy + (p[1] + (p[4] - p[1]) * m - N) * ux;
        if (Math.abs(off) > wide || Math.abs(b - a) < 0.85 * Math.hypot(p[3] - p[0], p[4] - p[1])) continue;
        const h = p[2] + (p[5] - p[2]) * m;
        if (h > low) hit.push([off, h + RAIL]);
      }
    if (process.env.SHOW === l.id) console.log(i * STEP, hit.map((q) => q.map((v) => +v.toFixed(1)).join('/')).join(' '));
    if (!hit.length) continue;
    // another line above or below: the tracks at the height most of them have, close to the last known
    const last = H.slice(Math.max(0, i - 30), i).filter((h) => h !== null).pop(),
      h = last === undefined ? median(hit.map((q) => q[1])) : hit.reduce((a, q) => (Math.abs(q[1] - last) < Math.abs(a - last) ? q[1] : a), 1e9), // prettier-ignore
      mine = hit.filter((q) => Math.abs(q[1] - h) < 1.5).map((q) => q[0]).sort((a, b) => a - b); // prettier-ignore
    H[i] ??= h;
    HR[i] ??= h;
    R[i] ??= mine[0];
    L[i] ??= mine[mine.length - 1];
  }
  // in a hall as high as the hall: where the map has lost the track, or lets it down to the street at the end of the line
  for (const o of halls)
    if (o.line === l.id) {
      const i0 = l.stations.reduce((a, q) => (c.at(q[0], Q), Math.hypot(o.E - Q[0], o.N - Q[1]) < 90 ? q[0] : a), -1);
      if (i0 < 0) continue;
      const a = Math.max(0, Math.round((i0 - o.l) / STEP)),
        b = Math.min(n - 1, Math.round((i0 + o.l) / STEP)),
        end = i0 < 200 ? [0, b] : i0 > l.len - 200 ? [a, n - 1] : null;
      if (end || H.slice(a, b + 1).every((h) => h === null)) for (let i = (end ?? [a])[0]; i <= (end ?? [0, b])[1]; i++) H[i] = HR[i] = o.up + RAIL; // prettier-ignore
    }
  // one track found where there are two: the other is as far away as before
  const gap = median(L.map((v, i) => (v === null ? null : v - R[i])).filter((d) => d !== null && d > 1)) ?? 0;
  // of a monorail the map has only the middle: its beams lie on both sides of it
  if (l.kind === 'mono')
    for (let i = 0; i < n; i++) {
      if (L[i] === null) continue;
      const m = (L[i] + R[i]) / 2;
      ((L[i] = m + BEAM), (R[i] = m - BEAM));
    }
  else
    for (let i = 0; i < n; i++)
      if (L[i] !== null && !pin[0].has(i) && !pin[1].has(i) && L[i] - R[i] < 1)
        L[i] >= 0 ? (R[i] = L[i] - gap) : (L[i] = R[i] + gap);
  const under = (s) => l.tunnel.some(([a, b]) => s >= a && s <= b),
    known = H.filter((h) => h !== null).length;
  // holes: in between, held at the ends
  [L, R, H, HR].forEach((A, k) => {
    const fixed = pin[k & 1];
    let last = -1;
    for (let i = 0; i < n; i++) {
      if (A[i] === null) continue;
      for (let j = last + 1; j < i; j++) A[j] = last < 0 ? A[i] : A[last] + ((A[i] - A[last]) * (j - last)) / (i - last);
      last = i;
    }
    for (let j = last + 1; j < n; j++) A[j] = last < 0 ? 0 : A[last];
    // the map's corners rounded off, as a train needs it
    for (let r = 0; r < 6; r++) {
      const B = A.slice();
      for (let i = 1; i < n - 1; i++) if (!fixed.has(i)) A[i] = (B[i - 1] + 2 * B[i] + B[i + 1]) / 4;
    }
  });
  // along the platforms the tracks lie where the hall has them, and come back to those of the map over EASE metres on both sides
  for (const o of halls) {
    if (o.line !== l.id) continue;
    const at = l.stations.reduce((a, q) => (c.at(q[0], Q), Math.hypot(o.E - Q[0], o.N - Q[1]) < 130 && Math.abs(o.E - Q[0]) + Math.abs(o.N - Q[1]) < a[1] ? [q[0], Math.abs(o.E - Q[0]) + Math.abs(o.N - Q[1])] : a), [-1, 1e9]); // prettier-ignore
    let x = at[0];
    if (x < 0) continue;
    for (let k = 0; k < 6; k++) (c.at(x, Q), (x += (o.E - Q[0]) * Q[2] + (o.N - Q[1]) * Q[3]));
    c.at(x, Q);
    const mid = -(o.E - Q[0]) * Q[3] + (o.N - Q[1]) * Q[2],
      t = l.kind === 'mono' ? [-BEAM, BEAM] : o.t,
      want = [mid + Math.max(...t), mid + Math.min(...t), o.up + RAIL, o.up + RAIL],
      far = o.l + EASE + 10;
    for (let i = Math.max(0, Math.ceil((x - far) / STEP)); i <= Math.min(n - 1, (x + far) / STEP); i++) {
      const u = Math.max(0, Math.min(1, (Math.abs(i * STEP - x) - o.l - 10) / EASE)),
        f = 1 - u * u * (3 - 2 * u);
      [L, R, H, HR].forEach((A, k) => pin[k & 1].has(i) || (A[i] += (want[k] - A[i]) * f));
    }
  }
  const cm = (A) => A.map((v) => Math.round(v * 100));
  const deep = (A) => cm(A).map((h, i) => (known && !under(i * STEP) ? h : -1));
  out[l.id] = { step: STEP, l: cm(L), r: cm(R), h: deep(H) };
  if (pin[1].size) out[l.id].hr = deep(HR);
  // where the viaduct made by hand has rails of its own: [from, to] in metres
  const own = [...pin[0]].filter((i) => pin[1].has(i)).sort((a, b) => a - b),
    runs = [];
  for (const i of own) runs.length && i - runs[runs.length - 1][1] < 1.5 ? (runs[runs.length - 1][1] = i) : runs.push([i, i]);
  if (runs.length) out[l.id].own = runs.map((r) => r.map((i) => i * STEP));
  // where trains stop: in the middle of the hall, or of the platforms made by hand
  const sure = [];
  stops[l.id] = l.stations.map(([s, , , en]) => {
    c.at(s, Q);
    const mid = OWN[l.id] && STATIONS.find((o) => o.en === en)?.at,
      o = mid ? { E: mid[0], N: mid[1] } : halls.find((o) => o.line === l.id && Math.hypot(o.E - Q[0], o.N - Q[1]) < 90);
    if (!o) return null;
    let x = s;
    for (let k = 0; k < 6; k++) (c.at(x, Q), (x += (o.E - Q[0]) * Q[2] + (o.N - Q[1]) * Q[3]));
    c.at(x, Q);
    const h = H[Math.max(0, Math.min(n - 1, Math.round(x / STEP)))];
    if (!mid) sure.push([en, h - RAIL - o.up, x]);
    return +x.toFixed(2);
  });
  console.log('   ', stops[l.id].filter((x) => x === null).length, 'without a hall; heights that differ from the hall:', sure.filter((q) => Math.abs(q[1]) > 0.4).map((q) => `${q[0]} ${q[1].toFixed(2)}`).join(', ') || 'none'); // prettier-ignore
  let steep = 0,
    side = 0;
  for (let i = 3; i < n; i++) {
    if (under(i * STEP) || under((i - 3) * STEP)) continue;
    steep = Math.max(steep, Math.abs(H[i] - H[i - 3]) / (3 * STEP));
    side = Math.max(side, Math.abs(L[i] - 2 * L[i - 1] + L[i - 2]));
  }
  console.log(l.id.padEnd(10), `${l.len} m, track found for ${((known / n) * 100).toFixed(0)} %, ${out[l.id].h.filter((h) => h < 0).length * STEP} m under the ground, steepest ${(steep * 100).toFixed(1)} %, sharpest swing ${side.toFixed(2)} m, tracks ${gap.toFixed(1)} m apart, heights ${Math.min(...H).toFixed(1)} to ${Math.max(...H).toFixed(1)}`); // prettier-ignore
}
await writeFile(new URL('stops.json', DATA), JSON.stringify(stops) + '\n');
await writeFile(new URL('decks.json', DATA), JSON.stringify(out) + '\n');
