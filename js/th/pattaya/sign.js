// The name of the city in tall letters on the slope of Pratumnak hill, looking over the bay. Places of the letters after the open map; how high they
// stand (10 m) is worked out from their width there. Letters drawn here, plain capitals and a round hand for the last word.
import { COPY } from '../kit/mats.js';
import { clock } from '../../play/online/clock.js';
const { atan2, sin, cos, PI, hypot, min, max } = Math;
export const TOP = 48; // metres above the sea of the ledge they stand on
const H = 10;
const arc = (x, y, r, k, a, b, n = 9) => Array.from({ length: n }, (_, i) => { const t = ((a + ((b - a) * i) / (n - 1)) * PI) / 180; return [x + r * cos(t), y + r * k * sin(t)]; }); // prettier-ignore
const GLYPH = {
  P: { p: [[-3.6, 0], [-1.3, 0], [-1.3, 3.7], ...arc(0.55, 6.85, 3.05, 1.03, -90, 90), [-3.6, H]], h: [[-1.3, 5.75], ...arc(0.45, 6.85, 1.05, 1.05, -90, 90, 6), [-1.3, 7.95]] }, // prettier-ignore
  A: { p: [[-4.2, 0], [-1.75, 0], [-1.1, 2.1], [1.1, 2.1], [1.75, 0], [4.2, 0], [1.25, H], [-1.25, H]], h: [[-0.6, 4], [0.6, 4], [0, 6.6]] }, // prettier-ignore
  T: {
    p: [
      [-1.2, 0],
      [1.2, 0],
      [1.2, 7.7],
      [3.9, 7.7],
      [3.9, H],
      [-3.9, H],
      [-3.9, 7.7],
      [-1.2, 7.7],
    ],
  },
  Y: {
    p: [
      [-1.2, 0],
      [1.2, 0],
      [1.2, 4],
      [4.1, H],
      [1.4, H],
      [0, 6.6],
      [-1.4, H],
      [-4.1, H],
      [-1.2, 4],
    ],
  },
};
// the last word is written with a broad pen: strokes of points
const CITY = [
  arc(-4.6, 3.6, 2.9, 1.1, 52, 312, 16),
  [[-0.6, 0.5], [-0.35, 3.0], [-0.1, 4.6]],
  [[1.0, 7.8], [1.3, 3.0], ...arc(2.5, 1.75, 1.2, 1, 180, 300, 6)],
  [[0.1, 5.0], [3.2, 5.2]],
  [[4.2, 4.9], [4.4, 2.4], ...arc(5.6, 1.9, 1.2, 1, 180, 350, 7), [7.5, 4.9]],
  [[7.5, 4.9], [7.0, 0.4], [6.0, -1.0], [4.4, -0.7]],
]; // prettier-ignore
// from the south-east, where the word begins, to the north-west
const PLACES = [['P', -416, 41], ['A', -424.2, 28.9], ['T', -433.3, 15.8], ['T', -441.3, 4.1], ['A', -449.8, -8.6], ['Y', -459.0, -21.8], ['A', -468.0, -34.8], ['CITY', -481.2, -54.4]]; // prettier-ignore
const dx = -481.2 + 416, dz = -54.4 - 41, l = hypot(dx, dz); // prettier-ignore
export const FACE = (atan2(-dz / l, dx / l) * 180) / PI; // they look to the north-east, over the bay
const ahead = [sin((FACE * PI) / 180), cos((FACE * PI) / 180)];
/** a point t metres along the row of letters from its first, out metres in front of it */
export const ledge = (t, out = 0) => [-416 + (dx / l) * t + ahead[0] * out, 41 + (dz / l) * t + ahead[1] * out];

export function sign(P) {
  const half = (list, name) =>
    P.part(name, { near: 300, close: 40 }, (g) => {
      for (const [c, x, z] of list)
        g.at(x, TOP + 0.9, z, FACE, 1, (g) => {
          const w = c === 'CITY' ? 8 : 4;
          g.base(TOP);
          // two walls of concrete under it, a frame of steel behind
          g.ink('concrete', 0xb4aea2, { age: 0.6 }).box(0, -2.4, -0.4, w * 2 + 0.6, 2.35, 1.7);
          g.ink('steel', 0x9aa0a4);
          for (const e of c === 'CITY' ? [-6, -2, 2, 6] : [-2.4, 2.4]) {
            g.beam([e * 0.9, 0, -1.0], [e * 0.6, H * 0.72, -0.75], 0.16).beam([e, -0.4, -3.4], [e * 0.6, H * 0.7, -0.8], 0.16);
            if (g.fine) for (let i = 1; i < 5; i++) g.beam([e * 0.95, i * 1.35, -1.0], [e * 0.95, i * 1.3, -3.4 + i * 0.52], 0.08); // prettier-ignore
          }
          g.ink('concrete', 0xb4aea2, { age: 0.6 }).box(0, -2.4, -3.4, w * 1.6, 2.2, 0.8);
          // white faces, their edge in the blue of the bay
          const skin = () => g.ink('paint', 0xf6f5f0, { age: 0.18, glow: 1 });
          if (c !== 'CITY') {
            const { p, h } = GLYPH[c];
            skin().plate(p, -0.1, 1.1, { holes: h ? [h] : [], rim: false });
            g.ink('paint', 0x2a78b0, { age: 0.25, glow: 0.7 }).plate(p, -0.1, 1.04, { holes: h ? [h] : [] });
          } else
            for (const L of CITY) {
              const O = pen(L, 0.72);
              skin().plate(O, -0.1, 1.1, { rim: false });
              g.ink('paint', 0x2a78b0, { age: 0.25, glow: 0.7 }).plate(O, -0.1, 1.04);
            }
          if (c === 'CITY') g.ink('paint', 0xf6f5f0, { age: 0.18, glow: 1 }).at(0.05, 6.5, 0, 0, 1, (g) => g.push().tilt(90).round([[0, -0.6], [0.8, -0.6], [0.8, 0.5], [0, 0.5]], 14).pop()); // prettier-ignore
        });
    });
  half(PLACES.slice(0, 4), 'letters PATT');
  half(PLACES.slice(4), 'letters AYA City');
  // tubes of light round every letter: they go through the colours together, a little later from letter to letter
  const sets = Object.keys({ ...GLYPH, CITY: 1 }).map((c) => {
    const at = PLACES.map((p, i) => [...p, i]).filter((p) => p[0] === c),
      rows = at.map(([, x, z]) => [x, TOP + 0.9, z, FACE, 1, 0xffffff]),
      loops = c === 'CITY' ? CITY.map((L) => pen(L, 0.72)) : [GLYPH[c].p, ...(GLYPH[c].h ? [GLYPH[c].h] : [])];
    const set = P.copies('light ' + c, { near: 300, far: 4000 }, (g) => {
      g.solid(false).ink('neon', COPY, { glow: 1 });
      for (const L of loops) {
        if (g.fine) g.tube([...L, L[0], L[1]].map(([x, y]) => [x, y, 0.52, 0.07]), 5, { caps: false });
        else for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; g.quad([a[0], a[1] - 0.1, 0.56], [b[0], b[1] - 0.1, 0.56], [b[0], b[1] + 0.1, 0.56], [a[0], a[1] + 0.1, 0.56], { E: false }); } // prettier-ignore
      }
    }, rows); // prettier-ignore
    return { set, rows, at };
  });
  let last = -1;
  P.tick(() => {
    const t = floor10(clock.time());
    if (t === last) return;
    last = t;
    for (const { set, rows, at } of sets) at.forEach((p, i) => set.set(i, [...rows[i].slice(0, 5), hue(t / 40 - p[3] * 0.035)]));
  });
  // the ledge in front of them, with a rail
  P.part('ledge', { near: 160, close: 18 }, (g) => {
    P.paving(g, [ledge(-10, 1.2), ledge(-10, 5.4), ledge(126, 5.4), ledge(126, 1.2)], { mat: 'slabs', colour: 0xb4ab9c, ink: { age: 0.5 }, y: TOP, lift: 0.06 }); // prettier-ignore
    if (!g.fine) return;
    const n = 34;
    for (let i = 0; i < n; i++) {
      const [x, z] = ledge(-10 + (i + 0.5) * 4, 5.3);
      g.at(x, TOP, z, FACE, 1, (g) => {
        g.ink('paint', 0xf0eee6, { age: 0.4 }).box(-1.9, 0, 0, 0.16, 1.1, 0.16);
        for (const y of [0.55, 1.05]) g.box(0, y, 0, 4, 0.07, 0.07, { under: true });
      });
    }
  });
}
const floor10 = (t) => Math.floor(t * 5) / 5;
/** a colour of the rainbow, 0..1, never dim */
export function hue(h) {
  const f = (k) => {
    const x = (((h + k) % 1) + 1) % 1;
    return Math.round(255 * min(1, max(0.12, Math.abs(x * 6 - 3) - 1)));
  };
  return (f(0) << 16) | (f(2 / 3) << 8) | f(1 / 3);
}
// the outline of a stroke of the pen, r to either side
function pen(L, r) {
  const A = [], B = []; // prettier-ignore
  L.forEach((p, i) => {
    const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], q = hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / q) * r, ny = ((b[0] - a[0]) / q) * r; // prettier-ignore
    A.push([p[0] + nx, p[1] + ny]);
    B.unshift([p[0] - nx, p[1] - ny]);
  });
  return [...A, ...B];
}
