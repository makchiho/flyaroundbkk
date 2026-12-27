// The White Bridge at the end of the street: four bows of concrete over the Wang. Its line, width and the height of its deck are the open map's, which goes on
// drawing its roadway underneath; that there are four bows and white cockerels at its heads is published. How high the bows rise, rails, piers and lamps are guessed.
const { hypot, atan2, PI, abs } = Math;
export const S = [133.8, -9.7],
  N = [159.3, -139.5]; // its two ends
const WHITE = 0xf4f1e8,
  LONG = hypot(N[0] - S[0], N[1] - S[1]),
  SPAN = LONG / 4,
  UP = 4.5,
  BOW = 4.2; // from the middle to a bow
export const TURN = (atan2(S[0] - N[0], S[1] - N[1]) * 180) / PI;
/** a point of the bridge: across, so far from its middle (+ towards the street) */
export const on = (x, z) => {
  const u = (S[0] - N[0]) / LONG, v = (S[1] - N[1]) / LONG; // prettier-ignore
  return [(S[0] + N[0]) / 2 + u * z + v * x, (S[1] + N[1]) / 2 + v * z - u * x];
};
/** a cockerel, the beast of Lampang, h high, looking to +z */
export function cock(g, h = 1) {
  const ink = () => g.ink('wash', WHITE, { age: 0.15, glow: 0.6 }), red = () => g.ink('paint', 0xb03024, { age: 0.2 }); // prettier-ignore
  // rings from the rump over the breast up the neck to the crown: [z, y, half width, half height, how far the ring leans forward]
  const L = [[-0.3, 0.56, 0.02, 0.03, 0], [-0.24, 0.53, 0.09, 0.1, 0], [-0.1, 0.46, 0.15, 0.17, 0.1], [0.05, 0.45, 0.165, 0.19, 0.35], [0.15, 0.53, 0.14, 0.16, 0.8], [0.18, 0.66, 0.095, 0.11, 1.35], [0.19, 0.78, 0.062, 0.07, 1.5], [0.215, 0.86, 0.056, 0.064, 1.2], [0.25, 0.905, 0.045, 0.05, 0.8], [0.285, 0.92, 0.012, 0.015, 0.5]]; // prettier-ignore
  g.push().size(h);
  ink().sheet((u, v) => {
    const q = v * (L.length - 1), i = Math.min(L.length - 2, Math.floor(q)), f = q - i, [z, y, a, b, t] = L[i].map((c, j) => c * (1 - f) + L[i + 1][j] * f), w = u * 2 * PI, s = Math.sin(w) * b; // prettier-ignore
    return [Math.cos(w) * a, y + s * Math.cos(t), z - s * Math.sin(t)];
  }, g.sides(14, 6), g.fine ? 18 : 9, { wrap: true }); // prettier-ignore
  // sickle feathers of the tail, high and falling back
  const n = g.fine ? 9 : 4;
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), x = ((i % 3) - 1) * 0.05; // prettier-ignore
    ink().tube([[x * 0.3, 0.54, -0.2, 0.04], [x, 0.8 - 0.12 * f, -0.3 - 0.05 * f, 0.042], [x * 1.4, 0.92 - 0.3 * f, -0.43 - 0.06 * f, 0.036], [x * 1.8, 0.8 - 0.36 * f, -0.56 - 0.02 * f, 0.026], [x * 2, 0.6 - 0.32 * f, -0.6 + 0.02 * f, 0.006]], 5, { smooth: 3 }); // prettier-ignore
  }
  g.both((g) => {
    ink().ball(0.145, 0.48, -0.03, 0.035, 0.1, 0.17, g.sides(9, 5));
    g.ink('paint', 0xd8a038).box(0.07, 0, 0.02, 0.035, 0.3, 0.035).box(0.07, 0, 0.06, 0.05, 0.03, 0.17);
  });
  // comb and wattle, beak
  red().at(0, 0, 0, -90, 1, (g) => g.plate([[0.13, 0.9], [0.2, 0.92], [0.27, 0.95], [0.315, 0.93], [0.32, 0.985], [0.285, 0.97], [0.27, 1.05], [0.235, 0.98], [0.2, 1.06], [0.175, 0.97], [0.13, 1.02], [0.12, 0.95]], 0, 0.028)).ball(0, 0.83, 0.285, 0.018, 0.05, 0.022, 6); // prettier-ignore
  g.ink('paint', 0xd8a038).tube(
    [
      [0, 0.905, 0.27, 0.024],
      [0, 0.895, 0.345, 0.004],
    ],
    5,
  );
  g.pop();
}
export function bridge(P) {
  const ends = [P.ground(...N), P.ground(...S)], tilt = (atan2(ends[1] - ends[0], LONG) * 180) / PI, [mx, mz] = on(0, 0), my = (ends[0] + ends[1]) / 2; // prettier-ignore
  const inside = (g, f) => g.at(mx, my, mz, TURN, 1, (g) => (g.push().tilt(-tilt), f(g), g.pop()));
  const ink = (o = {}) => g0.ink('wash', WHITE, { age: 0.3, glow: 0.35, ...o });
  let g0 = null;
  for (let c = 0; c < 4; c++)
    P.part('white bridge ' + (c + 1), { near: 170, close: 16, solid: true }, (g) =>
      inside(g, (g) => {
        g0 = g;
        const z0 = -LONG / 2 + (c + 0.5) * SPAN, a = SPAN / 2 - 0.9, y = (z) => UP * (1 - ((z - z0) / a) ** 2), seg = g.level === 2 ? 22 : g.level ? 14 : 8; // prettier-ignore
        g.both((g) => {
          // the bow, thicker at its feet
          for (let i = 0; i < seg; i++) {
            const p = z0 - a + (i * 2 * a) / seg, q = p + (2 * a) / seg, t = abs((i + 0.5) / seg - 0.5) * 2; // prettier-ignore
            ink().beam([BOW, y(p) + 0.1, p], [BOW, y(q) + 0.1, q], 0.52, 0.62 + 0.3 * t * t);
          }
          // hangers, each with a small foot
          const h = g.level ? 10 : 5;
          for (let i = 1; i < h; i++) {
            const z = z0 - a + (i * 2 * a) / h;
            ink().box(BOW, 0, z, 0.3, y(z), 0.3, { no: 'yY' });
            if (g.fine) g.box(BOW, 0.98, z, 0.42, 0.12, 0.42);
          }
          // the parapet round the map's own, with panels; the girder under it
          ink().box(3.72, -0.2, z0, 0.5, 1.18, SPAN, { no: 'zZ' });
          ink({ age: 0.6 }).box(4.12, -1.65, z0, 0.62, 1.7, SPAN, { no: 'zZ' });
          if (g.level) ink().box(3.72, 0.98, z0, 0.62, 0.1, SPAN, { no: 'zZ' }).box(4.46, -0.28, z0, 0.12, 0.22, SPAN, { no: 'zZ' }); // prettier-ignore
          if (g.fine) for (let i = 0; i < 12; i++) for (const s of [-1, 1]) g.ink('wash', 0xd9d4c6, { age: 0.55 }).box(3.72 + s * 0.255, 0.26, z0 + (i - 5.5) * (SPAN / 12), 0.012, 0.5, SPAN / 12 - 0.55, { no: 'yYzZ' }); // prettier-ignore
          // the block in which two bows meet, over a pier
          for (const s of c < 3 ? [-1, 1] : [-1, 1]) ink().box(BOW, -1.2, z0 + s * (SPAN / 2 - 0.45), 0.8, 2.5, 0.92).box(BOW, 1.3, z0 + s * (SPAN / 2 - 0.45), 0.96, 0.14, 0.94); // prettier-ignore
        });
        // a roadway of its own a finger over the map's, which leaves a gap where the bank falls away
        g.ink('concrete', 0x4a4a4e, { age: 0.2 }).box(0, -0.7, z0, 7.4, 0.74, SPAN, { no: 'zZ', under: true });
        if (g.level) for (let i = 0; i < 5; i++) g.ink('plain', 0xd8a828).box(0, 0.03, z0 + (i - 2) * (SPAN / 5), 0.12, 0.016, SPAN / 5 - 2.6, { no: 'y' }); // prettier-ignore
        if (c < 3) {
          // a pier: two legs and a wall between them, pointed against the stream, on a foot in the river
          const z = z0 + SPAN / 2;
          ink({ age: 0.75 }).box(0, -2.35, z, 10.2, 0.75, 1.9, { under: true }).both((g) => g.box(3.7, -9.6, z, 1.9, 7.3, 1.5)); // prettier-ignore
          ink({ age: 0.8 }).box(0, -9.6, z, 5.7, 7.3, 0.7, { no: 'yY' });
          g.ink('concrete', 0xa8a294, { age: 0.95 }).box(0, -11.5, z, 11.5, 2.7, 2.7);
          if (g.level) g.both((g) => g.quad([5.75, -8.8, z + 1.35], [7, -8.8, z], [7, -11.5, z], [5.75, -11.5, z + 1.35]).quad([7, -8.8, z], [5.75, -8.8, z - 1.35], [5.75, -11.5, z - 1.35], [7, -11.5, z]).tri([5.75, -8.8, z + 1.35], [5.75, -8.8, z - 1.35], [7, -8.8, z])); // prettier-ignore
        }
        // the heads: walls that open towards the street, pillars with a lamp and a white cockerel
        for (const s of [c === 0 ? -1 : 0, c === 3 ? 1 : 0].filter(Boolean)) {
          ink({ age: 0.7 }).box(0, -9.6, s * (LONG / 2 - 0.3), 10, 9.2, 1.4);
          g.both((g) => {
            const z = s * (LONG / 2 + 0.75);
            ink().box(4.5, -1, z, 1.25, 1.55, 1.25).box(4.5, 0.55, z, 1.0, 1.95, 1.0).box(4.5, 2.5, z, 1.3, 0.16, 1.3).box(4.5, 2.66, z, 1.05, 0.2, 1.05); // prettier-ignore
            if (g.fine) for (const q of [-1, 1]) g.ink('wash', 0xd9d4c6, { age: 0.5 }).box(4.5, 0.85, z + q * 0.505, 0.62, 1.3, 0.012).box(4.5 + q * 0.505, 0.85, z, 0.012, 1.3, 0.62); // prettier-ignore
            if (g.level) g.at(4.5, 2.86, z, s > 0 ? 0 : 180, 1, (g) => cock(g, 1.45));
            ink().beam([4.6, 0.3, z + s * 0.5], [6.6, 0.3, z + s * 4.6], 0.36, 1.5);
          });
        }
      }),
    );
  // lamps on the blocks: the bows stand out of the night
  const lamps = [];
  for (let c = 0; c <= 4; c++) for (const s of [-1, 1]) { const z = -LONG / 2 + c * SPAN; if (c % 4 === 0) continue; const [x, Z] = on(s * BOW, z); lamps.push([x, my + ((z / LONG) * (ends[1] - ends[0])), Z, TURN]); } // prettier-ignore
  P.copies('bridge lamps', { near: 120, close: 14 }, (g) => {
    g.ink('metal', 0x2c3230).round([[0.09, 1.4], [0.07, 1.6], [0.04, 1.75], [0.035, 3.0]], g.sides(8, 4)).box(0, 2.98, 0, 0.9, 0.05, 0.05); // prettier-ignore
    for (const s of [-1, 1]) g.ink('lamp', 0xffe2b0).ball(s * 0.44, 2.86, 0, 0.13, 0.15, 0.13, g.sides(9, 6));
  }, lamps); // prettier-ignore
  lamps.forEach(([x, y, z]) => P.lamp(x, y + 2.86, z, 0.85, 0xffe0b0));
}
