// The leaning stupa, a path of concrete along the river and through the gardens, and the yard with the kiln.
import { chedi } from '../kit/chedi.js';
import { shed } from '../kit/houses.js';
import { bench } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
import { beside, heading, HIGH, LONG, STEP, YARD } from './way.js';
export { place } from './place.js';
const { sin, cos, PI, min, floor } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
const HALF = 1.15; // half the width of the path
const BANK = [20, 116]; // where it runs along the river, with a rail
// pots of red clay as they are turned here: [radius, height] from the foot up
export const POTS = [
  [[0.1, 0], [0.13, 0.02], [0.21, 0.14], [0.24, 0.26], [0.2, 0.37], [0.11, 0.44], [0.1, 0.5], [0.14, 0.55], [0.12, 0.555], [0.08, 0.5]], // a jar with a neck
  [[0.13, 0], [0.24, 0.1], [0.28, 0.2], [0.27, 0.27], [0.24, 0.3], [0.25, 0.33], [0.22, 0.33], [0.2, 0.26]], // a wide one for water
  [[0.12, 0], [0.16, 0.16], [0.2, 0.3], [0.23, 0.32], [0.22, 0.35], [0.19, 0.35], [0.15, 0.2], [0.1, 0.05]], // for flowers
]; // prettier-ignore
const LID = [[0.16, 0.545], [0.17, 0.57], [0.1, 0.61], [0.05, 0.64], [0.045, 0.68], [0.06, 0.72], [0.02, 0.8], [0, 0.83]]; // prettier-ignore
const clay = (g, kind, o = {}) => {
  g.ink('plain', o.colour ?? COPY, { age: 0.3 }).round(POTS[kind], g.close ? 22 : 12);
  if (kind === 0) g.round(LID, g.close ? 18 : 10);
};
const REDS = [0xb5603c, 0xa4512f, 0xc06a45, 0x8a4429, 0x4a3a32];
const deg = (a) => (a * PI) / 180;

export function build(P) {
  P.flood(0xffd9a0, 0.8, 13);
  // ---- the stupa ----
  P.part('terrace', { near: 200, close: 25, far: 700 }, (g) => {
    g.ink('wash', 0xe9e4d6, { age: 0.5 });
    g.box(0, -0.6, 0, 10.4, 1.0, 10.4).box(0, 0.4, 0, 9.2, 0.35, 9.2);
    // a low wall with buds, open towards the path
    for (let k = 0; k < 4; k++)
      g.at(0, 0.75, 0, k * 90, 1, (g) => {
        for (let i = 0; i < 6; i++) {
          if (k === 0 && (i === 2 || i === 3)) continue;
          i !== 5 && g.box(-3.65 + i * 1.46, 0, 4.42, 1.46, 0.42, 0.14);
        }
        for (let i = 0; i < 7; i++) g.box(-4.38 + i * 1.46, 0, 4.42, 0.24, 0.62, 0.24).push().move(...[-4.38 + i * 1.46, 0, 4.42]).round([[0.1, 0.62], [0.14, 0.7], [0.1, 0.8], [0, 0.94]], 8).pop(); // prettier-ignore
      });
    for (const [y, z] of [[0, 5.75], [0.25, 5.42]]) g.box(0, -0.6 + y, z, 2.4, 0.75, 0.7); // prettier-ignore
  });
  // it has leaned towards the water since the bank under it gave way
  P.part('stupa', { near: 420, close: 40, far: 3000 }, (g) => {
    g.push().move(0.2, 0.62, 0).roll(-8).tilt(-2);
    chedi(g, 13.4, { skin: 'wash', o: { colour: 0xf2ede0, age: 0.42 }, base: 'indented', terraces: 2, foot: 0.55 });
    g.pop();
  });
  P.part('stupa name', { near: 60, far: 180 }, (g) => {
    g.at(-6.6, 0, 6.4, -28, 1, (g) => {
      g.ink('teak', 0x5a3c26, { age: 0.5 });
      for (const k of [-1, 1]) g.box(k * 1.1, 0, -0.05, 0.1, 1.9, 0.08);
      g.at(0, 1.35, 0.02, 0, 1, (g) => P.sign(g, ['พระเจดีย์เอียง เกาะเกร็ด', 'THE LEANING STUPA · KO KRET'], 2.5, 0.72, { back: 0x7a2f22, ink: 0xf6efd8, frame: 0xf6efd8 })); // prettier-ignore
    });
  });
  P.lamp(-3, 1.4, 6, 0.5, 0xffcf8a);
  P.tree('fig', -13, -4, 11);

  // ---- the path ----
  const piece = 36;
  for (let a = 0; a < LONG; a += piece)
    P.part(`path ${a}`, { near: 110, close: 14, far: 420 }, (g) => {
      const b = min(LONG, a + piece),
        d = g.level ? STEP : STEP * 2,
        at = ([x, z], y) => [x, y, z];
      for (let s = a; s < b - 0.01; s += d) {
        const e = min(b, s + d),
          [l0, l1, r0, r1] = [beside(s, -HALF), beside(e, -HALF), beside(s, HALF), beside(e, HALF)],
          n = floor(s / 4);
        g.ink('concrete', [0xaba493, 0xa29a88, 0xb2ab9b][floor(noise(n) * 2.99)], { age: 0.35 + 0.35 * noise(n + 9), seed: n });
        g.quad(at(l0, HIGH), at(r0, HIGH), at(r1, HIGH), at(l1, HIGH));
        g.quad(at(r0, -0.35), at(r1, -0.35), at(r1, HIGH), at(r0, HIGH));
        g.quad(at(l1, -0.35), at(l0, -0.35), at(l0, HIGH), at(l1, HIGH));
        if (!g.level) continue;
        // a band of red brick down each side
        g.ink('bricks', 0xa4553a, { age: 0.4 });
        for (const k of [-1, 1]) {
          const [p, q, u, v] = [
            beside(s, k * HALF),
            beside(e, k * HALF),
            beside(s, k * (HALF - 0.17)),
            beside(e, k * (HALF - 0.17)),
          ];
          k < 0 ? g.quad(at(p, HIGH + 0.012), at(u, HIGH + 0.012), at(v, HIGH + 0.012), at(q, HIGH + 0.012)) : g.quad(at(u, HIGH + 0.012), at(p, HIGH + 0.012), at(q, HIGH + 0.012), at(v, HIGH + 0.012)); // prettier-ignore
        }
      }
    });
  // the rail along the river: posts, two bars
  const posts = [];
  for (let s = BANK[0]; s <= BANK[1]; s += 2.6)
    if (s < 66 || s > 72) posts.push([...((p) => [p[0], 0, p[1]])(beside(s, -HALF - 0.08)), heading(s)]);
  P.copies('rail posts', { near: 60, far: 240 }, (g) => g.ink('wash', 0xf0ece0, { age: 0.5 }).box(0, -1.2, 0, 0.13, 2.05, 0.13).box(0, 0.85, 0, 0.18, 0.06, 0.18), posts); // prettier-ignore
  P.part('rail', { near: 90, far: 260, cast: false }, (g) => {
    g.ink('metal', 0x2f6a5a, { age: 0.5 });
    for (let s = BANK[0]; s < BANK[1] - 2; s += 2.6) {
      if (s > 63 && s < 72) continue;
      const [p, q] = [beside(s, -HALF - 0.08), beside(s + 2.6, -HALF - 0.08)];
      g.bar(
        [
          [p[0], 0, p[1]],
          [q[0], 0, q[1]],
        ],
        0.95,
      ); // or one cycles through it into the river
      for (const y of [0.35, 0.72]) g.tube([[p[0], y, p[1], 0.025], [q[0], y, q[1], 0.025]], 5); // prettier-ignore
    }
  });
  // lamps, each with a pot for a shade
  const lamps = [];
  for (let s = 14; s < LONG - 8; s += 22)
    if (Math.abs(s - 300) > 4) lamps.push([...((p) => [p[0], 0, p[1]])(beside(s, HALF + 0.4)), heading(s) + 90]);
  P.copies('lamps', { near: 50, far: 260 }, (g) => {
    g.ink('teak', 0x5a3e2a, { age: 0.6 }).box(0, 0, 0, 0.12, 2.7, 0.12).box(0, 2.52, 0.3, 0.08, 0.08, 0.7);
    g.ink('plain', 0xb5603c).push().move(...[0, 0, 0.55]).round([[0.21, 2.16], [0.19, 2.3], [0.1, 2.42], [0.03, 2.45], [0, 2.45]], 14).pop(); // prettier-ignore
    g.ink('lamp', 0xffd9a0).ball(0, 2.2, 0.55, 0.075, 0.09, 0.075, 8);
  }, lamps); // prettier-ignore
  for (let s = 14; s < LONG - 8; s += 22) P.lamp(...((p) => [p[0], 2.1, p[1]])(beside(s, HALF - 0.1)), 0.4, 0xffcf8a);
  P.copies('benches', { near: 40, far: 120 }, (g) => bench(g, 1.7, 'terrazzo'), [46, 88].map((s) => { const [x, z] = beside(s, HALF + 0.55); return [x, 0, z, heading(s) + 90]; })); // prettier-ignore

  // ---- pots along the way ----
  const rows = [[], [], []];
  const put = (x, z, y, i, size = 1, lean = 0) => rows[floor(noise(i) * 2.99)].push([x, y, z, noise(i + 5) * 360, size * (0.8 + 0.5 * noise(i + 3)), REDS[floor(noise(i + 9) * 4.99)]]); // prettier-ignore
  let n = 0;
  for (const [a, b, k] of [
    [118, 131, 1],
    [168, 178, -1],
    [214, 230, 1],
    [268, 280, -1],
    [388, 402, 1],
    [446, 466, -1],
    [506, 540, 1],
  ])
    // prettier-ignore
    for (let s = a; s < b; s += 0.85) put(...beside(s, k * (HALF + 0.45 + 0.18 * noise(++n))), 0, n * 7);
  // two stalls: a roof of tin over three shelves
  const stalls = [[300, 4.4], [352, -4.4]]; // prettier-ignore
  stalls.forEach(([s, off], i) => {
    const [x, z] = beside(s, off),
      turn = heading(s) + (off > 0 ? 90 : -90),
      [c, d] = [cos(deg(turn)), sin(deg(turn))],
      to = (u, v) => [x + u * c + v * d, z - u * d + v * c];
    P.part(`stall ${i}`, { near: 90, close: 14, far: 300 }, (g) =>
      g.at(x, 0, z, turn, 1, (g) => {
        g.ink('teak', 0x6a4a30, { age: 0.6 });
        for (const u of [-2.6, 2.6]) for (const v of [-1.3, 1.3]) g.box(u, 0, v, 0.12, v > 0 ? 2.75 : 2.3, 0.12); // prettier-ignore
        g.ink('iron', i ? 0x5f8a7a : 0xa8a49c, { age: 0.6 }).quad(
          [-3, 2.82, 1.9],
          [3, 2.82, 1.9],
          [3, 2.3, -1.7],
          [-3, 2.3, -1.7],
        );
        for (const [y, v] of [[0.35, 0.75], [0.75, 0.1], [1.15, -0.55]]) g.ink('teak', 0x8a6444, { age: 0.45 }).box(0, y - 0.05, v, 5, 0.05, 0.55, { under: true }).box(-2.2, 0, v, 0.08, y - 0.05, 0.4).box(2.2, 0, v, 0.08, y - 0.05, 0.4); // prettier-ignore
        g.at(0, 2.45, 1.86, 0, 1, (g) => P.sign(g, i ? ['ทอดมันหน่อกะลา', 'FISHCAKES, AND POTS'] : ['ดินเผาบ้านมอญ', 'MON POTTERY. SOME OF IT STRAIGHT'], 3.4, 0.6, { back: i ? 0x2f5a4a : 0x7a2f22, ink: 0xf6efd8, frame: 0xf6efd8 })); // prettier-ignore
      }),
    );
    for (const [y, v] of [
      [0.35, 0.75],
      [0.75, 0.1],
      [1.15, -0.55],
    ])
      // prettier-ignore
      for (let u = -2.1; u <= 2.11; u += 0.6) put(...to(u, v), y, ++n * 7, 0.72);
    P.lamp(...((p) => [p[0], 2.1, p[1]])(to(0, 0.6)), 0.7, 0xffcf8a);
    P.crowd(...to(0.6, 3.1), 1.6, 3);
  });

  // ---- the yard: the kiln, its roof, wood, a wheel, and shelves of what has come out ----
  const [X, Z] = YARD;
  const kiln = [X - 5, Z - 3];
  P.part('kiln', { near: 200, close: 22, far: 700 }, (g) => {
    g.at(kiln[0], 0, kiln[1], 40, 1, (g) => {
      // a turtle's back of brick, seven metres long, with the mouth at its head
      g.ink('brick', 0x9a5238, { p: 0.12, q: 0.4, age: 0.6 });
      const L = 3.6, W = 2.1, H = 2.3; // prettier-ignore
      g.sheet((u, v) => { const a = u * 2 * PI, k = sin((v * PI) / 2), r = cos((v * PI) / 2) ** 0.72; return [-W * r * sin(a), H * k - 0.05, L * r * cos(a)]; }, 28, 10); // prettier-ignore
      g.box(0, 0, 3.5, 1.9, 1.75, 0.9).box(0, 1.75, 3.5, 1.5, 0.22, 0.8);
      g.ink('plain', 0x0e0a08).at(0, 0.12, 3.955, 0, 1, (g) => g.plate([[-0.5, 0], [0.5, 0], [0.5, 0.7], [0.32, 1.05], [0, 1.2], [-0.32, 1.05], [-0.5, 0.7]].reverse(), 0, 0.01)); // prettier-ignore
      for (const [x, y, r, c] of [[-0.2, 0.27, 0.09, 0xff6a1c], [0.02, 0.24, 0.13, 0xff8a30], [0.23, 0.28, 0.07, 0xffa84a], [0.08, 0.38, 0.05, 0xff5a14]]) g.ink('lamp', c, { p: 1 }).ball(x, y, 3.97, r, r * 0.6, 0.05, 8); // prettier-ignore
      for (const [x, t] of [[-0.12, 12], [0.14, -16]]) g.ink('bark', 0x1c1512).push().move(x, 0.16, 4).roll(t).box(0, 0, 0, 0.62, 0.09, 0.1).pop(); // prettier-ignore
      // the chimney at its tail
      g.ink('brick', 0x8a4a34, { p: 0.1, q: 0.4, age: 0.75 })
        .box(0, 0, -4, 1.1, 5.4, 1.1, { top: 0.76 })
        .box(0, 5.4, -4, 1.02, 0.2, 1.02);
    });
  });
  P.smoke?.([[kiln[0] - 4 * sin(deg(40)), 5.8, kiln[1] - 4 * cos(deg(40)), 0.5]]);
  P.lamp(kiln[0] + 4.7 * sin(deg(40)), 0.7, kiln[1] + 4.7 * cos(deg(40)), 0.9, 0xff8a3a);
  P.part('kiln roof', { near: 160, close: 20, far: 600 }, (g) => g.at(kiln[0] + 0.4, 0, kiln[1] + 0.6, 40, 1, (g) => shed(g, 7.6, 9.4, { h: 3.6, age: 0.8 }))); // prettier-ignore
  P.part('yard', { near: 80, close: 14, far: 240 }, (g) => {
    // split wood in a stack
    for (let r = 0; r < 5; r++)
      for (let i = 0; i < 12 - r; i++) g.ink('teak', [0x7a5a3c, 0x8a6a48, 0x6a4c32][(i * 5 + r) % 3], { age: 0.7 }).tube([[X - 11.6, 0.14 + r * 0.24, Z + 1 + i * 0.27 + r * 0.13, 0.13], [X - 10.4, 0.14 + r * 0.24, Z + 1 + i * 0.27 + r * 0.13, 0.12]], 7, { caps: true }); // prettier-ignore
    // the wheel, with a jar half made
    g.at(X + 1.6, 0, Z - 6.4, 20, 1, (g) => {
      g.ink('concrete', 0x8b8678, { age: 0.7 }).round([[0.62, 0], [0.62, 0.12], [0.2, 0.16], [0.17, 0.42], [0.3, 0.46], [0.3, 0.5], [0, 0.5]], 24); // prettier-ignore
      g.ink('plain', 0x7a4a36).round([[0.17, 0.5], [0.23, 0.6], [0.24, 0.74], [0.16, 0.86], [0.17, 0.89], [0.14, 0.87], [0.12, 0.8]], 24); // prettier-ignore
    });
    // the shelf of the grandfather: its ground falls away, so its boards do too
    g.at(X + 5.4, 0, Z - 4.4, -35, 1, (g) => {
      g.ink('concrete', 0x99917f, { age: 0.6 }).push().roll(9).box(0, -0.4, 0, 4.6, 0.75, 1.5).pop();
    });
  });
  // what stands on it leans the other way, all but the last place, which is free
  P.copies('leaning pots', { near: 60, close: 12, far: 200 }, (g) => { g.push().roll(1.5); clay(g, 0); g.pop(); }, [-1.75, -1.1, 0.95, 1.65].map((u, i) => { const c = cos(deg(-35)), d = sin(deg(-35)); return [X + 5.4 + u * c, 0.35 + u * Math.tan(deg(9)), Z - 4.4 - u * d, -35 + i * 2, 0.95 + 0.1 * noise(i), REDS[i % 4]]; })); // prettier-ignore
  for (let i = 0; i < 46; i++) put(X + 10.2 + 0.62 * (i % 4), Z + 0.5 + 0.62 * floor(i / 4), 0, 900 + i, 1.1);
  for (let i = 0; i < 20; i++) put(X - 3 + 0.66 * (i % 10), Z + 8.4 + 0.66 * floor(i / 10), 0, 1200 + i * 3, 1.5);
  rows.forEach((r, k) => P.copies(`pots ${k}`, { near: 45, close: 9, far: 170 }, (g) => clay(g, k), r));
  P.lamp(X + 4, 2.6, Z - 5.5, 0.8, 0xffcf8a);
  P.sound('birds', 0, 6, 0, { r: 60, gain: 0.4 });

  // ---- gardens beside the last half of the way ----
  for (let s = 372, i = 0; s < LONG - 14; s += 7.5, i++) {
    const k = i % 2 ? 1 : -1,
      [x, z] = beside(s, k * (3.4 + 2.2 * noise(i + 40)));
    P.tree(['banana', 'coconut', 'banana', 'mango', 'coconut'][i % 5], x, z, [3.4, 9, 3, 6, 11][i % 5] + 1.2 * noise(i + 8));
  }
  const [sx, sz] = beside(1.5);
  P.point({ id: 'stupa', name: 'The leaning stupa', local: 'พระเจดีย์มุเตา', x: sx, z: sz, r: 7, kind: 'shrine', about: 'Mon, white, and tilted towards the river. The river did it.' }); // prettier-ignore
  P.point({ id: 'kiln', name: 'The kiln', local: 'เตาเผา', x: X + 3.4, z: Z - 1.6, r: 7, kind: 'view', about: 'Three days to heat, three to cool. Nobody hurries a kiln.' }); // prettier-ignore
}
