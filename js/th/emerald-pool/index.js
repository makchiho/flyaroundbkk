// The Emerald Pool of Khlong Thom, Krabi: warm clear water over pale lime in the lowland forest, and the boardwalk that leads to it. Outlines of the water,
// the ways and the houses are those of the open map; the sill, its basins and the trees beside them are drawn here to suit the land.
import { COPY } from '../kit/mats.js';
import { bench } from '../kit/parts.js';
import { shed } from '../kit/houses.js';
import { dice } from '../kit/ruins.js';
import { boulder } from '../erawan-falls/rock.js';
import { cascade } from '../erawan-falls/brook.js';
import { place } from './place.js';
import { EARTH, GLASS, POOL, SILL, STREAM, WAY, every } from './ways.js';
import { emerald } from './water.js';
import { fill, sheetOfWater, shelf, tub } from './basins.js';
import { boards, wings } from './wood.js';
import { bathers } from './life.js';
export { place };
const { sin, cos, PI, hypot, max, min, abs, round } = Math;
const ease = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // prettier-ignore
const turned = (a) => { const d = (a - SILL) / (2 * PI); return abs(d - round(d)) * 2 * PI; }; // prettier-ignore
const brim = (a) => ease(0.36, 0.2, turned(a));
const H = 0.46; // the deck over the ground
export const DECK = every(WAY, 0.5).map(([x, z, y]) => [x, z, max(y + H, 0.42)]);
const D = 180 / PI;
/** the basins of the sill: across and along it in metres from the lip */
const u = [sin(SILL), cos(SILL)], lip = POOL.at(SILL), on = (s, f) => [lip[0] + u[0] * f + u[1] * s, lip[1] + u[1] * f - u[0] * s]; // prettier-ignore
export const TUBS = [
  [-3.1, 2.2, -0.16, 2.3, 0.3], [0.2, 2.6, -0.2, 2.2, 0.32], [3.3, 2.1, -0.17, 2.1, 0.3],
  [-1.9, 5.4, -0.46, 2.2, 0.34], [1.7, 5.6, -0.5, 2.3, 0.32], [4.6, 4.9, -0.47, 1.6, 0.34], [-4.6, 5.1, -0.45, 1.5, 0.36],
  [-0.1, 8.5, -0.8, 2.4, 0.36], [3.3, 8.2, -0.81, 1.8, 0.36], [-3.2, 8, -0.79, 1.7, 0.36],
  [1.4, 11.4, -1.14, 2.1, 0.3], [-1.6, 11.3, -1.15, 1.8, 0.3],
].map(([s, f, y, r, drop], i) => { const [x, z] = on(s, f); return { x, z, y, r, drop, deep: 0.34, seed: i + 2, turn: SILL * D + s * 4, spill: 120, fed: i > 2 ? 0.75 : 0.35 }; }); // prettier-ignore

export function build(P) {
  P.skin(emerald());
  const y = P.ground;
  // ---- the water ----
  P.part('pool', { near: 200, close: 34, cast: false }, (g) =>
    sheetOfWater(g, POOL, 0, 2.3, brim, (a) => (sin(a) < -0.2 ? 0.75 : 1)),
  );
  P.part('shore', { near: 170, close: 30, cast: false }, (g) => shelf(g, POOL, 0, y, brim, 1));
  const box = (L) => [Math.min(...L.map((p) => p[0])), Math.min(...L.map((p) => p[1])), Math.max(...L.map((p) => p[0])), Math.max(...L.map((p) => p[1]))]; // prettier-ignore
  const R = POOL.ring(24).map((p) => p.map(round)), K = GLASS.ring(24).map((p) => p.map(round)); // prettier-ignore
  P.still(...box(R), 0, R);
  P.still(...box(K), GLASS.y, K);
  P.part('sill', { near: 130, close: 24, cast: false }, (g) => {
    for (const b of TUBS) tub(g, b);
    for (const b of TUBS) fill(g, b);
  });
  P.part('stream', { near: 130, solid: false, cast: false }, (g) => {
    const line = STREAM.map(([x, z]) => [x, z]);
    if (g.fine) return cascade(P, g, line, undefined, undefined);
    P.path(g, line, 2.2, { mat: 'water', colour: 0x5fb8a4, lift: 0.16, step: 2, smooth: 4 });
  });
  P.part('banks of the stream', { near: 130, cast: false }, (g) => {
    if (g.fine) return cascade(P, g, STREAM.map(([x, z]) => [x, z]), undefined, undefined, true); // prettier-ignore
  });
  P.part('crystal pool', { near: 170, close: 30, cast: false }, (g) => {
    shelf(g, GLASS, GLASS.y, y, () => 0, 0.55);
    sheetOfWater(g, GLASS, GLASS.y, 2.1);
  });
  // ---- the ways ----
  const long = DECK.length - 1, share = (x, z) => { let b = 0, m = 1e9; DECK.forEach((p, i) => { const d = hypot(p[0] - x, p[1] - z); if (d < m) [m, b] = [d, i]; }); return b / long; }; // prettier-ignore
  const T = share(-24, 3); // prettier-ignore
  P.part('boardwalk', { near: 120, close: 26 }, (g) => {
    const half = Math.floor(long * 0.55);
    boards(g, DECK.slice(0, half + 1), 2.1, y, [[0, 1, 1], [0, 1, -1]]); // prettier-ignore
  });
  P.part('boardwalk by the pool', { near: 120, close: 26 }, (g) => {
    const from = Math.floor(long * 0.55), k = (t) => (t * long - from) / (long - from); // prettier-ignore
    boards(g, DECK.slice(from), 2.1, y, [[0, k(T), 1], [0, k(T), -1], [k(T), 1, 1]]); // prettier-ignore
  });
  P.part('trodden ways', { near: 200, solid: false, cast: false }, (g) => {
    for (const L of EARTH) P.path(g, L.map(([x, z]) => [x, z]), 1.7, { mat: 'gravel', colour: 0x7d6448, ink: { age: 0.35 }, lift: 0.05, step: 1.5, smooth: 4 }); // prettier-ignore
  });
  // ---- the great trees, whose feet stand on the way ----
  const GIANTS = [[-26, -4.6, 41, 0.85], [-33.5, 9.6, 38, 0.8], [-44, -3.6, 36, 0.7], [-15.5, 33, 37, 0.8], [23.5, 14, 42, 0.9], [9, -12, 39, 0.8], [18, 30, 40, 0.85], [-3, 38, 38, 0.8], [-14, -10, 34, 0.6], [30, -4, 37, 0.75], [-52, 9, 38, 0.8], [-66, -18, 40, 0.8]]; // prettier-ignore
  GIANTS.forEach(([x, z, h], i) => P.tree('yang', x, z, h - 6, { turn: i * 71, wide: 7 }));
  P.copies('wings of wood', { near: 60, close: 14, far: 150, solid: true }, (g) => wings(g, 1.05, 4.6, 4, 6), GIANTS.map(([x, z, , s], i) => [x, y(x, z), z, i * 53, s * 1.15])); // prettier-ignore
  wood(P, y);
  // ---- signs, benches, the visitors' centre ----
  P.part('boards and benches', { near: 90, close: 18 }, (g) => {
    const board = (x, z, turn, lines, w, h, o) => g.at(x, y(x, z), z, turn, 1, (g) => {
      g.ink('bark', 0x6a5440, { age: 0.6 }).both((g) => g.box(w / 2 - 0.12, -0.5, 0, 0.12, 1.75 + h, 0.12));
      g.ink('teak', 0x5f4128, { age: 0.5, q: 1 }).box(0, 1.1, 0, w, h, 0.06);
      P.sign(g.move(0, 1.14, 0.036), lines, w - 0.14, h - 0.08, { back: 0x3f4f34, ink: 0xf4ecc8, ...o });
    }); // prettier-ignore
    board(-23.6, 0.1, -100, ['สระมรกต', 'EMERALD POOL'], 2.2, 0.75);
    board(-20.6, 11.4, 97, ['ลึก 2 เมตร  หินลื่น', '2 m DEEP  SLIPPERY ROCK'], 1.7, 0.55, { back: 0xe8dcb0, ink: 0x3a2f1c });
    board(-53.8, 1.6, -115, ['สระแก้ว 60 ม.', 'CRYSTAL POOL 60 m'], 1.8, 0.55);
    board(-53.5, -6.6, -65, ['สระน้ำผุด 600 ม.', 'BLUE SPRING 600 m'], 1.8, 0.55);
    for (const [x, z, a] of [[-21.9, 14.5, 97], [-20.2, 18, 110], [-60.5, -9.2, 40]]) g.at(x, y(x, z), z, a, 1, (g) => bench(g, 1.7, 'teak', 0x7a5a3a)); // prettier-ignore
  });
  P.roof(-112, -27, 45, 13, 9, y(-112, -27) + 3.2);
  P.part('visitors centre', { near: 130, close: 20 }, (g) => {
    const [x, z] = [-109, -26], h = y(x, z); // prettier-ignore
    g.at(x, h, z, 45, 1, (g) => {
      g.ink('concrete', 0xa8a294, { age: 0.5 }).box(0, -0.8, 0, 9.4, 1.1, 20);
      g.at(0, 0.3, 0, 0, 1, (g) => shed(g, 7.6, 17.6, { h: 3, colour: 0x4c5a3c, posts: 2.9 }));
      g.ink('teak', 0x7a5a3a, { age: 0.5 }).box(-2.9, 0.3, -3, 0.12, 2.5, 11).box(-1.2, 0.3, 4.4, 0.6, 1.05, 4);
      P.sign(g.move(-2.82, 1.7, -3).turn(90), ['ป่าที่ราบต่ำ เขาประ-บางคราม', 'LOWLAND RAINFOREST'], 5, 1, {
        back: 0x3f4f34,
        ink: 0xf4ecc8,
      });
    });
  });
  // low lamps along the deck, for those who stay until dusk
  const LAMPS = [0.12, 0.27, 0.42, 0.56, 0.68, 0.79, 0.9, 0.985].map((f, i) => { const k = round(f * long), p = DECK[k], q = DECK[max(0, k - 1)], l = hypot(p[0] - q[0], p[1] - q[1]) || 1, s = k / long > T ? 1.25 : i & 1 ? 1.3 : -1.3; return [p[0] - ((p[1] - q[1]) / l) * s, p[2] - 0.1, p[1] + ((p[0] - q[0]) / l) * s]; }); // prettier-ignore
  P.copies('lamps by the deck', { near: 40, close: 0, far: 140 }, (g) => {
    g.solid(false).ink('bark', 0x6a5440, { age: 0.5 }).box(0, -0.6, 0, 0.13, 1.4, 0.13).ink('lamp', 0xffdfa0).box(0, 0.8, 0, 0.1, 0.16, 0.1).ink('teak', 0x5f4128).box(0, 0.96, 0, 0.24, 0.05, 0.24, { under: true }); // prettier-ignore
  }, LAMPS.map((p) => [...p, 0])); // prettier-ignore
  for (const [x, h, z] of LAMPS) P.lamp(x, h + 0.9, z, 0.34, 0xffc880);
  // ---- people, sounds, warmth ----
  bathers(P, y, share);
  P.walk(DECK.filter((_, i) => i % 8 === 0).map(([x, z, h]) => [x, h, z]), { width: 1, perMetre: 0.05 }); // prettier-ignore
  P.walk(EARTH[0].map(([x, z]) => [x, z]), { width: 0.8, perMetre: 0.04 }); // prettier-ignore
  P.crowd(-108, -27, 5, 3, { y: y(-109, -26) + 0.3 });
  P.sound('water', ...((p) => [p[0], -0.4, p[1]])(on(0, 7)), { r: 40 });
  for (const [x, z] of [[0, 8], [-60, 10], [-110, -30]]) P.sound('birds', x, 14, z, { r: 90 }); // prettier-ignore
  P.point({ id: 'pool', name: 'The Emerald Pool', local: 'สระมรกต', x: -17, z: 8, y: 0.5, r: 6, kind: 'view', about: { en: 'The water comes up warm from the limestone below. The lime in it lets only green and blue light through, and settles as a white floor. In the morning, before the buses, the pool lies as still as glass.', th: 'น้ำอุ่นผุดขึ้นจากชั้นหินปูนเบื้องล่าง หินปูนที่ละลายอยู่ทำให้น้ำเป็นสีเขียวมรกตและตกตะกอนเป็นพื้นสีขาว ยามเช้าก่อนรถทัวร์มาถึง น้ำนิ่งราวกับกระจก' } }); // prettier-ignore
  P.point({ id: 'crystal', name: 'The crystal pool', local: 'สระแก้ว', x: -117, z: 16, r: 6, kind: 'view', about: { en: 'What the Emerald Pool gives away collects here, cooler and clearer. Nobody swims: the wood drinks from it.', th: 'น้ำที่ล้นจากสระมรกตไหลมารวมกันที่นี่ เย็นและใสกว่า ห้ามลงเล่นน้ำ' } }); // prettier-ignore
  P.point({ id: 'forest', name: 'The last lowland forest', local: 'ป่าที่ราบต่ำ', x: -45, z: 2.5, y: 0.8, r: 6, kind: 'view', about: { en: 'Nearly all forest on level ground has become rubber and oil palm. A piece was left here, and in it lives one of the rarest birds of the country, Gurney’s pitta: blue, black and yellow, and hardly ever seen.', th: 'ป่าบนที่ราบเกือบทั้งหมดกลายเป็นสวนยางและสวนปาล์ม เหลืออยู่ผืนหนึ่งที่นี่ เป็นบ้านของนกแต้วแล้วท้องดำ นกหายากที่สุดชนิดหนึ่งของไทย' } }); // prettier-ignore
}
/** a fern: fronds that arch over, with leaflets to both sides that grow shorter towards the tip */
function fern(g) {
  const n = g.close ? 11 : g.fine ? 8 : 4, m = g.close ? 11 : g.fine ? 6 : 0; // prettier-ignore
  g.solid(false).ink('plain', COPY, { glow: 0.3 });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, k = 0.75 + 0.35 * ((i * 0.618) % 1), c = [sin(a), cos(a)], o = [cos(a), -sin(a)], low = 0.6 + 0.5 * ((i * 0.37) % 1); // prettier-ignore
    const at = (t, s = 0, dy = 0) => { const r = (0.05 + 0.62 * t) * k, h = (0.5 * sin(t * 2.25) * low + 0.06 * (1 - t)) * k + dy; return [c[0] * r + o[0] * s, h, c[1] * r + o[1] * s]; }; // prettier-ignore
    if (!m) { g.quad(at(0.1, -0.02), at(0.5, -0.09), at(0.55, 0.09), at(0.1, 0.02), { E: false }).tri(at(0.5, -0.09), at(1), at(0.55, 0.09)); continue; } // prettier-ignore
    for (let j = 0; j < m; j++) {
      const t = 0.12 + (0.86 * j) / m, w = 0.17 * k * sin(min(1, (1 - t) * 1.35 + 0.12) * 1.9), d = 0.5 / m; // prettier-ignore
      for (const s of [-1, 1]) { const A = at(t), B = at(t + d * 0.9, s * w, -0.022), C = at(t + d); s < 0 ? g.tri(A, B, C) : g.tri(A, C, B); } // prettier-ignore
    }
  }
}
/** what grows between the great trees, close to the way and the water */
function wood(P, y) {
  const r = dice(41), ways = [WAY, ...EARTH].map((L) => every(L, 2)); // prettier-ignore
  // the first view goes free over the boardwalk to the water
  const open = (x, z) => x > -34 && x < -8 && z > -7 && z < 16;
  const free = (x, z, d) => !(d > 0.9 && open(x, z)) && POOL.off(x, z) > d + 1.6 && GLASS.off(x, z) > d && ways.every((L) => L.every((p) => hypot(p[0] - x, p[1] - z) > d + 0.6)) && !STREAM.some((p) => hypot(p[0] - x, p[1] - z) < 5.5) && !TUBS.some((b) => hypot(b.x - x, b.z - z) < b.r + 1 + d); // prettier-ignore
  const put = (n, x0, z0, x1, z1, gap, f) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r(), k = r(), h = r(); if (free(x, z, gap)) f(x, z, k, h); } }; // prettier-ignore
  put(90, -72, -34, 44, 52, 2.4, (x, z, k, h) =>
    P.tree(k < 0.4 ? 'jungle1' : k < 0.8 ? 'jungle2' : 'fig', x, z, 15 + 11 * h, { wide: 6 }),
  );
  put(120, -70, -26, 40, 46, 1, (x, z, k, h) => (k < 0.34 ? P.tree('oilpalm', x, z, 3 + 2 * h, { y: y(x, z) - 1.4, lamp: 0 }) : k < 0.6 ? P.tree('young', x, z, 4 + 4 * h, { lamp: 0 }) : k < 0.75 ? P.tree('pandan', x, z, 2 + 1.6 * h, { lamp: 0 }) : k < 0.86 ? P.tree('banana', x, z, 3 + 1.4 * h, { lamp: 0 }) : P.tree('shrub', x, z, 1.4 + h, { lamp: 0 }))); // prettier-ignore
  // and the forest behind them, up the slopes on all sides: a crown for every eight metres, giants above the others, saplings below
  for (let z = -128; z < 136; z += 8.2)
    for (let x = -222; x < 122; x += 8.2) {
      const u = x + 7 * (r() - 0.5), v = z + 7 * (r() - 0.5), k = r(), h = r(), near = u > -74 && u < 46 && v > -36 && v < 54; // prettier-ignore
      if (near || !free(u, v, 3) || hypot(u + 109, v + 26) < 15 || hypot((u + 50) / 172, v / 136) > 1) continue;
      P.tree(k < 0.1 ? 'yang' : k < 0.55 ? 'jungle1' : k < 0.9 ? 'jungle2' : 'fig', u, v, k < 0.1 ? 29 + 6 * h : 17 + 9 * h, {
        wide: 6,
        lamp: 0,
      });
      const a = u + 4 + 2 * h, b = v + 3 * k; // prettier-ignore
      if (h < 0.55 && free(a, b, 1.5)) P.tree(k < 0.4 ? 'young' : k < 0.7 ? 'oilpalm' : 'shrub', a, b, k < 0.4 ? 5 + 4 * h : k < 0.7 ? 4 + 3 * h : 2 + 2 * h, { lamp: 0 }); // prettier-ignore
    }
  const F = [];
  put(900, -72, -22, 34, 46, 0.35, (x, z, k, h) => (k < 0.75 || POOL.off(x, z) < 8) && F.push([x, y(x, z) - 0.03, z, k * 700, 0.75 + 0.7 * h * h, [0x3f6f28, 0x4c7a30, 0x36602a, 0x587f33][Math.floor(h * 4)]])); // prettier-ignore
  P.copies('fern', { near: 17, close: 6, far: 75, cast: false }, fern, F);
  // what the crowns let fall: leaves in patches, brown and ochre, on the ground, on the shelf and here and there on the boards
  const L = [], BROWN = [0x7a5530, 0x9a7038, 0x6a4a2c, 0xb08a3c, 0x8a5a34]; // prettier-ignore
  put(1500, -66, -14, 30, 40, 0, (x, z, k, h) => L.push([x, y(x, z) + 0.035, z, k * 900, 0.8 + 0.6 * h, BROWN[Math.floor(h * 4.99)]])); // prettier-ignore
  DECK.forEach(([x, z, h], i) => i % 5 === 2 && L.push([x + 0.5 * sin(i * 3.1), h + 0.012, z + 0.4 * sin(i * 1.7), i * 57, 0.62, BROWN[i % 5]])); // prettier-ignore
  P.copies('fallen leaves', { near: 15, close: 0, far: 38, cast: false }, (g) => {
    g.solid(false).ink('plain', COPY, { glow: 0.2 });
    const n = g.fine ? 9 : 4, q = g.fine ? 1 : 1.7; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, d = 0.62 * Math.sqrt((i + 0.5) / n), w = 0.032 * q, l = (0.06 + 0.02 * (i % 3)) * q; // prettier-ignore
      g.at(sin(a) * d, 0.004 * (i % 4), cos(a) * d, i * 77, 1, (g) => g.quad([0, 0, l], [w, 0.012, 0], [0, 0.003, -l], [-w, 0.016, 0], { E: false })); // prettier-ignore
    }
  }, L); // prettier-ignore
  // stones the forest has grown over
  P.part('stones', { near: 70, cast: false }, (g) => {
    if (!g.fine) return;
    // where the stream leaves the last basin
    [[-21.9, 23.6, 0.7], [-18, 28.3, 0.85], [-23.4, 25.1, 0.4], [-20.6, 29.4, 0.5]].forEach(([x, z, q], i) => boulder(g, x, y(x, z) + 0.12, z, q, i + 40, i % 2 ? 0xb9a582 : 0x8d8676)); // prettier-ignore
    const d = dice(9);
    for (let i = 0; i < 26; i++) {
      const a = d() * 2 * PI, [x, z] = POOL.at(a, 2.6 + 3 * d()), q = 0.25 + 0.6 * d() ** 2; // prettier-ignore
      if (turned(a) < 0.55 || (x < -13 && z > -6)) continue;
      boulder(g, x, y(x, z) + 0.05, z, q, i, i % 2 ? 0x8d8676 : 0xb9a582, 10);
    }
  });
}
