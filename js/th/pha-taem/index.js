// Pha Taem over the Mekong. From the open map: the line of the edge, the path along its foot, where the first two groups of paintings and the two stone
// mushrooms are, the way from the visitor centre. From the open heights: the land. From descriptions: a wall that leans out over the paintings, traps, fish
// and hands in red. Guessed: every block of the rock (rock.js), what is painted where (paint.js), ropes, boards, benches, the way up in the east.
import { hash, noise, clamp, smooth } from '../../land/noise.js';
import { bush, tussock } from '../phu-kradueng/low.js';
import { bench } from '../kit/parts.js';
import { boulder } from '../erawan-falls/rock.js';
import { along, at, brow, CLEFTS, EAST, height, high, lid, LONG, PAINTED, tall, TRAIL, trod, wall, WEST } from './rock.js';
import { STONE } from './stone.js';
import { PAINT, painted } from './paint.js';
import { place, SAO, WAY } from './place.js';
export { place };
const { PI, sin, cos, atan2, hypot, max, min, ceil, round, abs, floor } = Math;
const deg = 180 / PI;
const FRESH = 0xb09468, BUFF = 0xa58a62, GREY = 0x8e8068, RUST = 0xa67a4e; // prettier-ignore
export function build(P) {
  P.skin({ glsl: PAINT.glsl, main: STONE + PAINT.main, uniforms: PAINT.uniforms });
  cliff(P);
  mushrooms(P);
  steps(P);
  below(P);
  above(P);
  green(P);
  life(P);
  painted(P, at(400, 3), 330);
  newYear(P);
}
// ---- the rock, piece by piece along the edge ----
const PIECE = 44;
// in the east the wall gets low and runs out into the hillside before the path comes up over the edge: from here to there it goes under the soil
const SINK = [634, 648]; // prettier-ignore
const sunk = (s, x, y, z) => { const k = smooth(SINK[0], SINK[1], s); return k ? y + (min(y, height(x, z) - 0.5) - y) * k : y; }; // prettier-ignore
const put = (s, d, y) => { const [x, z] = at(s, d); return [x, sunk(s, x, y, z), z]; }; // prettier-ignore
/** the skin of the wall in strips one above the other: { n: rows at a point a metre, colour, f(s, v) -> [d, y] } */
const up = (a, b) => (s, v) => { const y = a(s) + (b(s) - a(s)) * v; return [wall(s, y), y]; }; // prettier-ignore
const share = (t) => (s) => { const { foot } = high(s), H = tall(s), b = brow(s); return foot + b + (H - b) * t; }; // prettier-ignore
const floorOf = (s) => high(s).foot;
// the roof over whoever walks there: out from the wall and up into its brow
const vault = (s, v) => {
  const y0 = floorOf(s) + brow(s) - 0.001, y1 = share(0.1)(s), a = wall(s, y0), b = wall(s, y1), k = sin(PI * v); // prettier-ignore
  return [a + (b - a) * v ** 0.85, y0 + (y1 - y0) * v ** 2.4 + k * (0.7 * (noise(s / 5, v * 1.6, 244) - 0.35) + 0.35 * noise(s / 1.6, v * 3, 245))]; // prettier-ignore
};
const STRIPS = [
  { n: 2, colour: BUFF, f: up((s) => floorOf(s) - 1.2, floorOf) },
  { n: 7, colour: FRESH, board: true, f: up(floorOf, (s) => floorOf(s) + brow(s) - 0.001) },
  { n: 7, colour: BUFF, f: vault },
  { n: 6, colour: RUST, f: up(share(0.1), share(0.34)) },
  { n: 4, colour: BUFF, f: up(share(0.34), share(0.48)) },
  { n: 7, colour: GREY, f: up(share(0.48), share(0.76)) },
  { n: 7, colour: BUFF, f: up(share(0.76), (s) => share(1)(s) - 0.45) },
];
function cliff(P) {
  const from = WEST - 4, to = SINK[1] + 1, N = ceil((to - from) / PIECE); // prettier-ignore
  for (let k = 0; k < N; k++) {
    const s0 = from + ((to - from) * k) / N, s1 = from + ((to - from) * (k + 1)) / N, S = (a) => s0 + (s1 - s0) * a; // prettier-ignore
    P.part(`rock ${k + 1}`, { near: 130, close: 20 }, function* (g) {
      const m = [0.4, 0.8, 1.6][g.level], cols = max(5, round((s1 - s0) * m)); // prettier-ignore
      // the ends of a piece run along the points of its middle model, whatever model it is: so no crack opens to the next one
      const rows = (n) => (g.level ? max(1, round(n * 0.8)) * g.level : max(1, round(n * m)));
      const ends = (n, f) => (a, b) => { const r = max(1, round(n * 0.8)), i = min(r - 1, floor(b * r + 1e-6)), q = b * r - i; if ((a > 0 && a < 1) || !g.level || q < 1e-4 || q > 1 - 1e-4) return f(a, b); const A = f(a, i / r), B = f(a, (i + 1) / r); return A.map((v, k) => v + (B[k] - v) * q); }; // prettier-ignore
      for (const [i, q] of STRIPS.entries()) {
        g.ink('rock', q.colour, { q: 0, age: 0.12 + 0.14 * hash(i, k) });
        g.sheet(ends(q.n, (a, b) => { const s = S(a), [d, y] = q.f(s, b); return put(s, d, y); }), cols, rows(q.n), { U: q.board ? (a, b) => [1024 + S(a), brow(S(a)) * b] : (a, b) => [S(a) * 0.42, (i * 7 + b * q.n) * 0.42] }); // prettier-ignore
        if (i % 3 === 2) yield;
      }
      // the pavement on top, from the edge back under the soil
      g.ink('rock', GREY, { q: 0, age: 0.2 });
      const edge = (s) => share(1)(s) - 0.45, rim = (s) => wall(s, edge(s)); // prettier-ignore
      g.sheet(ends(20, (a, b) => { const s = S(a), o = rim(s), d = o + (-16.5 - o) * b ** 1.4, y = lid(s, d); return put(s, d, y + (edge(s) - y) * smooth(1, 0, (o - d) / 1.3) - 0.5 * smooth(0.9, 1, b)); }), cols, rows(20), { U: (a, b) => [S(a) * 0.42, b * 7] }); // prettier-ignore
    });
  }
  // for the camera alone: the painted wall and the rock that leans out over the path, up to the middle of the grey bed
  const V = [], SKY = STRIPS.slice(1, 6), n = round(to - from), Q = [4, 3, 3, 2, 2]; // prettier-ignore
  for (const [i, q] of SKY.entries())
    for (let a = 0; a < n; a++)
      for (let b = 0; b < Q[i]; b++) {
        const [p, r, u, w] = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].map(([a, b]) => { const s = from + ((to - from) * a) / n, [d, y] = q.f(s, b / Q[i]); return put(s, d, y); }); // prettier-ignore
        V.push(...p, ...r, ...u, ...p, ...u, ...w);
      }
  P.bump({ lids: [V] });
}
// ---- Sao Chaliang: a hard bed over a soft one, and the rain of a very long time ----
/** round, but not a circle: rings [radius, height], squeezed to `flat`, uneven by seed */
function worn(g, rings, seed, flat, turn, colour) {
  const m = g.close ? 1 : g.fine ? 0.6 : 0.25, n = max(9, round(44 * m)), t = turn / deg; // prettier-ignore
  const row = (v) => { const q = v * (rings.length - 1), i = min(rings.length - 2, floor(q)), f = q - i, k = f * f * (3 - 2 * f); return [rings[i][0] + (rings[i + 1][0] - rings[i][0]) * k, rings[i][1] + (rings[i + 1][1] - rings[i][1]) * f]; }; // prettier-ignore
  g.ink('rock', colour, { q: 0, age: 0.2 }).sheet((u, v) => {
    const a = (u - 0.5) * 2 * PI, [r, y] = row(v), w = 1 + 0.34 * noise(1.3 * cos(a) + seed, 1.3 * sin(a) + y * 0.12, 240) + 0.13 * noise(3.1 * cos(a), 3.1 * sin(a) + y * 0.5, 241 + seed) + 0.05 * noise(y * 2.4, seed, 242); // prettier-ignore
    const p = r * w * sin(a), q = r * w * cos(a) * flat;
    return [p * cos(t) + q * sin(t), y + (r > 0.4 ? 0.12 * noise(p, q, 243) : 0), q * cos(t) - p * sin(t)];
  }, n, max(6, round(rings.length * 3 * m)), { U: (u, v) => [u * 9, v * 5] }); // prettier-ignore
}
const PILLAR = (h, r) => [[r * 1.7, -1.2], [r * 1.5, 0.1], [r * 1.05, h * 0.18], [r * 0.86, h * 0.4], [r * 0.92, h * 0.55], [r * 0.78, h * 0.74], [r * 0.98, h * 0.9], [r * 1.25, h]]; // prettier-ignore
const CAP = (y, r, h) => [[r * 0.45, y - 0.05], [r * 0.86, y + 0.05], [r, y + h * 0.12], [r * 0.95, y + h * 0.3], [r * 1.04, y + h * 0.42], [r * 0.93, y + h * 0.5], [r * 1.0, y + h * 0.7], [r * 0.92, y + h * 0.88], [r * 0.62, y + h * 0.98], [0.02, y + h * 1.03]]; // prettier-ignore
// x, z from the middle, height of the foot, radius; the cap: radius, thickness, how far off the middle
const STAND = [[-4.4, 0.4, 3.9, 1.35, 2.9, 2.3, 0.5, 0.78, 20], [3.6, -1.2, 4.8, 1.6, 3.5, 2.7, -0.6, 0.72, -35], [10.6, 4.6, 1.6, 0.8, 1.5, 1.1, 0.2, 0.85, 60]]; // prettier-ignore
function mushrooms(P) {
  const [X, Z] = SAO;
  STAND.forEach(([x, z, h, r, R, H, off, flat, turn], i) => {
    const y = P.ground(X + x, Z + z);
    P.part(`stone mushroom ${i + 1}`, { near: 150, close: 24 }, (g) => g.at(X + x, y, Z + z, 0, 1, (g) => {
      worn(g, PILLAR(h, r), i * 3 + 1, flat, turn, 0xb3946a);
      g.push().move(off, 0, off * 0.4);
      worn(g, CAP(h, R, H), i * 3 + 2, flat + 0.08, turn, 0x857a66);
      g.pop();
    })); // prettier-ignore
  });
  // the bare rock they grow out of
  P.part('floor of the mushrooms', { near: 130, close: 20 }, (g) => {
    const n = g.fine ? 40 : 12;
    g.ink('rock', 0x8e8370, { q: 0, age: 0.2 }).sheet((u, v) => {
      const a = (u - 0.5) * 2 * PI, r = (15 + 3.4 * noise(cos(a) * 1.4, sin(a) * 1.4, 250)) * (1 - v), x = X + 1 + r * sin(a) * 1.15, z = Z + 1 + r * cos(a); // prettier-ignore
      return [x, P.ground(x, z) + 0.34 * smooth(0, 0.16, v) - 0.14 + 0.07 * noise(x / 2.3, z / 2.3, 251), z];
    }, n, g.fine ? 16 : 5, { U: (u, v) => [u * 14, v * 6] }); // prettier-ignore
  });
  P.part('board of the mushrooms', { near: 70, close: 10 }, (g) =>
    board(g, P, X - 1, Z + 15.5, 0, ['เสาเฉลียง', 'SAO CHALIANG'], 1.7, 0.6),
  );
  P.point({ id: 'sao', name: 'Sao Chaliang', local: 'เสาเฉลียง', x: X, z: Z + 8, r: 9, kind: 'view', about: { en: 'The cap is old gravel turned to stone, the foot is softer sand. Rain has been working on the foot for a few million years, and it is not finished.', th: 'หมวกเป็นกรวดที่แข็งเป็นหิน ก้านเป็นทรายที่อ่อนกว่า ฝนกัดก้านมาหลายล้านปีแล้ว และยังไม่เลิก' } }); // prettier-ignore
}
function board(g, P, x, z, turn, words, w, h, y = P.ground(x, z), look = { back: 0x4a3222, ink: 0xf4e8cc }) {
  g.at(x, y, z, turn, 1, (g) => {
    g.ink('teak', 0x5a4030, { q: 1, age: 0.6 }).both((g) => g.box(w / 2 - 0.1, -0.4, 0, 0.11, 1.45 + h, 0.11));
    g.box(0, 0.86, 0.02, w + 0.12, h + 0.12, 0.05);
    g.push().move(0, 0.92, 0.05); // prettier-ignore
    P.sign(g, words, w, h, look);
    g.pop();
  });
}
// ---- the path: slabs laid into it where it is steep ----
function steps(P) {
  const flat = []; // where it is steep: runs of points
  for (let i = 1; i < TRAIL.length; i++) {
    const a = TRAIL[i - 1], b = TRAIL[i], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
    if (abs(b[2] - a[2]) / l > 0.13)
      flat.push([(a[0] + b[0]) / 2, (a[2] + b[2]) / 2, (a[1] + b[1]) / 2, atan2(b[0] - a[0], b[1] - a[1]) * deg, l]);
  }
  P.copies('steps', { near: 45, close: 9, far: 260, solid: 'floor' }, (g) => {
    g.ink('concrete', 0xa3957c, { q: 0.4, age: 0.7 }).box(0, -0.4, 0, 1.55, 0.44, 0.8);
  }, flat.flatMap(([x, y, z, t], i) => [[x, y + 0.02, z, t + 9 * (hash(i, 260) - 0.5), [0.9 + 0.25 * hash(i, 261), 1, 1 + 0.2 * hash(i, 262)]]])); // prettier-ignore
}
// ---- by the wall: ropes, boards, stools of rock ----
const near = (s, o, h = 1.2) => { const y = high(s).foot; let d = -99; for (let i = -1; i <= 1; i++) d = max(d, wall(s + i * 0.6, y + 0.2), wall(s + i * 0.6, y + h)); return [...at(s, d + o).slice(0, 2), y]; }; // prettier-ignore
function below(P) {
  const posts = [];
  for (const [a, b] of PAINTED) {
    const n = round((b - a + 4) / 2.6);
    for (let i = 0; i <= n; i++) { const [x, z] = near(a - 2 + ((b - a + 4) * i) / n, 1.25); posts.push([x, height(x, z, true), z, i * 40, 1, i === n]); } // prettier-ignore
  }
  P.copies('posts', { near: 40, close: 0, far: 130, solid: true }, (g) => g.ink('teak', 0x7a624a, { q: 1, age: 0.8 }).tube([[0, -0.4, 0, 0.05], [0, 0.9, 0, 0.045]], g.sides(8, 5)).ball(0, 0.9, 0, 0.045, 0.02, 0.045, 6), posts.map((p) => p.slice(0, 5))); // prettier-ignore
  P.part('ropes', { near: 60, close: 0, solid: false }, (g) => {
    if (!g.fine) return;
    g.ink('rope', 0xb8a27c, { age: 0.5 });
    posts.forEach((a, i) => {
      if (a[5]) return;
      const b = posts[i + 1];
      for (const h of [0.45, 0.8]) g.tube([0, 0.25, 0.5, 0.75, 1].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h - 0.3 * t * (1 - t), a[2] + (b[2] - a[2]) * t, 0.012]), 4); // prettier-ignore
    });
  });
  const face = (s) => { const [, , u, v] = at(s); return atan2(u, v) * deg; }; // prettier-ignore
  const say = [
    [216, ['ภาพเขียนสี กลุ่มที่ ๑', 'ROCK PAINTINGS, GROUP 1']],
    [323.5, ['อย่าแตะ เขาแตะมาแล้ว 3,000 ปีก่อน', 'PLEASE DO NOT TOUCH THE HANDS']],
    [472.5, ['ภาพเขียนสี กลุ่มที่ ๒', 'ROCK PAINTINGS, GROUP 2']],
  ];
  for (const [i, [s, words]] of say.entries()) { const [x, z] = near(s, 1.1); P.part(`board ${i + 1}`, { near: 45, close: 8 }, (g) => board(g, P, x, z, face(s), words, 1.9, 0.56, height(x, z, true))); } // prettier-ignore
  P.part('benches by the wall', { near: 50, close: 8 }, (g) => {
    for (const s of [262, 516, 536]) { const [x, z] = at(s, along(...near(s, 4.6).slice(0, 2)).d); g.at(x, height(x, z, true), z, face(s) + 180, 1, (g) => bench(g, 1.8, 'teak')); } // prettier-ignore
  });
  // blocks that came off the edge long ago
  const fallen = [];
  for (let i = 0; i < 70; i++) {
    const s = WEST + 14 + (EAST - WEST - 40) * hash(i, 270), d = 7 + 24 * hash(i, 271) ** 1.4, [x, z] = at(s, d); // prettier-ignore
    if (trod(x, z).d < 3.2) continue;
    fallen.push([x, height(x, z) - 0.35, z, 360 * hash(i, 272), 0.8 + 2.1 * hash(i, 273) ** 2.2]);
  }
  P.copies('fallen blocks', { near: 60, close: 10, far: 420, solid: true }, (g) => boulder(g, 0, 0, 0, 0.95, 7, 0x8f8066, g.close ? 20 : g.fine ? 12 : 6), fallen); // prettier-ignore
}
// ---- on top ----
// where a board tells of the first of January: whoever is here on another day can go to that morning (js/th/lanna/evening.js)
const NEW = [141, -7.5];
function above(P) {
  P.part('way to the edge', { near: 160, close: 0, solid: false }, (g) =>
    P.path(g, WAY, 2.2, { mat: 'concrete', colour: 0xa49a88, lift: 0.06, step: 1.5, smooth: 3 }),
  );
  const on = (s, d) => { const [x, z] = at(s, d); return [x, lid(s, d) + 0.02, z]; }; // prettier-ignore
  P.part('boards above', { near: 90, close: 12 }, (g) => {
    const face = (s) => { const [, , u, v] = at(s); return atan2(u, v) * deg; }; // prettier-ignore
    const put = (s, d, turn, words, w, h, look) => { const [x, y, z] = on(s, d); board(g, P, x, z, turn, words, w, h, y, look); }; // prettier-ignore
    put(168, -10.5, face(168) + 215, ['ผาแต้ม', 'PHA TAEM', 'รับตะวันก่อนใครในสยาม'], 2.4, 1.05);
    for (const s of [134, 205, 300])
      put(s, -4.4, face(s) + 180, ['ระวังหน้าผา', 'CLIFF EDGE'], 1, 0.46, { back: 0xa83a26, ink: 0xffffff });
    const [x, z] = [-149.1, 19.6]; // beside the path, not on it
    board(g, P, x, z, 130, ['ภาพเขียนสี ↓', 'TO THE PAINTINGS'], 1.7, 0.56, height(x, z, true));
  });
}
function newYear(P) {
  const [x, z] = at(NEW[0] + 0.6, NEW[1] - 1.4), y = lid(NEW[0], NEW[1] - 1.4); // prettier-ignore
  let asked = false;
  P.tick((dt, eye) => {
    if (asked || typeof document === 'undefined' || hypot(eye.x - x, eye.z - z) > 120) return;
    asked = true;
    import('../lanna/evening.js').then((m) => m.offer(P, 'pha-taem', [[x, z, y]])).catch((e) => console.warn('evening', e)); // prettier-ignore
  });
}
// ---- what grows ----
function green(P) {
  const grass = [], shrubs = []; // prettier-ignore
  for (let i = 0; i < 5200 && grass.length < 900; i++) {
    const s = WEST + (EAST - WEST) * hash(i, 280), d = -1.4 - 24 * hash(i, 281) ** 1.2, [x, z] = at(s, d); // prettier-ignore
    if (noise(x / 5, z / 5, 282) + 0.5 * noise(x / 1.6, z / 1.6, 283) + 0.03 * (-d - 10) < 0.42) continue; // in the joints and hollows, thicker further back
    if (hypot(x + 88, z - 38) < 7 && hash(i, 284) < 0.8) continue;
    if (s > SINK[0] && trod(x, z).d < 1.2) continue;
    const y = s > SINK[1] || d <= -15.5 ? height(x, z) : sunk(s, x, lid(s, d), z);
    if (i % 17 === 0) shrubs.push([x, y - 0.05, z, 360 * hash(i, 285), 0.6 + 0.8 * hash(i, 286)]);
    else grass.push([x, y - 0.04, z, 360 * hash(i, 285), 0.35 + 0.6 * hash(i, 286) ** 1.4]);
  }
  for (const k of [0, 1]) P.copies(`tussocks ${k}`, { near: 16, close: 4, far: 130, solid: false, cast: false }, (g) => tussock(g, 3 + k * 4), grass.filter((_, i) => i % 2 === k)); // prettier-ignore
  P.copies('bushes', { near: 26, close: 6, far: 170, solid: false }, bush, shrubs);
  // stunted trees back from the edge, and one in every cleft
  for (let i = 0; i < 46; i++) {
    const s = WEST + (EAST - WEST) * hash(i, 290), d = -16 - 22 * hash(i, 291), [x, z] = at(s, d); // prettier-ignore
    if (trod(x, z).d < 4 || WAY.some(([a, b]) => hypot(a - x, b - z) < 8) || (s > 130 && s < 185 && d > -26)) continue;
    P.tree(['yang', 'tamarind', 'shrub', 'angsana'][i % 4], x, z, [6, 4.5, 2.2, 5.5][i % 4] + 2.4 * hash(i, 292), { wide: 1.1 });
  }
  for (const [i, [s]] of CLEFTS.entries()) {
    const { foot } = high(s), y = foot + tall(s) * 0.62, [x, z] = at(s, wall(s, y) - 0.3); // prettier-ignore
    P.tree('young', x, z, 2.6 + 1.6 * hash(i, 293), { y: y - 0.1 });
  }
  // the forest on the slope, up to where the path runs
  for (let i = 0; i < 150; i++) {
    const s = WEST - 30 + (EAST - WEST + 60) * hash(i, 295), d = 10 + 44 * hash(i, 296), [x, z] = at(clamp(s, 1, LONG - 1), d); // prettier-ignore
    if (trod(x, z).d < 5 || (s > 470 && s < 560 && d < 16)) continue;
    // on the steep slope a trunk goes in as deep as the ground lies on its lower side
    const h = min(16, 7 + 0.16 * d + 5 * hash(i, 297)), r = 0.05 * h, y = min(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => height(x + a, z + b))); // prettier-ignore
    P.tree(['yang', 'rain', 'angsana', 'tamarind', 'fig'][i % 5], x, z, h, { wide: 1, y: y - 0.05 });
  }
}
// ---- who comes ----
function life(P) {
  const EASTWARD = 78;
  const spots = [];
  for (let i = 0; i < 500 && spots.length < 40; i++) {
    const s = 118 + 150 * hash(i, 300), d = -2.4 - 9 * hash(i, 301), [x, z] = at(s, d); // prettier-ignore
    if (hypot(x + 80, z - 36) < 5 || spots.some((r) => hypot(r[0] - x, r[2] - z) < 1.4)) continue;
    spots.push([x, lid(s, d) + 0.02, z, EASTWARD + 26 * (hash(i, 302) - 0.5)]);
  }
  const snap = { share: 0.35, hours: [6, 7.2] };
  P.seat(spots.slice(0, 10), { hours: [4.9, 8.2], snap });
  P.seat(spots.slice(10, 22), { hours: [5.3, 7.6], snap });
  P.seat(spots.slice(22, 28), { hours: [16, 18.6] });
  for (const [s, d, n, h] of [[122, -6, 4, [5.1, 8.4]], [196, -7, 5, [5.4, 8]], [236, -6, 4, [5.6, 7.8]], [180, -9, 3, [8, 18.4]], [290, -7, 3, [9, 18]]]) { const [x, z] = at(s, d); P.crowd(x, z, n, 1.7, { y: lid(s, d) + 0.02, turn: h[0] < 6 ? EASTWARD : undefined, hours: h, snap }); } // prettier-ignore
  for (const [s, n] of [[230, 3], [337, 2], [494, 4], [530, 3]]) { const [x, z, y] = near(s, 2.6), [, , u, v] = at(s); P.crowd(x, z, n, 1, { y: y + 0.1, turn: atan2(-u, -v) * deg, hours: [6.6, 17.6], snap: { share: 0.4, hours: [6.6, 17.6] } }); } // prettier-ignore
  P.walk(TRAIL.filter((_, i) => i % 5 === 0).map(([x, z, y]) => [x, y, z]), { width: 0.9, perMetre: 0.02, hours: [6.3, 17.8] }); // prettier-ignore
  P.walk(WAY.map(([x, z]) => [x, z]), { width: 1.6, perMetre: 0.05, hours: [4.8, 18.5] }); // prettier-ignore
  P.sound('mountain birds', ...spot(300, 12), { r: 160 });
  P.sound('forest', ...spot(520, 20), { r: 120 });
  P.sound('forest', ...spot(160, 24), { r: 120 });
  P.point({ id: 'edge', name: 'Where Thailand wakes first', local: 'ตะวันแรกแห่งสยาม', x: at(160, -6)[0], z: at(160, -6)[1], y: lid(160, -6), r: 8, kind: 'view', about: { en: 'The sun is here before it is anywhere else in the country. The far bank is Laos, and it was there a moment earlier.', th: 'ตะวันมาถึงที่นี่ก่อนที่ไหนในประเทศ ฝั่งโน้นคือลาว ได้ก่อนเราไปนิดเดียว' } }); // prettier-ignore
  const read = (id, s, name, local, en, th) => { const [x, z, y] = near(s, 2.6); P.point({ id, name, local, x, z, y, r: 6, kind: 'view', about: { en, th } }); }; // prettier-ignore
  read('one', 231, 'The first paintings', 'ภาพเขียนกลุ่มที่ ๑', 'Red earth, water and something sticky from a tree. That was all the paint, and it has outlasted every wall ever built round here.', 'ดินแดง น้ำ กับยางไม้ สีมีเท่านี้ แต่ทนกว่ากำแพงทุกแผ่นที่เคยสร้างแถวนี้'); // prettier-ignore
  read('hands', 338, 'The hands', 'รอยมือ', 'Some are small. Children came along too.', 'บางมือก็เล็กนิดเดียว เด็ก ๆ ก็มาด้วย'); // prettier-ignore
  read('fish', 490, 'The great catfish', 'ปลาบึก', 'The giant catfish of the Mekong grows to three metres. Whoever painted it did not exaggerate. The traps next to it are of the kind people still weave today.', 'ปลาบึกแม่น้ำโขงยาวได้สามเมตร คนวาดไม่ได้โม้ ส่วนตุ้มดักปลาข้าง ๆ ทุกวันนี้ก็ยังสานกันอยู่'); // prettier-ignore
}
const spot = (s, d) => { const [x, z] = at(s, d); return [x, height(x, z) + 2, z]; }; // prettier-ignore
