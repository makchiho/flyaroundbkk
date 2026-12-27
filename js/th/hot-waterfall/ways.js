// Where things lie at the hot waterfall of Khlong Thom, in metres of the place; 0 is the water of the river. The loop of the way is that of the open map, the
// river is not on it: it follows the bottom of the valley. Pure sums.
const { sin, cos, atan2, hypot, PI } = Math;
/** the river, from the east to the west */
export const RIVER = [[232, 58], [200, 47], [172, 45], [146, 49], [118, 46], [90, 49], [66, 45], [47, 35], [26, 29], [4, 29], [-22, 30], [-52, 34], [-86, 39], [-120, 37], [-152, 46], [-186, 60]]; // prettier-ignore
export const WIDE = 5; // half its breadth
/** the warm brook out of the spring to the first basin: [x, z, height of its bed] */
export const SPRING = [84, -21, 6.1];
export const BROOK = [[81.6, -18.8, 5.8], [77, -14.6, 5.4], [71, -10.4, 5.0], [66.5, -5.4, 4.6], [61.8, 0.4, 4.25], [57.4, 6.4, 4.02], [54.6, 10.4, 3.95]]; // prettier-ignore
/** where the basins begin, and which way they go down */
export const TOP = [54, 12];
export const FALL = atan2(-12, 21);
const u = [sin(FALL), cos(FALL)];
/** s metres across (towards the east), f metres down */
export const on = (s, f) => [TOP[0] + u[0] * f + u[1] * s, TOP[1] + u[1] * f - u[0] * s];
// across, down, height of the water, radius, down to the next water, how wide it brims over, a ledge to sit on
const T = [
  [-1.7, 0.9, 3.72, 1.9, 0.5, 120, 1], [1.9, 1.5, 3.66, 1.7, 0.52, 130, 1], [4.9, 1.2, 3.7, 1.25, 0.5, 90, 0],
  [-4.3, 3.9, 3.16, 1.75, 0.6, 120, 1], [-0.4, 4.6, 3.18, 2.1, 0.58, 130, 1], [3.6, 4.7, 3.12, 1.9, 0.56, 120, 1], [6.9, 4.2, 3.14, 1.3, 0.6, 90, 0],
  [-6.2, 7.3, 2.5, 1.5, 0.66, 100, 0], [-2.7, 8.1, 2.55, 2.15, 0.62, 130, 1], [1.6, 8.4, 2.58, 2.05, 0.62, 130, 1], [5.6, 8, 2.52, 1.85, 0.66, 120, 1],
  [-4.9, 11.3, 1.86, 1.95, 0.6, 120, 1], [-0.7, 11.9, 1.9, 2.25, 0.66, 140, 1], [3.7, 11.8, 1.88, 1.95, 0.64, 130, 1], [7.4, 11.1, 1.84, 1.45, 0.66, 100, 0],
  [-6.5, 14.4, 1.24, 1.35, 1.1, 110, 0], [-3, 15.2, 1.22, 2, 1.2, 140, 1], [1.4, 15.7, 1.2, 2.2, 1.22, 150, 1], [5.6, 15.1, 1.22, 1.9, 1.2, 140, 1],
]; // prettier-ignore
export const TUBS = T.map(([s, f, y, r, drop, spill, seat], i) => {
  const [x, z] = on(s, f);
  return { x, z, y, r, drop, spill, seat: !!seat, deep: 0.5, seed: i * 1.7 + 3, turn: (FALL * 180) / PI + s * 4.5, fed: f > 3 ? 0.8 : 0.2, colour: [0xd8c49a, 0xcdb58a, 0xdccba6][i % 3] }; // prettier-ignore
});
/** the ways: the loop of the map; stone steps down on the western side to the deck by the river: [x, z, height] */
export const LOOP = [[211, -17, 9.4], [190, -11, 9], [173, -13, 8.6], [152, -26, 7.8], [127, -26, 7.1], [107, -22.6, 6.6], [86, -7.4, 5.5], [70, -3.2, 5], [60.4, -10, 5.2], [59.6, -23.6, 6], [67, -36, 6.6], [75.4, -39, 6.9], [90, -34.6, 6.9], [104, -29.6, 6.7], [107, -22.6, 6.6]]; // prettier-ignore
export const DOWN = [[60.4, -10, 5.2], [53.4, -4.2, 4.75], [47.6, 2.6, 4.1], [43.9, 8.4, 3.2], [40.4, 13.6, 2.2], [37.4, 18.6, 1.2], [36.2, 22, 0.75]]; // prettier-ignore
/** the wooden deck at the river */
export const DECK = [[40.6, 22.6, 0.8], [37.4, 22.8, 0.8], [34, 23.4, 0.8], [30.6, 24, 0.8], [27, 24.4, 0.8]]; // prettier-ignore
export const off = (L, x, z) => {
  let m = 1e9;
  for (let i = 1; i < L.length; i++) {
    const [ax, az] = L[i - 1], [bx, bz] = L[i], l = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); // prettier-ignore
    m = Math.min(m, hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return m;
};
