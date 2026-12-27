// Cabbages: in the field with their open outer leaves, cut and trimmed in heaps and baskets.
const { cos, sin } = Math;
export const GREEN = [0xa9c97a, 0xb9d48e, 0x97bd6a];
/** a trimmed head about 0, 0, 0; k: which of them it is, for its colour and the turn of its leaves */
export function cabbage(g, r = 0.13, k = 0, colour = GREEN[k % 3], leaf = 0x7fa855) {
  g.ink('leaf', colour).ball(0, 0, 0, r, r * 0.88, r, g.close === false ? 7 : 11);
  if (g.close === false) return;
  for (let i = 0; i < 3; i++) {
    const a = k * 2.4 + i * 2.1,
      c = cos(a),
      s = sin(a),
      q = r * 1.13;
    g.ink('leaf', leaf).quad([q * c - r * 0.6 * s, -r * 0.5, q * s + r * 0.6 * c], [q * c + r * 0.6 * s, -r * 0.5, q * s - r * 0.6 * c], [q * c + r * 0.42 * s, r * 0.45, q * s - r * 0.42 * c], [q * c - r * 0.42 * s, r * 0.45, q * s + r * 0.42 * c], { two: true }); // prettier-ignore
  }
}
/** one that still grows: a rosette of wide leaves, flat on the earth, and the head in the middle */
export function growing(g, colour, head = colour) {
  const n = g.close ? 9 : 5;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      c = cos(a),
      s = sin(a),
      up = 0.07 + 0.012 * i,
      far = 0.29 - 0.011 * i,
      at = (d, w, y) => [c * d - s * w, y, s * d + c * w];
    g.ink('leaf', colour, { p: 0.5 });
    if (g.close)
      g.quad(at(0.06, -0.06, 0.05), at(0.06, 0.06, 0.05), at(0.18, 0.13, up + 0.03), at(0.18, -0.13, up + 0.03), { two: true }).quad(at(0.18, -0.13, up + 0.03), at(0.18, 0.13, up + 0.03), at(far, 0.07, up + 0.05), at(far, -0.07, up + 0.05), { two: true }); // prettier-ignore
    else g.quad(at(0.05, -0.1, 0.05), at(0.05, 0.1, 0.05), at(far, 0.12, up + 0.05), at(far, -0.12, up + 0.05), { two: true });
  }
  g.ink('leaf', head).ball(0, 0.15, 0, 0.115, 0.105, 0.115, g.close ? 10 : 6);
}
