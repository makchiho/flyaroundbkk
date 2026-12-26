// What a hundred monsoons and forty years of electricity have left on the fronts: drains, cables, meters, machines, plaster gone from the
// brick, ferns in the cracks, washing on the rail; and in the rain the water that comes off the eaves in strings.
import { M } from '../kit/mats.js';
const { sin, cos, PI, floor, max, min } = Math;
const any = (n, k = 0) => { const x = sin(n * 61.7 + k * 143.3) * 43758.5453; return x - floor(x); }; // prettier-ignore
const flake = (g, x, y, r, k, z = 0.012) => g.plate(Array.from({ length: 11 }, (_, j) => { const a = (j / 11) * 2 * PI, q = r * (0.55 + 0.6 * any(k + j, 3)); return [x + cos(a) * q, y + sin(a) * q * 0.8]; }), z, 0); // prettier-ignore

export function worn(g, H) {
  const { w, h1: y1, h2, seed: s } = H, y2 = y1 + h2, side = s % 2 ? 1 : -1, eaves = H.top === 'eaves'; // prettier-ignore
  g.solid(false);
  // plaster off the pillars, where the wet comes up and scooters lean; an old coat of paint, or the brick itself
  if (H.age > 0.3 || s % 3 === 0)
    for (let i = 0; i < 3; i++) {
      const m = i === 1 ? -side : side, x = m * (w / 2 - 0.24), y = [0.5, 0.75, y1 + 0.35][i], r = 0.13 + 0.09 * any(s, i); // prettier-ignore
      (g.ink('paint', 0xded2b8, { age: 0.7 }), flake(g, x, y, r * 1.45, s + i, 0.062));
      (g.ink('brick', 0x9a5a42, { p: 0.1 }), flake(g, x, y, r, s + i + 7, 0.066));
    }
  // the drain of the roof, down the seam between two houses
  g.ink('plain', [0x6a7a80, 0xa8a294, 0x5a4a40][s % 3]).tube([[w / 2 - 0.02, 0.15, 0.13, 0.045], [w / 2 - 0.02, y1 - 0.5, 0.13, 0.045], [w / 2 - 0.02, y1 + 0.1, 0.3, 0.045], [w / 2 - 0.02, y2 + 0.1, 0.3, 0.045]], g.close ? 8 : 5, { caps: false }); // prettier-ignore
  if (g.close)
    for (const y of [1.2, 2.6]) g.ink('metal', 0x4a4844, { age: 0.9 }).box(w / 2 - 0.02, y, 0.08, 0.16, 0.04, 0.14, { no: 'z' });
  // cables from house to house under the upper floor, pinned here and there
  g.ink('metal', 0x201f1e);
  for (let c = 0; c < (g.close ? 5 : 3); c++) {
    const y = y1 + 0.27 + c * 0.045, n = 4; // prettier-ignore
    g.tube(Array.from({ length: n * 2 + 1 }, (_, i) => [(i / (n * 2) - 0.5) * w, y - (i % 2 ? 0.05 + 0.09 * any(s + c, i) : 0), 0.19 + 0.012 * c, 0.011 + 0.004 * (c % 2)]), 3, { caps: false }); // prettier-ignore
  }
  // the meter in its case, a line up to the cables
  if (s % 5 < 3) {
    const x = -side * (w / 2 - 0.26);
    g.ink('metal', 0x8e9290, { age: 0.5 }).box(x, 2.35, 0.13, 0.22, 0.32, 0.14, { under: true }).ink('glass', 0x74868a).box(x, 2.47, 0.2, 0.13, 0.12, 0.01, { no: 'z' }).ink('metal', 0x201f1e).tube([[x, 2.67, 0.12, 0.012], [x + 0.03, 3.3, 0.1, 0.012], [x - 0.02, y1 + 0.28, 0.18, 0.012]], 3, { caps: false }); // prettier-ignore
  }
  // a machine that cools the room upstairs, its pipe and the streak it has drawn
  if (s % 4 === 1) {
    const x = side * (w / 2 - 0.62), y = y1 + 0.42; // prettier-ignore
    g.ink('metal', 0xcfccc0, { age: 0.7 }).box(x, y, 0.42, 0.8, 0.55, 0.3, { under: true }).ink('metal', 0x7a4a30, { age: 1 }).box(x - 0.3, y - 0.05, 0.28, 0.05, 0.05, 0.5, { under: true }).box(x + 0.3, y - 0.05, 0.28, 0.05, 0.05, 0.5, { under: true }); // prettier-ignore
    if (g.close) g.ink('plain', 0x262828).push().move(x - 0.12, y + 0.28, 0.575).tilt(90).round([[0.21, 0], [0, 0.004]], 14).pop(); // prettier-ignore
    g.ink('plain', 0xd8d2c0).tube([[x + 0.42, y + 0.3, 0.36, 0.025], [x + 0.5, y + 0.5, 0.2, 0.025], [x + 0.5, y + 1.5, 0.12, 0.025]], 5, { caps: false }); // prettier-ignore
  }
  // washing where people live above
  if (H.shop.live || s % 7 === 2) {
    const y = y1 + 2.0, z = 0.75, a = w * 0.32; // prettier-ignore
    g.ink('bamboo').tube([[-a, y, z, 0.018], [a, y, z, 0.018]], 5).tube([[-a, y, z, 0.014], [-a, y + 0.1, 0.02, 0.014]], 4).tube([[a, y, z, 0.014], [a, y + 0.1, 0.02, 0.014]], 4); // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const x = -a + 0.18 + (i * (2 * a - 0.36)) / 6, l = 0.45 + 0.4 * any(s, i), b = 0.15 + 0.06 * any(i, s), c = [0xe8e4d8, 0x2f5a8a, 0xc84a3a, 0xd8b040, 0x4a7a5a, 0xf0ece4, 0x8a5a8a][floor(any(s + i, 8) * 7)]; // prettier-ignore
      const Q = [[x - b, y - l, z], [x + b, y - l, z + 0.03], [x + b, y, z], [x - b, y, z]], p = [0.12, 0.12, 0, 0]; // prettier-ignore
      g.ink('cloth', c)
        .quad(...Q, { p })
        .quad(Q[1], Q[0], Q[3], Q[2], { p });
      if (i % 3 === 0) g.quad([x - b - 0.13, y - 0.26, z], [x + b + 0.13, y - 0.26, z], [x + b, y, z], [x - b, y, z]);
    }
  }
  // ferns and a young fig that have taken root under the cornice
  if (H.age > 0.34) for (let i = 0; i < 2; i++) { const x = (any(s, i + 20) - 0.5) * (w - 1), y = i ? y1 + 0.2 : y2 + (eaves ? -0.1 : 0.35); g.ink('leaf', 0x4f7a34).at(x, y, 0.16, 0, 1, (g) => { for (let j = 0; j < 6; j++) { const a = -80 + j * 32, l = 0.16 + 0.2 * any(s + j, i), t = (a * PI) / 180; g.tri([-0.03 * cos(t), 0.03 * sin(t), 0], [0.03 * cos(t), -0.03 * sin(t), 0], [l * sin(t), l * cos(t), 0.1 + 0.05 * (j % 2)]); } }); } // prettier-ignore
  // the rain that runs from the edge of the roof (SKIN): nothing is there while it is dry
  const z = eaves ? 0.66 : 0.4, y = eaves ? y2 + 0.05 : y1 + 0.02; // prettier-ignore
  g.ink('plain', 0xffffff, { q: 1, seed: (s * 0.173) % 1 }).quad([-w / 2, 0.02, z], [w / 2, 0.02, z], [w / 2, y, z], [-w / 2, y, z], { E: false }); // prettier-ignore
  g.solid(true);
}
export const SKIN = {
  glsl: `#define PLAIN ${M.plain}`,
  main: `
  if (id == PLAIN && vX.y > .9) {
    // strings of water, thicker where a channel of the tiles ends; they break into drops as they fall
    float heavy = smoothstep(.12, .7, uRain), x = vW.x * 5.2, c = floor(x), r = fract(sin(c * 12.99 + seed * 91.7) * 43758.5), y = vL.y;
    float beat = uTime * (1.1 + .5 * r) + r * 9., fall = fract(y * (.42 + .2 * r) + beat);
    float whole = smoothstep(.35, .9, heavy * (.55 + .6 * r)), dash = mix(smoothstep(.78, .92, fall) * smoothstep(1., .95, fall), .55 + .45 * ns(vec2(x * .02, y * .10 + beat * .5)).r, whole);
    float bead = .35 + .65 * smoothstep(.35, .75, ns(vec2(x * .02 + r, y * .22 + beat * 1.4)).g), wide = max(px * 1.6, (.0035 + .006 * whole * r) * bead), d = abs(fract(x) - .5 - .10 * sin(y * 1.3 + beat * .7 + r * 6.) * r) / 5.2;
    float a = heavy * step(.25, r) * dash * smoothstep(wide, wide * .3, d) * min(1., .012 / max(px * 1.6, .001)) * mix(.55, 1., bead);
    if (a < g0 * .9 + .05) discard;
    alb = vec3(.36, .40, .42) * (.5 + bead); ro = .05; ao = 1.;
  }`,
};
void [max, min];
