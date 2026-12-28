// A tower of 98 m in three pieces, the engine house on it, three blades of 52 m: the size of the turbines that stand on these hills.
import { MILLS, WIND } from './place.js';
export { place } from './place.js';
const { sin, cos, PI, max, min } = Math;
const HUB = 100,
  LONG = 52,
  WHITE = 0xeceeec,
  T = (WIND * PI) / 180,
  noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
export function build(P) {
  const feet = MILLS.map(([x, z]) => [x, P.ground(x, z), z]);
  P.copies('towers', { near: 420, close: 60, far: 9000, solid: true }, (g) => {
    const n = g.sides(36, 10);
    g.ink('concrete', 0xa9a498, { age: 0.6 }).round([[5.4, -4], [5.4, 0.22], [2.1, 0.42]], n); // prettier-ignore
    g.ink('paint', WHITE, { age: 0.25 }).round([[2.15, 0.3], [2.02, 22], [1.9, 48], [1.62, 74], [1.3, HUB - 2]], n); // prettier-ignore
    g.solid(false);
    // where the pieces are bolted together
    if (g.fine) for (const [y, r] of [[22, 2.04], [48, 1.92], [74, 1.64]]) g.round([[r, y - 0.12], [r + 0.03, y - 0.1], [r + 0.03, y + 0.1], [r, y + 0.12]], n); // prettier-ignore
    if (g.close) {
      // the door, its steps and a lamp over it
      g.push().turn(150).move(0, 0, 2.1);
      g.solid(true); // one can climb to the door
      g.ink('steel', 0x8d9494, { age: 0.5 }).box(0, 0.42, 0.75, 1.5, 1.5, 1.5);
      for (let i = 0; i < 6; i++) g.box(0, 0.25 + i * 0.26, 3.1 - i * 0.28, 1.2, 0.06, 0.3);
      g.solid(false);
      g.ink('paint', 0x5f7a74, { age: 0.4 }).box(0, 1.92, -0.02, 0.95, 2.1, 0.14);
      g.ink('metal', 0x2c3034).box(0.34, 2.9, 0.07, 0.05, 0.2, 0.05).box(0, 4.2, 0.05, 0.4, 0.14, 0.2);
      for (const s of [-1, 1]) g.tube([[0.7 * s, 1.9, 1.4, 0.025], [0.7 * s, 2.95, 1.4, 0.025], [0.7 * s, 2.95, 0.1, 0.025]], 6).tube([[0.62 * s, 0.4, 3.2, 0.025], [0.7 * s, 2.95, 1.4, 0.025]], 6); // prettier-ignore
      g.pop();
    }
    // the engine house: a long rounded box that looks into the wind
    g.push().turn(WIND);
    g.ink('paint', WHITE, { age: 0.2 });
    const N = g.sides(16, 8);
    g.sheet((u, v) => {
      const a = u * 2 * PI,
        z = 3.1 - 11.6 * v,
        k = (v < 0.12 ? 0.72 + 0.28 * sin((v / 0.12) * (PI / 2)) : 1 - 0.32 * max(0, v - 0.6)) * 1.95,
        q = (c) => Math.sign(c) * Math.abs(c) ** 0.55;
      return [q(cos(a)) * k * 0.95, HUB + 0.1 + q(sin(a)) * k, z];
    }, N, g.sides(10, 4), { wrap: true }); // prettier-ignore
    g.box(0, HUB - 1.2, -8.45, 2.7, 2.6, 0.12);
    if (g.fine) g.ink('metal', 0x6b7170).tube([[0.5, HUB + 1.6, -7.4, 0.04], [0.5, HUB + 3.4, -7.4, 0.03]], 5).tube([[-0.5, HUB + 1.6, -7.4, 0.04], [-0.5, HUB + 3, -7.4, 0.03]], 5); // prettier-ignore
    g.pop();
    g.solid(true);
  }, feet); // prettier-ignore

  feet.forEach(([x, y, z], i) =>
    P.moves('rotor ' + i, { at: [x + 5 * sin(T), y + HUB, z + 5 * cos(T)], far: 7000 }, (g) => {
      g.ink('paint', WHITE, { age: 0.2 });
      // the nose
      g.sheet((u, v) => { const a = u * 2 * PI, r = 1.75 * Math.sqrt(max(0, 1 - v * v)); return [r * cos(a), r * sin(a), -1.6 + 3.6 * v]; }, 16, 7, { wrap: true }); // prettier-ignore
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * 2 * PI,
          [c, s] = [cos(a), sin(a)];
        g.ink('paint', WHITE, { age: 0.2 }).sheet((u, v) => {
          // a round root that grows into a broad wing and runs out to a tip; it turns along its length and bends back a little
          const r = 0.9 + v * LONG,
            root = min(1, v / 0.2),
            broad = v < 0.2 ? 1.05 + 0.95 * sin((root * PI) / 2) : 2 - 1.72 * ((v - 0.2) / 0.8) ** 0.85,
            thick = (1.05 * (1 - root) + root * 0.36 * (1 - v)) * (v > 0.99 ? 0.4 : 1) + 0.03,
            w = u * 2 * PI,
            tw = (0.32 * (1 - v) ** 2 + 0.04) * root,
            p = cos(w) * broad + root * broad * 0.45,
            q = sin(w) * thick * (1 - 0.45 * root * cos(w)),
            along = p * cos(tw) - q * sin(tw),
            out = p * sin(tw) + q * cos(tw) + 1.5 * v * v;
          return [r * c - along * s, r * s + along * c, out];
        }, 12, 14, { wrap: true }); // prettier-ignore
      }
    }, (o, t) => {
      o.rotation.y = T;
      o.rotation.z = -((t * (1.05 + 0.18 * noise(i)) + i * 1.7) % (2 * PI));
    }),
  ); // prettier-ignore
}
