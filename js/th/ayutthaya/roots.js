// The bodhi tree that holds a stone head in its roots: strands that run down a trunk, part round the head and flow out over the ground, all grown into one another.
import { head } from '../kit/figures.js';
import { drape, skins } from './images.js';
import { bump, dice, lerp, noise } from './worn.js';
const { hypot, sin, cos, max } = Math;
/** where the head lies: x, y of its chin, z, height, turn, lean */
export const HEAD = { x: -0.5, y: 0.2, z: 0.42, h: 0.72, lean: -7, roll: 6 };
function strands(seed = 4) {
  const r = dice(seed), L = [], c = [HEAD.x, HEAD.y + HEAD.h * 0.48]; // prettier-ignore
  const run = (P) => { for (let i = 1; i < P.length; i++) L.push([...P[i - 1], ...P[i]]); }; // prettier-ignore
  // the trunk, two stems grown together
  run([[0.5, -0.2, -0.35, 0.62], [0.55, 1.3, -0.4, 0.5], [0.35, 2.7, -0.42, 0.46], [0.2, 4.4, -0.4, 0.42]]); // prettier-ignore
  run([[-0.75, 0.9, -0.5, 0.36], [-0.4, 2.0, -0.45, 0.36], [0.05, 3.2, -0.42, 0.36], [0.3, 4.4, -0.4, 0.3]]); // prettier-ignore
  for (let i = 0; i < 34; i++) {
    // from the trunk down to the ground and out
    const t = (i + r() * 0.8) / 34, x1 = lerp(-2.9, 3.1, t), y0 = 1.5 + 2.6 * r() * (1 - Math.abs(x1) / 5), x0 = 0.25 + x1 * 0.14 + (r() - 0.5) * 0.3, w = 0.055 + 0.1 * r() ** 1.6, front = 0.12 + 0.5 * r(), P = [], n = 9; // prettier-ignore
    const wave = r() * 6;
    for (let k = 0; k <= n; k++) {
      const s = k / n, y = y0 * (1 - s) ** 1.25 + 0.02, z = lerp(-0.08, front, s ** 1.6) + 0.05 * sin(wave + s * 9); // prettier-ignore
      let x = lerp(x0, x1, s ** 1.35 * (0.75 + 0.25 * s)) + 0.09 * sin(wave + s * 7.5), q = y; // prettier-ignore
      // what comes down over the head goes round it
      const dx = (x - c[0]) / 0.46, dy = (y - c[1]) / 0.55, d = hypot(dx, dy); // prettier-ignore
      if (d < 1) {
        const a = d > 0.05 ? [dx / d, dy / d] : [r() - 0.5 > 0 ? 1 : -1, 0], side = a[0] === 0 ? 1 : Math.sign(a[0]); // prettier-ignore
        x = c[0] + side * max(0.36, Math.abs(a[0]) * 0.46);
        q = y;
      }
      P.push([x, q, z, w * lerp(1.15, 0.8, s)]);
    }
    // and on over the ground until it dives into it
    const [x, , z] = P[n], a = Math.atan2(0.8 + r(), x - 0.2 + (r() - 0.5)), l = 0.5 + r() * 0.8; // prettier-ignore
    P.push([x + cos(a) * l * 0.5, 0.01, z + sin(a) * l * 0.5, w * 0.7], [x + cos(a) * l, -0.12, z + sin(a) * l, w * 0.45]);
    run(P);
  }
  // roots of its own close round the face: a thick one on one side, thin ones on the other, some under the chin; and wood behind it, so that no light comes through
  const [X, Y] = c;
  run([[X + 0.5, Y + 1.15, -0.1, 0.13], [X + 0.2, Y + 0.72, 0.16, 0.12], [X - 0.17, Y + 0.6, 0.3, 0.115], [X - 0.36, Y + 0.33, 0.38, 0.11], [X - 0.41, Y - 0.02, 0.42, 0.105], [X - 0.34, Y - 0.33, 0.48, 0.1], [X - 0.12, Y - 0.5, 0.56, 0.09], [X + 0.2, Y - 0.56, 0.66, 0.07], [X + 0.7, Y - 0.66, 0.9, 0.05]]); // prettier-ignore
  run([[X + 0.62, Y + 0.95, -0.05, 0.09], [X + 0.36, Y + 0.6, 0.2, 0.07], [X + 0.4, Y + 0.25, 0.34, 0.06], [X + 0.35, Y - 0.05, 0.4, 0.075], [X + 0.4, Y - 0.32, 0.46, 0.07], [X + 0.18, Y - 0.47, 0.54, 0.075], [X - 0.2, Y - 0.55, 0.68, 0.07], [X - 0.75, Y - 0.64, 1, 0.05]]); // prettier-ignore
  run([
    [X + 0.35, Y + 1.9, -0.3, 0.14],
    [X - 0.3, Y + 1.15, -0.12, 0.13],
    [X - 0.6, Y + 0.4, 0.2, 0.1],
    [X - 0.66, Y - 0.1, 0.34, 0.11],
    [X - 0.8, Y - 0.5, 0.5, 0.1],
  ]);
  run([
    [X, Y - 0.6, -0.2, 0.46],
    [X + 0.02, Y + 0.5, -0.32, 0.5],
  ]);
  return L;
}
/** the trunk with its roots, 4.4 m high, in front of a wall at z = -1; the crown is a tree of the world planted on the same spot */
export function* bodhiRoots(g, seed = 4) {
  const s = [0.34, 0.15, 0.062][g.level];
  const body = yield* skins(strands(seed), [-3.8, -0.2, -1.1, 4, 4.55, 1.9], s, (d, x, y, z) => (d > 0.1 ? d : d + 0.02 * noise(x * 7, y * 2.2, z * 7, seed) + 0.03 * noise(x * 2.2, y, z * 2.2, seed + 1) - 0.02), 0.06); // prettier-ignore
  g.ink('bark', 0x9a8a76, { age: 0.35, glow: 0.9 });
  // darker in the folds: how far a point lies behind its neighbours is guessed from the way it looks
  drape(g, body, { ao: ([, y, z]) => 0.55 + 0.45 * bump(-0.1, 0.35, z + 0.25 * bump(1, 3, y)) });
}
/** the head of a stone Buddha that lies in them */
export function headInRoots(g) {
  const { x, y, z, h, lean, roll } = HEAD;
  g.push().move(x, y, z).turn(4).tilt(lean).roll(roll);
  head(g, h, { ink: (g, what) => g.ink('sandstone', what === 'hair' ? 0x8d8172 : 0xa89a86, { age: 0.55, glow: 0.8 }), manner: 'ayutthaya', flame: 0 }); // prettier-ignore
  g.pop();
}
