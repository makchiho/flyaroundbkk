// Dinosaurs as they are met at Phu Wiang: a long neck half out of the sandstone, and two of concrete by the road.
import { hash, noise } from '../../land/noise.js';
const { sin, cos, PI, abs, max, min, atan2 } = Math;
export const BONE = 0x6b5a4c,
  PALE = 0x8d7a66;
/** the bed of the pit: sandstone that comes off in layers. -> metres over the floor of the pit at x, z */
export const bed = (x, z) => {
  const k = max(0, 1 - max(abs(x) / 5.6, abs(z) / 2.9) ** 6),
    h = 0.62 * noise(x * 0.33 + 7, z * 0.42 + 3, 5) + 0.16 * noise(x * 1.3, z * 1.1, 6),
    s = h / 0.14,
    f = s - Math.floor(s);
  return k * 0.14 * (Math.floor(s) + min(1, f * 3.2));
};
/** a long bone from a to b with a head at either end */
export function long(g, a, b, r, colour = BONE, o = {}) {
  const at = (k, m = 1, y = 0) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + y, a[2] + (b[2] - a[2]) * k, r * m];
  g.ink('sandstone', colour, { age: 0.35 });
  const to = o.to ?? 1;
  g.tube([at(0, 0.9), at(0.05, 1.55), at(0.14, 1.25), at(0.3, 0.86), at(0.5, 0.78), at(0.7, 0.86), ...(to < 1 ? [at(to, 0.95)] : [at(0.86, 1.3), at(0.95, 1.6), at(1, 1)])], g.sides(12, 5), { caps: true }); // prettier-ignore
}
/** one of the back: a drum with a spine and two wings */
function drum(g, x, y, z, turn, s) {
  g.at(x, y, z, turn, s, (g) => {
    g.ink('sandstone', BONE, { age: 0.35 });
    g.tube([[-0.17, 0, 0, 0.13], [-0.13, 0, 0, 0.17], [0, 0, 0, 0.135], [0.13, 0, 0, 0.17], [0.17, 0, 0, 0.12]], g.sides(12, 5), { caps: true }); // prettier-ignore
    if (!g.fine) return;
    g.tube(
      [
        [0, 0.1, 0, 0.07],
        [-0.03, 0.27, 0, 0.055],
        [-0.07, 0.42, 0, 0.075],
      ],
      g.sides(7, 4),
      { caps: true },
    );
    for (const s of [-1, 1]) g.tube([[0, 0.06, 0.1 * s, 0.06], [-0.02, 0.1, 0.27 * s, 0.045], [-0.03, 0.08, 0.36 * s, 0.05]], g.sides(7, 4), { caps: true }); // prettier-ignore
  });
}
/** the skeleton as it was found: tail, back and hips in one line, ribs fallen to one side, what was carried away by the stream beside it */
export function skeleton(g) {
  const line = (k) => [-4.4 + 7.6 * k, 0.55 * sin(k * 3.4 - 0.4) - 0.5], // k 0..1 from the tail to the neck
    lie = (x, z, up) => bed(x, z) + up;
  for (let i = 0; i < 19; i++) {
    const k = i / 18,
      [x, z] = line(k),
      [X, Z] = line(k + 0.02),
      s = 0.45 + 0.95 * sin(min(1, k * 1.25) * PI * 0.62) ** 1.3;
    drum(g, x, lie(x, z, 0.1 * s), z, (atan2(-(Z - z), X - x) * 180) / PI + 14 * (hash(i, 4) - 0.5), s);
  }
  // ribs
  for (let i = 0; i < 9; i++) {
    const [x, z] = line(0.5 + 0.05 * i),
      l = 1.75 - 0.09 * abs(i - 4) + 0.25 * hash(i, 9),
      a = 0.25 + 0.5 * (hash(i, 5) - 0.5),
      n = g.fine ? 7 : 3;
    g.ink('sandstone', PALE, { age: 0.35 });
    g.tube(
      Array.from({ length: n + 1 }, (_, j) => {
        const t = j / n,
          px = x + 0.1 + l * t * sin(a) + 0.25 * sin(t * 2.6),
          pz = z + 0.28 + l * t * cos(a);
        return [px, lie(px, pz, 0.05 + 0.13 * sin(t * PI)), pz, 0.052 * (1.25 - 0.6 * t)];
      }),
      g.sides(8, 4),
      { caps: true },
    );
  }
  // hip, shoulder blade, thigh, shin; the end of the thigh is missing: that is bone 207
  g.ink('sandstone', BONE, { age: 0.35 });
  g.at(-0.9, lie(-0.9, -1.35, 0.08), -1.35, 24, 1, (g) => g.ball(0, 0, 0, 0.62, 0.13, 0.36, g.sides(14, 7)));
  g.at(3.3, lie(3.3, 1.35, 0.07), 1.35, -40, 1, (g) => g.ball(0, 0, 0, 0.8, 0.09, 0.2, g.sides(14, 7)).ball(0.7, 0.02, 0, 0.24, 0.1, 0.33, g.sides(10, 6))); // prettier-ignore
  long(g, [-3.5, lie(-3.5, 1.5, 0.13), 1.5], [-1.95, lie(-1.95, 1.72, 0.14), 1.72], 0.115, BONE, { to: 0.86 });
  long(g, [-4.6, lie(-4.6, -1.5, 0.1), -1.5], [-3.35, lie(-3.35, -1.9, 0.1), -1.9], 0.085);
  long(g, [1.4, lie(1.4, -1.8, 0.1), -1.8], [2.7, lie(2.7, -1.45, 0.1), -1.45], 0.09, PALE);
}
/** the end that was missing, as it lies beside its place or in a hand */
export const LAST = [-2.02, 1.71];
const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function legs(g, L, colour) {
  g.ink('concrete', colour, { age: 0.45 });
  for (const [x, y, z, r, foot, bend = 0] of L) {
    g.tube([[x, y, z, r], [x + bend * 0.5, y * 0.62, z * 1.06, r * 0.86], [x - bend * 0.2, y * 0.3, z * 1.1, r * 0.6], [x + 0.02, 0.1, z * 1.1, r * 0.66], [x + 0.03, 0, z * 1.1, r * 0.72]], g.sides(14, 6), { smooth: g.fine ? 3 : 1 }); // prettier-ignore
    if (g.fine) for (const t of [-1, 0, 1]) g.ball(x + foot, 0.09, z * 1.1 + t * r * 0.4, r * 0.4, 0.11, r * 0.24, g.sides(8, 5)); // prettier-ignore
  }
}
/** The long neck, 15 m of concrete on a base of its own. It looks along +x; what one stands before is +z */
export function longneck(g) {
  const C = 0x7d8a5e;
  g.ink('concrete', C, { age: 0.45 });
  const S = [[-8.2, 1.05, 0.9, 0.04], [-7, 1.1, 0.75, 0.1], [-5.4, 1.35, 0.4, 0.2], [-3.9, 1.75, 0.1, 0.36], [-2.6, 2.15, 0, 0.68], [-1.2, 2.4, 0, 1.0], [0.3, 2.45, 0, 1.08], [1.5, 2.55, 0, 0.86], [2.3, 3.0, 0, 0.52], [3.2, 3.9, 0.08, 0.36], [4.2, 5.0, 0.2, 0.3], [5.2, 5.75, 0.4, 0.26], [5.9, 6.0, 0.6, 0.24]]; // prettier-ignore
  g.tube(S, g.sides(20, 8), { smooth: g.fine ? 4 : 2, caps: true });
  legs(g, [[-1.75, 2.0, 0.66, 0.44, 0.34, 0.2], [-1.75, 2.0, -0.66, 0.44, 0.34, -0.1], [1.15, 2.05, 0.6, 0.38, 0.3, 0.15], [1.15, 2.05, -0.6, 0.38, 0.3, 0.35]], C); // prettier-ignore
  // the head, turned a little to whoever looks up at it
  g.at(6.05, 6.03, 0.62, -24, 1, (g) => {
    g.ink('concrete', C, { age: 0.45 }).tube([[-0.2, 0, 0, 0.22], [0.1, 0.07, 0, 0.27], [0.4, 0, 0, 0.23], [0.68, -0.07, 0, 0.19], [0.82, -0.09, 0, 0.12]], g.sides(14, 7), { smooth: g.fine ? 3 : 1, caps: true }); // prettier-ignore
    if (!g.fine) return;
    for (const s of [-1, 1]) {
      g.ink('concrete', 0x2a2620, { age: 0 }).ball(0.2, 0.16, 0.225 * s, 0.05, 0.05, 0.03, 9);
      g.ink('concrete', 0x3c4030, { age: 0.2 }).ball(0.72, 0.05, 0.1 * s, 0.03, 0.03, 0.02, 6);
      g.beam([0.3, -0.12, 0.2 * s], [0.76, -0.13, 0.12 * s], 0.025, 0.018);
    }
  });
  g.ink('concrete', 0xb9b2a2, { age: 0.6 }).box(-0.9, -0.5, 0, 6.6, 0.52, 3.2);
}
/** The one that ate meat, 6.5 m, about to step off its base */
export function hunter(g) {
  const C = 0x8a5a3c, D = 0x5c3c2c; // prettier-ignore
  g.ink('concrete', C, { age: 0.4 });
  g.tube([[-3.9, 1.75, 0.5, 0.04], [-3, 1.85, 0.3, 0.12], [-2, 1.95, 0.1, 0.24], [-1, 2.02, 0, 0.42], [-0.2, 2.02, 0, 0.58], [0.6, 2.08, 0, 0.55], [1.2, 2.3, 0, 0.4], [1.65, 2.62, 0, 0.29], [2, 2.86, 0, 0.27]], g.sides(18, 8), { smooth: g.fine ? 4 : 2, caps: true }); // prettier-ignore
  legs(
    g,
    [
      [-0.35, 1.75, 0.42, 0.33, 0.3, 0.55],
      [0.05, 1.75, -0.42, 0.33, 0.3, -0.35],
    ],
    C,
  );
  // two short arms with claws
  for (const s of [-1, 1]) {
    g.ink('concrete', C, { age: 0.4 }).tube([[0.95, 1.95, 0.36 * s, 0.11], [1.12, 1.68, 0.44 * s, 0.075], [1.38, 1.62, 0.4 * s, 0.055]], g.sides(8, 4), { caps: true }); // prettier-ignore
    if (g.fine) for (const t of [-1, 0, 1]) g.ink('concrete', 0xd8cfb8).tube([[1.38, 1.62, 0.4 * s + 0.04 * t, 0.022], [1.48, 1.54, 0.4 * s + 0.05 * t, 0.004]], 5); // prettier-ignore
  }
  if (g.fine) for (let i = 0; i < 9; i++) g.ink('concrete', D, { age: 0.4 }).at(-2.6 + i * 0.42, 1.98 + 0.42 * sin((i / 9) * 2.6), 0, 0, 1, (g) => g.tube([[0, 0, 0, 0.07], [-0.05, 0.2, 0, 0.012]], 6)); // prettier-ignore
  g.at(2.05, 2.92, 0, -28, 1, (g) => {
    const teeth = (y, d, n, l) => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = 0.3 + (i / n) * 0.68, z = (0.235 - 0.12 * (i / n)) * s; g.tube([[x, y, z, 0.026], [x + 0.01, y + d * l * (0.7 + 0.5 * hash(i, s, 8)), z, 0.003]], 5); } }; // prettier-ignore
    g.ink('concrete', C, { age: 0.4 });
    g.tube([[-0.25, 0, 0, 0.27], [0.05, 0.1, 0, 0.31], [0.4, 0.1, 0, 0.25], [0.8, 0.05, 0, 0.19], [1.08, 0.0, 0, 0.12]], g.sides(14, 7), { smooth: g.fine ? 3 : 1, caps: true, flat: 0.9 }); // prettier-ignore
    g.tube([[-0.15, -0.16, 0, 0.19], [0.2, -0.36, 0, 0.18], [0.6, -0.5, 0, 0.14], [0.92, -0.58, 0, 0.08]], g.sides(12, 6), { smooth: g.fine ? 2 : 1, caps: true }); // prettier-ignore
    if (!g.fine) return;
    g.ink('concrete', 0x7a2420, { age: 0 }).tube(
      [
        [0.05, -0.2, 0, 0.1],
        [0.45, -0.32, 0, 0.09],
        [0.75, -0.42, 0, 0.04],
      ],
      8,
      { caps: true },
    );
    g.ink('concrete', 0xe8e0cc, { age: 0.1 });
    teeth(-0.08, -1, 8, 0.12);
    g.push().move(0, -0.28, 0).tilt?.(0);
    g.pop();
    for (const s of [-1, 1]) {
      g.ink('concrete', 0xe0b030, { age: 0 }).ball(0.12, 0.24, 0.23 * s, 0.055, 0.055, 0.04, 9);
      g.ink('concrete', 0x15120e, { age: 0 }).ball(0.13, 0.245, 0.262 * s, 0.02, 0.04, 0.012, 7);
      g.ink('concrete', D, { age: 0.3 }).tube(
        [
          [-0.02, 0.33, 0.2 * s, 0.05],
          [0.24, 0.35, 0.19 * s, 0.035],
        ],
        6,
        { caps: true },
      );
    }
  });
  g.ink('concrete', 0xb9b2a2, { age: 0.6 }).box(-0.3, -0.5, 0, 4.4, 0.52, 2.2);
}
export { mix3 };
