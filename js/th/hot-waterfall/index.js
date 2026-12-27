// The hot waterfall of Khlong Thom, Krabi: a warm brook that has built itself a stair of round basins out of its own lime, one brimming over into the next,
// and falls from the last of them into a cool river in the forest. The way above is that of the open map; the basins, the river's course and the deck are
// drawn after their kind to suit the land. In every basin with a ledge the visitor can sit down (js/play/walk.js finds the ledge by its height).
import { bench } from '../kit/parts.js';
import { shed } from '../kit/houses.js';
import { dice } from '../kit/ruins.js';
import { boulder, ease, grid } from '../erawan-falls/rock.js';
import { cascade } from '../erawan-falls/brook.js';
import { emerald } from '../emerald-pool/water.js';
import { fill, seats, tub } from '../emerald-pool/basins.js';
import { LEAF, boards, fern, leaves, wings } from '../emerald-pool/wood.js';
import { every } from '../emerald-pool/ways.js';
import { place } from './place.js';
import { BROOK, DECK, DOWN, LOOP, RIVER, SPRING, TUBS, WIDE, off, on } from './ways.js';
import { bathers } from './life.js';
export { place };
const { sin, cos, PI, hypot, max, abs, round, floor } = Math;
const SOURCE = { x: SPRING[0], z: SPRING[1], y: SPRING[2], r: 2.7, drop: 0.45, spill: 60, deep: 0.8, seed: 4.4, turn: -48, colour: 0xc9ab78 }; // prettier-ignore
const L2 = (L) => L.map(([x, z]) => [x, z]);

export function build(P) {
  // milkier than the Emerald Pool, and warmer in the shallow
  P.skin(emerald({ glow: [0.05, 0.36, 0.27], drink: [0.62, 0.09, 0.2], pale: 0.7, moss: 0.27, young: 0.16, dye: 0.6 }));
  const y = P.ground;
  // ---- the basins, in three parts so that only the near ones are fine ----
  [
    [0, 7],
    [7, 11],
    [11, 19],
  ].forEach(([a, b], i) => {
    P.part('basins ' + (i + 1), { near: 130, close: 16, cast: false }, (g) => {
      for (const t of TUBS.slice(a, b)) tub(g, t);
      for (const t of TUBS.slice(a, b)) fill(g, t);
    });
  });
  P.bump(seats(TUBS));
  // lumps of the same lime between them, that the water has left dry
  P.part('knobs', { near: 70, cast: false }, (g) => {
    if (!g.fine) return;
    const d = dice(12);
    const free = (x, z, r) => TUBS.every((t) => hypot(t.x - x, t.z - z) > t.r + r * 0.55);
    let n = 0;
    for (let i = 0; i < 700 && n < 34; i++) {
      const s = -8.6 + 18 * d(), f = -1 + 19 * d(), q = 0.45 + 0.75 * d(), [x, z] = on(s, f); // prettier-ignore
      if (!free(x, z, q) || off(DOWN, x, z) < 1.3 + q || off(BROOK, x, z) < 1.4 + q) continue;
      // as high as the nearest water, less a hand
      const t = TUBS.reduce((a, b) => (hypot(b.x - x, b.z - z) < hypot(a.x - x, a.z - z) ? b : a));
      boulder(g, x, max(y(x, z), t.y - 0.75 * q) - 0.1, z, q, n++, [0xcfbc92, 0xbfa77a, 0xd6c8a2][n % 3], 10);
    }
  });
  P.part('spring', { near: 110, close: 14, cast: false }, (g) => (tub(g, SOURCE), fill(g, SOURCE)));
  for (const banks of [false, true])
    P.part(banks ? 'banks of the brook' : 'brook', { near: 110, solid: banks, cast: false }, (g) => {
      if (g.fine) return cascade(P, g, L2(BROOK), undefined, undefined, banks);
      if (!banks) P.path(g, L2(BROOK), 1.8, { mat: 'water', colour: 0x5fb8a4, lift: 0.16, step: 2, smooth: 4 });
    });
  // ---- the river ----
  const R = every(RIVER, 3), N = R.map((p, i) => { const a = R[max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); // prettier-ignore
  P.part('river', { near: 260, close: 0, solid: false, cast: false }, (g) => {
    const S = g.level ? [-1.35, -1.05, -0.9, -0.7, -0.35, 0, 0.35, 0.7, 0.9, 1.05, 1.35] : [-1.3, -0.9, 0, 0.9, 1.3], k = g.level ? 1 : 3, n = floor((R.length - 1) / k); // prettier-ignore
    g.ink('water', 0x3f9a86, { q: 1 });
    grid(g, n, S.length - 1, (i, j) => {
      const p = R[i * k], q = N[i * k], s = S[j] * WIDE; // prettier-ignore
      // struck where the last basins fall into it
      const hit = ease(4.2, 1, hypot(p[0] + q[0] * s - on(0, 18.6)[0], (p[1] + q[1] * s - on(0, 18.6)[1]) * 1) - 5);
      return [[p[0] + q[0] * s, 0, p[1] + q[1] * s], [0, 1, 0], -s, i * k * 3, 0, [0.05 + 1.35 * ease(1.05, 0.5, abs(S[j])), 1.6 * hit, 0.5, 0.06 + 0.5 * hit]]; // prettier-ignore
    });
  });
  const near = R.filter((p) => p[0] > -30 && p[0] < 96), edge = (s) => near.map((p) => { const q = N[R.indexOf(p)]; return [round(p[0] + q[0] * s), round(p[1] + q[1] * s)]; }); // prettier-ignore
  const plan = [...edge(-WIDE), ...edge(WIDE).reverse()];
  P.still(-30, 18, 96, 56, 0, plan);
  // ---- ways, deck, bridge ----
  P.part('ways', { near: 170, solid: false, cast: false }, (g) => {
    P.path(g, L2(LOOP), 2, { mat: 'gravel', colour: 0x8a7050, ink: { age: 0.35 }, lift: 0.05, step: 1.5, smooth: 4 });
  });
  P.part('steps', { near: 90, close: 18 }, (g) => {
    const Q = every(DOWN, g.level ? 0.6 : 1.2), d = dice(3); // prettier-ignore
    for (let i = 1; i < Q.length - 1; i++) {
      const p = Q[i], q = Q[i + 1], a = (Math.atan2(q[0] - p[0], q[1] - p[1]) * 180) / PI, w = 0.72 + 0.16 * d(), l = 0.44 + 0.07 * d(), n = 9, off = 0.14 * (d() - 0.5), T = Array.from({ length: n }, (_, k) => { const b = ((k + 0.3 * (d() - 0.5)) / n) * 2 * PI, e = 0.9 + 0.16 * d(), c = cos(b), s = sin(b); return [Math.sign(s) * abs(s) ** 0.55 * w * e + off, Math.sign(c) * abs(c) ** 0.6 * l * e]; }); // prettier-ignore
      g.ink('sandstone', [0xa8926c, 0x988a70, 0xb09c78][i % 3], { age: 0.7 });
      // a slab of nine corners: its top, and its rim down into the earth
      g.at(p[0], p[2] + 0.06, p[1], a + 12 * (d() - 0.5), 1, (g) => {
        for (let k = 0; k < n; k++) {
          const A = T[k], B = T[(k + 1) % n]; // prettier-ignore
          g.tri([off, 0.015, 0], [A[0], 0, A[1]], [B[0], 0, B[1]]);
          g.quad([A[0] * 1.03, -0.42, A[1] * 1.03], [B[0] * 1.03, -0.42, B[1] * 1.03], [B[0], 0, B[1]], [A[0], 0, A[1]]);
        }
      });
    }
  });
  const D = every(DECK, 0.4).map(([x, z, h]) => [x, z, h]);
  P.part('deck', { near: 120, close: 20 }, (g) => {
    boards(g, D, 2.6, y, [[0.72, 1, -1]]); // prettier-ignore
    // and a small platform, a step higher, that reaches to the lip of the nearest basin
    boards(g, every([[39.9, 22.62, 1.16], [41, 22.84, 1.16], [42, 23.1, 1.16]], 0.4), 1.25, y); // prettier-ignore
    // steps from it down into the river
    const [x, z] = [30.6, 24.6]; // prettier-ignore
    g.ink('teak', 0x846c52, { age: 0.6, q: 1 });
    for (let i = 0; i < 5; i++) g.at(x + 0.12 * i, 0.68 - 0.27 * i, z + 0.3 * i + 0.15, 22, 1, (g) => g.box(0, -0.06, 0, 1.5, 0.07, 0.36)); // prettier-ignore
  });
  P.part('bridge', { near: 80, close: 14 }, (g) => {
    // where the loop crosses the warm brook
    boards(g, every([[72.4, -3.6, 5.16], [68.4, -4.2, 5.28], [64, -6.6, 5.2]], 0.4), 1.7, y, [[0, 1, 1], [0, 1, -1]]); // prettier-ignore
  });
  // ---- what stands about ----
  const CABIN = [[44.6, -7.2, 132], [41.5, -4.4, 132]]; // prettier-ignore
  P.part('cabins', { near: 100, close: 18 }, (g) => {
    for (const [x, z, a] of CABIN)
      g.at(x, y(x, z), z, a, 1, (g) => {
        g.ink('concrete', 0xa8a294, { age: 0.5 }).box(0, -0.8, 0, 2.2, 0.98, 2.2);
        g.ink('teak', 0x8a6a48, { age: 0.5, q: 1 }).box(0, 0.18, -0.85, 1.8, 2, 0.06).both((g) => g.box(0.87, 0.18, 0, 0.06, 2, 1.76)).box(-0.55, 0.18, 0.85, 0.7, 2, 0.06).box(0.62, 0.18, 0.85, 0.56, 2, 0.06); // prettier-ignore
        g.ink('cloth', 0x9a4a3a, { q: 0.4 }).box(0.06, 0.5, 0.87, 0.56, 1.5, 0.02);
        g.at(0, 0.18, 0, 0, 1, (g) => shed(g, 2.3, 2.3, { h: 2.1, colour: 0x5c6a44, posts: 2 }));
      });
    const T = [0xd8d2c4, 0x5f97a8, 0xd9a441, 0xb85a4a];
    // a rail for the towels at the deck
    g.at(30.6, y(30.6, 19.4), 19.4, 24, 1, (g) => {
      g.ink('bark', 0x77634c, { age: 0.5 }).both((g) => g.beam([1.5, -0.3, 0], [1.5, 1.15, 0], 0.08, 0.08)).beam([-1.65, 1.1, 0], [1.65, 1.1, 0], 0.06, 0.06); // prettier-ignore
      T.forEach((c, i) => g.ink('cloth', c, { q: 0.4 }).box(-1.1 + i * 0.72, 0.38 + 0.1 * (i % 2), 0, 0.5, 0.75 - 0.1 * (i % 2), 0.1)); // prettier-ignore
    });
    const board = (x, z, turn, lines, w, h) => g.at(x, y(x, z), z, turn, 1, (g) => {
      g.ink('bark', 0x6a5440, { age: 0.6 }).both((g) => g.box(w / 2 - 0.12, -0.5, 0, 0.12, 1.75 + h, 0.12));
      g.ink('teak', 0x5f4128, { age: 0.5, q: 1 }).box(0, 1.1, 0, w, h, 0.06);
      P.sign(g.move(0, 1.14, 0.036), lines, w - 0.14, h - 0.08, { back: 0x5a4030, ink: 0xf4ecc8 });
    }); // prettier-ignore
    board(63.4, -13.4, -110, ['น้ำตกร้อน', 'HOT WATERFALL'], 2.1, 0.75);
    board(39.4, 16.2, -112, ['น้ำอุ่น 40°  ไม่ควรแช่เกิน 20 นาที', 'WARM 40°  NOT LONGER THAN 20 MINUTES'], 2.1, 0.55);
    for (const [x, z, a] of [[41.6, 4.4, 60], [57, -14, 100]]) g.at(x, y(x, z), z, a, 1, (g) => bench(g, 1.7, 'teak', 0x7a5a3a)); // prettier-ignore
  });
  const LAMPS = [[47.4, -1.2], [41.3, 6.9], [37.4, 14.1], [34.8, 19.2], [28, 22.4]].map(([x, z]) => [x, y(x, z), z]); // prettier-ignore
  P.copies('lamps by the way', { near: 40, close: 0, far: 140 }, (g) => {
    g.solid(false).ink('bark', 0x6a5440, { age: 0.5 }).box(0, -0.4, 0, 0.13, 1.4, 0.13).ink('lamp', 0xffdfa0).box(0, 1, 0, 0.1, 0.16, 0.1).ink('teak', 0x5f4128).box(0, 1.16, 0, 0.24, 0.05, 0.24, { under: true }); // prettier-ignore
  }, LAMPS.map((p) => [...p, 0])); // prettier-ignore
  for (const [x, h, z] of LAMPS) P.lamp(x, h + 1.08, z, 0.34, 0xffc880);
  // two lanterns on posts over the basins, for those who bathe after dark
  const TALL = [on(-9.6, 10.2), on(9.6, 9.6)].map(([x, z]) => [x, y(x, z), z]);
  P.copies('lanterns at the basins', { near: 50, close: 0, far: 170 }, (g) => {
    g.solid(true).ink('bark', 0x6a5440, { age: 0.5 }).box(0, -0.5, 0, 0.15, 3.1, 0.15).solid(false).beam([0, 2.35, 0], [0, 2.35, 0.62], 0.08, 0.08); // prettier-ignore
    g.ink('lamp', 0xffdfa0).box(0, 1.98, 0.56, 0.17, 0.24, 0.17).ink('teak', 0x5f4128).box(0, 2.22, 0.56, 0.3, 0.05, 0.3, { under: true }).box(0, 1.94, 0.56, 0.22, 0.04, 0.22, { under: true }); // prettier-ignore
  }, TALL.map(([x, h, z]) => [x, h, z, (Math.atan2(on(0, 10)[0] - x, on(0, 10)[1] - z) * 180) / PI])); // prettier-ignore
  for (const [x, h, z] of TALL) { const [u, v] = on(0, 10), l = hypot(u - x, v - z); P.lamp(x + ((u - x) / l) * 0.56, h + 2.05, z + ((v - z) / l) * 0.56, 0.62, 0xffbe70, { r: 7.5 }); } // prettier-ignore
  wood(P, y);
  // ---- warmth, sounds, people ----
  const steam = (x, h, z, r, s, n) => Array.from({ length: n }, (_, k) => { const a = k * 2.4 + x, q = r * 0.85 * Math.sqrt((k + 0.5) / n); return [x + q * cos(a), h, z + q * sin(a), s, k % 2]; }); // prettier-ignore
  P.smoke([
    ...steam(SOURCE.x, SOURCE.y, SOURCE.z, SOURCE.r, 0.8, 10),
    ...TUBS.flatMap((t) => steam(t.x, t.y, t.z, t.r, 0.5, t.r > 1.6 ? 6 : 3)),
  ]);
  bathers(P, y);
  P.walk(every(LOOP, 5).map(([x, z]) => [x, z]), { width: 0.9, perMetre: 0.04 }); // prettier-ignore
  P.sound('water', ...((p) => [p[0], 0.6, p[1]])(on(0, 17)), { r: 45 });
  P.sound('water film', ...((p) => [p[0], 1.2, p[1]])(on(0, 16)), { r: 45, gain: 0.9 });
  P.sound('water', ...((p) => [p[0], 3, p[1]])(on(0, 6)), { r: 30 });
  for (const [x, z] of [[30, 0], [80, -30], [0, 50]]) P.sound('birds', x, 14, z, { r: 90 }); // prettier-ignore
  P.point({ id: 'basins', name: 'The hot basins', local: 'น้ำตกร้อน', x: 37.4, z: 22.6, y: 0.8, r: 5, kind: 'view', about: { en: 'The brook comes out of the ground too hot to touch for long. By the time it reaches the basins it is as warm as a bath. Climb in, turn to the edge and sit down: the ledge under the water is made for it.', th: 'น้ำผุดขึ้นจากดินร้อนจนแตะได้ไม่นาน กว่าจะไหลมาถึงแอ่งก็อุ่นเท่าน้ำอาบ ลงไปแช่แล้วนั่งพักบนขอบหินใต้น้ำได้เลย' } }); // prettier-ignore
  P.point({ id: 'spring', name: 'The hot spring', local: 'บ่อน้ำพุร้อน', x: 79.4, z: -26, r: 5, kind: 'view', about: { en: 'Rain that fell on the hills long ago has gone deep into the rock, was heated there, and rises here with lime dissolved in it. Where it cools it lets go of the lime, a hair’s breadth a year.', th: 'ฝนที่ตกบนเขานานมาแล้วซึมลึกลงไปในหิน ร้อนขึ้น แล้วผุดกลับมาที่นี่พร้อมหินปูนที่ละลายอยู่ เมื่อน้ำเย็นลง หินปูนก็เกาะเป็นชั้นบาง ๆ ปีละนิด' } }); // prettier-ignore
}
/** the forest: giants at the edge of the light, crowns over everything else, ferns and fallen leaves beneath */
function wood(P, y) {
  const r = dice(77), G = [[26.5, 15.4, 33, 0.85], [66.8, 12, 35, 0.9], [45, 48, 34, 0.85], [18, 44, 33, 0.8], [70, 34, 32, 0.75], [36, 4, 34, 0.8], [74, -30, 34, 0.8], [50, -20, 33, 0.75], [6, 14, 32, 0.8]]; // prettier-ignore
  G.forEach(([x, z, h], i) => P.tree('yang', x, z, h, { turn: i * 71, wide: 7, lamp: 0 }));
  P.copies('wings of wood', { near: 60, close: 14, far: 150, solid: true }, (g) => wings(g, 1.05, 4.6, 4, 6), G.map(([x, z, , s], i) => [x, y(x, z), z, i * 53, s * 1.15])); // prettier-ignore
  // no tree stands on a wall of earth: the land there is only as true as its measure
  const flat = (x, z) => { const h = [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].map(([a, b]) => y(x + a, z + b)); return Math.max(...h) - Math.min(...h) < 2.4; }; // prettier-ignore
  // the fall and the view on it from the deck lie open
  const lit = (x, z, d) => hypot((x - 46) / 17, (z - 24) / 15) < 1 + d * 0.03;
  const free = (x, z, d) => off(RIVER, x, z) > WIDE + 0.4 + d * 0.8 && [LOOP, DOWN, DECK, BROOK].every((L) => off(L, x, z) > 1.2 + d) && TUBS.every((t) => hypot(t.x - x, t.z - z) > t.r + 0.6 + d) && hypot(x - SPRING[0], z - SPRING[1]) > 4 + d && hypot(x - 43, z + 6) > 3 + d && G.every(([a, b]) => hypot(a - x, b - z) > 1.6 + 1.6 * d) && flat(x, z); // prettier-ignore
  for (let z = -112; z < 126; z += 10.4)
    for (let x = -190; x < 226; x += 10.4) {
      const u = x + 8 * (r() - 0.5), v = z + 8 * (r() - 0.5), k = r(), h = r(); // prettier-ignore
      // where people live beyond the river the wood stays on its bank
      if (hypot((u - 20) / 212, (v - 4) / 118) > 1 || (u > 58 && v > 54) || !free(u, v, 1.8) || lit(u, v, 1.8)) continue;
      P.tree(k < 0.1 ? 'yang' : k < 0.55 ? 'jungle1' : k < 0.9 ? 'jungle2' : 'fig', u, v, k < 0.1 ? 29 + 6 * h : 15 + 9 * h, { wide: 6, lamp: 0 }); // prettier-ignore
      const a = u + 4 + 2 * h, b = v + 3 * k; // prettier-ignore
      if (h < 0.3 && free(a, b, 1) && !lit(a, b, 1)) P.tree(k < 0.4 ? 'young' : k < 0.7 ? 'oilpalm' : 'shrub', a, b, k < 0.4 ? 5 + 4 * h : k < 0.7 ? 4 + 3 * h : 2 + 2 * h, { lamp: 0 }); // prettier-ignore
    }
  // big leaves on the banks round the clearing
  for (let i = 0; i < 105; i++) {
    const x = 6 + 82 * r(), z = -18 + 76 * r(), k = r(), h = r(); // prettier-ignore
    if (!free(x, z, 0.9) || hypot(x - 33, z - 20) < 5 || (lit(x, z, 0) && k > 0.55 && h < 0.6)) continue;
    P.tree(k < 0.25 ? 'pandan' : k < 0.45 ? 'banana' : k < 0.6 ? 'bamboo' : 'shrub', x, z, k < 0.25 ? 1.6 + 1.4 * h : k < 0.45 ? 2.6 + 1.6 * h : k < 0.6 ? 6 + 3 * h : 1.2 + 1.1 * h, { lamp: 0 }); // prettier-ignore
  }
  const F = [], L = []; // prettier-ignore
  for (let i = 0; i < 1500; i++) {
    const x = -4 + 100 * r(), z = -40 + 100 * r(), k = r(), h = r(); // prettier-ignore
    if (free(x, z, 0.1)) F.push([x, y(x, z) - 0.03, z, k * 700, 0.7 + 0.75 * h * h, [0x3f6f28, 0x4c7a30, 0x36602a, 0x587f33][floor(h * 4)]]); // prettier-ignore
  }
  P.copies('fern', { near: 17, close: 6, far: 75, cast: false }, fern, F);
  for (let i = 0; i < 1300; i++) {
    const x = 14 + 80 * r(), z = -40 + 74 * r(), k = r(), h = r(); // prettier-ignore
    if (free(x, z, -0.5)) L.push([x, y(x, z) + 0.035, z, k * 900, 0.8 + 0.6 * h, LEAF[floor(h * 4.99)]]);
  }
  P.copies('fallen leaves', { near: 15, close: 0, far: 38, cast: false }, leaves, L);
  // stones in and at the river
  P.part('stones of the river', { near: 80, cast: false }, (g) => {
    if (!g.fine) return;
    const d = dice(9);
    for (let i = 0; i < 40; i++) {
      const p = RIVER[4 + floor(d() * 6)], q = RIVER[RIVER.indexOf(p) + 1], t = d(), side = d() < 0.5 ? -1 : 1, l = hypot(q[0] - p[0], q[1] - p[1]), s = side * (WIDE - 0.6 + 1.6 * d()), k = 0.3 + 0.8 * d() ** 2; // prettier-ignore
      const x = p[0] + (q[0] - p[0]) * t - ((q[1] - p[1]) / l) * s, z = p[1] + (q[1] - p[1]) * t + ((q[0] - p[0]) / l) * s; // prettier-ignore
      if (TUBS.some((b) => hypot(b.x - x, b.z - z) < b.r + 1.2) || off(DECK, x, z) < 2.6) continue;
      boulder(g, x, max(y(x, z), -0.25) + 0.05, z, k, i, i % 3 ? 0x8d8676 : 0xb9a582, 10);
    }
  });
}
