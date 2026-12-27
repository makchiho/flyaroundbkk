// Wat Chedi Chet Thaeo and Wat Nang Phaya: towers with a cell under a bell or five spires, the image under the hood of the naga, the wall of stucco vines.
import { indented, lotus, square, step } from '../kit/outline.js';
import { dice } from '../kit/ruins.js';
import { bellChedi, brick, image } from '../sukhothai-mahathat/forms.js';
import { LATERITE, lime, stone } from './guard.js';
const { sin, cos, PI, max } = Math;
const put = (g, y, plan, prof) => g.push().move(0, y, 0).courses(plan, prof).pop();

/** the leaf-shaped arch of a niche, w wide and h high, standing d before a wall at z = 0, a real opening with a back painted dark; f draws what stands in it, floor at 0 */
export function arch(g, w, h, d, { p = 0.85, back = 0x5c5042, inside } = {}) {
  const a = w * 0.36, s = h * 0.5, N = g.fine ? 7 : 3, Q = [], F = []; // prettier-ignore
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    Q.push([a * (1 - t) ** 0.6, s + h * 0.26 * t ** 0.8]);
    F.push([w * 0.5 * (1 - t) ** 0.72 + 0.001, h * 0.58 + h * 0.42 * t ** 1.2]);
  }
  const mirror = (L) => L.slice(0, -1).reverse().map(([x, y]) => [-x, y]); // prettier-ignore
  brick(g, p, 0.15);
  g.plate([[w * 0.5, 0], ...F, ...mirror(F), [-w * 0.5, 0]], d / 2, d, { holes: [[[a, 0.02], ...Q, ...mirror(Q), [-a, 0.02]]], back: false }); // prettier-ignore
  lime(g, 0.85, back).quad([-a, 0, 0.03], [a, 0, 0.03], [a, h * 0.78, 0.03], [-a, h * 0.78, 0.03], { ao: 0.45 }); // prettier-ignore
  if (g.fine) {
    // the vine of stucco that edges the gable, and its flames
    lime(g, 0.7);
    g.both((g) => g.tube([[w * 0.5, h * 0.56, d], ...F.map(([x, y]) => [x * 1.03, y * 1.01, d])], 5, { r: w * 0.035 })); // prettier-ignore
    if (g.shows(0.1)) for (const [x, y] of F.slice(1, -1)) for (const s of [-1, 1]) g.at(s * x * 1.04, y, d - 0.02, 0, 1, (g) => (g.roll(-s * 38), g.plate([[-w * 0.05, 0], [w * 0.05, 0], [w * 0.035, w * 0.08], [0, w * 0.17], [-w * 0.035, w * 0.08]], 0, 0.05))); // prettier-ignore
    if (inside) g.at(0, 0.02, d * 0.5, 0, 1, inside);
  }
  return g;
}
/** A tower of about 11.5 m on a foot 5 m wide: steps, a lotus base, a cell with an arch on each side, two roofs that draw in, then a bell or five of them.
 *  figure(g, side): what stands in the arches, 0 front, 1 right, 2 back, 3 left; false: nothing there */
export function cellTower(g, { five = false, figure, p = 0.65, deep = 0.55 } = {}) {
  brick(g, p * 0.5, 0.5);
  put(g, 0, square(5), step(0.38, 0));
  put(g, 0.38, square(4.5), step(0.34, 0));
  brick(g, p, 0.3);
  put(g, 0.72, indented(3.7, 1, 0.1), lotus(1.15, 0.28));
  put(g, 1.87, indented(3.2, 2, 0.1), [[0.14, 0], [0.14, 0.2], [0, 0.3], [0, 3], [0.1, 3.06], [0.1, 3.2], [0.26, 3.32], [0.26, 3.52]]); // prettier-ignore
  for (let i = 0; i < 4; i++)
    g.at(0, 2, 0, i * 90, 1, (g) => g.at(0, 0, 1.56, 0, 1, (g) => arch(g, 1.95, 3.3, deep, { p: p + 0.15, inside: figure && ((g) => figure(g, i)) }))); // prettier-ignore
  brick(g, p, 0.4);
  put(g, 5.39, indented(2.75, 2, 0.1), [[0, 0], [0, 0.42], [0.12, 0.5], [0.12, 0.64], [-0.1, 0.72]]); // prettier-ignore
  if (five) {
    for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) g.at(x * 1.2, 5.39, z * 1.2, 0, 1, (g) => bellChedi(g, 2.7, { p, plinth: 0 })); // prettier-ignore
    put(g, 6.11, indented(1.9, 1, 0.12), [[0, 0], [0, 0.5], [0.1, 0.6], [0.1, 0.7]]); // prettier-ignore
    return g.at(0, 6.81, 0, 0, 1, (g) => bellChedi(g, 4.3, { p, plinth: 0 }));
  }
  put(g, 6.11, indented(2.2, 1, 0.12), [[0, 0], [0, 0.36], [0.1, 0.44], [0.1, 0.56]]); // prettier-ignore
  return g.at(0, 6.67, 0, 0, 1, (g) => bellChedi(g, 4.8, { p, plinth: 0 }));
}
/** the Buddha sheltered by the naga: seated in meditation on its coils, seven heads spread over him; about 1.9 m high */
export function sheltered(g) {
  lime(g, 0.6, 0xc4b8a0);
  for (const [y, r] of [[0, 0.56], [0.14, 0.5], [0.28, 0.44]]) g.push().move(0, y, 0.06).round([[r * 0.9, 0], [r, 0.04], [r, 0.1], [r * 0.9, 0.14], [0, 0.14]], 18, { sz: 0.8 }).pop(); // prettier-ignore
  // the hood: seven necks that rise from the coils side by side, web between them, each bent over him at the end
  g.box(0, 0.3, -0.16, 0.46, 0.6, 0.12);
  const neck = (i) => { const a = i * 0.36, k = 1 - 0.045 * Math.abs(i); return (t) => [sin(a * (0.35 + 0.65 * t)) * (0.12 + 0.62 * t) * k, 0.72 + cos(a) * 0.98 * t * k, -0.14 + 0.05 * t + 0.2 * t ** 4]; }; // prettier-ignore
  g.sheet((u, v) => { const [x, y, z] = neck((u - 0.5) * 6.2)(v * 0.95); return [x, y, z - 0.02]; }, g.close ? 24 : 12, 5, { thick: 0.05 }); // prettier-ignore
  if (g.fine)
    for (let i = -3; i <= 3; i++) {
      const f = neck(i), [x, y, z] = f(1); // prettier-ignore
      g.tube(
        [0, 0.3, 0.6, 0.85, 1].map((t) => [...f(t), 0.062 - 0.012 * t]),
        7,
        { smooth: 2 },
      );
      g.ball(x, y, z + 0.03, 0.062, 0.07, 0.085, 9);
      if (g.close) g.tube([[x, y + 0.04, z, 0.03], [x * 1.04, y + 0.13, z - 0.02, 0]], 5); // prettier-ignore
    }
  return g.at(0, 0.42, 0.08, 0, 1, (g) => image(g, 1.02, { pose: 'meditation', age: 0.42 }));
}

/** One bay of the wall at Wat Nang Phaya, w wide and h high, at z = 0 looking to +z: slits between posts of stucco, vines that climb the broad posts */
export function vineBay(g, w, h, seed = 1) {
  const r = dice(seed), slit = 0.16, broad = w * 0.36; // prettier-ignore
  // five slits stand left and right of the panel; the wall itself is behind
  const cream = () => lime(g, 0.5, 0xcfc3ab);
  if (!g.fine) return cream().quad([-w / 2, 0.5, 0.03], [w / 2, 0.5, 0.03], [w / 2, h, 0.03], [-w / 2, h, 0.03]);
  cream();
  g.box(0, 0.5, 0.03, broad, h - 0.7, 0.1)
    .box(0, 0.35, 0.05, w, 0.2, 0.16)
    .box(0, h - 0.24, 0.05, w, 0.22, 0.16);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.box(s * (broad / 2 + 0.1 + i * slit * 1.18), 0.55, 0.03, slit * 0.55, h - 0.79, 0.09); // prettier-ignore
  lime(g, 0.9, 0x4a4036).both((g) => g.quad([broad / 2, 0.55, 0.012], [w / 2, 0.55, 0.012], [w / 2, h - 0.24, 0.012], [broad / 2, h - 0.24, 0.012])); // prettier-ignore
  if (!g.shows(0.12)) return g;
  // the vine: a stem that swings from side to side, in each bend a curl with a flower, leaves outside
  lime(g, 0.42, 0xddd2bb);
  const turns = 5, H = h - 1, y0 = 0.62, A = broad * 0.27, X = (t) => sin(t * turns * PI) * A; // prettier-ignore
  g.tube(Array.from({ length: 41 }, (_, i) => [X(i / 40), y0 + (i / 40) * H, 0.095, 0.026]), 5); // prettier-ignore
  for (let k = 0; k < turns; k++) {
    const s = k & 1 ? 1 : -1, y = y0 + ((k + 0.5) / turns) * H, R = H / turns / 2.35; // prettier-ignore
    g.at(s * broad * 0.16, y, 0, 0, 1, (g) => {
      const n = g.close ? 20 : 10;
      g.tube(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 4.4 * PI * 0.62, q = R * (1 - 0.72 * (i / n)); return [s * cos(a + 2.4) * q * 0.8, sin(a + 2.4) * q, 0.095, 0.02 - 0.006 * (i / n)]; }), 5); // prettier-ignore
      for (let i = 0; i < 6; i++)
        g.at(0, 0, 0.1, 0, 1, (g) => (g.roll(i * 60 + r() * 20), g.ball(0, R * 0.17, 0, R * 0.085, R * 0.14, 0.03, 6)));
      g.ball(0, 0, 0.115, R * 0.09, R * 0.09, 0.03, 7);
      for (let i = 0; i < 4; i++) g.at(0, 0, 0.09, 0, 1, (g) => (g.roll(-s * (25 + i * 42)), g.move(0, R * 0.92, 0), g.plate([[-0.045, 0], [0.045, 0], [0.055, 0.07], [0, 0.16], [-0.055, 0.07]], 0, 0.045))); // prettier-ignore
    });
  }
  return g;
}
/** the shelter of today over that wall: posts of steel, a roof of sheets; l long, w deep, h high */
export function shelter(g, l, w, h) {
  g.ink('metal', 0x5a5f5c, { age: 0.3 });
  for (const x of [-l / 2 + 0.3, 0, l / 2 - 0.3]) for (const z of [-w / 2 + 0.25, w / 2 - 0.25]) g.box(x, 0, z, 0.12, h, 0.12);
  g.ink('iron', 0x7f6f60, { age: 0.6 });
  for (const s of [-1, 1]) g.at(0, h + 0.9, 0, s > 0 ? 0 : 180, 1, (g) => g.quad([-l / 2 - 0.4, -0.95, w / 2 + 0.4], [l / 2 + 0.4, -0.95, w / 2 + 0.4], [l / 2 + 0.4, 0, 0], [-l / 2 - 0.4, 0, 0]).quad([-l / 2 - 0.4, -0.03, 0], [l / 2 + 0.4, -0.03, 0], [l / 2 + 0.4, -0.98, w / 2 + 0.4], [-l / 2 - 0.4, -0.98, w / 2 + 0.4])); // prettier-ignore
  return g;
}
/** The chedi of Wat Nang Phaya, some 24 m: a high plinth of laterite with a ring of posts, a steep stair up to a chamber in the bell */
export function highBell(g, h = 24) {
  stone(g, 0.5);
  put(g, 0, square(15.4), step(0.6, 0));
  put(g, 0.6, square(14.2), [[0.2, 0], [0.2, 0.3], [0, 0.4], [0, 2.7], [0.16, 2.8], [0.16, 3.1]]); // prettier-ignore
  g.at(0, 3.7, 0, 0, 1, (g) => bellChedi(g, h - 3.7, { p: 0.55, q: 0.4, plinth: 1 }));
  return max(0, LATERITE && 3.7);
}
