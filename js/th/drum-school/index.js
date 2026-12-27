// One long classroom house with a veranda, the flagpole, a floor of concrete; drawn-on lines for hopscotch and football at once.
import { flag, drum } from '../kit/parts.js';
export { place } from './place.js';
export function build(P) {
  P.part('house', { near: 100, close: 16, far: 450 }, (g) =>
    g.at(0, 0, -8, 0, 1, (g) => {
      g.ink('concrete', 0xb8b2a4).box(0, 0, 0.6, 21, 0.45, 7);
      g.ink('wash', 0xf0e2b8, { age: 0.4 }).box(0, 0.45, -0.9, 20, 2.9, 4);
      g.ink('wash', 0x3a7a9a, { age: 0.4 }).box(0, 0.45, 1.11, 20.02, 0.8, 0.03);
      for (let i = 0; i < 4; i++) {
        const x = -7.5 + i * 5;
        g.ink('teak', 0x3a6a8a, { age: 0.3 }).box(x - 1.5, 0.45, 1.13, 0.95, 2.15, 0.07);
        for (const u of [0.1, 1.15])
          g.ink('teak', 0xf4f0e4)
            .box(x + u, 1.35, 1.12, 0.95, 1.2, 0.05)
            .ink('glass', 0x3a4a4a)
            .box(x + u, 1.42, 1.14, 0.83, 1.06, 0.05);
        P.sign(g.push().move(x - 1.5, 2.86, 1.16), [`ป.${i + 1}`, `CLASS ${i + 1}`], 0.9, 0.3, {
          back: 0xf6f0dc,
          ink: 0x24406a,
          thick: 0.03,
        });
        g.pop();
      }
      for (let i = 0; i < 9; i++) g.ink('wash', 0xf6f1e4).box(-9.8 + i * 2.45, 0.45, 3.7, 0.16, 2.75, 0.16);
      g.ink('iron', 0x3a6a9a, { age: 0.5 });
      g.quad([-11, 3.02, 4.6], [11, 3.02, 4.6], [11, 4.9, -0.6], [-11, 4.9, -0.6], { two: true }).quad([11, 3.25, -3.9], [-11, 3.25, -3.9], [-11, 4.9, -0.6], [11, 4.9, -0.6], { two: true }); // prettier-ignore
      g.ink('wash', 0xf0e2b8);
      for (const s of [-1, 1]) g.tri([s * 10, 3.35, -2.9], [s * 10, 3.35, 1.1], [s * 10, 4.85, -0.6], { two: true }); // prettier-ignore
      P.sign(g.push().move(0, 3.35, 4.66), ['โรงเรียนบ้านกลอง', 'BAAN KLONG SCHOOL'], 6.4, 0.75, {
        back: 0x24406a,
        ink: 0xf6e6b0,
        thick: 0.05,
      });
      g.pop();
    }),
  );
  P.part('floor', { near: 60, far: 250, solid: 'floor', cast: false }, (g) => {
    g.ink('concrete', 0xbab4a6, { age: 0.6 }).box(0, -0.4, 2.8, 24, 0.44, 13);
    if (!g.fine) return;
    g.ink('plain', 0xf4f0e2, { age: 0.6 });
    for (const [x, z, w, l] of [[0, -3, 20, 0.08], [0, 8.6, 20, 0.08], [-10, 2.8, 0.08, 11.6], [10, 2.8, 0.08, 11.6], [0, 2.8, 0.08, 11.6]]) g.flat([[x - w / 2, z - l / 2], [x + w / 2, z - l / 2], [x + w / 2, z + l / 2], [x - w / 2, z + l / 2]], 0.052); // prettier-ignore
  });
  P.part('pole', { near: 60, far: 260 }, (g) => {
    g.ink('wash', 0xf0ece0).box(8.6, 0, -1.6, 1.7, 0.35, 1.7).box(8.6, 0.35, -1.6, 1, 0.3, 1);
    g.at(8.6, 0.65, -1.6, 15, 1, (g) => flag(g, 7, 1.8, [[0xa8202c, 1], [0xf4f2ec, 1], [0x24305e, 2], [0xf4f2ec, 1], [0xa8202c, 1]])); // prettier-ignore
  });
  P.part('great drum', { near: 60, close: 14, far: 200 }, (g) => g.at(0, 0.04, 0.6, 0, 1, (g) => drum(g, 1.15)));
  P.tree('rain', -14.5, 5, 9);
  P.point({ id: 'yard', name: 'The school yard', local: 'ลานโรงเรียน', x: 0, z: 3.2, r: 6, kind: 'view', about: 'Recess is announced on a drum.' }); // prettier-ignore
}
