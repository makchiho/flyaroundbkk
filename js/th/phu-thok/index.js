// Phu Thok in Bueng Kan: a sheer rock of red sandstone with wooden stairs and walkways round it, seven levels. From the open map: where the rock, the
// temple and its pond are; from the open heights: the hill. From descriptions: stairs that grow steep as ladders, halls and shrines on the fifth level,
// from there a natural bridge of stone and one of wood to a chapel on a rock of its own, the sixth level half on planks let into the cliff, forest on the top.
// Guessed: everything's exact place and measure, the look of the chapel.
import { noise, hash, clamp, smooth } from '../../land/noise.js';
import { country, guests } from '../andaman-life.js';
import { hall, sala, candle, offerings } from '../kit/halls.js';
import { buddha } from '../kit/figures.js';
import { bush, tussock } from '../phu-kradueng/low.js';
import { bell, bench, jar } from '../kit/parts.js';
import { at, cleft, deep5, FIVE, FOOT, FOUR, HALL, LONG, NORTH, PILLAR, pillar, PLANKS, SIX, STRIPS, top, wall } from './rock.js';
import { boards, brace, CLIMB, landing, LANDINGS, lies, ring, SUMMIT, UP, WIDE } from './way.js';
import { STONE } from './stone.js';
export { place } from './place.js';
const { PI, sin, cos, atan2, hypot, max, min, ceil, floor, round, abs } = Math;
const deg = 180 / PI;
const N = 10; // pieces of the rock
export function build(P) {
  P.skin({ main: STONE });
  // ---- the rock, piece by piece round it ----
  for (let k = 0; k < N; k++) {
    const s0 = (LONG * k) / N, s1 = (LONG * (k + 1)) / N; // prettier-ignore
    P.part(`rock ${k + 1}`, { near: 150, close: 22 }, function* (g) {
      const m = [0.22, 0.85, 1.5][g.level], cols = max(4, round((s1 - s0) * m)); // prettier-ignore
      for (const [i, S] of STRIPS.entries()) {
        const rows = max(1, round(S.n * m * (i === STRIPS.length - 1 ? 0.6 : 1)));
        g.ink('rock', S.colour, { q: 0, age: 0.12 + 0.16 * hash(i, k) });
        // seen from outside the ring runs from left to right with s
        g.sheet((a, b) => { const s = s0 + (s1 - s0) * a, [d, y] = S.f(s, b), [x, z] = at(s, d); return [x, y, z]; }, cols, rows, { U: (a, b) => [(s0 + (s1 - s0) * a) * 0.42, (i * 7 + b * S.n) * 0.42] }); // prettier-ignore
        if (i % 4 === 3) yield;
      }
    });
  }
  chapel(P);
  ways(P);
  level5(P);
  huts(P);
  forest(P);
  foot(P);
  life(P);
}
// ---- the walkways and stairs ----
function ways(P) {
  // from the gate up the slope: steps of plank a hand over the ground
  const L = [];
  for (let i = 1; i < CLIMB.length; i++) {
    const [a, b] = CLIMB[i - 1], [c, d] = CLIMB[i], n = round(hypot(c - a, d - b)); // prettier-ignore
    for (let j = 0; j < n; j++) L.push([a + ((c - a) * j) / n, b + ((d - b) * j) / n]);
  }
  const soft = L.map((_, i) => { let x = 0, z = 0, n = 0; for (let j = -4; j <= 4; j++) if (L[i + j]) ((x += L[i + j][0]), (z += L[i + j][1]), n++); return [x / n, z / n]; }); // prettier-ignore
  const h = soft.map(([x, z]) => P.ground(x, z)), y = h.map((_, i) => { let t = 0, w = 0, m = -1e9; for (let j = -3; j <= 3; j++) if (h[i + j] !== undefined) ((t += h[i + j]), w++, (m = max(m, h[i + j] - abs(j) * 0.25))); return max(t / w, m) + 0.16; }); // prettier-ignore
  const pts = soft.map(([x, z], i) => [x, i < 3 ? h[i] + 0.05 * i : y[i], z]);
  const cut = 48;
  for (let i = 0; i * cut < pts.length - 1; i++)
    P.part(`steps ${i + 1}`, { near: 70, close: 12, solid: 'floor' }, (g) => boards(g, pts.slice(i * cut, (i + 1) * cut + 1), { w: 1.9, stair: true, legs: P.ground })); // prettier-ignore
  const cuts = 6,
    part = (name, y, s0, s1, o) => {
      // prettier-ignore
      for (let i = 0; i < cuts; i++) P.part(`${name} ${i + 1}`, { near: 65, close: 9 }, (g) => boards(g, ring(y, s0 + ((s1 - s0) * i) / cuts, s0 + ((s1 - s0) * (i + 1)) / cuts), o)); // prettier-ignore
    };
  // walking with s the rock is on the left. The rail stays open where a stair begins or arrives
  part('fourth level', FOUR, 32.6, 118.4, { rails: [0, 1], strut: 1, foot: true });
  part('fourth level round', FOUR, 120, LONG + 31, { rails: [0, 1], strut: 1, foot: true });
  P.part('fourth level, landings', { near: 65, close: 9 }, (g) => {
    for (const [a, b] of [[31, 32.6], [118.4, 120]]) boards(g, ring(FOUR, a, b), { rails: [0, 0], strut: 1, foot: true }); // prettier-ignore
  });
  part('sixth level', SIX, PLANKS[0] - 4, PLANKS[1] + 4, { rails: [0, 1], strut: 1, foot: true });
  for (const [name, L] of Object.entries(UP)) P.part('stair to level ' + name, { near: 90, close: 10, solid: 'floor' }, (g) => boards(g, L, { w: 1.25, stair: true, brace, rock: name === 'four' || name === 'five' ? 1 : -1 })); // prettier-ignore
  for (const [i, L] of LANDINGS.entries()) P.part(`landing ${i + 1}`, { near: 60, close: 9 }, (g) => landing(g, L));
  // rails along the rock itself, open where a stair or the bridge begins
  P.part('rail of the sixth level', { near: 60, close: 9 }, (g) => {
    const on = (s, h) => { const [x, z] = at(s, wall(s, SIX - 0.05) - 0.16); return [x, SIX + h, z]; }; // prettier-ignore
    for (const [a, b] of [[PLANKS[1] + 4, 291.3], [293.7, LONG - 110.3], [LONG - 107.5, LONG + PLANKS[0] - 4]]) rail(g, on, a, b); // prettier-ignore
  });
  P.part('rail of the fifth level', { near: 60, close: 9 }, (g) => {
    const on = (s, h) => { const [x, z] = at(s, wall(s, FIVE - 0.05) - 0.2); return [x, FIVE + h, z]; }; // prettier-ignore
    for (const [a, b] of [
      [-90, 136.5],
      [138.9, NORTH - 2.3],
      [NORTH + 2.3, LONG - 92.4],
    ])
      rail(g, on, a, b);
  });
}
/** posts and two poles from a to b; on(where along it, height) -> the point */
function rail(g, on, a, b, step = 2.3) {
  const n = max(1, round((b - a) / step)), e = (b - a) / n; // prettier-ignore
  g.ink('teak', 0x8a6e54, { q: 1, age: 0.6 });
  for (let i = 0; i <= n; i++) {
    const s = a + i * e;
    g.tube(
      [
        [...on(s, -0.3), 0.036],
        [...on(s, 1.02), 0.03],
      ],
      5,
    );
    if (i === n) return;
    g.bar([on(s, 0), on(s + e / 2, 0), on(s + e, 0)]);
    for (const h of [0.55, 0.97])
      g.tube(
        [
          [...on(s, h), 0.027],
          [...on(s + e / 2, h), 0.027],
          [...on(s + e, h), 0.027],
        ],
        4,
      );
  }
}
// ---- the chapel on its own rock ----
const [PX, PZ] = PILLAR,
  [NX, NZ, NU, NV] = at(NORTH),
  TURN = atan2(-NU, -NV) * deg; // it looks back at the great rock // prettier-ignore
const out = (d, side = 0) => [NX + NU * d - NV * side, NZ + NV * d + NU * side];
function chapel(P) {
  const deck = wall(NORTH, -0.05),
    tip = 13.5; // the stone bridge ends here, the wooden one begins // prettier-ignore
  P.part('rock of the chapel', { near: 150, close: 22 }, (g) => {
    const m = [0.3, 0.9, 1.6][g.level], put = (a, y) => { const r = pillar(a, y); return [PX + r * sin(a), y, PZ + r * cos(a)]; }; // prettier-ignore
    for (const [y0, y1, c] of [[-38, -24, 0x8a5138], [-24, -13, 0xa35f3f], [-13, -7, 0xb06a45], [-7, -0.02, 0x9c573a]])
      g.ink('rock', c, { q: 0, age: 0.2 }).sheet((u, v) => put((u - 0.5) * 2 * PI, y0 + (y1 - y0) * v), max(8, round(40 * m)), max(2, round((y1 - y0) * m)), { U: (u, v) => [u * 20, (y0 + (y1 - y0) * v) * 0.42] }); // prettier-ignore
    g.ink('rock', 0xa8714e, { q: 0, age: 0.2 }).sheet((u, v) => { const a = (u - 0.5) * 2 * PI, r = pillar(a, -0.02) * (1 - v); return [PX + r * sin(a), -0.02, PZ + r * cos(a)]; }, max(8, round(40 * m)), 4, { U: (u, v) => [u * 12, v * 4] }); // prettier-ignore
    // a boulder leans over the chapel from behind
    const [bx, bz] = out(32.2);
    g.ink('rock', 0xa86444, { q: 0, age: 0.3 }).sheet((u, v) => {
      const a = (u - 0.5) * 2 * PI, e = (v - 0.32) * 1.36 * (PI / 2), w = 1 + 0.16 * noise(cos(a) * 2 + 3, sin(a) * 2 + v * 3, 97), y = 3.2 + 5.6 * sin(e), lean = 0.34 * max(0, y - 2); // prettier-ignore
      const p = -5.6 * cos(e) * sin(a) * w, q = 3.6 * cos(e) * cos(a) * w; // p across, q along the way out
      return [bx - NV * p + NU * (q - lean), max(-0.4, y), bz + NU * p + NV * (q - lean)];
    }, max(10, round(26 * m)), max(6, round(16 * m)), { U: (u, v) => [u * 14, v * 5] }); // prettier-ignore
    // the natural bridge: a fin of rock with a hole under it
    for (const [f, c] of [[0, 0xa8714e], [1, 0x9c573a], [2, 0x8a4a34], [3, 0x9c573a]]) g.ink('rock', c, { q: 0, age: 0.25 }).sheet((u, v) => {
      const d = deck - 5.5 + (tip - deck + 5.5) * u, t = (d - deck) / (tip - deck), w = 1.5 + 1.3 * (1 - smooth(0, 0.5, t)) + 0.25 * noise(d / 2, f, 98), low = -3.2 - 3.1 * (1 - smooth(0, 0.35, t)) - 1.2 * smooth(0.8, 1, t) + 0.6 * noise(d / 3, 4, 99); // prettier-ignore
      const [side, y] = [[w * (1 - 2 * v), -0.02], [w * (1 + 0.1 * sin(v * PI)), low + (-0.02 - low) * v], [w * (2 * v - 1), low], [-w * (1 + 0.1 * sin(v * PI)), -0.02 + (low + 0.02) * v]][f], [x, z] = out(d, side); // prettier-ignore
      return [x, y, z];
    }, max(4, round(14 * m)), max(2, round(6 * m)), { U: (u, v) => [u * 7, f * 3 + v * 2] }); // prettier-ignore
    g.ink('rock', 0x9c573a, { q: 0 }).sheet((u, v) => { const w = 1.5 + 0.25 * noise(tip / 2, 0, 98), [x, z] = out(tip, w * (1 - 2 * u)); return [x, -4.6 + 4.58 * v, z]; }, 2, 3); // prettier-ignore
  });
  const edge = 27 - 8.2;
  P.part('bridge of wood', { near: 90, close: 10 }, (g) => {
    const n = 12, p = Array.from({ length: n + 1 }, (_, i) => { const [x, z] = out(tip - 0.7 + ((edge + 1.4 - tip) * i) / n); return [x, 0.12 + 0.35 * sin((PI * i) / n), z]; }); // prettier-ignore
    boards(g, p, { w: 1.7 });
    if (g.level) for (const s of [-0.7, 0.7]) g.ink('teak', 0x5f4a3a, { q: 1, age: 0.6 }).beam([...out(tip - 0.3, s)].flatMap((v, i) => (i ? [-1.9, v] : [v])), [...out((tip + edge) / 2, s)].flatMap((v, i) => (i ? [0.2, v] : [v])), 0.16, 0.16).beam([...out(edge + 0.4, s)].flatMap((v, i) => (i ? [-1.9, v] : [v])), [...out((tip + edge) / 2, s)].flatMap((v, i) => (i ? [0.2, v] : [v])), 0.16, 0.16); // prettier-ignore
  });
  const [cx, cz] = out(26.6);
  P.part('chapel', { near: 150, close: 24 }, (g) => g.at(cx, 0, cz, TURN, 1, (g) => hall(g, { style: 'isan', w: 4.6, l: 6.4, floor: 0.35, wall: 2.5, bays: 3, porch: [1, 0], steps: 1.6, walls: ['teak', 0x8a3f2a, { q: 1, age: 0.35 }], inner: ['teak', 0x9a6a48, { q: 1 }], altar: true, roof: { laps: 2, field: 0x8a3a26, board: 'teak' }, P }))); // prettier-ignore
  // a rail round the edge of its rock, open to the bridge
  P.part('rail of the chapel', { near: 60, close: 9 }, (g) => {
    const on = (a, h) => { const r = pillar(((((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI, -0.3) - 0.45; return [PX + r * sin(a), h, PZ + r * cos(a)]; }; // prettier-ignore
    const back = atan2(-NU, -NV); // where the bridge comes in
    for (const k of [-1, 1]) rail(g, (a, h) => on(back + k * a, h), 0.125, PI - 0.6, 0.26);
  });
  P.lamp(cx, 2.4, cz, 0.5, 0xffd8a0);
  P.point({ id: 'chapel', name: 'The chapel on its own rock', local: 'พุทธวิหาร', x: cx, z: cz, y: 0, r: 8, kind: 'shrine', about: { en: 'A bridge that nature made, then a few metres of planks: the chapel stands on a rock that touches nothing else. Leave your shoes at the step.', th: 'สะพานหินที่ธรรมชาติสร้าง ต่อด้วยสะพานไม้สั้น ๆ พุทธวิหารตั้งอยู่บนหินที่แยกตัวออกมา ถอดรองเท้าไว้ที่บันได' } }); // prettier-ignore
}
// ---- the fifth level: the hall under the rock, shrines in the wall ----
const on5 = (s, d) => {
  const [x, z, u, v] = at(s, d);
  return [x, FIVE, z, atan2(u, v) * deg];
}; // looking out // prettier-ignore
const HM = (HALL[0] + HALL[1]) / 2;
function level5(P) {
  P.part('hall under the rock', { near: 60, close: 12 }, (g) => {
    const [x, y, z, t] = on5(HM, -5.6);
    g.at(x, y, z, t, 1, (g) => {
      g.ink('concrete', 0xb8a890, { age: 0.4 })
        .box(0, 0, 0.4, 9, 0.42, 3.6)
        .ink('tile', 0x9a5a40)
        .box(0, 0.42, 0.5, 8.7, 0.03, 3.2);
      g.nook((g) => {
        g.push().move(0, 0.45, -0.3);
        buddha(g, 1.5, { pose: 'meditation', skin: 'gold', base: true });
        g.pop();
        for (const s of [-1, 1]) for (const [i, h] of [[0, 0.95], [1, 0.75]]) { g.push().move(s * (1.9 + i * 1.25), 0.45, -0.1); buddha(g, h, { pose: i ? 'earth' : 'meditation', skin: 'gold', base: true }); g.pop(); } // prettier-ignore
        g.push().move(0, 0.45, 1.35);
        offerings(g, 1.6);
        g.pop();
      }, 14); // prettier-ignore
      // cloth of yellow and white from the rock over them
      for (let i = 0; i < 8; i++) g.ink('cloth', i % 2 ? 0xe8b838 : 0xf2ecdc, { age: 0.15 }).sheet((u, v) => [-3.6 + i * 0.9 + u * 0.9, 3.75 - 0.28 * sin(PI * u) - 0.1 * v, -0.9 + 0.02 + 0.5 * v], 5, 1); // prettier-ignore
    });
  });
  for (const k of [-3, 0, 3]) { const [x, , z] = on5(HM + k, -4); P.lamp(x, FIVE + 2.4, z, 0.55, 0xffc98a); } // prettier-ignore
  P.point({ id: 'hall', name: 'The hall under the rock', local: 'ชั้นที่ 5', x: on5(HM, -2)[0], z: on5(HM, -2)[2], y: FIVE, r: 7, kind: 'shrine', about: { en: 'Fifth level. The rock itself is the roof: it stands out over the images, and the rain falls past them.', th: 'ชั้นที่ห้า มีหินทั้งก้อนเป็นหลังคา ยื่นออกมาเหนือองค์พระ ฝนตกผ่านหน้าไป' } }); // prettier-ignore
  // small shrines and what stands about on the ledge
  P.copies('small images', { near: 16, close: 4, far: 90, solid: true }, (g) => {
    g.ink('concrete', 0xb0a088, { age: 0.4 }).box(0, 0, 0, 0.9, 0.6, 0.7);
    g.push().move(0, 0.6, 0);
    buddha(g, 0.8, { pose: 'meditation', skin: 'gold', base: false });
    g.pop();
  }, [40, 76, 168, 262, 300, 326].map((s) => { const [x, y, z, t] = on5(s, -deep5(s) + 0.7); return [x, y, z, t]; })); // prettier-ignore
  P.copies('jars', { near: 30, close: 6, far: 120, solid: true }, (g) => jar(g, 0.8), [44, 46, 158, 160, 252, 306, 318, LONG - 28].map((s) => { const [x, y, z, t] = on5(s, -deep5(s) + 0.8); return [x, y, z, t]; })); // prettier-ignore
  P.copies('benches', { near: 40, close: 8, far: 140, solid: true }, (g) => bench(g, 1.7, 'teak'), [54, 86, 182, 212, 276, LONG - 22].map((s) => { const [x, y, z, t] = on5(s, -deep5(s) + 0.9); return [x, y, z, t]; })); // prettier-ignore
  // a bell by the way to the bridge
  P.part('bell of the fifth level', { near: 40, close: 8 }, (g) => { const [x, y, z, t] = on5(NORTH - 9, -1.2); g.at(x, y, z, t, 1, (g) => { g.ink('teak', 0x6a4a34, { q: 1, age: 0.5 }); for (const s of [-0.7, 0.7]) g.box(s, 0, 0, 0.14, 2.1, 0.14); g.box(0, 2.1, 0, 1.8, 0.14, 0.16); g.push().move(0, 2.06, 0); bell(g, 0.9); g.pop(); }); }); // prettier-ignore
}
// ---- where the monks live: rooms of board under the overhang, on the third and the fifth level ----
function huts(P) {
  const rows = [];
  for (const s of [70, 98, 200, 330]) { const [x, y, z, t] = on5(s, -deep5(s) + 1.0); rows.push([x, y, z, t]); } // prettier-ignore
  for (const s of [64, 104, 188, 262, 318, 372]) { const [x, z, u, v] = at(s, max(wall(s, -20.5), wall(s, FOOT + 0.3)) + 1.5); rows.push([x, P.ground(x, z), z, atan2(u, v) * deg]); } // prettier-ignore
  P.copies('rooms of the monks', { near: 45, close: 9, solid: true }, (g) => {
    const W = 3.4, H = 2.35, D = 2.1; // prettier-ignore
    g.ink('concrete', 0xa89880, { age: 0.5 }).box(0, -0.6, 0, W + 0.3, 0.85, D + 0.4);
    g.ink('teak', 0x8f6a4a, { q: 1, age: 0.45 }).box(0, 0.25, 0, W, H, D);
    g.ink('teak', 0x5c3f2c, { q: 1, age: 0.3 }).box(-0.8, 0.27, D / 2 + 0.02, 0.8, 1.85, 0.05).box(0.75, 1.05, D / 2 + 0.02, 1.0, 0.85, 0.05);
    if (g.level) { g.ink('teak', 0xa8835c, { q: 1, age: 0.3 }); for (const x of [0.5, 1.0]) g.box(x, 1.1, D / 2 + 0.05, 0.42, 0.75, 0.03); g.box(-0.8, 0, D / 2 + 0.45, 1.1, 0.16, 0.5); } // prettier-ignore
    g.ink('iron', 0x9a8a78, { age: 0.7 }).push().move(0, H + 0.3, 0.25).tilt(9).box(0, 0, 0, W + 0.5, 0.05, D + 0.9, { under: true }).pop();
    if (g.close) { g.ink('cloth', 0xb8641c, { age: 0.2 }).box(1.45, 1.35, D / 2 + 0.5, 0.05, 0.02, 0.05).sheet((u, v) => [1.15 + u * 0.75, 1.9 - 1.0 * (1 - v), D / 2 + 0.42 + 0.03 * sin(u * 14)], 10, 2, { thick: 0.01 }); g.ink('iron', 0x777777).tube([[0.9, 1.92, D / 2 + 0.42, 0.006], [2.0, 1.92, D / 2 + 0.42, 0.006]], 4); } // prettier-ignore
  }, rows); // prettier-ignore
}
// ---- what grows on the top and round the foot ----
function forest(P) {
  const low = [[], []]; // bushes, grass
  for (let i = 0; i < 420; i++) {
    const s = LONG * hash(i, 3), d = -7 - 27 * hash(i, 4) ** 0.9, [x, z] = at(s, d), r = hypot(x - SUMMIT[0], z - SUMMIT[2]); // prettier-ignore
    const y = top(s, d) - 0.1;
    if (r < 4 || y < 21.6) continue;
    if (i % 3) low[i % 3 === 1 && i % 2 ? 0 : 1].push([x, y, z, 360 * hash(i, 7), 0.8 + 0.6 * hash(i, 5)]);
    else if (r > 6)
      P.tree(['young', 'angsana', 'mango', 'yang', 'bamboo'][floor(hash(i, 8) * 5)], x, z, 4.5 + 6.5 * hash(i, 6), {
        y: y - 0.1,
      });
  }
  // what has found a hold in the clefts of the crown
  for (let i = 0; i < 400; i++) { const s = LONG * hash(i, 23), d = -1.5 - 7 * hash(i, 24), [x, z] = at(s, d); if (cleft(s) > 1.2 && hypot(x - SUMMIT[0], z - SUMMIT[2]) > 5) low[0].push([x, top(s, d) - 0.15, z, 360 * hash(i, 25), 0.7 + 0.8 * hash(i, 26)]); } // prettier-ignore
  P.copies('bushes on the top', { near: 26, close: 9, far: 260, solid: false }, bush, low[0].slice(0, 128));
  P.copies('grass on the top', { near: 10, close: 4, far: 80, solid: false, cast: false }, (g) => tussock(g, 1), low[1]);
  for (let i = 0; i < 150; i++) {
    const s = LONG * hash(i, 13), d = 13 + 46 * hash(i, 14), [x, z] = at(s, d); // prettier-ignore
    if (
      hypot(x - PX, z - PZ) < 21 ||
      (z > 14 && x > -14 && x < 112) || // the view from the gate
      CLIMB.some(([a, b], j) => j && seg(x, z, CLIMB[j - 1], [a, b]) < 4.5)
    )
      continue;
    P.tree(['yang', 'angsana', 'rain', 'tamarind', 'bamboo'][i % 5], x, z, 7 + 9 * hash(i, 15) * smooth(12, 30, d));
  }
}
const seg = (x, z, [a, b], [c, d]) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); return hypot(x - a - u * t, z - b - v * t); }; // prettier-ignore
// ---- the gate where the stairs begin ----
function foot(P) {
  const [x, z] = [CLIMB[0][0] + 0.5, CLIMB[0][1] + 1.4], y = P.ground(x, z), t = -20; // prettier-ignore
  P.part('gate', { near: 90, close: 14 }, (g) => g.at(x, y, z, t, 1, (g) => {
    g.ink('teak', 0x5f4030, { q: 1, age: 0.4 });
    for (const s of [-1.7, 1.7]) g.box(s, -0.5, 0, 0.3, 4.1, 0.3);
    g.box(0, 2.75, 0, 4.4, 0.72, 0.16, { under: true });
    for (const [a, n] of [[0, ['ทางขึ้นภูทอก', 'THE WAY UP PHU THOK']], [180, ['เดินทางปลอดภัย', 'GO SAFELY']]]) { g.push().turn(a).move(0, 2.8, 0.09); P.sign(g, n, 3.0, 0.62, { back: 0x5a2c1c, ink: 0xf6dc9a }); g.pop(); } // prettier-ignore
    for (const s of [-1, 1]) g.ink('tile', 0x8a3a26, { age: 0.3 }).quad(...[[-2.6, 4.25, 0], [-2.6, 3.55, s * 0.95], [2.6, 3.55, s * 0.95], [2.6, 4.25, 0]].slice()[s > 0 ? 'slice' : 'reverse']()).quad(...[[2.6, 4.22, 0], [2.6, 3.52, s * 0.95], [-2.6, 3.52, s * 0.95], [-2.6, 4.22, 0]].slice()[s > 0 ? 'slice' : 'reverse']()); // prettier-ignore
  })); // prettier-ignore
  P.part('board of the rules', { near: 50, close: 10 }, (g) => g.at(x - 4.6, P.ground(x - 4.6, z + 0.2), z + 0.2, t + 32, 1, (g) => {
    g.ink('teak', 0x5a4030, { q: 1, age: 0.5 }).box(-0.95, -0.4, 0, 0.11, 2.3, 0.11).box(0.95, -0.4, 0, 0.11, 2.3, 0.11).box(0, 0.8, 0, 1.9, 0.95, 0.05);
    g.push().move(0, 0.86, 0.03); P.sign(g, ['โปรดเดินเงียบ ๆ', 'PLEASE WALK QUIETLY'], 1.75, 0.8, { back: 0xe8dcc0, ink: 0x5a2c1c }); g.pop(); // prettier-ignore
  })); // prettier-ignore
  P.part('sala at the foot', { near: 100, close: 14 }, (g) => { const X = -26, Z = 196; g.at(X, P.ground(X, Z) - 0.05, Z, 62, 1, (g) => sala(g, { w: 4.4, l: 6, floor: 0.4, altar: false, roof: { laps: 1, field: 0x8a3a26, board: 'teak', chofa: null, style: 'isan' } })); }); // prettier-ignore
  P.lamp(x, y + 2.6, z, 0.5, 0xffdca8);
}
function life(P) {
  const day = [6, 17.5];
  for (const [s, n] of [[HM - 6, 3], [150, 2], [NORTH + 12, 3]]) { const [x, y, z] = on5(s, 0.2); P.crowd(x, z, n, 1.1, { y, hall: false, hours: day, snap: { share: 0.3, hours: day } }); } // prettier-ignore
  { const [x, y, z, t] = on5(HM, -1.6); P.crowd(x, z, 4, 1.4, { y, turn: t + 180, hall: true, hours: [6, 17] }); } // prettier-ignore
  P.crowd(-16, 219, 5, 3, { hours: day });
  P.crowd(-26, 196, 3, 1.4, { y: P.ground(-26, 196) + 0.4, hours: day });
  for (const [s, y] of [[60, FOUR], [196, FOUR], [350, FOUR], [80, SIX], [205, SIX]]) { const [x, z] = at(s, lies(s, y) + WIDE / 2); P.crowd(x, z, 1, 0.2, { y, hall: false, hours: day, snap: { share: 0.6, hours: day } }); } // prettier-ignore
  const say = (id, name, local, x, z, y, r, en, th) => P.point({ id, name, local, x, z, y, r, kind: 'view', about: { en, th } });
  { const [x, z] = at(150, lies(150, SIX) + 0.8); say('six', 'The sixth level', 'ชั้นที่ 6', x, z, SIX, 7, 'A plank and a half wide, and between the boards you see the trees from above. Keep to the rock.', 'กว้างแค่ไม้กระดานไม่กี่แผ่น มองลอดร่องไม้เห็นยอดไม้อยู่ข้างล่าง เดินชิดผาไว้'); } // prettier-ignore
  say('summit', 'The seventh level', 'ชั้นที่ 7', SUMMIT[0], SUMMIT[2], SUMMIT[1], 9, 'No more stairs, no shrine, no view to speak of: a wood, and the wind in it.', 'ไม่มีบันไดแล้ว ไม่มีศาลา มีแต่ป่ากับเสียงลม'); // prettier-ignore
  // towards evening, and early, one monk sweeps the ledge before the bridge: a step, a few strokes, a step
  for (const [no, hours] of [
    [6, 7.4],
    [16.4, 18.3],
  ].entries()) {
    let q = null;
    const where = (time) => { const t = (time / 9) % 28, k = t < 14 ? t : 28 - t, i = floor(k), s = NORTH - 9 + 1.1 * (i + smooth(0.8, 1, k - i)), [x, z, u, v] = at(s, wall(s, -0.05) - 1.9); return country(P, x, FIVE, z, atan2(u, v) * deg - (t < 14 ? 50 : -50)); }; // prettier-ignore
    guests(P, [out(0)[0], out(0)[1]], hours, (folk, put) => (q = put({ ...where(0), id: 'phu-thok sweeper ' + no, role: 'monk', act: 'sweep', same: true, star: 12 })), (time) => { // prettier-ignore
      if (!q) return;
      const w = where(time);
      q.move(w.E, w.N, w.y, w.yaw);
    }); // prettier-ignore
  }
  P.sound('wind', 55, 26, -75, { r: 70 });
  P.sound('wind', 98, 10, -124, { r: 40 }); // the edge of the sixth level
  P.sound('old planks', 0, 0, 0, { r: 230 }); // every step on wood here knocks and creaks
  P.sound('leaves', 60, 22, -60, { r: 60 });
  P.sound('forest', 5, FOOT + 6, -90, { r: 90 });
  P.sound('birds', 40, 24, -70, { r: 90 });
  P.sound('birds', -10, -50, 120, { r: 80 });
}
