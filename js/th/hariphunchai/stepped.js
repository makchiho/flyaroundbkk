// The Suwanna chedi: a stepped tower of brick in the manner of old Hariphunchai, on every storey three niches to a side with a standing image, small spires
// on its corners. 21 m high; its widths are worked out from the 16 m of its foot on the open map.
import { bellShape, niche, rings } from '../kit/chedi.js';
import { buddha } from '../kit/figures.js';
import { indented, lotus, square } from '../kit/outline.js';
const BRICK = { p: 0.42, q: 0.5, age: 0.7 };
const FOOT = [[15.4, 0.7], [14, 1.7], [12.6, 1.2]]; // prettier-ignore
// width, height of each storey
const STOREYS = [[10.6, 3], [8.9, 2.65], [7.3, 2.3], [5.8, 1.95], [4.4, 1.6]]; // prettier-ignore
const base = FOOT.reduce((y, [, h]) => y + h, 0);
/** where the images stand: rows for P.copies, [x, y, z, turn, scale] */
export function images(X, Z) {
  const out = [];
  let y = base;
  for (const [w, h] of STOREYS) {
    for (let s = 0; s < 4; s++)
      for (const k of [-1, 0, 1]) {
        const a = (s * Math.PI) / 2, x = k * w * 0.29, z = w / 2 - 0.12; // prettier-ignore
        out.push([X + x * Math.cos(a) + z * Math.sin(a), y + h * 0.13, Z - x * Math.sin(a) + z * Math.cos(a), s * 90, h / 3]);
      }
    y += h;
  }
  return out;
}
/** one niche with its image, for a storey 3 m high */
export function image(g) {
  if (g.level === 0) {
    // from across the court: the pointed frame, the dark in it, a figure
    g.ink('stucco', undefined, { age: 0.65, glow: 0.8 }).plate([[-0.88, 0], [0.88, 0], [0.88, 1.3], [0, 2.3], [-0.88, 1.3]], 0.2, 0.3); // prettier-ignore
    g.ink('plain', 0x3a2a20).quad([-0.56, 0.18, 0.36], [0.56, 0.18, 0.36], [0.56, 1.5, 0.36], [-0.56, 1.5, 0.36]);
    return g.ink('stucco', undefined, { age: 0.6 }).box(0, 0.18, 0.4, 0.4, 1.1, 0.16).box(0, 1.28, 0.4, 0.2, 0.28, 0.16);
  }
  niche(g, 1.75, 2.15, 0.34, { skin: 'stucco', o: { age: 0.65, glow: 0.8 }, back: 0x3a2a20 });
  g.at(0, 0.18, 0.34, 0, 1, (g) =>
    buddha(g, 1.42, { pose: 'standing', hands: 'one', skin: 'stucco', base: 0.06, eyes: false, o: { age: 0.6 } }),
  );
}
export function stepped(g) {
  let y = 0;
  const brick = (o) => g.ink('brick', undefined, { ...BRICK, ...o });
  for (const [i, [w, h]] of FOOT.entries()) {
    brick({ q: 0.8 }).push().move(0, y, 0).courses(square(w), i === 1 ? lotus(h, 0.22) : [[0, 0], [0, h - 0.14], [0.07, h - 0.12], [0.07, h]]).pop(); // prettier-ignore
    y += h;
  }
  for (const [w, h] of STOREYS) {
    const e = w * 0.03;
    brick().push().move(0, y, 0).courses(square(w), [[e, 0], [e, h * 0.05], [0, h * 0.09], [0, h * 0.82], [e * 0.8, h * 0.85], [e * 0.8, h * 0.89], [e * 1.7, h * 0.93], [e * 1.7, h]]).pop(); // prettier-ignore
    // flat posts between the niches, and what is left of the small spires on the corners
    if (g.fine) {
      g.ink('stucco', undefined, { age: 0.7, glow: 0.8 });
      for (let s = 0; s < 4; s++) g.at(0, y, 0, s * 90, 1, (g) => { for (const x of [-0.465, -0.145, 0.145, 0.465]) g.box(x * w, h * 0.09, w / 2, w * 0.055, h * 0.73, 0.14); }); // prettier-ignore
    }
    y += h;
    const r = w * 0.036;
    if (g.shows(r)) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.at(a * w * 0.455, y, b * w * 0.455, 0, 1, (g) => (brick({ q: 0.3 }).courses(square(r * 3), lotus(r * 2.4, r * 0.4)), g.ink('stucco', undefined, { age: 0.7 }).round([[r * 1.2, r * 2.4], [r * 1.1, r * 3.4], [r * 0.6, r * 4.6], [r * 0.7, r * 5], [r * 0.3, r * 7], [0, r * 9.4]], 8))); // prettier-ignore
  }
  // the bell on its eight sides, and the spire
  brick().push().move(0, y, 0).courses(indented(3.1, 2, 0.14), lotus(0.8, 0.16)).pop(); // prettier-ignore
  y += 0.8;
  g.ink('stucco', 0xd8c8a4, { age: 0.6, glow: 0.8 }).round(bellShape(1.15, 1.6, 0.5, y, 0.5), 24);
  y += 1.6;
  g.ink('gold', undefined, { age: 0.35, glow: 0.9 }).push().move(0, y, 0).courses(square(1.05), lotus(0.32, 0.08)).pop(); // prettier-ignore
  g.round(rings(0.46, 0.14, 1.7, 8, y + 0.32, 0.6), 16).round([[0.14, y + 2], [0.2, y + 2.12], [0.1, y + 2.5], [0, y + 3.3]], 10); // prettier-ignore
  return y + 3.3;
}
