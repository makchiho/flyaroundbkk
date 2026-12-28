// Boards, a curtain, a frame of lamps, chairs of plastic, and a microphone at which nobody stands. All of it made up, after any school evening in Isan.
import { hash } from '../../land/noise.js';
import { stall } from '../kit/houses.js';
import { FLOOR } from './place.js';
export { place } from './place.js';
const W = 10.4, FRONT = 3.2, BACK = -4.8, CUT = -0.9, TOP = 4.9; // prettier-ignore
export function build(P) {
  P.part('boards', { near: 120, close: 18 }, (g) => {
    const D = FRONT - BACK, Z = (FRONT + BACK) / 2; // prettier-ignore
    g.ink('teak', 0x5a4030, { age: 0.5 }).box(0, FLOOR - 0.12, Z, W, 0.1, D);
    if (g.fine) { const n = Math.round(D / 0.2); for (let i = 0; i < n; i++) g.ink('teak', [0x6e5038, 0x634730, 0x785a40][Math.floor(3 * hash(i, 2))], { q: 0, age: 0.45 }).box(0, FLOOR - 0.02, BACK + ((i + 0.5) * D) / n, W, 0.02, D / n - 0.012); } // prettier-ignore
    // a skirt in front, trestles behind
    g.ink('cloth', 0x3c1c50).box(0, 0, FRONT - 0.03, W, FLOOR - 0.1, 0.04);
    for (let i = 0; i < 13; i++) g.ink('cloth', i % 2 ? 0xe8b84a : 0xd8482e).at(-W / 2 + (i + 0.5) * (W / 13), FLOOR - 0.12, FRONT, 0, 1, (g) => g.tri([-0.4, 0, 0], [0, -0.36, 0], [0.4, 0, 0])); // prettier-ignore
    g.ink('steel', 0x8a9094, { age: 0.4 });
    for (const x of [-5, -2.5, 0, 2.5, 5]) for (const z of [BACK + 0.2, Z, FRONT - 0.3]) g.box(x, 0, z, 0.07, FLOOR - 0.12, 0.07);
    // steps up from behind, on the right of whoever comes from there
    for (const k of [0, 1, 2, 3])
      g.ink('teak', 0x6e5038, { age: 0.6 }).box(-1.6, 0, BACK - 0.16 - (3 - k) * 0.3, 1.5, 0.18 * (k + 1), 0.32);
  });
  // a frame of lattice, as it comes on a lorry
  P.part('frame', { near: 120, close: 16, solid: 'floor' }, (g) => {
    g.ink('steel', 0xb4b8bc, { age: 0.25 });
    const boom = (a, b, up) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = g.close ? Math.round(l / 0.42) : 0, r = 0.13; // prettier-ignore
      if (!g.fine) return void g.beam(a, b, 0.24, 0.24);
      const o = up ? [[-r, 0, -r], [r, 0, -r], [r, 0, r], [-r, 0, r]] : a[0] !== b[0] ? [[0, -r, -r], [0, r, -r], [0, r, r], [0, -r, r]] : [[-r, -r, 0], [r, -r, 0], [r, r, 0], [-r, r, 0]]; // prettier-ignore
      const at = (k, q) => a.map((v, i) => v + (b[i] - v) * k + o[q % 4][i]);
      for (let q = 0; q < 4; q++) g.beam(at(0, q), at(1, q), 0.035, 0.035);
      for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) g.beam(at(i / n, q + (i % 2)), at((i + 1) / n, q + 1 - (i % 2)), 0.018, 0.018); // prettier-ignore
    };
    for (const x of [-W / 2 - 0.3, W / 2 + 0.3]) {
      for (const z of [FRONT - 0.4, CUT - 0.5]) boom([x, 0, z], [x, TOP, z], true);
      boom([x, TOP, CUT - 0.5], [x, TOP, FRONT - 0.4]);
    }
    for (const z of [FRONT - 0.4, CUT - 0.5]) boom([-W / 2 - 0.3, TOP, z], [W / 2 + 0.3, TOP, z]);
    // the lamps on it, in the colours of a fair, turned low
    const C = [0xffb040, 0xff6040, 0xffd890, 0xa070ff, 0xffd890, 0xff6040, 0xffb040];
    C.forEach((c, i) =>
      g.at((i - 3) * 1.45, TOP - 0.3, FRONT - 0.4, 0, 1, (g) => {
        g.ink('steel', 0x1c1c20).box(0, -0.02, 0, 0.05, 0.2, 0.05).at(0, -0.12, 0, 0, 1, (g) => g.tube([[0, 0.05, 0.14, 0.1], [0, -0.08, -0.16, 0.13]], g.sides(12, 6), { caps: true })); // prettier-ignore
        g.ink('lamp', c, { glow: 1 }).ball(0, -0.21, -0.18, 0.1, 0.1, 0.04, 10);
      }),
    );
  });
  P.part('curtain', { near: 120, close: 20, solid: false }, (g) => {
    // it hangs in folds; in the middle its halves do not quite meet
    const hang = (a, b, z, colour, h = TOP - 0.15) => g.ink('cloth', colour, { age: 0.1 }).sheet((u, v) => { const x = a + (b - a) * u; return [x, FLOOR + 0.02 + (h - FLOOR) * v, z + 0.09 * Math.sin(x * 9 + 0.6 * Math.sin(x * 2.3)) * (1 - 0.45 * v)]; }, g.fine ? Math.round(Math.abs(b - a) * (g.close ? 14 : 7)) : 2, 3); // prettier-ignore
    const both = (a, b, z, c, d) => (hang(a, b, z, c), hang(b, a, z - 0.03, d));
    both(-W / 2, -0.24, CUT, 0x7a1c34, 0x241018);
    both(0.24, W / 2, CUT, 0x7a1c34, 0x241018);
    for (const s of [-1, 1]) for (const z of [0.6, 2.1]) both(s > 0 ? W / 2 - 1.3 : -W / 2 - 0.1, s > 0 ? W / 2 + 0.1 : -W / 2 + 1.3, z, 0x181418, 0x181418); // prettier-ignore
    g.ink('cloth', 0x5a1426).box(0, TOP - 0.55, FRONT - 0.22, W + 0.4, 0.55, 0.05);
    g.at(0, TOP + 0.2, FRONT - 0.2, 0, 1, (g) => P.sign(g, ['ค่ำคืนเสียงแคน', 'AN EVENING OF KHAEN'], 6.4, 1.05, { back: 0x4a1230, ink: 0xffe0a0, night: true })); // prettier-ignore
  });
  // walls one cannot walk through: the curtain, but for its gap
  P.part('things', { near: 50, close: 14 }, (g) => {
    // the microphone in the light, a stool beside it with a glass of water
    g.ink('steel', 0x202226).round([[0.16, FLOOR], [0.16, FLOOR + 0.025], [0.012, FLOOR + 0.04], [0.012, FLOOR + 1.45]], g.sides(14, 6)).tube([[0, FLOOR + 1.45, 0, 0.018], [0, FLOOR + 1.52, 0.09, 0.024]], 8, { caps: true }); // prettier-ignore
    g.at(0.7, FLOOR, -0.1, 20, 1, (g) => { g.ink('plain', 0xc83a30).box(0, 0.4, 0, 0.32, 0.03, 0.32); for (const x of [-1, 1]) for (const z of [-1, 1]) g.beam([x * 0.17, 0, z * 0.17], [x * 0.12, 0.4, z * 0.12], 0.03, 0.03); g.ink('glass', 0xd8e8e8).round([[0.032, 0.43], [0.038, 0.55]], 10); }); // prettier-ignore
    for (const s of [-1, 1]) g.at(s * (W / 2 - 0.2), FLOOR, FRONT - 0.7, s * -14, 1, (g) => { g.ink('plain', 0x141416).box(0, 0, 0, 0.62, 1.5, 0.5); g.ink('steel', 0x2c2e32); for (const y of [0.42, 1.05]) g.at(0, y, 0.26, 0, 1, (g) => g.ball(0, 0, 0, 0.23, 0.23, 0.02, g.sides(16, 8))); }); // prettier-ignore
    // behind the curtain: cases, a coil of cable, a fan, costumes on a rail, the switches of the lights
    for (const [x, z, a, l, h, w] of [[-4.2, -3.6, 8, 1.2, 0.6, 0.6], [-4.1, -3.55, -6, 0.8, 1.05, 0.5], [3.9, -2.2, 94, 1.1, 0.55, 0.6]]) g.at(x, FLOOR, z, a, 1, (g) => { g.ink('plain', 0x24262a).box(0, h > 1 ? 0.6 : 0, 0, l, h > 1 ? h - 0.6 : h, w); g.ink('steel', 0xb0b4b8); for (const u of [-1, 1]) g.box((u * l) / 2, h > 1 ? 0.6 : 0, w / 2, 0.04, h > 1 ? h - 0.6 : h, 0.02); }); // prettier-ignore
    g.ink('steel', 0x9aa0a4).tube([[2.2, FLOOR, -4.2, 0.02], [2.2, FLOOR + 1.7, -4.2, 0.02], [4.4, FLOOR + 1.7, -4.2, 0.02], [4.4, FLOOR, -4.2, 0.02]], 6); // prettier-ignore
    for (let i = 0; i < 9; i++) g.ink('cloth', [0xb03a5a, 0x3a5aa0, 0xd8a030, 0x4a8a5a, 0x8a3a90][i % 5]).box(2.45 + i * 0.22, FLOOR + 0.55, -4.2, 0.05, 1.12, 0.5); // prettier-ignore
    g.at(-4.7, FLOOR, -1.7, 90, 1, (g) => { g.ink('steel', 0x4a5058).box(0, 0.9, 0, 0.7, 0.5, 0.16); for (let i = 0; i < 6; i++) g.ink('lamp', i < 2 ? 0x50ff70 : 0xff9040, { glow: 0.6 }).box(-0.25 + i * 0.1, 1.2, 0.09, 0.05, 0.08, 0.02); g.ink('steel', 0x4a5058).box(0, 0, 0, 0.06, 0.9, 0.06); }); // prettier-ignore
  });
  // ---- the chairs, and everybody on them ----
  const rows = [];
  for (let r = 0; r < 7; r++)
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * 0.66 + (i > 5 ? 0.55 : -0.55),
        z = 7.2 + r * 1.15;
      rows.push([
        x + 0.05 * (hash(i, r, 1) - 0.5),
        0,
        z,
        180 + 7 * (hash(i, r, 2) - 0.5),
        1,
        hash(i, r, 3) < 0.6 ? 0xc8382e : 0x2f62a8,
      ]);
    }
  P.copies('chairs', { near: 45, close: 12, far: 260, solid: true }, (g) => {
    g.ink('plain', 0xff00ff, { age: 0.2 });
    g.box(0, 0.42, 0, 0.42, 0.035, 0.4, { under: true });
    g.quad([-0.21, 0.44, -0.19], [-0.2, 0.86, -0.27], [0.2, 0.86, -0.27], [0.21, 0.44, -0.19]).quad([0.21, 0.44, -0.2], [0.2, 0.86, -0.28], [-0.2, 0.86, -0.28], [-0.21, 0.44, -0.2]); // prettier-ignore
    if (g.fine) for (const x of [-1, 1]) for (const z of [-1, 1]) g.beam([x * 0.2, 0, z * 0.2], [x * 0.18, 0.42, z * 0.16], 0.035, 0.035);
  }, rows); // prettier-ignore
  P.seat(
    rows.filter((_, i) => hash(i, 9) < 0.72).map(([x, , z, a]) => [x, 0.45, z, a]),
    { hours: [17.8, 21.5], snap: { share: 0.12 } },
  );
  P.crowd(-7.6, 13, 6, 2, { turn: 150, hours: [17.5, 21.5] });
  P.crowd(8, 15.5, 7, 2, { hours: [17.5, 21.5] });
  P.part('stalls', { near: 70, close: 14 }, (g) => {
    g.at(9.2, 0, 11, -90, 1, (g) => stall(g, 2.4, { goods: 'food', cover: 'awning', colour: 0xc8482e }));
    g.at(9.2, 0, 15, -90, 1, (g) => stall(g, 2.4, { goods: 'fruit', cover: 'awning', colour: 0x2f7a5a }));
  });
  // bulbs on strings, from the frame to two poles behind the chairs
  P.part('strings', { near: 80, far: 260, solid: false }, (g) => {
    for (const s of [-1, 1]) {
      g.ink('bamboo', 0x9a8456).tube(
        [
          [s * 7.2, 0, 17.5, 0.05],
          [s * 7.2, 4.6, 17.5, 0.035],
        ],
        6,
      );
      for (const [a, b] of [
        [
          [s * 5.5, TOP, FRONT - 0.4],
          [s * 7.2, 4.5, 17.5],
        ],
        [
          [s * 7.2, 4.5, 17.5],
          [0, 4.0, 18.6],
        ],
      ])
        for (let i = 0, n = 16; i <= n; i++) {
          // prettier-ignore
          const k = i / n, p = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 2.6 * k * (1 - k), a[2] + (b[2] - a[2]) * k], q = p(k); // prettier-ignore
          if (i < n) g.ink('rope', 0x2a2a2a).beam(q, p((i + 1) / n), 0.012, 0.012);
          g.ink('lamp', 0xffc870, { glow: 1 }).ball(q[0], q[1] - 0.07, q[2], 0.045, 0.055, 0.045, 6);
        }
    }
  });
  P.lamp(0, FLOOR + 2.4, 1.2, 1.1, 0xffc080);
  P.lamp(-3.4, TOP - 0.6, 2.2, 0.5, 0xff8050);
  P.lamp(3.4, TOP - 0.6, 2.2, 0.5, 0xb080ff);
  P.lamp(0, 4.2, 16.5, 0.7, 0xffcf90);
  P.lamp(-7, 3.8, 17, 0.4, 0xffcf90);
  P.lamp(7, 3.8, 17, 0.4, 0xffcf90);
  P.lamp(-3.6, FLOOR + 2.2, -3.2, 0.15, 0xffe2c4); // one bulb behind the curtain
  P.point({ id: 'wings', name: 'Behind the curtain', local: 'หลังม่าน', x: -0.4, z: -2.6, y: FLOOR, r: 3, kind: 'view', about: 'From here one hears two hundred people not coughing.' }); // prettier-ignore
}
