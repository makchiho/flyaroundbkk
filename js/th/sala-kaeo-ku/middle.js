// The figures of three to six metres that fill the lawns between the great ones. In the park they stand close together; which one stands where, and
// what each looks like, is free: nothing here was measured or drawn after one particular figure.
import { buddha } from '../kit/figures.js';
import { belly, cement, crown, folk, fourfold, idol, serpent, tusker } from './cement.js';
const { sin, cos, PI, max, min, hypot, atan2 } = Math;
const on = (g, y, f) => { g.push().move(0, y, 0); f(g); g.pop(); }; // prettier-ignore
/** one after the other: name, how high with its plinth, how it is made */
export const middle = (plinth) => [
  ['serpent and god', (g) => {
    plinth(g, 0.95, 1.2, 8, 1);
    on(g, 1.2, (g) => {
      const arms = [[[0.2, 0.66, 0.05], [0.07, 0.7, 0.15]], [[0.24, 0.8, 0], [0.27, 0.97, 0.04]]]; // prettier-ignore
      idol(g, 3.1, { key: 'mid a', arms, spire: 1.9, k: 2 });
      // a hood of cement behind the head, scalloped
      cement(1, 0.95)(g, 'hair').sheet((u, v) => { const a = (u - 0.5) * PI * 1.3, r = v * (0.72 + 0.08 * Math.abs(cos(u * 7 * PI))); return [sin(a) * r, 2.8 + cos(a) * r * 1.2, -0.28 + 0.12 * v * v]; }, g.sides(35, 14), 2, { thick: 0.12 }); // prettier-ignore
    });
  }],
  ['four faces, seated', (g) => {
    plinth(g, 1.35, 1.5, 12, 2);
    on(g, 1.5, (g) => idol(g, 2.7, { key: 'mid b', seated: true, k: 0, arms: [[[0.3, 0.44, 0.06], [0.2, 0.26, 0.24]], [[0.33, 0.6, 0], [0.36, 0.8, 0.08]]], top: fourfold(0, 1.5) })); // prettier-ignore
  }],
  ['small elephant head', (g) => {
    plinth(g, 1.3, 1.1, 8, 3);
    on(g, 1.1, (g) => idol(g, 2.6, { key: 'mid c', seated: true, belly: 0.17, k: 1, arms: [[[0.3, 0.42, 0.06], [0.22, 0.28, 0.26]], [[0.36, 0.56, 0], [0.38, 0.78, 0.08]]], top: (g, h) => (g.move(0, -h * 0.16, h * 0.1), tusker(g, h * 1.15, 1)) })); // prettier-ignore
  }],
  ['serpent that rises', (g) => {
    plinth(g, 1.25, 0.7, 12, 0);
    const n = g.sides(18, 9), C = [], ink = cement(1, 0.8); // prettier-ignore
    for (let i = 0; i <= 2 * n; i++) { const t = i / n, a = t * 2 * PI + 2.6, R = 0.92 - 0.2 * t; C.push([R * sin(a), 0.95 + 0.46 * t, R * cos(a), 0.3]); } // prettier-ignore
    ink(g, 'skin').tube(C, g.sides(11, 6));
    const L = [[0, 1.6, -0.45, 0.3], [0, 2.6, -0.62, 0.33], [0, 3.7, -0.4, 0.3], [0, 4.45, 0.0, 0.26]]; // prettier-ignore
    ink(g, 'skin').tube(L, g.sides(11, 6), { smooth: 3 });
    belly(g, L, 2);
    on(g, 4.25, (g) => (g.move(0, 0, 0.2).tilt(8), serpent(g, 1.15, 2)));
  }],
  ['one who walks', (g) => {
    plinth(g, 0.95, 1.0, 16, 3);
    on(g, 1.0, (g) => buddha(g, 3.6, { pose: 'standing', hands: 'one', skin: cement(3, 0.7), manner: 'sukhothai', flame: 1.8 }));
  }],
  ['teacher and pupils', (g) => {
    cement(2, 0.9)(g, 'skin').box(0, -0.4, 0, 3.6, 0.85, 2.6).box(0, 0.45, -0.55, 1.7, 0.7, 1.3);
    on(g, 1.15, (g) => (g.move(0, 0, -0.5), buddha(g, 1.9, { pose: 'meditation', skin: cement(0, 0.7), manner: 'sukhothai' })));
    for (const x of [-1.15, 1.15]) on(g, 0.45, (g) => (g.move(x, 0, 0.7).turn(180 - x * 18), folk(g, 1.6, { key: 'pray', pose: 'kneel', arms: [[0.16, 0.24, 0.07], [0.015, 0.31, 0.15]], k: 1 }))); // prettier-ignore
    if (g.level) on(g, 3.1, (g) => (g.move(0, 0, -1), crown(g, 0.16, 0.5, 1)));
  }],
]; // prettier-ignore
/** Fills the lawns: again and again the emptiest spot, until none is emptier than `gap` metres round. taken: [x, z, r]; ways: lines to keep 3 m off.
 *  -> [[x, z, turn towards the nearest path], ...] */
export function fill(park, taken, ways, gap) {
  const T = taken.map((t) => [...t]), out = [], spots = []; // prettier-ignore
  const [x0, x1] = [0, 1].map((i) => (i ? max : min)(...park.map((p) => p[0]))), [z0, z1] = [0, 1].map((i) => (i ? max : min)(...park.map((p) => p[1]))); // prettier-ignore
  const way = (x, z) => {
    let d = 1e9, at = null; // prettier-ignore
    for (const w of ways)
      for (let i = 1; i < w.length; i++) {
        const [a, b] = w[i - 1], u = w[i][0] - a, v = w[i][1] - b, t = min(1, max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))), e = hypot(x - a - u * t, z - b - v * t); // prettier-ignore
        if (e < d) ((d = e), (at = [a + u * t, b + v * t]));
      }
    return [d, at];
  };
  const inside = (x, z) => park.reduce((a, [px, pz], i) => { const [qx, qz] = park[(i + 1) % park.length]; return pz > z !== qz > z && x < px + ((z - pz) / (qz - pz)) * (qx - px) ? !a : a; }, false); // prettier-ignore
  for (let x = x0 + 5; x < x1 - 4; x += 1.7)
    for (let z = z0 + 5; z < z1 - 4; z += 1.7) {
      const [d, at] = way(x, z);
      if (d < 3.4 || ![[4, 0], [-4, 0], [0, 4], [0, -4]].every(([a, b]) => inside(x + a, z + b))) continue; // prettier-ignore
      spots.push([
        x,
        z,
        (atan2(at[0] - x, at[1] - z) * 180) / PI,
        Math.min(d - 1.5, ...T.map((t) => hypot(x - t[0], z - t[1]) - t[2])),
      ]);
    }
  for (;;) {
    const best = spots.reduce((a, s) => (s[3] > a[3] ? s : a));
    if (best[3] < gap) return out;
    out.push(best.slice(0, 3));
    for (const s of spots) s[3] = min(s[3], hypot(s[0] - best[0], s[1] - best[1]) - 1.5);
  }
}
