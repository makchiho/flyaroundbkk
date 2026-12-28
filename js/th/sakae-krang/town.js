// The town's side: the promenade over the river with its trees, the landing of the boats, the morning market on it, and the footbridge to the island.
import { COPY } from '../kit/mats.js';
import { dice } from '../kit/ruins.js';
import { bench, lampPost } from '../kit/parts.js';
import { CLOTHS, bulb, parasol, spread, stool, table } from '../market/stalls.js';
import { flight } from './temple.js';
import { DECK, float, tub } from './raft.js';
import { BRIDGE, DEG, PIER, WATER, WEST, line } from './lay.js';
const { atan2, hypot, max, min, round, floor } = Math;
const Y = 0.5, // the promenade
  OUT = 2.2; // so far beyond the line of the map its wall stands in the water: the land behind it stays hidden
/** along the promenade: quay(s, d): s metres along it from the north, d metres in from the wall -> { x, z, turn: looking out over the river } */
const L = line(WEST, 9).filter((p) => p.z > -60 && p.z < 134 && p.x < -70);
export const LENGTH = L.length;
export function quay(s, d = 0) {
  const p = L[max(0, min(L.length - 1, round(s)))];
  return { x: p.x - p.nx * (d - OUT), z: p.z - p.nz * (d - OUT), turn: atan2(p.nx, p.nz) * DEG };
}
export const landing = L.reduce(
  (b, p, i) => (hypot(p.x - PIER.x, p.z - PIER.z) < hypot(L[b].x - PIER.x, L[b].z - PIER.z) ? i : b),
  0,
);
export function town(P) {
  LAMPS.length = SELLERS.length = FIRES.length = 0; // built again on every visit
  P.part('promenade', { near: 140, close: 0 }, (g) => {
    g.ink('slabs', 0xb4a694, { age: 0.45 });
    for (let i = 0; i < L.length - 1; i += 4) {
      const k = min(L.length - 1, i + 4), [a, b, c, d] = [quay(i, 15), quay(i), quay(k), quay(k, 15)].map((q) => [q.x, Y + 0.05, q.z]); // prettier-ignore
      g.quad(a, d, c, b, { E: false, U: [a, d, c, b].map((q) => [q[0], q[2]]) });
    }
    for (let i = 0; i < L.length - 1; i += 4) {
      const a = quay(i), b = quay(min(L.length - 1, i + 4)), l = hypot(b.x - a.x, b.z - a.z), t = atan2(b.x - a.x, b.z - a.z) * DEG, open = Math.abs(i + 2 - landing) < 3; // prettier-ignore
      g.at((a.x + b.x) / 2, 0, (a.z + b.z) / 2, t, 1, (g) => {
        g.ink('concrete', 0xa49a88, { age: 0.85 }).box(0, WATER - 1.5, 0, 0.5, Y - WATER + 1.55, l + 0.1);
        if (open) return;
        g.ink('concrete', 0xd8d0c0, { age: 0.5 })
          .box(0, Y, 0, 0.3, 0.14, l + 0.02)
          .box(0, Y, -l / 2, 0.28, 1.05, 0.28);
        g.ink('paint', 0x4a7a72, { age: 0.4 })
          .box(0, Y + 0.86, 0, 0.09, 0.07, l)
          .box(0, Y + 0.3, 0, 0.05, 0.05, l);
        if (g.fine) for (let k = 1; k < 12; k++) g.box(0, Y + 0.33, (k / 12 - 0.5) * l, 0.03, 0.54, 0.03);
      });
    }
  });
  // ---- the landing ----
  const q = quay(landing, 0);
  P.part('landing', { near: 120, close: 10 }, (g) =>
    g.at(q.x, Y, q.z, q.turn, 1, (g) => {
      flight(g, Y - WATER - DECK, 3, { on: 2.4 });
      g.at(0, WATER - Y, 12, 0, 1, (g) => {
        float(g, 13, 5.2, { old: 0.3 });
        g.at(-3.4, DECK, -0.4, 0, 1, (g) => {
          g.ink('paint', 0xf0ead8).both((g) => { for (const z of [-1.6, 1.6]) g.box(2, 0, z, 0.1, 2.4, 0.1); }); // prettier-ignore
          g.ink('tile', 0x3a6a8a, { age: 0.4 });
          for (const s of [1, -1]) g.at(0, 0, 0, s > 0 ? 0 : 180, 1, (g) => g.quad([-2.6, 2.35, 2.2], [2.6, 2.35, 2.2], [2.6, 3.5, 0], [-2.6, 3.5, 0], { E: false }).quad([2.6, 2.3, 2.2], [-2.6, 2.3, 2.2], [-2.6, 3.45, 0], [2.6, 3.45, 0], { E: false }).tri([2.6, 2.35, 2.2], [2.6, 2.35, -2.2], [2.6, 3.5, 0], { E: false })); // prettier-ignore
          g.at(0, 0, -1.2, 0, 1, (g) => bench(g, 2.6, 'teak', 0x8a6a48));
        });
        for (const [x, z, k] of [[6, 2.1, 1], [-6.1, 2.1, 5], [6, -2.1, 0]]) g.at(x, DECK, z, 0, 1, (g) => tub(g, 1.1, k)); // prettier-ignore
        g.at(3.6, DECK, -2.2, 0, 1, (g) => { g.ink('teak', 0x6a5040).both((g) => g.box(1.1, 0, 0, 0.09, 2.3, 0.09)); P.sign(g.push().move(0, 1.35, 0.06), ['ล่องเรือสะแกกรัง', 'BOAT TRIPS'], 2.2, 0.85, { back: 0x24506a, ink: 0xf4ecd8 }); g.pop(); }); // prettier-ignore
      });
    }),
  );
  market(P);
  bridge(P);
  // trees, lamps and benches along the river
  const r = dice(12);
  for (let s = 6; s < LENGTH; s += 13) {
    if (Math.abs(s - landing) < 6) continue;
    const a = quay(s, 12.4 + r()), h = quay(s + 6, 1.6); // prettier-ignore
    P.tree(r() < 0.6 ? 'rain' : 'tamarind', a.x, a.z, 8 + 4 * r(), { turn: 360 * r() });
    LAMPS.push([h.x, Y, h.z, h.turn]);
    P.lamp(h.x, Y + 3.4, h.z, 0.5, 0xffd8a0);
  }
  P.copies(
    'street lamps',
    { near: 60, close: 0, far: 400 },
    (g) => lampPost(g, 3.4, { style: 'globe', colour: 0x2a5048 }),
    LAMPS,
  );
  P.bump({ posts: LAMPS.map(([x, y, z]) => [x, z, 0.09, y, y + 3.2]) });
}
const LAMPS = [];
// ---- the morning market: tables under parasols in two rows, and those who sell from a mat on the ground ----
const KINDS = [['veg', 1], ['sea', 2], ['fruit', 3], ['sweets', 4], ['dried', 5], ['herbs', 6]]; // prettier-ignore
export const SELLERS = []; // [x, y, z, turn] of those who sit behind their goods
export const OPEN = [4.6, 11]; // hours: from before dawn until the late morning
export const FIRES = [];
function market(P) {
  const rows = KINDS.map(() => []), shades = [], stools = [], r = dice(41); // prettier-ignore
  let n = 0;
  for (const [d, way] of [
    [4.4, 1],
    [8.6, -1],
  ])
    // prettier-ignore
    for (let s = landing + 9; s < landing + 66; s += 3.3 + r() * 0.5) {
      if (r() < 0.12) continue;
      const q = quay(s, d), t = q.turn + (way > 0 ? 180 : 0), S = Math.sin(t / DEG), C = Math.cos(t / DEG); // prettier-ignore
      rows[(n * 5 + floor(r() * 2)) % KINDS.length].push([q.x, Y + 0.03, q.z, t]);
      SELLERS.push([q.x - S * 1.05, Y + 0.45, q.z - C * 1.05, t]);
      stools.push([q.x - S * 1.05, Y + 0.03, q.z - C * 1.05, t]);
      if (r() < 0.8) shades.push([q.x - S * 0.9 + C * 0.7, Y + 2.35, q.z - C * 0.9 - S * 0.7, 360 * r(), 1.15, [0xc8402c, 0x2f6a9a, 0xd8a02c, 0x3a7a50, 0xe0dcc8][floor(r() * 5)]]); // prettier-ignore
      if (n % 6 === 3) FIRES.push([q.x + C * 0.8, Y + 1.1, q.z - S * 0.8, 0.8, n % 4 === 3 ? 1 : 0]);
      n++;
    }
  P.bump({ boxes: rows.flat().map(([x, y, z, t]) => [x, z, (t * Math.PI) / 180, 1.15, 0.52, y, y + 0.85]) });
  KINDS.forEach(([theme, seed], i) =>
    P.copies(
      'stall ' + theme,
      { near: 26, close: 6, far: 240 },
      (g) => {
        table(g, 2.3, 1.05, 0.72, { skirt: CLOTHS[i] });
        if (g.fine) g.at(0, 0.73, 0, 0, 1, (g) => spread(g, theme, 2.2, 1, seed, { tags: P, step: 0.08 }));
        else g.ink('plain', [0x5a8a3a, 0xb0a8a0, 0xd8903a, 0xd8b060, 0xb07a4a, 0x9a4a2a][i]).box(0, 0.74, 0, 2.1, 0.12, 0.9);
        if (!g.fine) return;
        // a second helping on the ground beside it, a crate, a lamp for the hours before dawn
        g.ink('plain', [0xc83428, 0x2a62a8, 0x2f8a4a][i % 3], { age: 0.3 })
          .box(-0.9, 0, -0.85, 0.5, 0.3, 0.36)
          .box(-0.86, 0.3, -0.85, 0.5, 0.28, 0.36);
        g.ink('steel', 0x9a9c98).box(1.1, 0.72, -0.45, 0.03, 1.1, 0.03);
        g.at(1.1, 1.8, -0.4, 0, 1, (g) => bulb(g, 0.1));
      },
      rows[i],
    ),
  );
  P.copies('stools of the market', { near: 24, close: 0, far: 60 }, (g) => stool(g, COPY), stools.map((q, i) => [...q, 1, [0xc83428, 0x2a62a8, 0x2f8a4a][i % 3]])); // prettier-ignore
  P.copies('parasols of the market', { near: 300, far: 300 }, (g) => g.fine && (parasol(g), g.solid(false).ink('steel', 0xb0b4b0).box(0, -2.0, 0, 0.034, 2.4, 0.034, { no: 'Y' })), shades); // prettier-ignore
}
// ---- the footbridge ----
export const DECK_UP = 3.1; // over the ground at its ends
export function bridge(P) {
  const { a, b } = BRIDGE, l = hypot(b[0] - a[0], b[1] - a[1]), t = atan2(b[0] - a[0], b[1] - a[1]) * DEG, N = 19, T = 0.3; // prettier-ignore
  const run = N * T, up = (z) => DECK_UP + 1.1 * (1 - (2 * ((z - run) / (l - 2 * run)) - 1) ** 2); // prettier-ignore
  P.part('footbridge', { near: 170, close: 0, solid: true }, (g) =>
    g.at(a[0], 0, a[1], t, 1, (g) => {
      const wash = () => g.ink('concrete', 0xc4bcac, { age: 0.6 }), rail = () => g.ink('concrete', 0xe0dacb, { age: 0.5 }); // prettier-ignore
      for (const [z0, way, y0] of [
        [0, 1, Y],
        [l, -1, 0],
      ])
        // prettier-ignore
        for (let i = 0; i < N; i++) {
          const y = y0 + ((DECK_UP - y0) * (i + 1)) / N;
          wash().box(0, y - 0.45, z0 + way * (i + 0.5) * T, 2.6, 0.45, T + 0.01, { under: true });
        }
      const n = 20, at = (i) => run + ((l - 2 * run) * i) / n; // prettier-ignore
      for (let i = 0; i < n; i++) {
        const z0 = at(i), z1 = at(i + 1), p = up(z0), q = up(z1); // prettier-ignore
        wash();
        g.quad([-1.3, p, z0], [-1.3, q, z1], [1.3, q, z1], [1.3, p, z0], { E: false }).quad([1.3, p - 0.5, z0], [1.3, q - 0.5, z1], [-1.3, q - 0.5, z1], [-1.3, p - 0.5, z0], { E: false }); // prettier-ignore
        for (const s of [1, -1]) s > 0 ? g.quad([1.3, p - 0.5, z0 + 0], [1.3, p, z0], [1.3, q, z1], [1.3, q - 0.5, z1], { E: false }) : g.quad([-1.3, q - 0.5, z1], [-1.3, q, z1], [-1.3, p, z0], [-1.3, p - 0.5, z0], { E: false }); // prettier-ignore
        // a pier of two columns every second bay
        if (i % 2 === 0) {
          wash().both((g) => g.box(0.95, WATER - 3, z0, 0.42, p - 0.5 - WATER + 3, 0.42)).box(0, p - 0.95, z0, 2.9, 0.46, 0.6, { under: true }); // prettier-ignore
          if (i) g.box(0, WATER - 1, z0, 2.5, 1.5, 1);
        }
        rail().both((g) => {
          g.beam([1.22, p + 1.02, z0], [1.22, q + 1.02, z1], 0.16, 0.14);
          g.box(1.22, p, z0, 0.24, 1.1, 0.24);
          if (g.fine)
            for (let k = 1; k < 12; k++) g.box(1.22, p + ((q - p) * k) / 12 - 0.03, z0 + ((z1 - z0) * k) / 12, 0.1, 0.96, 0.14);
          else g.beam([1.22, p + 0.5, z0], [1.22, q + 0.5, z1], 0.06, 0.8);
        });
      }
      rail().both((g) => {
        for (const [z0, way, y0] of [
          [0, 1, Y],
          [l, -1, 0],
        ]) {
          // prettier-ignore
          g.beam([1.22, y0 + 1.1, z0], [1.22, DECK_UP + 1.02, z0 + way * run], 0.16, 0.14);
          for (let k = 0; k <= 9; k++)
            g.box(1.22, y0 + ((DECK_UP - y0) * k) / 9.5, z0 + (way * run * k) / 9, k ? 0.1 : 0.3, k ? 1 : 1.25, k ? 0.14 : 0.3);
        }
      });
    }),
  );
  const on = (z, x = 0) => [a[0] + ((b[0] - a[0]) * z) / l + (x * (b[1] - a[1])) / l, up(z), a[1] + ((b[1] - a[1]) * z) / l - (x * (b[0] - a[0])) / l]; // prettier-ignore
  for (const z of [22, 50, 77, 104, 130]) ((q) => P.lamp(q[0], q[1] + 1.4, q[2], 0.4, 0xffd8a0))(on(z, 1.2)); // prettier-ignore
  P.walk([on(run + 1), on(l / 2), on(l - run - 1)], { width: 1.2, perMetre: 0.05 });
  const m = on(l / 2);
  P.point({ id: 'bridge', name: 'The footbridge', local: 'สะพานข้ามแม่น้ำสะแกกรัง', x: m[0], y: m[1], z: m[2], r: 5, kind: 'view', about: { en: 'The town built it in 1982 and only feet and bicycles use it. Upstream you see the temple and the market, downstream the rafts lie along both banks as far as the bend.', th: 'สะพานคนเดินข้ามแม่น้ำ มองทวนน้ำเห็นวัดและตลาดเช้า มองตามน้ำเห็นเรือนแพสองฝั่ง' } }); // prettier-ignore
}
