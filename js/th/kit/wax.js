// Figures and candles of carved wax. Everything stands on y 0 and looks towards +z.
const { sin, cos, PI } = Math;
export const WAX = 0xd98f2a,
  DEEP = 0xb86e1c,
  PALE = 0xe9b252;
/** a face as the carvers make it, h: from chin to brow; eyes lowered, a small smile */
export function face(g, h, ink = PALE) {
  g.push().size(h);
  g.ink('plain', ink).ball(0, 0.5, 0, 0.36, 0.52, 0.36, 26);
  g.ball(0, 0.17, 0.12, 0.17, 0.16, 0.2, 14); // chin
  for (const s of [-1, 1]) {
    g.ball(s * 0.13, 0.4, 0.14, 0.17, 0.2, 0.17, 14); // cheek
    // ear with a long lobe
    g.ball(s * 0.36, 0.45, -0.02, 0.045, 0.16, 0.09, 10);
    g.ink('plain', DEEP);
    // brow, lid
    g.tube([[s * 0.035, 0.655, 0.35], [s * 0.12, 0.7, 0.335], [s * 0.21, 0.68, 0.29], [s * 0.27, 0.62, 0.235]].map((p) => [...p, 0.014]), 6); // prettier-ignore
    g.tube([[s * 0.055, 0.565, 0.345], [s * 0.12, 0.54, 0.345], [s * 0.19, 0.55, 0.305], [s * 0.235, 0.58, 0.26]].map((p) => [...p, 0.012]), 6); // prettier-ignore
    g.ink('plain', ink).ball(s * 0.14, 0.585, 0.27, 0.085, 0.05, 0.07, 12);
  }
  // nose
  g.tube([[0, 0.63, 0.335, 0.028], [0, 0.5, 0.385, 0.036], [0, 0.43, 0.405, 0.048]], 8).ball(0, 0.425, 0.385, 0.065, 0.035, 0.05, 10); // prettier-ignore
  // mouth
  g.ink('plain', DEEP).tube([[-0.12, 0.318, 0.31, 0.01], [-0.06, 0.295, 0.352, 0.016], [0, 0.302, 0.366, 0.014], [0.06, 0.295, 0.352, 0.016], [0.12, 0.318, 0.31, 0.01]], 6); // prettier-ignore
  g.ink('plain', ink).ball(0, 0.262, 0.32, 0.07, 0.025, 0.045, 10);
  g.pop();
}
/** a crown of rings with a spire, over a head of that width */
export function crown(g, r, h) {
  g.ink('kanok', WAX, { p: 0.4 }).round([[r * 1.12, 0], [r * 1.2, h * 0.05], [r * 1.08, h * 0.12], [r * 1.14, h * 0.16], [r * 0.86, h * 0.24], [r * 0.92, h * 0.28], [r * 0.62, h * 0.38], [r * 0.66, h * 0.41], [r * 0.38, h * 0.52], [r * 0.4, h * 0.55], [r * 0.18, h * 0.7], [r * 0.07, h * 0.88], [0, h]], g.close ? 24 : 12); // prettier-ignore
}
/** an angel on one knee, hands together with a lotus; h: to the top of the crown. o.face false: still without one */
export function angel(g, h, o = {}) {
  const n = g.close ? 22 : g.fine ? 12 : 7;
  g.push().size(h / 2.3);
  // the skirt round folded legs, its hem in points
  g.ink('carving', WAX, { p: 0.35 }).round(
    [
      [0.62, 0],
      [0.66, 0.06],
      [0.56, 0.18],
      [0.42, 0.42],
      [0.27, 0.62],
    ],
    n,
  );
  for (const s of [-1, 1]) g.tube([[s * 0.18, 0.42, 0.05, 0.19], [s * 0.3, 0.3, 0.5, 0.15], [s * 0.26, 0.13, 0.55, 0.11]], n / 2 + 4); // prettier-ignore
  g.ink('kanok', DEEP, { p: 0.3 }).round(
    [
      [0.275, 0.6],
      [0.3, 0.65],
      [0.27, 0.7],
    ],
    n,
  );
  g.ink('plain', PALE).at(0, 0, 0, 0, [1, 1, 0.72], (g) => g.round([[0.23, 0.68], [0.215, 0.8], [0.27, 0.98], [0.3, 1.12], [0.27, 1.23], [0.1, 1.3], [0.085, 1.45]], n)); // prettier-ignore
  // collar
  g.ink('kanok', WAX, { p: 0.3 }).round(
    [
      [0.31, 1.08],
      [0.33, 1.12],
      [0.22, 1.24],
      [0.1, 1.3],
    ],
    n,
  );
  // arms, hands raised together
  for (const s of [-1, 1]) {
    g.ink('plain', PALE).tube([[s * 0.29, 1.17, 0, 0.075], [s * 0.39, 0.93, 0.1, 0.062], [s * 0.2, 0.93, 0.33, 0.05], [s * 0.035, 1.06, 0.4, 0.035]], 10); // prettier-ignore
    g.tube([[s * 0.03, 1.05, 0.4, 0.034], [s * 0.022, 1.2, 0.41, 0.026], [s * 0.01, 1.28, 0.4, 0.012]], 8); // prettier-ignore
    // wings of flame at the shoulder
    if (g.fine) g.at(0, 0, -0.03, 0, 1, (g) => { const p = [[0.24, 1.2], [0.52, 1.28], [0.66, 1.52], [0.42, 1.42], [0.3, 1.34]].map(([x, y]) => [s * x, y]); g.ink('kanok', WAX, { p: 0.3 }).plate(s > 0 ? p : p.reverse(), 0.05); }); // prettier-ignore
  }
  g.push().move(0, 1.38, 0.02);
  if (o.face !== false) face(g, 0.4);
  else g.ink('plain', DEEP).ball(0, 0.19, -0.03, 0.125, 0.17, 0.1, 14);
  g.push().move(0, 0.3, -0.02);
  crown(g, 0.15, 0.66);
  g.pop().pop().pop();
}
/** a candle thick as a tree, carved in bands; r, h */
export function candle(g, r, h) {
  const n = g.close ? 40 : g.fine ? 24 : 12;
  const bands = Math.max(4, Math.round(h / 0.9));
  for (let i = 0; i < bands; i++) {
    const y = (i * h) / bands, d = h / bands; // prettier-ignore
    g.ink(i % 2 ? 'carving' : 'kanok', i % 2 ? WAX : PALE, { p: 0.6 }).round(
      [
        [r * 0.95, y],
        [r * 0.95, y + d * 0.84],
      ],
      n,
    );
    g.ink('plain', DEEP).round([[r * 0.95, y + d * 0.84], [r * 1.06, y + d * 0.88], [r * 1.06, y + d * 0.95], [r * 0.95, y + d]], n); // prettier-ignore
  }
  g.ink('plain', PALE).round(
    [
      [r * 1.06, h],
      [r * 1.1, h + 0.1],
      [r * 0.8, h + 0.2],
      [0, h + 0.24],
    ],
    n,
  );
  g.ink('rope', 0x4a3a28).tube([[0, h + 0.2, 0, 0.03], [0.02, h + 0.55, 0, 0.02]], 6); // prettier-ignore
}
/** petals of a lotus round a foot of that radius */
export function petals(g, r, h, n, ink = WAX) {
  g.ink('plain', ink);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI, w = (PI * r) / n; // prettier-ignore
    const p = (o, y, s) => [(r + o) * sin(a) + s * cos(a), y, (r + o) * cos(a) - s * sin(a)];
    g.quad(p(0, 0, -w * 0.7), p(0, 0, w * 0.7), p(h * 0.32, h * 0.6, w), p(h * 0.32, h * 0.6, -w), { two: true }).tri(p(h * 0.32, h * 0.6, -w), p(h * 0.32, h * 0.6, w), p(h * 0.5, h, 0), { two: true }); // prettier-ignore
  }
}
