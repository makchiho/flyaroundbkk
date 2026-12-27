// The ways and waters round the sticky waterfall as lines [x, z] of the place: place.js keeps the forest off them, index.js builds them.
export const STAIRS = [[-16, -52], [-17.6, -41], [-18, -30], [-18, -19], [-18, -8], [-18, 3], [-17.6, 14], [-15.5, 24], [-9.5, 31.5]]; // prettier-ignore
/** from the car park to the head of the stairs */
export const PATH = [[-77, -157], [-60, -140], [-45, -118], [-32, -95], [-22, -72], [-16, -54]]; // prettier-ignore
export const TO_SPRING = [[-32, -97], [-6, -112], [24, -124], [58, -148], [92, -168], [132, -202], [166, -214], [184, -211]]; // prettier-ignore
// a brook winds: every 2.6 m a point, swung out to one side and the other, and not at its ends
const winding = (L) => {
  const O = []; // prettier-ignore
  let run = 0;
  L.forEach(([x, z], i) => {
    if (!i) return O.push([x, z]);
    const [a, b] = L[i - 1], l = Math.hypot(x - a, z - b), n = Math.max(1, Math.round(l / 2.6)), end = (k) => Math.min(1, i === 1 ? k / n : 1, i === L.length - 1 ? 1 - k / n : 1); // prettier-ignore
    for (let k = 1; k <= n; k++) {
      const d = run + (l * k) / n, s = (1.5 * Math.sin(d / 3.9) * Math.sin(d / 17 + 1) + 0.9 * Math.sin(d / 7.3 + 2)) * end(k); // prettier-ignore
      O.push([a + ((x - a) * k) / n + ((z - b) / l) * s, b + ((z - b) * k) / n - ((x - a) / l) * s]);
    }
    run += l;
  });
  return O;
};
export const BROOK = winding([[194, -217], [175, -205], [150, -190], [120, -172], [90, -155], [65, -138], [40, -120], [20, -104], [6, -92], [1.64, -78], [1.79, -68.5]]); // prettier-ignore
export const BELOW = winding([[-0.95, 73.5], [-0.28, 82], [1, 92], [-6, 104], [-18, 116], [-32, 124]]); // prettier-ignore
export const SPRING = { x: 196, z: -220, r: 5.4 };
/** the ground w metres to both sides of a line */
export function strip(line, w) {
  const N = line.map((_, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; // prettier-ignore
    return [((b[1] - a[1]) / l) * w, (-(b[0] - a[0]) / l) * w];
  });
  return [
    ...line.map(([x, z], i) => [x + N[i][0], z + N[i][1]]),
    ...line.map(([x, z], i) => [x - N[i][0], z - N[i][1]]).reverse(),
  ];
}
export const ring = ({ x, z }, r) =>
  Array.from({ length: 12 }, (_, i) => [x + r * Math.sin((i * Math.PI) / 6), z + r * Math.cos((i * Math.PI) / 6)]);
