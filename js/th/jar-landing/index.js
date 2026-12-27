// The house stands with its back to the road; under the gutter four big jars for the rain, and between them the place where the fifth belongs.
import { stilt } from '../kit/houses.js';
import { dragonJar } from './jar.js';
export { place } from './place.js';
const JARS = [-3.3, -2.1, 0.3, 1.5]; // and the gap at -0.9
export function build(P) {
  P.part('house', { near: 90, close: 14, far: 350 }, (g) =>
    g.at(-1, 0, 5.4, 180, 1, (g) => stilt(g, { w: 6.4, l: 5, h: 1.5, veranda: 2 })),
  );
  P.part('stands', { near: 50, close: 12, far: 140 }, (g) => {
    for (const x of [...JARS, -0.9]) g.ink('laterite', 0x8a5a40).box(x, 0, 0, 1, 0.16, 1);
    g.ink('iron', 0x8a9094).tube([[-4.2, 2.35, 0.15, 0.06], [2.4, 2.25, 0.15, 0.06]], 8); // prettier-ignore
  });
  P.copies(
    'jars',
    { near: 60, close: 14, far: 200, solid: true },
    (g) => dragonJar(g, 1.15),
    JARS.map((x, i) => [x, 0.16, 0, 122 + i * 8]),
  );
  P.part('new jar', { near: 60, close: 14, far: 200 }, (g) => g.at(-0.9, 0.16, 0, 130, 1, (g) => { dragonJar(g, 1.15); g.ink('cloth', 0xd8506a).round([[0.5 * 0.83, 0.86], [0.46 * 0.83, 0.93], [0.41 * 0.83, 0.98]], 24); })); // prettier-ignore
  // two tables that are being laid
  P.copies('tables', { near: 45, close: 10, far: 130, solid: true }, (g) => {
    g.ink('cloth', 0xf6e0e6).round([[0.98, 0.02], [0.93, 0.35], [0.9, 0.74], [0.88, 0.76], [0, 0.76]], 28); // prettier-ignore
    g.ink('china', 0xf4f1e6);
    for (let i = 0; i < 6; i++) g.push().move(0.62 * Math.sin(i * 1.047), 0.76, 0.62 * Math.cos(i * 1.047)).round([[0.07, 0], [0.12, 0.02], [0.11, 0.022], [0, 0.012]], 12).pop(); // prettier-ignore
    g.ink('glass', 0x9ac0b0).round([[0.05, 0.76], [0.06, 0.9], [0.03, 1]], 10);
    for (let i = 0; i < 9; i++) g.ink('plain', [0xf0c8d0, 0xf6f1e6, 0xe89ab0][i % 3]).ball(0.09 * Math.sin(i * 2.4) * Math.sqrt(i / 9), 1.05 + 0.03 * (i % 3), 0.09 * Math.cos(i * 2.4) * Math.sqrt(i / 9), 0.045, 0.04, 0.045, 6); // prettier-ignore
  }, [[4.6, 0, -2.6], [6.4, 0, 0.4], [-6, 0, -2.4]]); // prettier-ignore
  P.tree('coconut', 7.6, 5.4, 9, { lean: -30 });
  P.tree('mango', -8, 4, 6);
  P.point({ id: 'jars', name: 'The fifth jar', local: 'โอ่งใบที่ห้า', x: -0.9, z: -3, r: 5, kind: 'view', about: 'Four caught the rain for eleven years. One was on its way.' }); // prettier-ignore
}
