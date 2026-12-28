// A yard of umbrella makers in Bo Sang. The village, its lanes and the free plot the yard lies on come from the open map; the yard itself, its
// workshop and who works there are made up of what such yards have. By day the painted umbrellas dry on the grass in rings of one colour each.
import { country, guests } from '../andaman-life.js';
import { bench, jar, pot } from '../kit/parts.js';
import { caneLantern } from '../lanna/index.js';
import { roof } from '../kit/roof.js';
import { COPY } from '../kit/mats.js';
import { dice } from '../kit/ruins.js';
import { MOTIFS, PAPER, closed, drying, ribs, umbrella } from './umbrella.js';
import { place } from './place.js';
export { place };
const { PI, sin, cos, hypot, abs, min, max } = Math;
const MID = [15, -8.4], // the great umbrella
  YARD = [[-7, -19.8], [20, -20.8], [22, -26.2], [44.6, -26.2], [44.6, 11], [34, 12], [-7, 13]], // prettier-ignore
  WAYS = [[[32, -28], [31.6, -22], [27, -14.6], [18.4, -9.4]], [[15, -5.4], [15.6, 0], [16, 3.4]], [[27, -14.6], [33, -8], [35, 3]]], // prettier-ignore
  SHOP = { x0: 2.4, x1: 37.6, z: 7.3, w: 8.2 }, // the workshop
  GREAT = [[38.6, -13.4, 0, 8], [41.6, -9.6, 5, 0], [38.2, -6, 2, 2], [42, -2.6, 7, 1], [38.6, -19.4, 1, 6], [41.8, -16.6, 9, 3], [39.4, 0.4, 3, 1]], // prettier-ignore
  TREES = [['rain', -3.6, -15.6, 11], ['trumpet', 42.6, -23.4, 7], ['banana', 42.6, 7.4, 4.2], ['banana', 41, 9.4, 3.6], ['mango', -4.4, 10.4, 7.5]], // prettier-ignore
  OPEN = [8.2, 17.4];
const off = ([x, z], [a, b]) => {
  const d = [b[0] - a[0], b[1] - a[1]], t = max(0, min(1, ((x - a[0]) * d[0] + (z - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); // prettier-ignore
  return hypot(x - a[0] - d[0] * t, z - a[1] - d[1] * t);
};
// where they dry: rings round the great one, a colour each, looking outwards; free are the ways, the trees and the great ones
const FIELD = [];
for (let k = 0; k < 14; k++) {
  const r = 5.3 + k * 1.28, n = Math.floor((2 * PI * r) / 1.2); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = ((i + (k % 2) / 2) * 2 * PI) / n, p = [MID[0] + sin(a) * r, MID[1] + cos(a) * r]; // prettier-ignore
    if (p[0] < -5.6 || p[0] > 36.4 || p[1] > 0.9 || p[1] < (p[0] < 20.6 ? -19 : -24.6)) continue;
    if (WAYS.some((w) => w.some((q, j) => j && off(p, [w[j - 1], q]) < 1.45))) continue;
    if (
      TREES.some(([, x, z]) => hypot(p[0] - x, p[1] - z) < 1.9) ||
      hypot(p[0] - 24, p[1] + 21.4) < 2.6 ||
      GREAT.some(([x, z]) => hypot(p[0] - x, p[1] - z) < 2)
    )
      continue;
    FIELD.push({ k, i, row: [p[0], 0.05, p[1], (a * 180) / PI + 9 * sin(i * 7.1), 0.94 + 0.12 * abs(sin(i * 3.7)), PAPER[k % PAPER.length]] }); // prettier-ignore
  }
}
// some of the same spots in the evening: umbrellas that stand upright with a light under the paper
const LIT = FIELD.filter((o) => o.k % 3 === 1 && (o.i + o.k) % 3 === 0).map((o) => ({ ...o, evening: true, row: [o.row[0], 0.05, o.row[2], o.i * 63, 1, o.row[5]] })); // prettier-ignore
GREAT.forEach(([x, z, c, m], i) => FIELD.push({ k: i, i: i * 9, m, row: [x, 0.05, z, [-30, 60, 10, 80, -10, 40, 120][i], 2.3, PAPER[c]] })); // prettier-ignore
// overhead: strings of them across the way in
const OVER = [];
for (let j = 0; j < 7; j++) {
  const [a, b] = j < 3 ? [WAYS[0][0], WAYS[0][1]] : [WAYS[0][1], WAYS[0][2]], t = j < 3 ? 0.62 + j * 0.24 : (j - 2.6) * 0.23, d = [b[0] - a[0], b[1] - a[1]], l = hypot(...d); // prettier-ignore
  const c = [a[0] + d[0] * t, a[1] + d[1] * t], q = [-d[1] / l, d[0] / l]; // prettier-ignore
  OVER.push({ a: [c[0] - q[0] * 3, 4.1, c[1] - q[1] * 3], b: [c[0] + q[0] * 3, 4.1, c[1] + q[1] * 3], j });
}
const hung = ({ a, b, j }, n = 5) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [a[0] + (b[0] - a[0]) * t, 4.02 - 0.34 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t, i * 77 + j * 31, 1, PAPER[(i * 3 + j * 2) % PAPER.length]]; }); // prettier-ignore

export function build(P) {
  P.flood(0xffcf96, 0.9, 7, 2.6);
  ground(P);
  P.part('great umbrella', { near: 220, close: 34 }, great);
  // ---- drying ----
  const field = MOTIFS.map((_, m) => FIELD.filter((o) => (o.m ?? o.i + o.k * 2) % MOTIFS.length === m)),
    sets = field.map((F, m) => P.copies('drying ' + (m + 1), { near: 44, close: 9, far: 600 }, (g) => drying(g, 0.5, COPY, m), F.map((o) => o.row))); // prettier-ignore
  const lit = P.copies(
    'lit',
    { near: 60, close: 9, far: 500 },
    lantern,
    LIT.map((o) => o.row),
  );
  hours(P, [...field, LIT], [...sets, lit]);
  // ---- over the way in ----
  const eaves = Array.from({ length: 22 }, (_, i) => [SHOP.x0 + 0.9 + i * 1.6, 2.72, 3.75, i * 50, 0.86, PAPER[(i * 4 + 1) % PAPER.length]]), // prettier-ignore
    over = [...OVER.flatMap((o) => hung(o)), ...eaves];
  for (const k of [0, 1, 2]) P.copies('overhead ' + (k + 1), { near: 70, close: 9, far: 600 }, (g) => umbrella(g, 0.56, COPY, [0, 2, 4][k], { stick: 0.95 }), over.filter((_, i) => i % 3 === k)); // prettier-ignore
  // each pole for itself: one sees the knots of the cane only from near by
  P.copies('poles', { near: 90, close: 16, solid: true }, (g) => g.ink('bamboo', 0xa88c50, { age: 0.4 }).tube([[0, -0.2, 0, 0.05], [0.03, 4.4, 0, 0.038]], 7), OVER.flatMap(({ a, b }) => [a, b].map((p) => [p[0], 0, p[2]]))); // prettier-ignore
  P.part('cords', { near: 90, solid: false }, (g) => {
    for (const { a, b } of OVER) {
      if (g.fine) g.push().solid(false).ink('plain', 0x2a2622).tube(Array.from({ length: 9 }, (_, i) => ((t) => [a[0] + (b[0] - a[0]) * t, 4.1 - 0.34 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t])(i / 8)), 3, { r: 0.009 }).pop(); // prettier-ignore
    }
  });
  OVER.forEach(
    ({ a, b }, i) => i % 2 === 0 && P.lamp((a[0] + b[0]) / 2, 3.3, (a[2] + b[2]) / 2, 0.32, 0xffb870, { spark: false }),
  );
  P.part('gate', { near: 160, close: 30 }, (g) => g.at(32, 0, -26, 180, 1, (g) => gate(P, g)));
  P.part('fence', { near: 70 }, (g) => {
    fence(g, [
      [20.6, -20.9],
      [22, -26],
      [28.6, -26],
    ]);
    fence(g, [
      [35.4, -26],
      [44.9, -26],
      [44.9, 11.2],
      [38.4, 11.6],
    ]);
    fence(g, [
      [-7.2, 13],
      [-7.2, -20],
    ]);
  });
  // lamps of cane and paper beside the ways
  const canes = [[29.8, -21, 100], [28.9, -15.4, 60], [22.4, -13.6, 30], [13.2, -2.6, 90], [17.4, -1.6, 270], [31.6, -7.4, 100], [35.6, -3.2, 270], [8.4, -8.4, 90]]; // prettier-ignore
  P.part('canes', { near: 60, close: 14 }, (g) =>
    canes.forEach(([x, z, a]) => g.at(x, 0.05, z, a, 1, (g) => caneLantern(g, 1.5, 0.36))),
  );
  for (const [x, z] of canes) P.lamp(x, 1.4, z, 0.26, 0xffc27a, { spark: false });
  // ---- the workshop ----
  P.part('workshop', { near: 170, close: 32 }, (g) => workshop(g));
  P.roof((SHOP.x0 + SHOP.x1) / 2, SHOP.z, 90, SHOP.w, SHOP.x1 - SHOP.x0, 2.9, 'tile');
  P.part('steps of the work', { near: 60, close: 14 }, benches);
  // what is done waits open on the floor behind them, and closed in bundles
  P.copies('done', { near: 30, close: 7, far: 160 }, (g) => drying(g, 0.46, COPY, 2), Array.from({ length: 30 }, (_, i) => [SHOP.x0 + 1.5 + (i % 15) * 2.3 + (i > 14 ? 1.1 : 0), 0.14, i > 14 ? 9 : 8.3, 180 + 14 * sin(i * 2.3), 0.92 + 0.1 * abs(sin(i)), PAPER[(i * 7 + 2) % 11]])); // prettier-ignore
  P.part('bundles', { near: 40, close: 12 }, bundles);
  P.part('paper', { near: 80, close: 14 }, paper);
  P.part('for sale', { near: 80, close: 14 }, (g) => g.at(24, 0, -21.4, 70, 1, (g) => sale(P, g)));
  for (let x = 6; x < 37; x += 5) P.lamp(x, 2.7, 7, 0.3, 0xffd9a0);
  // ---- green and guests ----
  for (const [k, x, z, h] of TREES) P.tree(k, x, z, h);
  const POTS = [[28.4, -24.6], [35.6, -24.6], [1.6, 2.6], [38.4, 2.8], [20.6, 2.4], [11, 2.4]]; // prettier-ignore
  [0xc85a7a, 0xe0a83a, 0xe8e0e4].forEach((c, k) => P.copies('pots ' + (k + 1), { near: 60, close: 17, solid: true }, (g) => pot(g, 0.6, c), [k, k + 3].map((i) => [POTS[i][0], 0.05, POTS[i][1], i * 70]))); // prettier-ignore
  P.walk(
    [
      [32, -27],
      [31.6, -22],
      [27, -14.6],
      [20, -10.4],
    ],
    { width: 1.6, perMetre: 0.16, hours: OPEN },
  );
  P.walk(
    [
      [4, 2],
      [16, 2.2],
      [30, 2],
      [35.4, 1.4],
    ],
    { width: 1.2, perMetre: 0.12, hours: OPEN },
  );
  P.crowd(30.4, 2.2, 4, 1.2, { turn: 0, snap: { share: 0.4, hours: OPEN }, hours: OPEN });
  P.crowd(26, -17.4, 2, 0.8, { hours: OPEN });
  P.walk(
    [
      [32, -27],
      [31.6, -22],
      [27, -14.6],
      [33, -8],
      [35, 2],
      [16, 2.2],
    ],
    { width: 1.4, perMetre: 0.1, hours: [18.2, 21.8] },
  );
  P.crowd(18.6, -4.4, 3, 1, { snap: { share: 0.5, hours: [18.2, 21.8] }, hours: [18.2, 21.8] });
  P.seat([[0.9, 40], [0.9, 130], [0.9, 250]].map(([r, a]) => [MID[0] + sin((a * PI) / 180) * 1.35, 0.5, MID[1] + cos((a * PI) / 180) * 1.35, a]), { snap: { share: 0.4, hours: OPEN }, hours: OPEN }); // prettier-ignore
  makers(P);
  P.sound('birds', 0, 5, -14, { r: 40, gain: 0.5 });
  P.point({ id: 'bo-sang', name: 'Bo Sang, the umbrella village', local: 'หมู่บ้านร่มบ่อสร้าง', x: 31.6, z: -21, r: 5, kind: 'view', about: 'Umbrellas of mulberry paper on ribs of bamboo. In January the village has a festival of its own, with processions under paper umbrellas.' }); // prettier-ignore
  P.point({ id: 'bo-sang-painters', name: 'The painters', local: 'ช่างเขียนร่ม', x: 31, z: 3.4, r: 3, kind: 'view', about: 'The last step: flowers, birds and butterflies in a few strokes each, without a drawing. Then once more into the sun.' }); // prettier-ignore
}
// Brought out one by one in the morning, taken in one by one towards evening and at once when it rains. Follows from clock and weather alone
function hours(P, field, sets) {
  let E = null, play = null, solid = null, first = true, due = 0, hard = ''; // prettier-ignore
  const name = P.id + ':great umbrellas';
  P.here(() => {
    import('../../engine.js').then((m) => (E = m)).catch(() => {});
    if (P.rough || typeof document === 'undefined' || !document.baseURI) return;
    import('../../play/index.js').then((m) => (play = m.play)).catch(() => {});
    import('../../play/solid.js').then((m) => (solid = m)).catch(() => {});
    const watch = setInterval(() => P.state === 'gone' && (clearInterval(watch), solid?.remove(name)), 1000);
  });
  const all = field.flatMap((F, m) => F.map((o, i) => ({ m, i, row: o.row, at: ((o.k * 0.618 + o.i * 0.0137) % 1) * 0.9, evening: o.evening, great: o.row[4] > 2, out: true, dx: 0, dz: 0 }))); // prettier-ignore
  // The small ones stand on a round rim and weigh next to nothing: they slide from under the feet and roll back when one has passed. Solid they would
  // shut whoever is on the grass at seven in between two rings. Each player sees only what they push themselves
  const yields = (dt, { me, mode, ride }) => {
    const there = mode !== 'map' && mode !== 'fly' && abs(me.y - P.y0) < 1.2; // on the grass
    const [x, z] = P.toLocal(me.x, me.z), wide = ride ? 1.5 : 0.72, k = min(1, dt * 14), back = min(1, dt * 1.6); // prettier-ignore
    for (const o of all) {
      if (o.great || !o.out) continue;
      const [X, y, Z, a, s, c] = o.row, u = X - x, v = Z - z, d = hypot(u, v); // prettier-ignore
      let p = 0, q = 0; // prettier-ignore
      if (there && d < wide) {
        const w = wide - d, l = d || 1; // prettier-ignore
        ((p = ((d ? u : 1) / l) * w), (q = (v / l) * w));
      }
      if (!p && !q && !o.dx && !o.dz) continue;
      const f = p || q ? k : back;
      ((o.dx += (p - o.dx) * f), (o.dz += (q - o.dz) * f));
      if (hypot(o.dx, o.dz) < 0.004 && !p && !q) o.dx = o.dz = 0;
      sets[o.m].set(o.i, [X + o.dx, y, Z + o.dz, a + (o.dx - o.dz) * 40, s, c]);
    }
  };
  P.tick((dt, eye, time, hour) => {
    if (play && hypot(eye.x - MID[0], eye.z - MID[1]) < 60) yields(dt, play);
    if (!first && time - due < 0.4 && time >= due) return;
    due = time;
    const wet = E ? max(E.G?.uWet?.value ?? 0, E.G?.uRain?.value ?? 0) : 0;
    first = !E;
    for (const o of all) {
      const out =
        (o.evening ? hour > 18.1 + o.at * 0.6 && hour < 22 + o.at : hour > 7.1 + o.at && hour < 17.3 + o.at) &&
        wet < 0.04 + 0.1 * o.at;
      if (out === o.out) continue;
      o.out = out;
      o.dx = o.dz = 0;
      const [x, y, z, a, s, c] = o.row;
      sets[o.m].set(o.i, out ? o.row : [x, y - 60, z, a, 0.001, c]);
    }
    // the great ones, as high as a person, are solid while they are out
    const posts = all.filter((o) => o.great && o.out).flatMap(({ row: [x, , z] }) => [x, z, 0.95, 0, 1.9]);
    if (!solid || hard === posts.join()) return;
    hard = posts.join();
    if (posts.length) solid.add(name, { x: P.at[0], y: P.y0, z: P.at[1], yaw: P.site.turn, posts });
    else solid.remove(name);
  });
}
// upright on its stick, the paper bright from a lamp that hangs beneath
function lantern(g) {
  g.push().move(0, 0.66, 0).solid(false);
  const n = g.sides(20, 10), dome = [0.5, 0.375, 0.25, 0.125, 0].map((x) => [x, -0.36 * 0.5 * (x / 0.5) ** 1.18]); // prettier-ignore
  g.ink('lamp', COPY, { glow: 0.6 })
    .round(dome, n)
    .round(dome.map(([x, y]) => [x * 0.995, y - 0.004]).reverse(), n);
  g.ink('bamboo', 0xb89456).tube([[0, 0.03, 0, 0.012], [0, -0.7, 0, 0.012]], 6); // prettier-ignore
  if (g.fine) {
    g.ink('cloth', 0x2a1a14).round([[0.502, -0.187], [0.472, -0.166]], n); // prettier-ignore
    MOTIFS[2](g, 0.5, g.close);
  }
  g.pop();
}
function ground(P) {
  P.part('ground', { near: 200, solid: false, cast: false }, (g) => {
    P.paving(g, YARD, { mat: 'lawn', colour: 0x5f7034, lift: 0.035 });
    for (const w of WAYS) P.path(g, w, 2.2, { mat: 'gravel', colour: 0xb09a78, lift: 0.055, smooth: 5, step: 1.5 });
    P.paving(
      g,
      [
        [0.6, 1.4],
        [38.8, 1.4],
        [38.8, 3.4],
        [0.6, 3.4],
      ],
      { mat: 'gravel', colour: 0xb09a78, lift: 0.065 },
    );
    P.paving(g, Array.from({ length: 28 }, (_, i) => [MID[0] + 3.7 * sin((i * PI) / 14), MID[1] + 3.7 * cos((i * PI) / 14)]), { mat: 'bricks', colour: 0xa4624a, lift: 0.075 }); // prettier-ignore
  });
}
function great(g) {
  g.at(MID[0], 0.07, MID[1], 0, 1, (g) => {
    g.ink('bricks', 0x9a5a44, { age: 0.4 }).round(
      [
        [1.0, 0],
        [1.0, 0.5],
        [0, 0.5],
      ],
      20,
    );
    g.ink('teak', 0x8a5e3a, { age: 0.3 }).round([[1.7, 0.36], [1.7, 0.43], [1.0, 0.43]], g.sides(28, 14)).round([[1.0, 0.36], [1.7, 0.36]], g.sides(28, 14)); // prettier-ignore
    for (let i = 0; i < 8; i++) g.box(1.45 * sin((i * PI) / 4), 0, 1.45 * cos((i * PI) / 4), 0.09, 0.37, 0.09);
    g.ink('lacquer', 0x8a1c14).tube(
      [
        [0, 0.4, 0, 0.1],
        [0, 4.9, 0, 0.075],
      ],
      10,
    );
    g.at(0, 4.9, 0, 35, 1, (g) => {
      g.solid(false);
      umbrella(g, 3.5, 0xc4261c, 0, { stick: 0, detail: g.fine });
      // a second picture between the two of the branch
      if (g.fine) g.at(0, 0.004, 0, 90, 1, (g) => MOTIFS[1](g, 3.5, true));
      // a fringe of paper round the rim
      g.ink('cloth', 0xe8b83a, { age: 0.1 })
        .round(
          [
            [3.5, -1.5],
            [3.5, -1.262],
          ],
          28,
        )
        .round(
          [
            [3.49, -1.262],
            [3.49, -1.5],
          ],
          28,
        );
    });
  });
}
function gate(P, g) {
  g.both((g) => {
    g.ink('teak', 0x6a4028, { age: 0.4 }).box(2.6, 0, 0, 0.26, 3.1, 0.26);
    g.ink('brick', 0x9a5a44, { age: 0.5 }).box(2.6, 0, 0, 0.62, 0.62, 0.62);
  });
  g.ink('teak', 0x6a4028, { age: 0.4 }).box(0, 3.1, 0, 6, 0.24, 0.3, { under: true }).box(0, 2.2, 0, 5.1, 0.12, 0.16, { under: true }); // prettier-ignore
  P.sign(g.push().move(0, 2.34, 0.12), ['หมู่บ้านร่มบ่อสร้าง', 'BO SANG UMBRELLA VILLAGE'], 4.6, 0.74, { back: 0x5a1c14, ink: 0xf6dc9a }); // prettier-ignore
  g.pop();
  g.solid(false);
  // half a wheel of umbrellas over the beam, seen from the lane and from the yard
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) * PI) / 8.6;
    for (const s of [0, 180]) g.at(2.5 * sin(a), 3.5 + 2.1 * cos(a), 0, s, 1, (g) => { g.move(0, 0, 0.24 + (i % 2) * 0.05).tilt(90); umbrella(g, 0.52, PAPER[(i * 2 + (s ? 1 : 0)) % 11], i % 5, { stick: 0, cane: false }); }); // prettier-ignore
  }
  for (const s of [0, 180]) g.at(0, 4.1, 0, s, 1, (g) => { g.move(0, 0, 0.46).tilt(90); umbrella(g, 1.05, 0xf0b02c, 1, { stick: 0, cane: false }); }); // prettier-ignore
}
function fence(g, line) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / (g.close ? 0.16 : g.fine ? 0.3 : 6))); // prettier-ignore
    g.ink('bamboo', 0xa08650, { age: 0.6 });
    if (!g.fine) { g.beam([a[0], 0.5, a[1]], [b[0], 0.5, b[1]], 0.05, 0.9); continue; } // prettier-ignore
    for (const y of [0.35, 0.95]) g.beam([a[0], y, a[1]], [b[0], y, b[1]], 0.045, 0.05);
    g.solid(false);
    for (let k = 0; k <= n; k++) { const t = k / n; g.box(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t, 0.05, 1.12 + 0.07 * sin(k * 2.7), 0.05); } // prettier-ignore
    g.solid(true);
  }
}
function workshop(g) {
  const { x0, x1, z, w } = SHOP, l = x1 - x0, mid = (x0 + x1) / 2, back = z + w / 2 - 0.9, front = z - w / 2 + 0.7; // prettier-ignore
  g.ink('concrete', 0xb9ad9a, { age: 0.55 }).box(mid, 0, z, l, 0.14, w - 0.6);
  g.ink('teak', 0x5e3c26, { age: 0.45 });
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.3 + ((l - 0.6) * i) / n;
    for (const q of [front, back]) g.box(x, 0.1, q, 0.17, 2.86, 0.17, { no: 'Y' });
    if (g.fine) g.beam([x, 2.86, front - 0.5], [x, 2.86, back + 0.5], 0.12, 0.2).beam([x, 2.9, z], [x, 4.7, z], 0.12, 0.12);
  }
  for (const q of [front, back]) g.beam([x0, 2.98, q], [x1, 2.98, q], 0.14, 0.18);
  // the back is of woven bamboo, with a gap under the eaves
  g.ink('bamboo', 0xb8a066, { age: 0.4 }).box(mid, 0.14, back, l - 0.6, 2.1, 0.05);
  for (const x of [x0 + 0.3, x1 - 0.3]) g.box(x, 0.14, z + 1.6, 0.05, 2.1, 2.8);
  g.at(mid, 0, z, 90, 1, (g) => roof(g, { style: 'plain', mat: 'pantile', field: 0xa85a3e, w: w + 0.7, l: l + 1.2, y: 2.9, h: 2.1, board: 'teak', boardHeight: 0.2, gable: 'teak', ground: 0x6e4a30, frame: null, soffit: 'teak', soffitColour: 0x7a5636, age: 0.5 })); // prettier-ignore
  // shelves along the back: closed umbrellas in rows, open ones above
  for (let k = 0; k < 7; k++) {
    const x = x0 + 3 + k * 4.9; // prettier-ignore
    g.ink('teak', 0x7a5636, { age: 0.4 });
    for (const y of [0.5, 1.3]) g.box(x, y, back - 0.3, 3, 0.05, 0.42, { under: true });
    for (const s of [-1.5, 1.5]) g.box(x + s, 0.14, back - 0.3, 0.06, 1.7, 0.42);
    if (!g.fine) { g.ink('cloth', PAPER[k]).box(x, 0.55, back - 0.3, 2.8, 0.6, 0.3); continue; } // prettier-ignore
    g.solid(false);
    for (let i = 0; i < 20; i++) g.at(x - 1.35 + i * 0.142, 0.55 + (i % 2) * 0.8, back - 0.3, 0, 1, (g) => closed(g, 0.66, PAPER[(i * 3 + k) % 11])); // prettier-ignore
    g.solid(true);
  }
}
// things of one step of the work, the maker sits at 0, 0 and looks towards +z
const tray = (g, colours) => {
  g.ink('teak', 0x6a4a30, { age: 0.5 }).box(0, 0, 0, 0.5, 0.03, 0.3);
  colours.forEach((c, i) => { const x = -0.18 + (i % 4) * 0.12, z = i < 4 ? -0.07 : 0.07; g.ink('china', 0xe8e4da).round([[0.045, 0.03], [0.05, 0.09], [0.042, 0.09]], 10).at(x, 0, z, 0, 1, (g) => g.ink('china', 0xe8e4da).round([[0.04, 0.03], [0.05, 0.085], [0.042, 0.085], [0.036, 0.07]], 10).ink('glaze', c).round([[0.042, 0.072], [0, 0.072]], 10)); }); // prettier-ignore
};
// an umbrella on a stand, leaning towards its painter
const easel = (g, r, c, motif, tilt = -28) => {
  g.ink('teak', 0x5a3e28, { age: 0.4 })
    .box(0, 0, 0.6, 0.34, 0.05, 0.34)
    .tube(
      [
        [0, 0.03, 0.6, 0.02],
        [0, 0.5, 0.56, 0.02],
      ],
      6,
    );
  g.at(0, 0.84, 0.53, 0, 1, (g) => { g.solid(false).tilt(tilt); motif === 'ribs' ? ribs(g, r, 20).ink('bamboo', 0xb89456).tube([[0, 0, 0, 0.012], [0, -0.7 * r, 0, 0.012]], 6) : umbrella(g, r, c, motif, { stick: 0.7 }); }); // prettier-ignore
};
const stool = (g) => g.ink('teak', 0x7a5636, { age: 0.5 }).box(0, 0, 0, 0.36, 0.22, 0.26, { top: 0.94 });
export const WORK = [
  // x, z, what, act, hat or none, seed
  [7.4, 5.9, 'split', 'tinker'],
  [11.6, 5.9, 'head', 'tinker'],
  [16, 5.9, 'thread', 'tinker'],
  [18.2, 7.1, 'thread', 'tinker'],
  [21.6, 5.9, 'paste', 'write'],
  [24, 7, 'paste', 'write'],
  [27.6, 5.9, 'paint', 'write'],
  [30.4, 5.9, 'paint', 'write'],
  [33.2, 5.9, 'paint', 'write'],
];
function benches(g) {
  WORK.forEach(([x, z, what], i) =>
    g.at(x, 0.14, z, 180, 1, (g) => {
      const r = dice(i + 3);

      g.ink('bamboo', [0xc0a868, 0xa8905a, 0xb8a070][i % 3], { age: 0.4 }).box(0, 0, 0.3, 2.3, 0.012, 1.9);
      stool(g);
      if (what === 'split') {
        g.ink('bamboo', 0x9aa04e, { age: 0.2 });
        for (let k = 0; k < 9; k++) g.tube([[0.9 + (k % 3) * 0.1, 0.06 + Math.floor(k / 3) * 0.09, -1.2, 0.045], [0.92 + (k % 3) * 0.1, 0.06 + Math.floor(k / 3) * 0.09, 1.2, 0.045]], 7); // prettier-ignore
        g.ink('bamboo', 0xc8ac68, { age: 0 }).solid(false);
        for (let k = 0; k < (g.close ? 60 : 18); k++) { const q = r() * 0.7 - 0.35, a = (r() - 0.5) * 0.7; g.beam([-0.6 + q - a * 0.3, 0.02 + r() * 0.12, 0.35 - 0.3], [-0.6 + q + a * 0.3, 0.02 + r() * 0.12, 0.35 + 0.3], 0.012, 0.006); } // prettier-ignore
        g.ink('teak', 0x6a4a30).box(0, 0, 0.55, 0.3, 0.3, 0.3);
      } else if (what === 'head') {
        g.ink('teak', 0x6a4a30, { age: 0.4 }).box(0, 0, 0.58, 0.9, 0.4, 0.34);
        g.ink('metal', 0x3a4044).box(-0.3, 0.4, 0.58, 0.1, 0.16, 0.16).box(0.3, 0.4, 0.58, 0.1, 0.16, 0.16);
        g.ink('teak', 0xc8a070).tube(
          [
            [-0.25, 0.5, 0.58, 0.04],
            [0.25, 0.5, 0.58, 0.04],
          ],
          9,
        );
        for (const [s, m] of [[0.9, 0xc8a070], [-0.9, 0xb89060]]) { g.ink('bamboo', 0xa88c50).round([[0.2, 0], [0.27, 0.22], [0.25, 0.22], [0.2, 0.1], [0, 0.1]], 14); g.at(s, 0, 0.5, 0, 1, (g) => { g.ink('bamboo', 0xa88c50).round([[0.2, 0], [0.27, 0.22], [0.25, 0.22], [0.2, 0.1], [0, 0.1]], 14).ink('teak', m).solid(false); for (let k = 0; k < 16; k++) g.at(0.17 * sin(k * 2.4) * Math.sqrt(k / 16), 0.13 + (k % 3) * 0.05, 0.17 * cos(k * 2.4) * Math.sqrt(k / 16), k * 40, 1, (g) => g.round([[0.034, 0], [0.034, 0.05], [0.02, 0.07], [0, 0.07]], 8)); }); } // prettier-ignore
      } else if (what === 'thread') {
        easel(g, 0.5, 0, 'ribs', -20);
        g.at(1, 0, 0.7, 30, 1, (g) => { g.move(0, 0.45, 0).tilt(39); ribs(g, 0.5, 20); }); // prettier-ignore
      } else if (what === 'paste') {
        easel(g, 0.5, [0xf2ead6, 0xe4642a][i % 2], null, -24);
        g.at(0.62, 0, 0.42, 0, 1, (g) => { g.ink('metal', 0x8a9094).round([[0.13, 0], [0.16, 0.2], [0.15, 0.2], [0.14, 0.14], [0, 0.14]], 14); }); // prettier-ignore
        for (let k = 0; k < 9; k++) g.ink('cloth', PAPER[(k * 2 + i) % 11]).box(-0.85, k * 0.02, 0.5, 0.62, 0.02, 0.46);
      } else {
        easel(g, 0.52, PAPER[[6, 8, 10][i % 3]], [0, 4, 1][i % 3]);
        g.at(0.62, 0.0, 0.3, 14, 1, (g) =>
          tray(g, [0xc4261c, 0xf0b02c, 0xfaf6ea, 0x2c8648, 0x2a56ac, 0xc83a7c, 0x1c1a1a, 0xe4642a]),
        );
        g.at(-0.8, 0, 0.2, 0, 1, (g) => jar(g, 0.4, 0x6a4a30));
      }
    }),
  );
}
// between the makers: baskets of closed ones, ribs tied in bundles, paper in rolls
function bundles(g) {
  [9.5, 13.8, 19.9, 26, 29, 31.8, 35.4, 4.4].forEach((x, i) =>
    g.at(x, 0.14, 5 + (i % 3) * 0.35, i * 50, 1, (g) => {
      if (i % 3 === 0) {
        g.ink('bamboo', 0xa88c50, { age: 0.3 }).round([[0.2, 0], [0.27, 0.42], [0.25, 0.42], [0.19, 0.04], [0, 0.04]], 14).solid(false); // prettier-ignore
        for (let k = 0; k < 9; k++) g.at(0.13 * sin(k * 2.4), 0.05, 0.13 * cos(k * 2.4), 0, 1, (g) => closed(g, 0.74, PAPER[(k * 3 + i) % 11])); // prettier-ignore
      } else if (i % 3 === 1) {
        for (let k = 0; k < 6; k++) g.at((k % 3) * 0.16 - 0.16, 0.07 + (k > 2 ? 0.13 : 0), 0, 0, 1, (g) => g.ink('rope', 0xd0b478).tube([[0, 0, -0.32, 0.072], [0, 0, 0.32, 0.072]], 9).ink('plain', 0x8a2a1c).tube([[0, 0, -0.1, 0.075], [0, 0, -0.07, 0.075]], 9)); // prettier-ignore
      } else {
        g.ink('bamboo', 0x9a8248, { age: 0.3 }).round([[0.22, 0], [0.24, 0.36], [0.22, 0.36], [0.2, 0.04], [0, 0.04]], 14).solid(false); // prettier-ignore
        for (let k = 0; k < 7; k++) g.ink('cloth', PAPER[(k * 4 + 1) % 11]).tube([[0.1 * sin(k * 2.4), 0.05, 0.1 * cos(k * 2.4), 0.035], [0.17 * sin(k * 2.4), 0.8, 0.17 * cos(k * 2.4), 0.035]], 8); // prettier-ignore
      }
    }),
  );
}
// Sheets of paper drying in their frames in the sun, and the trough the pulp swims in
function paper(g) {
  for (let i = 0; i < 9; i++) {
    const x = -5.6 + (i % 3) * 2.05, z = 1.2 + Math.floor(i / 3) * 2.3, c = [0xf2ead6, 0xf0c8c8, 0xf2ead6, 0xf0dc9a, 0xf2ead6, 0xc8dcc0, 0xf2ead6, 0xe8a878, 0xf2ead6][i]; // prettier-ignore
    if (z > 5 && i % 3 === 1) continue;
    g.at(x, 0.05, z, 195, 1, (g) => {
      g.push().move(0, 0.02, 0).tilt(-24);
      g.ink('teak', 0x8a6844, { age: 0.5 });
      g.both((g) => g.box(0.84, 0, 0, 0.05, 1.2, 0.04));
      for (const y of [0, 1.16]) g.box(0, y, 0, 1.68, 0.05, 0.04, { under: true });
      g.ink('cloth', c, { age: 0.12 }).box(0, 0.04, 0, 1.6, 1.12, 0.008);
      g.pop();
      g.ink('teak', 0x8a6844, { age: 0.5 }).both((g) => g.beam([0.7, 0.02, -0.95], [0.7, 1.0, -0.45], 0.04, 0.04));
    });
  }
  g.at(0.2, 0.05, 6.4, 90, 1, (g) => {
    g.ink('concrete', 0x9c968a, { age: 0.6 });
    g.both((g) => g.box(1.2, 0, 0, 0.12, 0.72, 1.3));
    for (const s of [-0.6, 0.6]) g.box(0, 0, s, 2.4, 0.72, 0.12);
    g.ink('glaze', 0xd8d4bc).box(0, 0.5, 0, 2.3, 0.1, 1.1);
  });
}
function sale(P, g) {
  g.ink('teak', 0x7a5636, { age: 0.4 }).box(0, 0.7, 0, 2.6, 0.06, 0.8, { under: true });
  for (const x of [-1.2, 1.2]) for (const z of [-0.32, 0.32]) g.box(x, 0, z, 0.07, 0.7, 0.07);
  g.solid(false);
  for (let i = 0; i < 12; i++) g.at(-1.1 + (i % 6) * 0.44, 0.74, i < 6 ? -0.2 : 0.2, i * 33, 1, (g) => drying(g, 0.17, PAPER[(i * 5) % 11], i % 5)); // prettier-ignore
  for (let i = 0; i < 9; i++)
    g.at(1.62 + 0.09 * sin(i * 2.4), 0.1, 0.09 * cos(i * 2.4), 0, 1, (g) => closed(g, 0.8, PAPER[(i * 4) % 11]));
  g.solid(true).at(1.62, 0, 0, 0, 1, (g) => jar(g, 0.5, 0x4a5a3a));
}
// those who make them: they can be spoken to
function makers(P) {
  const goods = [{ th: 'ร่มกระดาษสา', en: 'a paper umbrella', baht: 250 }, { th: 'ร่มคันเล็ก', en: 'a small one for the shelf', baht: 80 }]; // prettier-ignore
  guests(P, [20, 0], [OPEN[0], 18.3], (folk, say) => {
    WORK.forEach(
      ([x, z, what, act], i) =>
      say({ ...country(P, x, 0.14, z, 180), id: 'bo-sang ' + i, role: 'weaver', act, sit: 0.24, prop: act === 'write' ? ['needle', 'R'] : undefined, wear: i % 3 === 0 ? { top: 0x2c3f6a } : undefined, goods: what === 'paint' ? goods : undefined }), // prettier-ignore
    );
    say({ ...country(P, 24.7, 0.05, -21.6, 250), id: 'bo-sang sale', role: 'market', act: 'talk', goods });
  });
}
