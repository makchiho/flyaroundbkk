// Wooden houses on stilts, rafts, moored barges and landings along the water round Ayutthaya: where each of them has room. No map draws them, so where they lie is an
// arrangement; what they keep off is real: streets, bridges and temples of the open map (OpenStreetMap by way of Overture Maps, ODbL), the shore and
// the heights of th/land, the ways and piers of the boats (js/th/transit) and everything built by hand.
//   node pipeline/country/river_banks.mjs FOLDER   with FOLDER/bank-NAME.json from  python3 tools/plan.py LON LAT 1150 FOLDER/bank-NAME.png  for each stretch below
// Writes js/th/ayutthaya/banks-data.js
import { readFile, writeFile } from 'node:fs/promises';
import { tile, shore, setRoot, TILE, WEST, SOUTH } from '../../js/land/files.js';
import * as height from '../../js/land/height.js';
import { Voyage } from '../../js/th/transit/water.js';
import { site } from '../../js/th/site.js';
const root = new URL('../../', import.meta.url), folder = process.argv[2]; // prettier-ignore
setRoot(new URL('th/land/', root).href);
globalThis.fetch = async (u) => { const b = await readFile(new URL(u)).catch(() => null); return new Response(b, { status: b ? 200 : 404 }); }; // prettier-ignore
const { hypot, floor, round, max, min, abs, cos, sin, atan2, PI } = Math;
// the stretches: the middle of each, and from where to where its share of the line runs, in metres of the long way round
export const STRETCHES = [
  { id: 'south', lon: 100.568544, lat: 14.346664 },
  { id: 'west', lon: 100.544093, lat: 14.350259 },
  { id: 'north', lon: 100.559095, lat: 14.361098 },
  { id: 'east', lon: 100.581505, lat: 14.357244 },
  { id: 'bend', lon: 100.553210, lat: 14.341251 },
  { id: 'hua-ro', lon: 100.571927, lat: 14.366436 },
];
const E0 = 400, N0 = 65000, SIZE = 5000, STEP = 4, n = SIZE / STEP + 1; // prettier-ignore
const A = floor((E0 - WEST) / TILE), B = floor((N0 - SOUTH) / TILE); // prettier-ignore
const D = shore(await tile(A, B), { n, x: E0 - WEST - A * TILE, y: N0 - SOUTH - B * TILE, size: SIZE, nodes: true });
const deep = (E, N) => {
  const x = (E - E0) / STEP, y = (N - N0) / STEP, i = floor(x), j = floor(y), u = x - i, v = y - j, k = j * n + i; // prettier-ignore
  return (D[k] * (1 - u) * (1 - v) + D[k + 1] * u * (1 - v) + D[k + n] * (1 - u) * v + D[k + n + 1] * u * v) / 10;
};
await height.need(E0, N0, E0 + SIZE, N0 + SIZE);
let seed = 5;
const rnd = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
const routes = JSON.parse(await readFile(new URL('js/th/transit/data/water.json', root), 'utf8')).routes.filter((r) => /^ayutthaya/.test(r.id)); // prettier-ignore
const lines = routes.map((r) => new Voyage(r)), lane = [], stops = []; // prettier-ignore
for (const v of lines) {
  const p = [0, 0, 0, 0, 0];
  for (const w of [v.up, v.down]) for (let s = 0; s < w.course.len; s += 3) (w.course.at(s, p), lane.push([p[0], p[1]]));
  for (const q of v.stations) stops.push([q.E0, q.N0]);
}
// the ferry and the long-tails of Chaiwatthanaram have ways of their own
const { list } = await import('../../js/th/list.js');
const hand = list.filter((p) => !/^river-/.test(p.id)).flatMap((p) => { const s = site(p); return hypot(s.E - 2900, s.N - 67300) > 6000 ? [] : (p.clear || []).map((c) => (c.poly || c).map(([x, z]) => s.toCountry(x, z))); }); // prettier-ignore
const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }; // prettier-ignore
const off = (x, y, a, b) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)); return hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1])); }; // prettier-ignore
const near = (P, x, y, r) => inside(P, x, y) || P.some((a, i) => off(x, y, a, P[(i + 1) % P.length]) < r);
// kind: half its length along the bank, how far it reaches inland and out over the water (metres)
const KINDS = {
  house: { w: 3.9, back: 7.6, out: 2.2 },
  raft: { w: 7.6, back: -2.2, out: 10.6 },
  table: { w: 9.5, back: -2.2, out: 11 },
  barge: { w: 12, back: -2.6, out: 8.6 },
  pier: { w: 1.8, back: 3, out: 3 },
  net: { w: 2.4, back: -0.4, out: 4.4 },
};
const mids = STRETCHES.map((o) => ((p) => [o.id, p.E, p.N])(site({ ...o, yaw: 0 }))); // prettier-ignore
const nearest = (p) => mids.reduce((a, m) => (hypot(p[0] - m[1], p[1] - m[2]) < a[1] ? [m[0], hypot(p[0] - m[1], p[1] - m[2])] : a), ['', 1e9])[0]; // prettier-ignore
const base = lines[1].base, out = {}, q = [0, 0, 0, 0, 0]; // prettier-ignore
for (const S of STRETCHES) {
  const at = site({ ...S, yaw: 0 }), plan = JSON.parse(await readFile(`${folder}/bank-${S.id}.json`, 'utf8')).things, level = height.water(...(() => { let b = [0, 0], l = 1e9; for (const p of lane) if (hypot(p[0] - at.E, p[1] - at.N) < l) ((l = hypot(p[0] - at.E, p[1] - at.N)), (b = p)); return b; })()); // prettier-ignore
  const ways = [], bridges = [], holy = []; // prettier-ignore
  for (const t of plan) {
    if (t.kind === 'segment') {
      const wide = { primary: 7, secondary: 6, trunk: 8, tertiary: 5, residential: 3.4, unclassified: 3.4, service: 2.6 }[t.class] ?? 1.4;
      for (const L of t.shape) for (let i = 1; i < L.length; i++) {
        const a = L[i - 1], b = L[i], m = max(1, round(hypot(a[0] - b[0], a[1] - b[1]) / 4)); // prettier-ignore
        for (let k = 0; k <= m; k++) { const x = a[0] + ((b[0] - a[0]) * k) / m, z = a[1] + ((b[1] - a[1]) * k) / m, [e, o] = at.toCountry(x, z); (deep(e, o) > 2 ? bridges : ways).push([e, o, wide]); } // prettier-ignore
      }
    }
    if ((t.kind === 'land_use' && /religious|cemetery|temple/.test(t.class + t.subtype)) || (t.kind === 'building' && /religious|temple/.test(t.class + t.subtype))) for (const P of t.shape) holy.push(P.map(([x, z]) => at.toCountry(x, z))); // prettier-ignore
  }
  const got = [], strips = []; // prettier-ignore
  const spot = (b, x, z) => [b.E + b.u * x + b.n * z, b.N + b.v * x + b.m * z]; // x along the bank, z out over the water
  const still = (b) => height.water(...spot(b, 0, 5)) ?? level;
  /** has this kind room at this point of the bank? */
  const room = (b, kind) => {
    const K = KINDS[kind];
    for (let x = -K.w; x <= K.w + 0.01; x += K.w / 3)
      for (let z = -K.back; z <= K.out + 0.01; z += (K.out + K.back) / 5) {
        const [e, o] = spot(b, x, z), d = deep(e, o); // prettier-ignore
        if (z < -3.4 && d > 0) return false; // water behind it
        if (z > 3.2 && d < 1.2) return false; // the bank bends in here
        if (z > 0 && lane.some((p) => hypot(p[0] - e, p[1] - o) < (z > 4 ? 6.5 : 4.4))) return false;
        if (bridges.some((p) => hypot(p[0] - e, p[1] - o) < 11 + p[2])) return false;
        if (z <= 0 && kind !== 'pier' && ways.some((p) => hypot(p[0] - e, p[1] - o) < p[2] + 1)) return false;
        if (hand.some((P) => near(P, e, o, 14))) return false;
        if (kind !== 'pier' && holy.some((P) => near(P, e, o, 6))) return false;
      }
    const wide = { raft: 26, table: 30, barge: 34 }[kind];
    if (wide && b.half < wide / 2 + 6) return false;
    if (stops.some((p) => hypot(p[0] - b.E, p[1] - b.N) < 30 + K.w)) return false;
    if (/raft|table|barge/.test(kind) && hypot(b.E - 900, b.N - 66150) < 620) return false; // the boats of Chaiwatthanaram
    return !got.some((o) => o.side === b.side && hypot(o.b.E - b.E, o.b.N - b.N) < KINDS[o.kind].w + K.w + 0.7);
  };
  for (const side of [-1, 1]) {
    // the bank as the line sees it, a point every metre
    const L = [];
    for (let s = 60; s < base.len - 30; s++) {
      base.at(s, q);
      if (hypot(q[0] - at.E, q[1] - at.N) > 1080) continue;
      // each piece belongs to the stretch whose middle is nearest
      if (nearest(q) !== S.id) continue;
      const u = q[3] * side, v = -q[2] * side; // prettier-ignore
      let d = 0;
      while (d < 80 && deep(q[0] + u * d, q[1] + v * d) > 0) d += 0.25;
      if (d < 80 && d > 2) L.push({ s, E: q[0] + u * d, N: q[1] + v * d, half: d, side });
    }
    L.forEach((b, i) => {
      const a = L[max(0, i - 6)], c = L[min(L.length - 1, i + 6)], l = hypot(c.E - a.E, c.N - a.N) || 1; // prettier-ignore
      b.u = (c.E - a.E) / l; b.v = (c.N - a.N) / l; // prettier-ignore
      b.n = -b.v; b.m = b.u; // prettier-ignore
      if (deep(b.E + b.n * 4, b.N + b.m * 4) < deep(b.E - b.n * 4, b.N - b.m * 4)) ((b.n = -b.n), (b.m = -b.m));
    });
    const ground = (b, x, z) => height.at(...spot(b, x, z)) - still(b); // prettier-ignore
    const put = (b, kind, more = {}) => {
      if (!b || !room(b, kind)) return false;
      const K = KINDS[kind], G = [-0.8, 0, 0.8].flatMap((x) => [0, 0.5, 1].map((z) => ground(b, x * K.w, -max(0, K.back) * z))); // prettier-ignore
      let up = max(...G);
      if (kind === 'house' && (up > 4.2 || max(...G) - min(...G) > 4.4)) return false;
      got.push({ kind, b, side, up, ...more });
      return true;
    };
    // hamlets with gaps between them, in which the bank of the map is left as it is
    for (let i = 20; i < L.length - 20;) {
      const long = 60 + 110 * rnd(), end = i + long, first = got.length; // prettier-ignore
      let last = 'house';
      while (i < min(end, L.length - 20)) {
        const b = L[floor(i)], wide = b.half > 21, r = rnd(); // prettier-ignore
        const kind = wide ? (r < 0.44 ? 'house' : r < 0.78 ? 'raft' : r < 0.87 ? 'barge' : r < 0.91 ? 'table' : r < 0.96 ? 'net' : 'pier') : r < 0.78 ? 'house' : r < 0.93 ? 'pier' : 'net'; // prettier-ignore
        if (kind === last && kind !== 'house' && kind !== 'raft') { i += 2; continue; } // prettier-ignore
        const p = L[floor(i + KINDS[kind].w)];
        if (put(p, kind)) ((i += 2 * KINDS[kind].w + 1 + 3.5 * rnd() ** 2), (last = kind));
        else if (wide && put(L[floor(i + 7.6)], 'raft')) i += 17;
        else i += 3;
      }
      // the houses of the map leave the row of wooden ones, from the first to the last where they stand close
      const H = got.slice(first).filter((o) => o.kind === 'house');
      for (let a = 0; a < H.length;) {
        let z = a;
        while (z + 1 < H.length && hypot(H[z + 1].b.E - H[z].b.E, H[z + 1].b.N - H[z].b.N) < 16) z++;
        const p = [spot(H[a].b, -4.6, -9), spot(H[a].b, -4.6, 3), ...H.slice(a, z + 1).flatMap((o) => [spot(o.b, 4.6, 3)])], back = H.slice(a, z + 1).map((o) => spot(o.b, 4.6, -9)).reverse(); // prettier-ignore
        strips.push([...p, ...back].map((c) => at.toPlace(...c).map((v) => round(v * 10) / 10)));
        a = z + 1;
      }
      i = max(i, end) + 25 + 60 * rnd() ** 1.5;
    }
    // where the street runs along the water: a landing with a lamp now and then, and green
    for (let i = 30; i < L.length - 30; i += 46 + 30 * rnd()) if (!got.some((o) => o.side === side && hypot(o.b.E - L[floor(i)].E, o.b.N - L[floor(i)].N) < 30)) put(L[floor(i)], 'pier'); // prettier-ignore
  }
  // the narrow arm: no crown of the map hangs so far over it that the boat goes through the leaves
  for (let s = 60; s < base.len - 30; s += 40) {
    const e = [0, 1].map((k) => { base.at(s + 41 * k, q); let r = 0; while (r < 20 && deep(q[0] + q[3] * r, q[1] - q[2] * r) > 0 && deep(q[0] - q[3] * r, q[1] + q[2] * r) > 0) r += 0.5; return { p: [...q], r }; }); // prettier-ignore
    if (max(e[0].r, e[1].r) > 17 || nearest(e[0].p) !== S.id || hypot(e[0].p[0] - at.E, e[0].p[1] - at.N) > 1080) continue;
    const c = (o, k) => at.toPlace(o.p[0] + o.p[3] * k * 14, o.p[1] - o.p[2] * k * 14).map((v) => round(v * 10) / 10); // prettier-ignore
    strips.push([c(e[0], -1), c(e[1], -1), c(e[1], 1), c(e[0], 1)]);
  }
  // buildings the map has set into the river, near the way of a boat: a house with its windows in the water
  let wet = 0;
  for (const t of plan) {
    if (t.kind !== 'building' || !t.shape?.[0]) continue;
    const P = t.shape[0].map(([x, z]) => at.toCountry(x, z)), m = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]); // prettier-ignore
    if (nearest(m) !== S.id || deep(...m) < 0.4 || P.filter((p) => deep(...p) > 0.2).length * 2 < P.length || !lane.some((p) => hypot(p[0] - m[0], p[1] - m[1]) < 90) || [...hand, ...holy].some((h) => inside(h, ...m))) continue; // prettier-ignore
    strips.push(t.shape[0].map((p) => p.map((v) => round(v * 10) / 10)));
    wet++;
    if (process.env.SAY) console.log('  in the water', S.id, m.map((v) => round(v)).join(' '), deep(...m).toFixed(1));
  }
  // a long-tail to steer oneself, beside each landing of the long way round: along the bank, off the way of the others
  const own = [];
  for (const o of lines[1].stations) {
    if (nearest([o.E0, o.N0]) !== S.id || hypot(o.E0 - at.E, o.N0 - at.N) > 1080) continue; // that of Phanan Choeng is in js/th/phanan-choeng
    let best = null;
    for (const k of [-1, 1]) for (let a = 18; a <= 34; a += 2) for (let z = 3; z < 14; z += 1) {
      const e = o.E0 + cos(o.out) * z - sin(o.out) * a * k, m = o.N0 + sin(o.out) * z + cos(o.out) * a * k; // prettier-ignore
      const free = min(...[-5, 0, 5].map((d) => deep(e - sin(o.out) * d, m + cos(o.out) * d))), way = min(...lane.map((p) => hypot(p[0] - e, p[1] - m))); // prettier-ignore
      if (free < 2 || way < 3.4 || got.some((g) => hypot(g.b.E - e, g.b.N - m) < KINDS[g.kind].w + 13)) continue;
      const cost = a + abs(free - 3) * 3 - min(way, 8); // prettier-ignore
      if (!best || cost < best[0]) best = [cost, e, m];
    }
    if (!best) { console.log('no room for a boat of one\u2019s own at', o.en); continue; } // prettier-ignore
    const [, e, m] = best, [x, z] = at.toPlace(e, m); // prettier-ignore
    own.push([x, z, (atan2(-sin(o.out), -cos(o.out)) * 180) / PI, (height.water(e, m) ?? level) - level].map((v) => round(v * 100) / 100));
    console.log('a boat at', o.en, round(e), round(m), 'water', (height.water(e, m) ?? 0).toFixed(2));
  }
  // where one arrives from the map: on a landing among houses, the look along the water
  const lit = (o) => got.filter((g) => g !== o && /house|raft|table/.test(g.kind) && hypot(g.b.E - o.b.E, g.b.N - o.b.N) < 70).length - hypot(o.b.E - at.E, o.b.N - at.N) / 60;
  const first = got.filter((o) => o.kind === 'pier').sort((a, b) => lit(b) - lit(a))[0], [ax, az] = at.toPlace(...spot(first.b, 0, -1.2)), t0 = (atan2(first.b.n, -first.b.m) * 180) / PI; // prettier-ignore
  const arrive = { x: round(ax * 10) / 10, z: round(az * 10) / 10, y: round((still(first.b) - level + max(0.7, min(2.6, first.up)) + 0.1) * 100) / 100, yaw: round(180 - t0 + 40) }; // prettier-ignore
  // nothing of the map grows through a landing or before its lamp
  for (const { b, kind } of got) if (kind === 'pier') strips.push([[-4.5, -5.5], [4.5, -5.5], [4.5, 3], [-4.5, 3]].map(([x, z]) => at.toPlace(...spot(b, x, z)).map((v) => round(v * 10) / 10))); // prettier-ignore
  const R = (v, k = 10) => round(v * k) / k;
  out[S.id] = { level: R(level, 100), arrive, clear: strips, own, rows: got.map((o) => { const [x, z] = at.toPlace(o.b.E, o.b.N); return [Object.keys(KINDS).indexOf(o.kind), R(x), R(z), R((atan2(o.b.n, -o.b.m) * 180) / PI), R(o.up, 100), R(o.b.half), R(still(o.b) - level, 100)]; }) }; // prettier-ignore
  const count = {};
  for (const o of got) count[o.kind] = (count[o.kind] || 0) + 1;
  console.log(S.id, 'water', level.toFixed(2), JSON.stringify(count), strips.length, 'strips; furthest', max(...got.map((o) => hypot(o.b.E - at.E, o.b.N - at.N))).toFixed(0), 'm; banks up to', max(...got.map((o) => o.up)).toFixed(1)); // prettier-ignore
}
void [abs, cos, sin];
await writeFile(
  new URL('js/th/ayutthaya/banks-data.js', root),
  `// Written by pipeline/country/river_banks.mjs, not by hand: what lies along the water round the old capital. level: of the water over the sea; clear: strips
// without the houses of the map; rows: [kind, x, z of the shore, turn: +z looks out over the water, highest ground behind it over the water, metres to the middle, the water there over level];
// own: [x, z, turn, water] of the boats one may steer oneself.
// Streets, bridges and temples it keeps off: OpenStreetMap by way of Overture Maps (ODbL).
export const KINDS = ${JSON.stringify(Object.keys(KINDS))};
export const BANKS = {
${Object.entries(out).map(([k, v]) => `  '${k}': {\n    level: ${v.level},\n    arrive: ${JSON.stringify(v.arrive)},\n    // prettier-ignore\n    clear: ${JSON.stringify(v.clear)},\n    own: ${JSON.stringify(v.own)},\n    // prettier-ignore\n    rows: ${JSON.stringify(v.rows)},\n  },`).join('\n')}
};
`,
);
