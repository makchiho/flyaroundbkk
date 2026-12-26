// All materials side by side: a wall, a ball and a slope of each, new on the left half and old on the right
import { TABLE } from '../kit/mats.js';
export { place } from './place.js';
export function build(P) {
  const names = Object.keys(TABLE).filter((k) => k !== 'water' && k !== 'sign'),
    W = 9;
  names.forEach((k, i) => {
    const x = ((i % W) - (W - 1) / 2) * 3.4,
      z = -Math.floor(i / W) * 5;
    if (i % 2 === 0)
      P.part('row ' + i, { solid: false }, (g) =>
        [0, 1].forEach((j) => {
          const n = names[i + j];
          if (!n) return;
          const X = (((i + j) % W) - (W - 1) / 2) * 3.4,
            Z = -Math.floor((i + j) / W) * 5,
            roof = ['tile', 'scale', 'pantile', 'shingle', 'iron', 'thatch'].includes(n),
            o = {
              p: roof ? 0.35 : n === 'brick' ? 0.45 : n === 'cloth' ? 0.4 : 0,
              q: roof ? 1 / 255 : n === 'brick' ? 0.7 : 0,
              glow: 1,
            };
          g.at(X, 0, Z, 0, 1, (g) => {
            g.ink(n, undefined, { ...o, age: 0.05 }).box(-0.75, 0, 0, 1.5, 2, 0.4);
            g.ink(n, undefined, { ...o, age: 0.9 }).box(0.75, 0, 0, 1.5, 2, 0.4);
            g.ink(n, undefined, { ...o, age: 0.05 }).ball(-0.75, 0.45, 1.1, 0.45, 0.45, 0.45, 24);
            g.ink(n, undefined, { ...o, age: 0.6 }).quad([0.05, 0.05, 1.9], [1.5, 0.05, 1.9], [1.5, 0.9, 0.5], [0.05, 0.9, 0.5]);
            P.sign(g.push().move(0, 2.05, 0.1), n, 1.6, 0.35);
            g.pop();
          });
        }),
      );
    (void x, z);
  });
}
