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
  GRADE = 0.04,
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
      if (up && T.rc[r] >= 8) (out.all ??= []).push({ r, P, c: T.rc[r], w: T.rw[r] / 10 });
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
// The viaducts themselves, without a hole, for the builder of the city's bridges (js/worker.js): by tile and by cell of it, [width, class, x, y, h, x, y, h ...]
// in decimetres from the middle of the cell, h of the deck above the street; and which lines of the map they take the place of.
const spans = {},
  slabs = []; // [E, N, direction] every ten metres of them
// a line, cut where it leaves a cell
function store(w, kind, K) {
  let was = null,
    now;
  for (let i = 1; i < K.length; i++) {
    // cut where it leaves a cell
    const [a, b] = [K[i - 1], K[i]],
      cut = [0, 1];
    for (const k of [0, 1])
      for (let g = Math.ceil((Math.min(a[k], b[k]) - [GX, GY][k]) / S); [GX, GY][k] + g * S < Math.max(a[k], b[k]); g++)
        cut.push(([GX, GY][k] + g * S - a[k]) / (b[k] - a[k]));
    cut.sort((p, q) => p - q);
    for (let j = 1; j < cut.length; j++) {
      if (cut[j] - cut[j - 1] < 1e-6) continue;
      const at = (f) => a.map((v, k) => v + (b[k] - v) * f),
        m = at((cut[j] + cut[j - 1]) / 2),
        u = Math.floor((m[0] - GX) / S),
        v = Math.floor((m[1] - GY) / S),
        key = `${u}_${v}`,
        dm = (p) => [p[0] - GX - (u + 0.5) * S, p[1] - GY - (v + 0.5) * S, p[2]].map((q) => Math.round(q * 10));
      if (key !== was) {
        now = [Math.round(w * 10), kind, ...dm(at(cut[j - 1]))];
        (((spans[`${u >> 2}_${v >> 2}`] ??= { cells: {} }).cells[(u & 3) + (v & 3) * 4] ??= []).push(now), (was = key));
      }
      now.push(...dm(at(cut[j])));
    }
  }
}
function viaduct(l, c, { L, R, H, HR, n, made, under }) {
  const Q = [0, 0, 0, 0, 0],
    put = (w, P) => {
      if (P.length < 2) return;
      // as few points as will do: within 6 cm
      const thin = (a, b) => {
        let far = 0.06,
          m = -1;
        for (let i = a + 1; i < b; i++) {
          const f = Math.hypot(P[i][0] - P[a][0], P[i][1] - P[a][1]) / (Math.hypot(P[b][0] - P[a][0], P[b][1] - P[a][1]) || 1),
            d = Math.hypot(...[0, 1, 2].map((k) => P[i][k] - P[a][k] - (P[b][k] - P[a][k]) * f));
          if (d > far) ((far = d), (m = i));
        }
        return m < 0 ? [P[b]] : [...thin(a, m), ...thin(m, b)];
      };
      const K = [P[0], ...thin(0, P.length - 1)];
      store(w, l.kind === 'arl' ? 8 : 9, K);
    },
    runs = [[], [], []]; // both tracks on one deck, the left one, the right one
  const end = (k) => (put(k ? 4.6 : runs[0].w, runs[k]), (runs[k] = []));
  for (let i = 0; i < n; i++) {
    c.at(i * STEP, Q);
    const p = (o, h) => [Q[0] - Q[3] * o, Q[1] + Q[2] * o, h - RAIL],
      gap = L[i] - R[i],
      gone = made(i) || under(i * STEP) || H[i] < 1,
      one = !gone && gap < 7 && Math.abs(H[i] - HR[i]) < 0.3;
    // (where it is made by hand there is a deck as well)
    if (!gone || (made(i) && !under(i * STEP))) slabs.push([Q[0], Q[1], Q[2], Q[3], l.kind === 'arl' ? 7 : 18]);
    const w = 4.6 + Math.max(...L.slice(i, i + 1).map((v, k) => v - R[i + k]));
    if (one) {
      // a deck is as wide all along; where the tracks part by more than half a metre the next begins
      if (runs[0].length && Math.abs(w - runs[0].w) > 0.5) {
        const last = p((L[i] + R[i]) / 2, H[i]);
        runs[0].push(last);
        end(0);
      }
      if (!runs[0].length) runs[0].w = w;
      runs[0].push(p((L[i] + R[i]) / 2, H[i]));
      if (runs[1].length) (runs[1].push(p(L[i], H[i])), runs[2].push(p(R[i], HR[i])), end(1), end(2));
    } else {
      if (runs[0].length) end(0);
      if (gone) (end(1), end(2));
      else (runs[1].push(p(L[i], H[i])), runs[2].push(p(R[i], HR[i])));
    }
  }
  [0, 1, 2].forEach(end);
}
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
  // where the map loses the viaduct it lets it down to the street first: that is no slope of the line
  for (const [from, to, d] of [[0, n - 1, 1], [n - 1, 0, -1]]) // prettier-ignore
    for (let i = from; i !== to; i += d)
      if (H[i] !== null && H[i + d] === null && !pin[0].has(i))
        for (let j = i; H[j] !== null && !pin[0].has(j) && Math.abs(i - j) < 40 && (H[j] < low + 3 || (H[j - d] ?? 0) - H[j] > 0.2); j -= d) L[j] = R[j] = H[j] = HR[j] = null; // prettier-ignore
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
    o.x = x;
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
  // no steeper than GRADE: near a hall it decides, elsewhere the higher place does, for below are streets
  const fixed = new Map();
  for (const o of halls)
    if (o.line === l.id && o.x !== undefined) for (let i = Math.max(0, Math.ceil((o.x - o.l - 10) / STEP)); i <= Math.min(n - 1, (o.x + o.l + 10) / STEP); i++) fixed.set(i, o.up + RAIL); // prettier-ignore
  // and at the mouth of a tunnel it is down in the street
  for (let i = 1; i < n; i++) if (under(i * STEP) !== under((i - 1) * STEP)) fixed.set(under(i * STEP) ? i - 1 : i, RAIL), (H[under(i * STEP) ? i - 1 : i] = HR[under(i * STEP) ? i - 1 : i] = RAIL); // prettier-ignore
  [H, HR].forEach((A, k) => {
    const own = pin[k],
      held = [...fixed, ...[...own].map((i) => [i, A[i]])].sort((a, b) => a[0] - b[0]),
      g = GRADE * STEP,
      free = (i) => !fixed.has(i) && !own.has(i) && !under(i * STEP);
    for (let r = 0; r < 2; r++) {
      for (const d of [1, -1])
        for (let i = d > 0 ? 1 : n - 2; i >= 0 && i < n; i += d) if (free(i)) A[i] = Math.max(A[i], A[i - d] - g);
      for (const [j, h] of held) for (const d of [1, -1]) for (let i = j + d, q = 1; i >= 0 && i < n && free(i); i += d, q++) A[i] = Math.max(h - g * q, Math.min(h + g * q, A[i])); // prettier-ignore
    }
    for (let r = 0; r < 12; r++) {
      const B = A.slice();
      for (let i = 1; i < n - 1; i++) if (free(i)) A[i] = (B[i - 1] + 2 * B[i] + B[i + 1]) / 4;
    }
  });
  const cm = (A) => A.map((v) => Math.round(v * 100));
  const deep = (A) => cm(A).map((h, i) => (known && !under(i * STEP) ? h : -1));
  out[l.id] = { step: STEP, l: cm(L), r: cm(R), h: deep(H) };
  if (pin[1].size) out[l.id].hr = deep(HR);
  // where the viaduct made by hand has rails of its own: [from, to] in metres
  viaduct(l, c, { L, R, H, HR, n, made: (i) => pin[0].has(i) && pin[1].has(i), under });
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
// The main lines north and south of the central station, whose height is given by hand in lines.js: one deck for both tracks, from the end of the hall to
// where it is down on the ground. The map has these in pieces, with kilometres missing.
{
  const { readLines } = await import(root + 'js/th/transit/lines.js'),
    { slabEnd } = await import(root + 'js/th/transit/way.js'),
    all = await readLines(async (f) => {
      const b = await readFile(new URL(f, DATA));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    }),
    [N, W] = ['north', 'south'].map((id) => all.find((l) => l.id === id)),
    WIDE = 8.3,
    at = (l, s) => (l.course.at(s, Q), [Q[0], Q[1], l.raised(s), Q[2], Q[3]]);
  for (const l of [N, W]) await l.load(async (f) => { const b = await readFile(new URL(f, DATA)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }); // prettier-ignore
  // they part on one deck, which grows wider step by step until each has its own
  let from = N.hand.roof;
  for (; from < 600; from += 10) {
    const [a, b, c, d] = [at(N, from), at(W, from), at(N, from + 10), at(W, from + 10)],
      gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (gap > WIDE) break;
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2]];
    store(WIDE + Math.hypot(c[0] - d[0], c[1] - d[1]), 8, [mid(a, b), mid(c, d)]);
  }
  for (const l of [N, W]) {
    const end = slabEnd(l),
      P = [];
    for (let s = from; s < end; s += STEP) P.push(at(l, s).slice(0, 3));
    P.push([...at(l, end + 1.5).slice(0, 2), l.raised(end)]);
    store(WIDE, 8, P);
    for (let s = 0; s < l.hand.slab.at(-1)[0]; s += STEP) {
      const [E, F, h, u, v] = at(l, s);
      slabs.push([E, F, u, v, 4.4, s > 900 ? h : undefined]); // (round the hall the map lets its viaducts sink into the ground)
    }
    console.log(l.id.padEnd(10), `on its viaduct to ${end} m`);
  }
}
// what the map has there itself: every raised track that runs along ours for most of its length
const near = new Map();
for (const q of slabs) {
  const k = Math.floor(q[0] / 40) + '_' + Math.floor(q[1] / 40);
  near.has(k) ? near.get(k).push(q) : near.set(k, [q]);
}
const beside = ([x, y, h], [ux, uy]) => {
  for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const q of near.get(Math.floor(x / 40) + u + '_' + (Math.floor(y / 40) + v)) ?? []) if (Math.abs((x - q[0]) * q[2] + (y - q[1]) * q[3]) < 6 && Math.abs((y - q[1]) * q[2] - (x - q[0]) * q[3]) < q[4] && Math.abs(ux * q[2] + uy * q[3]) > 0.9 && !(Math.abs(h - q[5]) > 5)) return true; // prettier-ignore
  return false;
};
let gone = 0,
  kept = 0;
for (let i = 0; i < 11; i++)
  for (let j = 0; j < 11; j++) {
    const drop = [];
    for (const { r, P, c, w } of (await tile(i, j)).all ?? []) {
      const rest = [[]];
      let on = 0,
        all = 0;
      for (let m = 1; m < P.length; m++) {
        const [a, b] = [P[m - 1], P[m]],
          d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6,
          n = Math.max(1, Math.ceil(d / 10)),
          at = (f) => a.map((v, k) => v + (b[k] - v) * f);
        for (let q = 0; q < n; q++) {
          const ours = beside(at((q + 0.5) / n), [(b[0] - a[0]) / d, (b[1] - a[1]) / d]);
          (all++, (on += ours));
          if (ours) rest.at(-1).length && rest.push([]);
          else rest.at(-1).push(...(rest.at(-1).length ? [] : [at(q / n)]), at((q + 1) / n));
        }
      }
      if (!on) continue;
      const long = (R) => R.reduce((n, p, i) => n + (i && Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1])), 0);
      drop.push(r);
      // what of it goes on elsewhere stays: a branch to the sheds, the line beyond the last station
      for (const R of rest) if (long(R) > 40) (store(w, c, R), (kept += long(R)));
    }
    gone += drop.length;
    if (drop.length) (spans[`${i}_${j}`] ??= { cells: {} }).drop = drop;
  }
console.log(
  Object.values(spans).flatMap((q) => Object.values(q.cells).flat()).length,
  'pieces of viaduct in the place of',
  gone,
  'of the map, of which',
  Math.round(kept),
  'm go on elsewhere',
);
await writeFile(new URL('viaducts.json', DATA), JSON.stringify(spans) + '\n');
await writeFile(new URL('stops.json', DATA), JSON.stringify(stops) + '\n');
await writeFile(new URL('decks.json', DATA), JSON.stringify(out) + '\n');
