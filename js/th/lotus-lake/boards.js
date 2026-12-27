// boards on the ribs of a long-tail boat (kit/town.js boat) of length l, or the river would show inside the hull
const { sin, min, PI } = Math;
export function boards(g, l) {
  const half = (t) => l * 0.0725 * 0.9 * sin(PI * min(1, 0.06 + t * 0.94)) ** 0.55 * (t > 0.75 ? 1 - ((t - 0.75) / 0.25) ** 1.8 * 0.94 : 1); // prettier-ignore
  g.ink('teak', 0x8a6844, { age: 0.5, q: 1 });
  for (let i = 0; i < 10; i++) {
    const a = 0.01 + i * 0.085, b = a + 0.085, p = half(a), q = half(b), y = 0.09; // prettier-ignore
    g.quad([-p, y, (a - 0.5) * l], [-q, y, (b - 0.5) * l], [q, y, (b - 0.5) * l], [p, y, (a - 0.5) * l]);
  }
  return g;
}
