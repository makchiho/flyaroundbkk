// Reeds and bulrushes at the edge of a lake, in stands with gaps between them.
//   reeds(P, lake, y, { open, seed, reach })   along the outline of the lake whose water lies at y; open(x, z): true where none are to grow
const { cos, sin, PI, hypot, max, min } = Math;
const edge = (x, z, L) => {
  let d = 1e9;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
    const [a, b] = L[j], u = L[i][0] - a, v = L[i][1] - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); // prettier-ignore
    d = min(d, hypot(x - a - u * t, z - b - v * t));
  }
  return d;
};
// one tuft, a metre high: blades that bend over at the tip
export const tuft = (g) => {
  const n = g.close ? 24 : g.fine ? 14 : 6;
  g.solid(false).ink('leaf', 0xff00ff, { age: 0.2 });
  for (let i = 0; i < n; i++) {
    const a = i * 2.399, r = 0.05 + 0.2 * ((i * 0.618) % 1), h = 0.62 + 0.38 * ((i * 0.381) % 1), bend = 0.1 + 0.26 * ((i * 0.77) % 1), w = g.close ? 0.013 : g.fine ? 0.02 : 0.036; // prettier-ignore
    const c = cos(a), s = sin(a), at = (t) => [c * (r + bend * t * t), h * (t - 0.12 * t * t * (bend * 3)), s * (r + bend * t * t)], k = g.close ? 3 : 2; // prettier-ignore
    const side = (t, m) => { const p = at(t), q = w * m * (1 - 0.82 * t); return [p[0] - s * q, p[1], p[2] + c * q]; }; // prettier-ignore
    for (let j = 0; j < k; j++) g.quad(side(j / k, -1), side(j / k, 1), side((j + 1) / k, 1), side((j + 1) / k, -1), { E: false }); // prettier-ignore
  }
  // one or two brown heads, not on every tuft's every stalk
  if (g.fine)
    for (const [a, r, h] of [[0.6, 0.06, 1.05], [3.4, 0.11, 0.9]]) {
      const x = cos(a) * r, z = sin(a) * r, n = g.close ? 7 : 5;
      g.ink('leaf', 0x6a7034, { age: 0.3 }).beam([x, 0, z], [x, h, z], 0.005, 0.005);
      g.ink('teak', 0x5a3418, { age: 0.2 }).push().move(x, 0, z).round([[0.003, h - 0.15], [0.008, h - 0.14], [0.0085, h - 0.05], [0.003, h - 0.035]], n).pop(); // prettier-ignore
    }
  return g;
};
export function reeds(P, lake, y, { open = () => false, seed = 3, reach = 2.2 } = {}) {
  const rows = [];
  P.scatter(lake, 0.42, (x, z, q, r) => {
    const d = edge(x, z, lake), stand = sin(x * 0.19 + seed) + sin(z * 0.23 - seed) + 0.5 * sin(x * 0.7 + z * 0.6), a = r(), b = r(); // prettier-ignore
    if (d < 0.25 || d > reach * (0.4 + 0.6 * a) || stand < 0.55 || open(x, z)) return;
    const h = 1.05 + 0.7 * q;
    rows.push([x, y - 0.05, z, b * 360, [1 + 0.5 * a, h, 1 + 0.5 * a], [0x8c9c4a, 0xa2a454, 0x7c9244, 0xc0ac66][(b * 97) % 4 | 0]]);
  }, { seed }); // prettier-ignore
  if (rows.length) P.copies('reeds', { near: 22, close: 6, far: 220 }, tuft, rows);
}
