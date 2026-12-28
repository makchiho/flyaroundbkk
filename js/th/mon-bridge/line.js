// The line of the bridge from the open map: [x, z], from the town in the north to the Mon village in the south
export const LINE = [[24.6, -167.9], [0, 0], [-15.4, 104.9], [-25, 169.8], [-37.9, 216.9], [-53.9, 258.6]]; // prettier-ignore
export const WIDE = 3.2;
export const RUN = LINE.reduce(
  (r, p, i) => [...r, i ? r[i - 1] + Math.hypot(p[0] - LINE[i - 1][0], p[1] - LINE[i - 1][1]) : 0],
  [],
);
export const LONG = RUN[RUN.length - 1];
// how high its floor lies over the lake after so many metres
const HIGH = [[0, 5], [34, 7.1], [90, 9.2], [215, 9.2], [276, 8.7], [341, 8.1], [LONG, 7.8]]; // prettier-ignore
export const high = (s) => {
  const i = Math.max(
      0,
      HIGH.findLastIndex(([a], i) => a <= s && i < HIGH.length - 1),
    ),
    [a, y] = HIGH[i],
    [b, z] = HIGH[i + 1],
    k = Math.max(0, Math.min(1, (s - a) / (b - a)));
  return y + (z - y) * k * k * (3 - 2 * k);
};
/** s metres along the bridge, side metres to the right of whoever walks south -> [x, y, z, turn] */
export const at = (s, side = 0) => {
  const i = Math.max(
      0,
      RUN.findLastIndex((r, i) => r <= s && i < RUN.length - 1),
    ),
    [a, b] = [LINE[i], LINE[i + 1]],
    l = RUN[i + 1] - RUN[i],
    k = (s - RUN[i]) / l,
    [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return [a[0] + (b[0] - a[0]) * k - v * side, high(s), a[1] + (b[1] - a[1]) * k + u * side, (Math.atan2(u, v) * 180) / Math.PI];
};
