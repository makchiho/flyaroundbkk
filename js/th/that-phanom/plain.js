// A seated image of the Buddha for the distance: one skin over legs, trunk, head and flame, and two arms; some 210 triangles. Its outline is that of the full one
// of figures.js, so that nothing jumps when that takes its place. The kit's own model for afar has some 2,000: too many for a cloister with 92 of them.
const { sin, cos, PI } = Math;
// half width, half depth, how far in front, height: shares of the whole height, from the seat to the crown
const SKIN = [[0.4, 0.27, 0.04, 0], [0.49, 0.31, 0.05, 0.06], [0.36, 0.25, 0.04, 0.17], [0.18, 0.12, 0, 0.23], [0.19, 0.12, 0, 0.42], [0.235, 0.12, -0.01, 0.55], [0.07, 0.065, 0, 0.63], [0.095, 0.105, 0.01, 0.72], [0.075, 0.08, 0, 0.84], [0.03, 0.03, 0, 0.91], [0, 0, 0, 1.08]]; // prettier-ignore
/** ink: (g) => g with the skin set; h: from the seat to the crown; the right hand touches the earth */
export function seated(g, ink, h, pose = 'earth') {
  const n = SKIN.length - 1;
  // the kit draws half of the rows and columns in a plain model
  ink(g).sheet((u, v) => { const [a, b, z, y] = SKIN[Math.round(v * n)], t = (u - 0.5) * 2 * PI; return [sin(t) * a * h, y * h, (z + cos(t) * b) * h]; }, 16, 2 * n); // prettier-ignore
  const arm = (s, hand) => g.tube([[0.17 * s, 0.55, -0.01, 0.06], [0.255 * s, 0.34, 0, 0.055], hand].map((p) => p.map((q) => q * h)), 7); // prettier-ignore
  arm(1, [0.06, 0.2, 0.2, 0.04]);
  arm(-1, pose === 'earth' ? [-0.3, 0.14, 0.24, 0.035] : [-0.06, 0.2, 0.2, 0.04]);
  return g;
}
