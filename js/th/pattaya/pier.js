// Bali Hai pier: three hundred metres of concrete out into the bay, stages for small boats at its sides, a head with five arms for the ferries.
// Its plan is that of the open map; roofs, lamps and boats are my own.
import { groups } from '../groups.js';
import { dice } from '../kit/ruins.js';
import { pyramid } from '../kit/roof.js';
import { stall } from '../kit/houses.js';
import { lampPost } from '../kit/parts.js';
import { clock } from '../../play/online/clock.js';
import { STEM, HEAD, ARMS, STAGES, along, STREET } from './line.js';
import { chute, ferry, scooter, speedboat, wake } from './boats.js';
const { atan2, hypot, PI, floor, sin, cos, min, max } = Math;
const DEG = 180 / PI, Y = STREET; // prettier-ignore
const turnOf = (a, b) => atan2(b[0] - a[0], b[1] - a[1]) * DEG;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** the middle of the stem at a given z */
export const stemAt = (z) => STEM[0][0] + ((STEM[0][1] - z) / (STEM[0][1] - STEM[1][1])) * (STEM[1][0] - STEM[0][0]);
const BANDS = [0x2a6aa8, 0x2f8a5a, 0xc8402c, 0xe09a28, 0x2a8a98, 0x7a3a8a];

export function pier(P) {
  // ---- the deck: bays of ten metres on two piles each ----
  const bays = [], railed = []; // prettier-ignore
  const run = ([a, b], w, rows, y = Y) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 10), t = turnOf(a, b); // prettier-ignore
    for (let i = 0; i < n; i++) { const [x, z] = mix(a, b, (i + 0.5) / n); rows.push([x, y, z, t, [w / 7.4, 1, l / n / 10]]); } // prettier-ignore
  };
  run(STEM, 7.4, railed);
  run(HEAD, 10.5, bays);
  ARMS.forEach((a, i) => run(a, i ? 8 : 9, bays));
  for (const [s, z] of STAGES) { const x = stemAt(z) + s * 19; bays.push([x, Y - 0.9, z, turnOf(...STEM), [9 / 7.4, 1, 1.7]]); } // prettier-ignore
  const bay = (g, rail) => {
    g.ink('concrete', 0xb8b0a0, { age: 0.55 }).box(0, -0.45, 0, 7.4, 0.45, 10.02, { under: true });
    g.ink('concrete', 0xa09888, { age: 0.8 }).box(0, -1.05, 0, 7.2, 0.6, 0.8, { under: true, no: 'Y' });
    for (const x of [-2.6, 2.6]) g.box(x, -7, 0, 0.6, 6, 0.6, { no: 'Y' });
    if (g.fine) g.both((g) => g.ink('concrete', 0xc8c0b0, { age: 0.5 }).box(3.58, 0, 0, 0.24, 0.2, 10.02));
    if (!rail) { if (g.fine) for (const z of [-3, 3]) g.ink('metal', 0x2a2c30, { age: 0.6 }).both((g) => g.at(3.3, 0.18, z, 0, 1, (g) => g.round([[0.16, 0], [0.13, 0.28], [0.2, 0.34], [0.2, 0.44], [0, 0.46]], g.close ? 24 : 16))); return; } // prettier-ignore
    g.both((g) => {
      if (!g.fine) return g.ink('paint', 0xe8e6dc).box(3.58, 0.5, 0, 0.1, 0.6, 10, { no: 'zZ' });
      for (let i = 0; i < 4; i++) g.ink('paint', 0xe8e6dc, { age: 0.4 }).box(3.58, 0.2, -3.75 + i * 2.5, 0.14, 0.95, 0.14);
      for (const y of [0.6, 1.1]) g.box(3.58, y, 0, 0.08, 0.08, 10.02, { under: true });
    });
  };
  P.copies('pier', { near: 70, close: 0, far: 3000, solid: true }, (g) => bay(g, false), bays);
  // the rail stops where the ways to the stages leave
  P.copies('pier with a rail', { near: 70, close: 0, far: 3000, solid: true }, (g) => bay(g, true), railed.filter((r) => !STAGES.some(([, z]) => Math.abs(z - r[2]) < 7))); // prettier-ignore
  P.copies('pier without', { near: 70, close: 0, far: 3000, solid: true }, (g) => bay(g, false), railed.filter((r) => STAGES.some(([, z]) => Math.abs(z - r[2]) < 7))); // prettier-ignore

  // ---- ways down to the stages, each with a roof ----
  P.copies('stage', { near: 110, close: 18, far: 1500, solid: true }, (g) => {
    // from the stem at x = 0 out to +x; the stage lies 0.9 lower
    g.ink('concrete', 0xb0a898, { age: 0.6 });
    for (let i = 0; i < 6; i++) g.box(4.0 + i * 1.8, -1.6, 0, 1.82, 1.6 - 0.15 * (i + 1), 3.6, { under: true });
    g.ink('steel', 0xd0d4d4);
    if (g.fine) g.each([[0, 0, 1.75, 0, 1], [0, 0, -1.75, 0, 1]], (g) => g.beam([3.8, 0.95, 0], [14.5, 0.05, 0], 0.06).box(3.9, 0, 0, 0.08, 0.95, 0.08).box(9, -0.5, 0, 0.08, 1.02, 0.08)); // prettier-ignore
    // four posts and a roof of blue sheet
    g.ink('paint', 0xf0eee6, { age: 0.35 });
    for (const x of [16, 22]) for (const z of [-6, 0, 6]) g.box(x, -0.9, z, 0.18, 3.1, 0.18);
    g.ink('iron', 0x2f78a8, { p: 1, age: 0.35 });
    g.quad([15, 2.1, 7.4], [19, 3.1, 7.4], [19, 3.1, -7.4], [15, 2.1, -7.4]).quad([19, 3.1, 7.4], [23, 2.1, 7.4], [23, 2.1, -7.4], [19, 3.1, -7.4]); // prettier-ignore
    g.quad([19, 3.08, 7.4], [15, 2.08, 7.4], [15, 2.08, -7.4], [19, 3.08, -7.4], { ao: 0.5 }).quad([23, 2.08, 7.4], [19, 3.08, 7.4], [19, 3.08, -7.4], [23, 2.08, -7.4], { ao: 0.5 }); // prettier-ignore
    if (g.fine) for (const z of [-4, 0, 4]) g.ink('teak', 0x8a6a48).box(19, -0.5, z, 2.4, 0.07, 0.5, { under: true }).box(18.1, -0.9, z, 0.1, 0.4, 0.4).box(19.9, -0.9, z, 0.1, 0.4, 0.4); // prettier-ignore
    g.ink('lamp', 0xfff0d0).box(19, 2.85, 0, 0.12, 0.06, 6, { under: true });
  }, STAGES.map(([s, z]) => [stemAt(z), Y, z, turnOf(...STEM) + 180 + (s > 0 ? 0 : 180)])); // prettier-ignore

  // ---- the hall on the first arm, where one waits for the ferry ----
  const [a, b] = ARMS[0];
  P.part('waiting hall', { near: 200, close: 24 }, (g) => {
    const [x, z] = mix(a, b, 0.55);
    g.at(x, Y, z, turnOf(a, b), 1, (g) => {
      g.ink('paint', 0xf0ede2, { age: 0.4 });
      for (let i = 0; i <= 6; i++) g.both((g) => g.box(2.9, 0, -16 + (i * 32) / 6, 0.3, 3.5, 0.3));
      g.both((g) => g.box(2.9, 3.4, 0, 0.3, 0.35, 32.4, { under: true }));
      g.ink('iron', 0x2f78a8, { p: 1, age: 0.35 }).sheet((u, v) => { const t = (u - 0.5) * 2; return [-t * 4.3, 3.6 + 1.5 * (1 - t * t), (0.5 - v) * -35]; }, 10, 1, { thick: 0.08 }); // prettier-ignore
      if (g.fine) for (let i = 0; i < 9; i++) g.ink('teak', 0x9a7a54).both((g) => g.box(1.2, 0.42, -14 + i * 3.5, 1.9, 0.07, 0.5, { under: true }).box(0.5, 0, -14 + i * 3.5, 0.12, 0.42, 0.4).box(1.9, 0, -14 + i * 3.5, 0.12, 0.42, 0.4)); // prettier-ignore
      g.ink('lamp', 0xfff0d0).box(0, 4.6, 0, 0.14, 0.06, 28, { under: true });
      g.at(0, 3.0, -16.6, 180, 1, (g) =>
        P.sign(g, ['เกาะล้าน · KO LAN'], 3.6, 0.6, { back: 0x1f5a8a, ink: 0xffffff, night: 0.8 }),
      );
    });
  });

  // ---- the house at its foot: tickets, shade, the way through ----
  P.part('pier house', { near: 220, close: 26 }, (g) => {
    P.paving(g, [[-122, -24], [-60, -24], [-52, 8], [-60, 34], [-122, 34]], { mat: 'slabs', colour: 0xb0a698, ink: { age: 0.4 }, y: Y, lift: 0.05 }); // prettier-ignore
    g.at(-88, Y + 0.05, 5, 7, 1, (g) => {
      const wing = (x, w, l, h) => {
        g.ink('paint', 0xf2efe6, { age: 0.35 });
        const n = Math.max(2, Math.round(w / 5));
        for (let i = 0; i <= n; i++) for (const s of [-1, 1]) g.box(x - w / 2 + 0.3 + (i * (w - 0.6)) / n, 0, (s * l) / 2 - s * 0.3, 0.45, h, 0.45); // prettier-ignore
        for (const s of [-1, 1]) g.box(x, h - 0.1, (s * l) / 2 - s * 0.3, w, 0.45, 0.5, { under: true });
        g.at(x, 0, 0, 0, 1, (g) => pyramid(g, w + 2.4, l + 2.4, h + 0.35, l * 0.32, max(0.4, w - l), 0.4, { style: 'plain', mat: 'tile', field: 0x2f6f9c, border: 'white', age: 0.3 })); // prettier-ignore
      };
      wing(-14, 17, 11, 3.6);
      wing(14, 17, 11, 3.6);
      wing(0, 13, 15, 5.2);
      g.ink('terrazzo', 0xd0c8b8, { age: 0.3 }).flat(
        [
          [-22, -5.4],
          [22, -5.4],
          [22, 5.4],
          [-22, 5.4],
        ],
        0.03,
      );
      // counters for the tickets
      for (const s of [-1, 1]) {
        g.ink('paint', 0xe8e2d2, { age: 0.3 }).box(s * 14.5, 0, -3.6, 14, 2.9, 0.2);
        for (let i = 0; i < 5; i++) {
          const x = s * 14.5 + (i - 2) * 2.7;
          g.ink('paint', [0x2a6aa8, 0xf0b428, 0xc8402c, 0x2f8a5a, 0x2a8a98][i], { age: 0.3 }).box(x, 0, -2.5, 2.4, 1.05, 0.6);
          if (g.fine) g.ink('glass', 0x6a8a90, { p: 0.7 }).box(x, 1.05, -2.3, 2.3, 0.9, 0.04).at(x, 2.25, -3.4, 0, 1, (g) => P.sign(g, [['เกาะล้าน', 'KO LAN'], ['หาดตาแหวน', 'TA WAEN'], ['ดำน้ำ', 'SNORKEL'], ['ตกปลา', 'FISHING'], ['หาดเทียน', 'TIEN BEACH']][i], 2, 0.6, { back: 0xfaf4e4, ink: 0x1f4a7a, night: 0.6 })); // prettier-ignore
        }
      }
      for (const [z, t] of [[7.9, 0], [-7.9, 180]]) g.at(0, 5.0, z, t, 1, (g) => P.sign(g, ['ท่าเรือแหลมบาลีฮาย', 'BALI HAI PIER'], 7.5, 1.5, { back: 0x1f5a8a, ink: 0xffffff, night: 0.9, thick: 0.1 })); // prettier-ignore
      g.ink('lamp', 0xfff0d0).box(0, 4.9, 0, 8, 0.06, 0.2, { under: true }).box(-14, 3.4, 0, 12, 0.06, 0.2, { under: true }).box(14, 3.4, 0, 12, 0.06, 0.2, { under: true }); // prettier-ignore
    });
  });
  groups(P, 'pier stalls', { near: 90, close: 16, within: 12 }, (g) => {
    for (const [i, z, s] of [[0, -31, 1], [1, -39, -1], [2, -47, 1], [3, -55, -1], [4, -66, 1], [5, -76, -1]]) // prettier-ignore
      g.at(stemAt(z) + s * 2.5, Y, z, s * -90 + 4, 1, (g) => stall(g, 1.9, { goods: ['fruit', 'food', 'cloth', 'food', 'fruit', 'flowers'][i], cover: 'parasol', colour: BANDS[i], seed: i })); // prettier-ignore
  });

  // ---- lamps ----
  const L = [];
  for (let z = -34; z > -320; z -= 22) L.push([stemAt(z) + 3.3, Y + 0.2, z], [stemAt(z) - 3.3, Y + 0.2, z - 11]);
  for (const [p, q] of [HEAD, ...ARMS.slice(1)]) for (const t of [0.2, 0.55, 0.92]) { const [x, z] = mix(p, q, t); L.push([x, Y + 0.02, z]); } // prettier-ignore
  P.copies('pier lamp', { near: 60, far: 900 }, (g) => lampPost(g, 4.4, { colour: 0xe4e6e2 }), L.map((p) => [...p, 0, 1])); // prettier-ignore
  for (const [x, y, z] of L) P.lamp(x, y + 4.3, z, 0.55, 0xfff0d8);

  boats(P);
  // people on it, and things to find
  P.walk([[-80, Y, -24], [-70, Y, -170], [-60, Y, -318]], { width: 4.6, perMetre: 0.13 }); // prettier-ignore
  P.walk([[-62, Y, -328], [-120, Y, -371], [-180, Y, -416]], { width: 5, perMetre: 0.09 }); // prettier-ignore
  P.crowd(-90, -14, 9, 6, { y: Y + 0.05 });
  P.crowd(-88, 4, 8, 5, { y: Y + 0.08 });
  for (const [s, z] of STAGES) P.crowd(stemAt(z) + s * 19, z, 3, 2.6, { y: Y - 0.9 });
  const t = turnOf(a, b), k = t / DEG, [mx, mz] = mix(a, b, 0.55); // prettier-ignore
  P.seat([-14, -7, 0, 3.5, 10.5].flatMap((d) => [-1.4, 0.9].map((e) => [mx + sin(k) * (d + 0.05) + cos(k) * e, Y + 0.5, mz + cos(k) * (d + 0.05) - sin(k) * e, t]))); // prettier-ignore
  P.point({ id: 'pier', name: 'Bali Hai Pier', local: 'ท่าเรือแหลมบาลีฮาย', x: stemAt(-60), y: Y, z: -60, r: 7, kind: 'view', about: 'From here ferries and speedboats leave for Ko Lan, the island with the clear water that you see to the west.' }); // prettier-ignore
  P.sound('surf', stemAt(-150), 0, -150, { r: 60 });
  P.sound('surf', -120, 0, -370, { r: 60 });
}

// Moored, at anchor, and under way as the clock of the world says
function boats(P) {
  const r = dice(17), speed = [], big = []; // prettier-ignore
  // two and three deep at the stages
  for (const [s, z] of STAGES)
    for (let i = 0; i < 4; i++) {
      if (r() < 0.15) continue;
      const x = stemAt(z) + s * (25.4 + (i >> 1) * 2.9);
      speed.push([x, 0, z + (i % 2 ? 5.2 : -5.2) + (r() - 0.5) * 1.2, (r() < 0.5 ? 0 : 180) + (r() - 0.5) * 6 + 176, 1, BANDS[floor(r() * 6)]]); // prettier-ignore
    }
  // the ferries along the arms
  ARMS.slice(1).forEach(([a, b], i) => {
    const t = turnOf(a, b), k = t / DEG, l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
    for (const s of [-1, 1]) {
      if (i === 2 && s === 1) continue; // free for the one that comes and goes
      const d = l * 0.62, off = s * 7.6; // prettier-ignore
      big.push([a[0] + sin(k) * d + cos(k) * off, 0, a[1] + cos(k) * d - sin(k) * off, t + (s < 0 ? 0 : 180), 0.94 + 0.12 * r(), BANDS[(i * 2 + (s > 0 ? 1 : 0)) % 6]]); // prettier-ignore
    }
  });
  // at anchor in the bay between the pier and Walking Street
  for (let i = 0; i < 34; i++) {
    const x = 0 + r() * 420, z = -330 + r() * 170; // prettier-ignore
    if (z > -110 - x * 0.42 || speed.some((q) => hypot(q[0] - x, q[2] - z) < 13)) continue;
    speed.push([x, 0, z, 60 + (r() - 0.5) * 26, 0.9 + 0.25 * r(), BANDS[floor(r() * 6)]]);
  }
  // the ferry's round: it lies at its arm, goes out towards the island, and comes back
  const [a, b] = ARMS[3], berth = mix(a, b, 0.6), out = along([[berth[0] - 6, berth[1] + 5], [-232, -300], [-300, -262], [-480, -236], [-1500, -190]]); // prettier-ignore
  const TOUR = 900, WAIT = 210, SPEED = 4.4; // prettier-ignore
  const way = (t) => {
    // -> how far out, and whether it is on its way home
    t = ((t % TOUR) + TOUR) % TOUR;
    const go = (TOUR - WAIT) / 2, d = (q) => min(out.length, SPEED * q * min(1, q / 30)); // prettier-ignore
    if (t < WAIT) return [0, false];
    if (t < WAIT + go) return [d(t - WAIT), false];
    return [d(TOUR - t), true];
  };
  const nBig = big.length;
  big.push([0, 0, 0, 0, 1, BANDS[4]], [0, 0, 0, 0, 1, BANDS[2]]);
  const nFast = speed.length;
  for (let i = 0; i < 4; i++) speed.push([0, 0, 0, 0, 1, BANDS[i + 1]]);
  const start = clock.time();
  // where they are at the moment the place is set up, so that nothing jumps
  const at = (t) => {
    const F = [0, 1].map((i) => {
      const [d, home] = way(t + (i * TOUR) / 2), p = out.at(d), e = min(1, d / 120) * 7 * (home ? 1 : -1); // prettier-ignore
      return [p.x + p.dz * e, 0.05 * sin(t * 0.8 + i), p.z - p.dx * e, atan2(p.dx, p.dz) * DEG + (home && d > 1 ? 180 : 0), 1, BANDS[4 - i * 2]]; // prettier-ignore
    });
    // speedboats: one draws the parachute round, two race to the island and back, one runs along the beach
    const S = [0, 1, 2, 3].map((i) => {
      const w = [0.036, 0.021, 0.017, 0.026][i], [cx, cz, rx, rz] = [[250, -560, 170, 120], [-420, -420, 380, 90], [-560, -300, 420, 130], [560, -620, 260, 120]][i], q = t * w + i * 1.7; // prettier-ignore
      return [
        cx + rx * cos(q),
        0.12 + 0.08 * sin(t * 2.6 + i),
        cz + rz * sin(q),
        atan2(-rx * sin(q), rz * cos(q)) * DEG,
        1,
        BANDS[i + 1],
      ];
    });
    return [F, S];
  };
  const [F, Sp] = at(start);
  F.forEach((q, i) => (big[nBig + i] = q));
  Sp.forEach((q, i) => (speed[nFast + i] = q));
  const A = P.copies('ferry', { near: 130, close: 26, far: 2600, solid: nBig }, ferry, big),
    B = P.copies('speedboat', { near: 60, close: 14, far: 1600, solid: nFast }, speedboat, speed),
    C = P.copies('wake', { near: 60, far: 1600, solid: false }, (g) => wake(g.solid(false), 1.6, 15), Sp.map((q) => [...q.slice(0, 4), 1])); // prettier-ignore
  P.copies('scooter', { near: 50, far: 700 }, scooter, Array.from({ length: 12 }, (_, i) => { const x = 588 + i * 3.4 + (i > 5 ? 46 : 0), z = -330 - i * 1.6 - (i > 5 ? 26 : 0); return [x + r() * 1.4, 0, z, 215 + r() * 14, 1, BANDS[(i * 5) % 6]]; })); // prettier-ignore
  P.tick(() => {
    const t = clock.time(), [F, S] = at(t); // prettier-ignore
    F.forEach((q, i) => A.set(nBig + i, q));
    S.forEach((q, i) => {
      B.set(nFast + i, q);
      const k = q[3] / DEG;
      C.set(i, [q[0] - sin(k) * 4.4, 0, q[2] - cos(k) * 4.4, q[3], 1]);
    });
  });
  // for their engines (js/sound/underway.js): copies have no name of their own
  P.afloat = () => {
    const [F, S] = at(clock.time());
    return [...F.map((q, i) => ({ id: 'ferry ' + i, x: q[0], z: q[2] })), ...S.map((q, i) => ({ id: 'speedboat ' + i, x: q[0], z: q[2] }))];
  };
  P.moves('parachute', { at: [250, 36, -560], far: 1800 }, (g) => chute(g.solid(false)), (o) => {
    const t = clock.time(), w = 0.036, q = t * w - 60 / 150, x = 250 + 170 * cos(q), z = -560 + 120 * sin(q); // prettier-ignore
    const [bx, , bz] = at(t)[1][0];
    o.position.set(x, 34.5 + 1.8 * sin(t * 0.31), z);
    o.rotation.set(0, atan2(bx - x, bz - z), 0.05 * sin(t * 0.5));
  }); // prettier-ignore
}
