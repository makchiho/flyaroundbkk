import { bench, jar } from '../kit/parts.js';
import { jetty } from '../kit/town.js';
import { FOOT, JETTY, LAMP, LEVEL, STAIR } from './place.js';
export { place } from './place.js';
const { sin, cos, PI, round, hypot } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
const [LX, LY, LZ] = LAMP,
  WHITE = 0xf1ede2,
  RED = 0xc23a2c;
export function build(P) {
  let beam = null;
  P.here(() => import('./beam.js').then((m) => P.state !== 'gone' && !P.rough && (beam = m.beam(P))).catch((e) => console.error('bang-bao-light', e.message))); // prettier-ignore
  P.tick((dt, eye, t) => beam?.(dt, t));

  // ---- the tower: a white shaft with one red band, a gallery, the glass, a red cap ----
  P.part('tower', { near: 320, close: 24, far: 3200 }, (g) =>
    g.at(LX, 0, LZ, 0, 1, (g) => {
      const n = g.sides(28, 10);
      g.base(0).ink('concrete', 0xb8b0a2, { age: 0.6 }).round([[2.35, -0.6], [2.35, 0.25], [2.05, 0.3], [2.05, 0.55], [1.7, 0.62]], n); // prettier-ignore
      g.ink('wash', WHITE, { age: 0.45 }).round([[1.62, 0.6], [1.5, 3.4]], n);
      g.ink('wash', RED, { age: 0.4 }).round([[1.505, 3.4], [1.42, 5.4]], n);
      g.ink('wash', WHITE, { age: 0.45 }).round([[1.415, 5.4], [1.28, 8.7], [1.4, 8.95], [1.95, 9.35], [1.95, 9.55], [1.0, 9.55]], n);
      g.ink('concrete', 0xd8d2c4, { age: 0.4 }).round([[1.0, 9.55], [1.0, 10.1], [1.08, 10.14], [1.08, 10.24], [0.2, 10.26]], n);
      // the glass is only its bars, so that the lamp is seen
      g.solid(false).ink('metal', RED, { age: 0.35 });
      const m = g.fine ? 12 : 6;
      for (let i = 0; i < m; i++) { const a = (i / m) * 2 * PI; g.tube([[0.93 * cos(a), 10.2, 0.93 * sin(a), 0.028], [0.93 * cos(a), 11.85, 0.93 * sin(a), 0.028]], 5); } // prettier-ignore
      g.round([[1.0, 11.8], [1.16, 11.84], [1.12, 11.95], [0.72, 12.4], [0.2, 12.68], [0.16, 12.8], [0.2, 12.95], [0.1, 13.1], [0.02, 14.2]], n);
      if (!g.fine) return void g.solid(true);
      g.ink('metal', 0xe8e6de, { age: 0.4 });
      for (const y of [10.05, 10.55]) g.tube(Array.from({ length: 29 }, (_, i) => [1.86 * cos((i * PI) / 14), y, 1.86 * sin((i * PI) / 14), 0.024]), 5, { caps: false }); // prettier-ignore
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI; g.tube([[1.86 * cos(a), 9.55, 1.86 * sin(a), 0.026], [1.86 * cos(a), 10.55, 1.86 * sin(a), 0.026]], 5); } // prettier-ignore
      // the arm of the hoist, its wheel, its rope down to a hook by the door
      g.ink('teak', 0x5a3c26, { age: 0.5 }).tube([[1.2, 9.75, -0.5, 0.06], [2.75, 10.35, -1.15, 0.05]], 7);
      g.ink('steel').tube([[2.66, 10.2, -1.12, 0.09], [2.7, 10.2, -1.14, 0.09]], 10);
      g.ink('rope', 0xb89a62).tube([[2.68, 10.15, -1.13, 0.014], [2.66, 1.1, -1.12, 0.014]], 5).tube([[2.62, 10.15, -1.1, 0.014], [1.72, 1.35, -0.72, 0.014]], 5);
      g.ink('steel').tube([[2.66, 1.12, -1.12, 0.02], [2.66, 0.98, -1.12, 0.02], [2.72, 0.92, -1.12, 0.02], [2.76, 0.99, -1.12, 0.015]], 6);
      g.solid(true);
      // the door towards the steps, and two windows up the shaft
      g.push().turn(118).move(0, 0.6, 1.52);
      g.ink('teak', 0x2a5a6e, { age: 0.45 }).box(0, 0, 0.02, 0.86, 1.95, 0.16).ink('wash', WHITE, { age: 0.4 });
      g.both((g) => g.box(0.52, 0, 0.06, 0.16, 2.08, 0.24)).box(0, 1.96, 0.06, 1.2, 0.16, 0.26, { under: true });
      g.ink('bronze').ball(0.3, 0.95, 0.13, 0.04, 0.04, 0.04, 8).ink('concrete', 0xb8b0a2, { age: 0.6 }).box(0, -0.35, 0.65, 1.3, 0.2, 0.7);
      g.pop();
      for (const [a, y] of [[100, 4.6], [20, 6.6]]) g.push().turn(a).move(0, y, 1.38 - (y - 4.6) * 0.045).ink('lamp', 0xffc070, { p: 1 }).box(0, 0, 0, 0.42, 0.62, 0.1).ink('wash', WHITE).box(0, -0.08, 0.02, 0.6, 0.08, 0.2, { under: true }).pop(); // prettier-ignore
    }),
  ); // prettier-ignore

  // ---- the terrace: a wall round it towards the sea, slabs, the steps and the landing ----
  P.part('floor', { near: 160, far: 900, cast: false }, (g) => P.paving(g, [[-7.6, -6], [7.6, -6], [7.6, 7], [-7.6, 7]], { mat: 'slabs', y: 0.02 })); // prettier-ignore
  P.part('wall', { near: 200, close: 30, far: 1600 }, (g) => {
    g.ink('rock', 0x8c8274, { age: 0.6 });
    const wall = (x, z, w, d, up = 0.62) => g.box(x, -LEVEL - 0.5, z, w, LEVEL + 0.5 + up, d);
    wall(7.7, 0.5, 0.5, 13.4);
    wall(0, 7.2, 15.9, 0.5);
    wall(-2.4, -6.2, 10.8, 0.5);
    wall(7.3, -6.2, 0.9, 0.5);
    g.ink('concrete', 0xc8c0b0, { age: 0.5 });
    for (const [x, z, w, d] of [[7.7, 0.5, 0.62, 13.5], [0, 7.2, 16, 0.62], [-2.4, -6.2, 10.9, 0.62], [7.3, -6.2, 1.0, 0.62]]) g.box(x, 0.62, z, w, 0.09, d, { under: true }); // prettier-ignore
  });
  P.part('steps', { near: 160, close: 26, far: 900 }, (g) => {
    const [x, z0, z1] = STAIR, n = round(-FOOT / 0.17), d = (z1 - z0) / n; // prettier-ignore
    g.ink('concrete', 0xb4ab9c, { age: 0.65 });
    for (let i = 0; i < n; i++)
      g.box(x, FOOT - 0.7, z0 + d * (i + 0.5), 2.5, ((n - i - 0.5) * -FOOT) / n + 0.7, Math.abs(d) * 1.02);
    g.ink('rock', 0x8c8274, { age: 0.6 });
    for (const k of [-1, 1]) for (let i = 0; i < 10; i++) g.box(x + k * 1.42, FOOT - 0.8, z0 + ((z1 - z0) * (i + 0.5)) / 10, 0.36, (-FOOT * (10 - i)) / 10 + 1.05, (z0 - z1) / 10 + 0.02); // prettier-ignore
  });
  P.part('landing', { near: 160, close: 26, far: 1200 }, (g) => {
    const [x, z0, z1] = JETTY;
    jetty(g, [[x, z0], [x, z1 + 5]], FOOT, 2.2, { down: 5, rail: 0, every: 3 });
    jetty(g, [[x, z1 + 5.2], [x, z1]], FOOT, 5, { down: 7, rail: 0, every: 2.6 });
    g.ink('teak', 0x5a4634, { age: 0.6 });
    for (const [a, b] of [[2.4, 4.9], [2.4, 0.2], [-2.4, 4.9], [-2.4, 0.2]]) g.tube([[x + a, FOOT - 0.4, z1 + b, 0.12], [x + a, FOOT + 0.75, z1 + b, 0.11]], 8, { cap: true }); // prettier-ignore
  }); // prettier-ignore
  // storm lanterns up the way, so that one finds it on a night without the light
  const way = [[STAIR[0] + 1.42, 1.0, STAIR[1] - 0.6], [STAIR[0] - 1.42, -1.35, -13.4], [STAIR[0] + 1.42, -3.0, -20.6], [STAIR[0] - 2.2, FOOT, -28.6], [STAIR[0] + 1.02, FOOT, -36.5], [STAIR[0] - 1.02, FOOT, -46], [STAIR[0] + 2.4, FOOT + 0.75, JETTY[2] + 4.9], [STAIR[0] - 2.4, FOOT + 0.75, JETTY[2] + 0.2]]; // prettier-ignore
  P.copies('lanterns', { near: 60, close: 12, far: 500, solid: false }, (g) => {
    g.ink('metal', 0x8a3a2a, { age: 0.4 }).round([[0.09, 0], [0.095, 0.06], [0.05, 0.08]], 12).round([[0.05, 0.25], [0.07, 0.28], [0.035, 0.33], [0, 0.34]], 12);
    g.both((g) => g.tube([[0.085, 0.04, 0, 0.007], [0.095, 0.2, 0, 0.007], [0.05, 0.31, 0, 0.007]], 5));
    g.ink('lamp', 0xffb450, { p: 1 }).ball(0, 0.165, 0, 0.05, 0.085, 0.05, 9);
  }, way.map(([x, y, z], i) => [x, y, z, i * 50, 1.25])); // prettier-ignore
  way.forEach(([x, y, z], i) => P.lamp(x, y - 0.2, z, i > 5 ? 0.7 : 0.5, 0xffb060, { r: 9 }));

  // ---- the keeper's hut in the corner by the hill, his chair, his boots, his chillies ----
  P.part('hut', { near: 160, close: 22, far: 1400 }, (g) =>
    g.at(-4.9, 0, -3.6, 0, 1, (g) => {
      g.ink('wash', WHITE, { age: 0.55 }).box(0, 0, 0, 3.6, 2.45, 3.2);
      g.ink('metal', 0x9a5a44, { age: 0.6 }).push().move(0.2, 2.62, 0).tilt(0).box(0, 0, 0, 4.5, 0.09, 4.0, { under: true }).pop(); // prettier-ignore
      g.ink('concrete', 0xb8b0a2, { age: 0.6 }).box(0, -0.4, 0, 3.8, 0.55, 3.4);
      g.push().turn(90).move(0.5, 0, 1.81);
      g.ink('teak', 0x2a5a6e, { age: 0.45 }).box(0, 0.15, 0, 0.84, 1.95, 0.08).pop();
      g.push().turn(90).move(-0.75, 1.05, 1.81).ink('lamp', 0xffbe70, { p: 1 }).box(0, 0, 0, 0.8, 0.75, 0.05).ink('teak', 0x5a3c26).box(0, -0.06, 0.02, 0.96, 0.07, 0.12).box(0, 0.75, 0.02, 0.96, 0.07, 0.1).box(0, 0, 0.03, 0.05, 0.75, 0.06).pop(); // prettier-ignore
    }),
  ); // prettier-ignore
  P.part('things', { near: 40, close: 14, far: 160 }, (g) => {
    g.at(-2.5, 0, -4.9, 90, 1, (g) => jar(g, 0.9, 0x5c4032));
    for (let i = 0; i < 4; i++) g.at(-1.9 + i * 0.52, 0, 6.5, i * 40, 1, (g) => { jar(g, 0.32, [0x7a5038, 0x3f5a4a, 0x86624a, 0x50606c][i]); if (g.fine) for (let k = 0; k < 14; k++) { const a = noise(k + i * 20) * 6.3, r = 0.2 * noise(k + 5); g.ink('leaf', 0x4c7a34).tube([[0, 0.28, 0, 0.006], [r * cos(a), 0.5 + 0.2 * noise(k), r * sin(a), 0.03]], 4); if (k % 3 === 0) g.ink('plain', 0xd8341e).ball(r * cos(a), 0.47, r * sin(a), 0.014, 0.045, 0.014, 6); } }); // prettier-ignore
    g.at(1.6, 0, 6.2, 180, 1, (g) => bench(g, 1.8, 'teak', 0x6a4a30));
    if (!g.fine) return;
    // his chair, looking out
    g.at(5.6, 0, 3.4, 100, 1, (g) => {
      g.ink('teak', 0x6a4028, { age: 0.5 });
      for (const [a, b] of [[-0.26, -0.24], [0.26, -0.24], [-0.26, 0.24], [0.26, 0.24]]) g.tube([[a, 0, b, 0.022], [a, b < 0 ? 0.98 : 0.46, b * (b < 0 ? 1.25 : 1), 0.02]], 6); // prettier-ignore
      g.box(0, 0.43, 0, 0.58, 0.04, 0.54, { under: true });
      for (const y of [0.62, 0.76, 0.9]) g.box(0, y, -0.28, 0.54, 0.07, 0.025, { under: true });
      g.ink('cloth', 0x3a6a9a).box(0, 0.47, 0.02, 0.5, 0.05, 0.46);
    });
    for (const k of [0, 0.22]) g.at(-2.85, 0.02, -3.9 - k, 80, 1, (g) => g.ink('plain', 0x2c4a3a).round([[0.05, 0], [0.055, 0.04], [0.05, 0.3], [0.058, 0.31]], 12).ball(0, 0.045, 0.09, 0.05, 0.05, 0.12, 9)); // prettier-ignore
  });
  P.lamp(-2.5, 1.9, -3.3, 0.45, 0xffc080, { r: 9, spark: false });
  P.lamp(2.2, 2.4, 1.8, 0.28, 0xffc890, { r: 11, spark: false });
  // boulders where the terrace meets the sea
  const rocks = [];
  for (let i = 0; i < 46; i++) {
    const a = -1.2 + 2.7 * noise(i), r = 11 + 9 * noise(i + 50), x = r * cos(a), z = 1 + r * sin(a) * 1.1; // prettier-ignore
    if (hypot(x - STAIR[0], 0) < 4 && z < -5) continue;
    rocks.push([x, P.ground(x, z) - 0.25, z, 360 * noise(i + 9), 0.8 + 1.7 * noise(i + 21) ** 2]);
  }
  P.copies('rocks', { near: 120, close: 26, far: 900 }, (g) => {
    g.ink('rock', 0x6c665e, { age: 0.7 }).loft([[0.75, -0.7], [1.05, 0.05], [0.85, 0.55], [0.35, 0.85]], [[1, 0.12], [0.6, 0.85], [-0.35, 0.95], [-1, 0.3], [-0.75, -0.7], [0.35, -0.95]]);
  }, rocks); // prettier-ignore
  P.tree('coconut', 9.5, 9.5, 9, { lean: 60 });
  P.point({
    id: 'light', name: 'The light', local: 'ประภาคาร', x: -0.6, z: -0.5, r: 6, kind: 'view',
    about: {
      en: 'One flash to each side every eight seconds. The bulb goes up on a rope, and so does the keeper’s lunch.',
      th: 'กะพริบข้างละครั้งทุกแปดวินาที หลอดไฟขึ้นทางรอก ข้าวกลางวันของลุงก็ขึ้นทางเดียวกัน',
    },
  }); // prettier-ignore
}
