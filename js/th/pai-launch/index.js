// Eight pegs with numbers beside the run, and a board where the ninth would be; a windsock, two long banners, a bench, and a wing laid out to dry.
import { bench, tung } from '../kit/parts.js';
export { place } from './place.js';
const { sin, cos, PI } = Math,
  STEP = 2.1; // metres between the pegs
export function build(P) {
  const y = (x, z) => P.ground(x, z);
  P.part('pegs', { near: 120, solid: false }, (g) => {
    for (let i = 1; i <= 8; i++) {
      const z = 1 - i * STEP;
      g.at(-2.9, y(-2.9, z) - 0.05, z, 24, 1, (g) => {
        g.ink('teak', 0x6a4426, { age: 0.5 }).box(0, 0, -0.03, 0.07, 0.62, 0.05);
        P.sign(g.move(0, 0.4, 0), ['๑๒๓๔๕๖๗๘'[i - 1], String(i)], 0.34, 0.34, { back: 0xf2e6c8, ink: 0xb03a24 });
      });
    }
  });
  P.part('board', { near: 160 }, (g) => {
    const z = 1 - 9 * STEP;
    g.at(-3.3, y(-3.3, z) - 0.1, z, 24, 1, (g) => {
      g.ink('teak', 0x5a3a20, { age: 0.5 }).both((g) => g.box(0.86, 0, -0.05, 0.09, 1.55, 0.08));
      P.sign(g.move(0, 0.72, 0), ['ก้าวที่เก้า ไม่มีพื้น', 'NO GROUND FOR THE NINTH'], 1.9, 0.62, { back: 0x2f5a48, ink: 0xf6e8c0 });
    });
  });
  P.part('rest', { near: 160 }, (g) => {
    g.at(6.6, y(6.6, 4), 4, -62, 1, (g) => bench(g, 1.8, 'teak', 0x7a5230));
    // a kettle and two cups stand on it
    g.at(6.6, y(6.6, 4) + 0.44, 4, -62, 1, (g) => {
      g.ink('metal', 0x3a6a8a, { age: 0.3 }).round([[0.075, 0], [0.09, 0.05], [0.085, 0.12], [0.04, 0.16], [0.015, 0.19]], 12); // prettier-ignore
      for (const x of [0.22, 0.34]) g.at(x, 0, 0.06, 0, 1, (g) => g.ink('metal', 0xe8e4da).round([[0.025, 0], [0.034, 0.06], [0.03, 0.06], [0.022, 0.01]], 10)); // prettier-ignore
    });
    for (const s of [-1, 1]) g.at(s * 8.5, y(s * 8.5, -13) - 0.2, -13, s * 12, 1, (g) => tung(g, 6.4, 0.5, s < 0 ? 0xf0b43a : 0xe4572e)); // prettier-ignore
  });
  // a second wing, spread on the grass until the dew is off it
  P.part('wing', { near: 200, solid: false }, (g) => {
    const L = 9.6,
      C = 2.3;
    for (let k = 0; k < 6; k++) {
      const a = k / 6;
      g.ink('cloth', [0xe4572e, 0xf2b134, 0xf6efe0, 0x2a9d8f][[0, 1, 2, 2, 1, 0][k]]);
      g.sheet(
        (u, v) => {
          const s = (a + u / 6 - 0.5) * 2, // -1 to 1 along the span
            x = -9.4 + s * 1.7 + (0.5 - v) * C * 0.98 * (1 - 0.35 * s * s),
            z = 5 + (s * L) / 2;
          return [x, y(x, z) + 0.05 + 0.09 * sin(v * PI) * (0.6 + 0.4 * cos(s * 40)) , z]; // prettier-ignore
        },
        8,
        6,
        { thick: 0.01 },
      );
    }
  });
  P.part('mast', { near: 200 }, (g) => g.ink('metal', 0xe8e4da).tube([[8.2, y(8.2, -4) - 0.2, -4, 0.04], [8.2, y(8.2, -4) + 5.2, -4, 0.025]], 8)); // prettier-ignore
  P.moves(
    'windsock',
    { at: [8.2, y(8.2, -4) + 5.1, -4], far: 260 },
    (g) => {
      for (let i = 0; i < 5; i++) {
        const r = (k) => 0.24 - 0.025 * k;
        g.ink('cloth', i % 2 ? 0xf6efe0 : 0xe4572e);
        g.tube([[0, -i * 0.07, 0.1 + i * 0.42, r(i)], [0, -(i + 1) * 0.07, 0.1 + (i + 1) * 0.42, r(i + 1)]], 12, { caps: false }); // prettier-ignore
      }
    },
    (o, t) => {
      const a = t % 600;
      o.rotation.y = 0.35 * sin((a * PI) / 10) + 0.14 * sin((a * PI) / 3);
      o.rotation.x = 0.32 + 0.12 * sin((a * PI) / 5);
    },
  );
  P.point({ id: 'pai-launch', name: 'The eight steps', local: 'แปดก้าว', x: 0, z: 0, r: 8, kind: 'view', about: 'Pegs numbered one to eight, and then the valley.' }); // prettier-ignore
}
