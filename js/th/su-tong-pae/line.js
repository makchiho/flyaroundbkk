// The line of the bridge as the open map has it, from the village in the west to the foot of the hill in the east, and the height of its floor over
// the place's own ground. The map's last three points lie within 1.3 m of one straight line, and there the bridge is straight: monks walk it in file.
export const LINE = [[-140.3, 88.8, -0.35], [-114.4, 85.6, -0.3], [-80.4, 64.5, -0.1], [-30.6, 32.3, 0.65], [0, 0, 1.35], [114.9, -57, 5.05]]; // prettier-ignore
export const WIDE = 2; // metres, as every article says
const { hypot } = Math;
// how far along the line each of its points lies
export const RUN = LINE.reduce((a, p, i) => [...a, i ? a[i - 1] + hypot(p[0] - LINE[i - 1][0], p[1] - LINE[i - 1][1]) : 0], []);
export const LONG = RUN.at(-1);
/** s metres from the village, side metres to the right of the middle -> [x, y, z, bearing of the bridge as a turn in degrees] */
export function at(s, side = 0) {
  let i = 0;
  while (i < LINE.length - 2 && s > RUN[i + 1]) i++;
  const [a, b] = [LINE[i], LINE[i + 1]], l = RUN[i + 1] - RUN[i], t = (s - RUN[i]) / l, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
  return [a[0] + u * l * t - v * side, a[2] + (b[2] - a[2]) * t, a[1] + v * l * t + u * side, (Math.atan2(u, v) * 180) / Math.PI];
}
// from the foot of the hill up to the temple: the steps of the map
export const UP = [[114.9, -57], [150.8, -55.5], [166.9, -48.4], [183.5, -46.6], [198, -52], [206, -66]]; // prettier-ignore
export const VALLEY = [[-150, 45], [-128, 70], [-118, 78], [-112, 96], [-122, 130], [-100, 190], [20, 178], [60, 120], [104, 60], [118, 10], [116, -30], [118, -80], [104, -128], [40, -136], [-60, -150], [-140, -130], [-160, -50]]; // prettier-ignore
